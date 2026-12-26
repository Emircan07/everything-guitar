"""Çalınan notaları tab ile hizalar ve sınıflar. Dosya ya da ses okumaz."""
from dataclasses import dataclass

import numba
import numpy as np

# Gerçek kayıtlarla ayarlanacak eşikler.
WINDOW = 0.15  # saniye
MIN_CONFIDENCE = 0.5
MIN_CORRECT = 0.5
HARMONICS = (12, 19, 24)  # distortion'da sık çıkan yanlış oktav/harmonikler

FPS = 50
# shortcut: hizalama hücre başına 1 bayt tutar (en çok ~1,2 GB, ~8 dakika), daha uzunu gerekirse parçalara böl.
MAX_CELLS = 1_200_000_000
MAX_PAIRS = 1_000_000
# Zamanda sıçramanın maliyeti: çalınmayan bölümün, benzer notalara yapışmasını önler.
JUMP_COST = 0.2
SHIFTS = (0, -1, 1, -2, 2)
STRETCH = 0.7  # saniye; çalan tab'ın bu kadar önüne ya da arkasına geçebilir
STRETCH_COST = 1.5  # tempodan bir saniye sapmanın, doğru nota cinsinden bedeli
SQUEEZE_COST = 3  # iki vuruşu tab'ın yarısından yakın saymanın bedeli
ON_TIME = 0.08  # saniye; esnek düzeltmede sesin vuruşa yakınlığı, WINDOW komşu notaya da uzanıyor
STROKE = 0.25  # sesi tutmayan vuruşun ağırlığı


@dataclass
class Expected:
    bar: int
    start: float
    duration: float
    midi: int
    bend: bool = False
    string: int | None = None
    fret: int | None = None
    palm_mute: bool = False


@dataclass
class Played:
    start: float
    end: float
    midi: int
    confidence: float


@dataclass
class Result:
    expected: Expected
    status: str  # correct | wrong | missing | unsure
    time: float  # videodaki saniye
    played_midi: int | None


class AlignmentError(Exception):
    pass


def _features(notes: list[tuple[float, float, int]]) -> np.ndarray:
    """12 kroma + sessizlik + vuruş başlangıcı satırları."""
    # Nota uzunluğu çalışa göre çok değişir (palm mute, let ring); her nota bir sonrakine kadar sürer.
    starts = sorted({start for start, _, _ in notes})
    notes = [(start, next((s for s in starts if s > start + 0.03), end), midi) for start, end, midi in notes]
    frames = int(max(end for _, end, _ in notes) * FPS) + 1
    chroma = np.zeros((12, frames))
    onsets = np.zeros((1, frames))
    for start, end, midi in notes:
        first = int(start * FPS)
        chroma[midi % 12, first:max(first + 1, int(end * FPS))] = 1
        # Aynı notanın art arda vuruşlarını ayırt etmek için.
        for i, weight in enumerate((1.0, 0.6, 0.3)):
            if first + i < frames:
                onsets[0, first + i] = max(onsets[0, first + i], weight)
    silence = (chroma.sum(axis=0, keepdims=True) == 0).astype(float)
    chroma /= np.maximum(np.linalg.norm(chroma, axis=0, keepdims=True), 1)
    return np.vstack([chroma, silence, onsets])


@numba.njit
def _next_row(total, cost, steps):
    """total'i bir tab karesi ilerletir. steps: 0 çapraz, 1 kayıtta ilerleme, 2 tab'da ilerleme."""
    diagonal = left = np.inf
    for j in range(len(total)):
        above = total[j]
        best, step = diagonal + cost[j], 0
        if left + cost[j] + JUMP_COST < best:
            best, step = left + cost[j] + JUMP_COST, 1
        if above + cost[j] + JUMP_COST < best:
            best, step = above + cost[j] + JUMP_COST, 2
        total[j] = left = best
        steps[j] = step
        diagonal = above


def _dtw(tab: np.ndarray, recording: np.ndarray, steps: np.ndarray | None = None) -> np.ndarray:
    """Son satırın toplam maliyetleri; kayıt herhangi bir yerden başlayabilir.

    librosa'nın dtw'si bütün maliyetleri bellekte tuttuğu için uzun şarkıda kullanılamıyor.
    """
    unused = np.empty(recording.shape[1], dtype=np.int8)
    lengths = (recording ** 2).sum(axis=0)
    total = None
    for i, frame in enumerate(tab.T):
        if i == 0 or not np.array_equal(frame, tab[:, i - 1]):
            # Öklid uzaklığı; |a|² + |b|² - 2ab açılımı farkı hesaplamaktan çok daha hızlı.
            cost = np.sqrt(np.maximum(lengths + frame @ frame - 2 * (frame @ recording), 0))
        if total is None:
            total = cost.copy()
        else:
            _next_row(total, cost, unused if steps is None else steps[i])
    return total


def _align(expected: list[Expected], played: list[Played], shifts: tuple[int, ...] = SHIFTS) -> tuple[np.ndarray, int]:
    """Her beklenen notanın kayıttaki tahmini saniyesi ve yarım ses kayması."""
    tab = _features([(e.start, e.start + e.duration, e.midi) for e in expected])
    recording = _features([(p.start, p.end, p.midi) for p in played])
    if tab.shape[1] * (recording.shape[1] + tab.shape[1]) > MAX_CELLS:
        raise AlignmentError("Bölüm ya da kayıt çok uzun; en fazla 8 dakikalık parçalarla dene.")
    # Kayıt tab'dan kısa olabilir; subseq hizalama uzun tarafın kayıt olmasını bekler.
    # Sıfır dolgu, çalınmamış nota için yanlış notadan ucuzdur; böylece son notalar yerinden kaymaz.
    recording = np.hstack([recording, np.zeros((14, tab.shape[1]))])

    def shifted(shift: int) -> np.ndarray:
        return np.vstack([np.roll(tab[:12], shift, axis=0), tab[12:]])

    # Eşitlikte listede önce gelen kayma seçilir.
    shift = min(shifts, key=lambda s: round(_dtw(shifted(s), recording).min(), 6))
    steps = np.zeros((tab.shape[1], recording.shape[1]), dtype=np.int8)
    i, j = len(steps) - 1, int(_dtw(shifted(shift), recording, steps).argmin())
    first_match = np.zeros(len(steps))
    while True:
        first_match[i] = j
        if i == 0:
            break
        step = steps[i, j]
        i, j = i - (step != 1), j - (step != 2)
    times = np.array([first_match[int(e.start * FPS)] / FPS for e in expected])
    return times, shift


def _steady(expected: list[Expected], played: list[Played], shift: int, tempos: np.ndarray) -> tuple[np.ndarray, float]:
    """Sabit tempoda en çok oturan yer ve temposu. Ses yanlış olsa da vuruş anı tutuyorsa az da olsa sayılır."""
    starts = np.array([e.start for e in expected])
    heard = np.array([p.start for p in played])
    same = np.array([e.midi + shift for e in expected])[:, None] == np.array([p.midi for p in played])
    weights = np.where(same, 1.0, 0.25).ravel()
    best = (-1.0, 0.0, 1.0)
    for tempo in tempos:
        # Her beklenen-duyulan çifti, tab'ın kayıtta başlayacağı bir an önerir; en çok oy alan seçilir.
        begin = (heard - starts[:, None] / tempo).ravel()
        usable = begin >= -WINDOW
        votes = np.bincount(np.round((begin[usable] + WINDOW) * FPS / 2).astype(int), weights[usable])
        votes = np.convolve(votes, (1, 1, 1), "same")
        if len(votes) and votes.max() > best[0]:
            best = (float(votes.max()), votes.argmax() * 2 / FPS - WINDOW, float(tempo))
    times = best[1] + starts / best[2]
    return _follow(times, starts, np.unique(starts), heard, same), best[2]


def _follow(times: np.ndarray, starts: np.ndarray, order: np.ndarray, heard: np.ndarray, same: np.ndarray) -> np.ndarray:
    """Çalan küçük küçük kayar; her vuruşta aynı sesin duyulduğu ana göre düzeltilir."""
    late = 0.0
    for start in order:
        group = starts == start
        gaps = (heard - times[group][:, None] - late)[same[group]]
        gaps = gaps[np.abs(gaps) <= 2 * WINDOW]
        if len(gaps):
            late += float(gaps[np.abs(gaps).argmin()])
        times[group] += late
    return times


def _unrush(expected: list[Expected], played: list[Played], times: np.ndarray, shift: int, tempo: float | None) -> np.ndarray:
    """Tab bilinen hızda akarken iki katından hızlı çalınmış görünen yer yanlış oturmuştur; oradan geriye sabit tempoyla sayılır."""
    if not tempo:
        return times
    starts = np.array([e.start for e in expected])
    due, first = np.unique(starts / tempo, return_index=True)
    after = np.searchsorted(due, due + 2)  # en az 2 saniye sonraki nota; kısa oynamalar sayılmasın
    inside = after < len(due)
    after = after[inside]
    rushed = times[first[after]] - times[first[inside]] < (due[after] - due[inside]) / 2
    if not rushed.any():
        return times
    sound = after[rushed].max()  # bundan sonrası sağlam
    slipped = starts / tempo < due[sound]
    times = np.where(slipped, times[first[sound]] - due[sound] + starts / tempo, times)
    heard = np.array([p.start for p in played])
    same = np.array([e.midi + shift for e in expected])[:, None] == np.array([p.midi for p in played])
    return _follow(times, starts, np.unique(starts[slipped])[::-1], heard, same)


def _stretch(expected: list[Expected], played: list[Played], times: np.ndarray, shift: int) -> np.ndarray:
    """Çalan bir yerde hızlanıp sonra beklerse vuruşlar bir sonraki notaya kayar; sırayı bozmadan en çok sesin tuttuğu yol seçilir."""
    starts, first = np.unique([e.start for e in expected], return_index=True)
    heard = np.array([p.start for p in played])
    midis = np.array([p.midi for p in played])
    offsets = np.arange(-STRETCH, STRETCH + 0.01, 0.02)
    change = STRETCH_COST * np.abs(offsets[:, None] - offsets)
    groups = np.searchsorted(starts, [e.start for e in expected])
    notes = [[] for _ in starts]
    for e, group in zip(expected, groups):
        notes[group].append(e.midi + shift)
    total = np.zeros(len(offsets))
    back = []
    if len(starts) > 1:
        shortest = np.diff(starts) * np.median(np.diff(times[first]) / np.diff(starts)) / 2
    for group, base in enumerate(times[first]):
        if group:
            # Kimse tab'dan iki kat hızlı çalmaz; notalar yakındaki seslere sıkıştırılmasın.
            squeezed = base + offsets - (times[first[group - 1]] + offsets[:, None]) < shortest[group - 1]
            options = total[:, None] - change - SQUEEZE_COST * squeezed
            back.append(options.argmax(axis=0))
            total = options.max(axis=0)
        near = np.maximum(0, 1 - np.abs(heard[:, None] - base - offsets) / ON_TIME)
        # Sesi yanlış duyulsa da orada bir vuruş olması az da olsa sayılır; yoksa çalınan nota eksik görünür.
        total = total + STROKE * near.max(axis=0)
        for midi in notes[group]:
            total = total + near[midis == midi].max(axis=0, initial=0)
    path = [int(total.argmax())]
    for step in reversed(back):
        path.append(int(step[path[-1]]))
    moved = times[first] + offsets[path[::-1]]
    return moved[groups]


def compare(expected: list[Expected], played: list[Played], tempo: float | None = None) -> tuple[list[Result], int]:
    """Az nota tutsa da reddetmez: yeni başlayanın çok hatalı çalışı da değerlendirilir.

    tempo: çalarken tab bu hızda aktıysa oranı (1 = tab'ın kendi hızı).
    """
    if not expected:
        raise AlignmentError("Seçilen ölçülerde nota yok.")
    if not played:
        raise AlignmentError("Kayıtta nota bulunamadı.")
    weight = {"correct": 1, "wrong": 0.5}
    score = lambda one: sum(weight.get(r.status, 0) for r in one)
    try:
        times, shift = _align(expected, played)
        times = _unrush(expected, played, times, shift, tempo)
    except AlignmentError:
        if not tempo:
            raise
        # Bütün şarkı serbest hizalama için fazla uzun; hız bilindiğinden sabit tempo yeter.
        found = {s: _classify(expected, played, _steady(expected, played, s, np.array([tempo]))[0], s)[0] for s in SHIFTS}
        shift = max(SHIFTS, key=lambda s: score(found[s]))
        return found[shift], shift
    results, good = _classify(expected, played, times, shift)
    found = [(results, times)]

    def attempt(times: np.ndarray) -> None:
        found.append((_classify(expected, played, times, shift)[0], times))

    if not good:
        # Bu kadar az nota farklı akordu kanıtlamaz; tab'daki sesler beklenir.
        found.clear()
        times, shift = _align(expected, played, (0,))
        attempt(_unrush(expected, played, times, 0, tempo))
    # Suslu ve tekrarlı bölümde serbest hizalama bir tekrar ileri atlayabiliyor; sabit tempo da denenir.
    if tempo:
        attempt(_steady(expected, played, shift, np.array([tempo]))[0])
    # shortcut: tempo bilinmiyorsa uzun kayıtta denenmez (~1000 nota), gerekirse parçalara böl.
    if len(expected) * len(played) <= MAX_PAIRS:
        rough = _steady(expected, played, shift, np.geomspace(0.3, 1.5, 80))[1]
        fine = _steady(expected, played, shift, rough * np.linspace(0.98, 1.02, 21))[0]
        attempt(_unrush(expected, played, fine, shift, tempo))
    best = lambda: max(found, key=lambda one: score(one[0]))
    stretched = _stretch(expected, played, best()[1], shift)
    results = _classify(expected, played, stretched, shift)[0]
    # Duyulmayan nota komşusuna yapışık kalmasın; iki yanındaki duyulan notaların arasında, tab'daki yerinde aranır.
    heard = np.array([r.status != "missing" and r.played_midi is not None for r in results])
    if heard.any():
        starts = np.array([e.start for e in expected])
        inside = ~heard & (starts > starts[heard].min()) & (starts < starts[heard].max())
        stretched[inside] = np.interp(starts[inside], starts[heard], stretched[heard])
    attempt(stretched)
    return best()[0], shift


def _classify(expected: list[Expected], played: list[Played], times: np.ndarray, shift: int) -> tuple[list[Result], bool]:
    """Sonuçlar ve hizalamaya güvenecek kadar notanın tutup tutmadığı."""
    unused = set(range(len(played)))

    def nearest(time: float, accept) -> int | None:
        near = [i for i in unused if abs(played[i].start - time) <= WINDOW and accept(played[i])]
        return min(near, key=lambda i: abs(played[i].start - time), default=None)

    results: list[Result | None] = [None] * len(expected)
    for i, (note, time) in enumerate(zip(expected, times)):
        match = nearest(time, lambda p: p.midi == note.midi + shift)
        if match is not None:
            unused.remove(match)
            results[i] = Result(note, "correct", played[match].start, played[match].midi)

    correct = sum(r is not None for r in results)
    poor = correct / len(expected) < MIN_CORRECT

    heard_starts = {r.expected.start for r in results if r is not None}
    for i, (note, time) in enumerate(zip(expected, times)):
        if results[i] is not None:
            continue
        match = nearest(time, lambda p: True)
        # Akorun geri kalanı duyulduysa eksik ses tespit hatası olabilir.
        in_heard_chord = note.start in heard_starts
        if match is None:
            results[i] = Result(note, "unsure" if in_heard_chord or note.bend else "missing", float(time), None)
            continue
        unused.remove(match)
        other = played[match]
        doubtful = (
            in_heard_chord
            or note.bend  # tab'da yalnızca basılan perde var, bend'in ulaştığı ses yok
            or other.confidence < MIN_CONFIDENCE
            or abs(other.midi - note.midi - shift) in HARMONICS
        )
        results[i] = Result(note, "unsure" if doubtful else "wrong", other.start, other.midi)
    # Sonda hiç duyulmayan bölüm büyük ihtimalle çalınmadı.
    # Tek tük rastlantı eşleşmeler olabileceği için son, doğruların baskın olduğu yerde sayılır.
    if poor:
        # Doğrular baskın olmadığı için son, kayıttaki son sesle belirlenir.
        end = max(p.start for p in played) + WINDOW
        played_until = max((i + 1 for i, r in enumerate(results) if r.time <= end), default=0)
    else:
        score = np.cumsum([1 if r.status == "correct" else -1 for r in results])
        played_until = len(score) - int(np.argmax(score[::-1]))
    for result in results[played_until:]:
        if result.status == "missing":
            result.status = "unsure"
    return results, not poor
