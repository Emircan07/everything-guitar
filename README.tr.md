# RiffCoach

Çaldığını dinleyip tab ile karşılaştıran, hatalarını gösteren ve sana göre program hazırlayan yerel bir gitar uygulaması. Kendi yapay zekânı bağlarsın: Claude Code, Codex, bir API anahtarı ya da bilgisayarındaki model.

[English](README.md) | **Türkçe**

![Sonuç sayfası: notaların %97'si doğru, kart palm mute'un eksik olduğu yeri tab üzerinde gösteriyor](docs/images/result.png)

## Ne yapar

- **Çal:** Guitar Pro tabını seç, tab akarken amfiden ya da mikrofondan kaydet. Hazır video da yükleyebilirsin. Yanlış ve eksik notalar, tempo kaymaları ve palm mute hataları tab üzerinde görünür.
- **Program:** Hedefini seç, altı parçalık seviye testini çal. Sonucuna göre gün gün program hazırlanır; egzersizler YouTube derslerinden gelir ve uygulamanın içinde oynar.
- **Ton:** Şarkıya, gitarına ve amfine göre başlangıç ayarı.
- **Temeller:** Manyetikler, volume ve tone düğmeleri, çalışan bir metronom ve temel teknikler; basit anlatım ve çizimlerle. Yapay zekâ gerekmez.
- **Teori:** Etkileşimli dersler. Yapay zekâ gerekmez.
- **Dil:** Türkçe ve İngilizce. İlk açılışta tarayıcının dili kullanılır, Ayarlar'dan değişir. Yapay zekâ da seçtiğin dilde yazar.

## Ekran görüntüleri

Görüntüler İngilizce arayüzden; uygulama Türkçe de çalışır.

**Kayıt:** tab akar, gitar sapında çalınan ve sıradaki nota görünür.

![Kayıt sayfası: akan tab, gitar sapı ve giriş seviyesi](docs/images/play.png)

| Hedef ve seviye testi | Gitar temelleri |
|---|---|
| ![Hedef seçenekleri ve seviye testiyle yeni program sayfası](docs/images/plan.png) | ![Gitar gövdesinde manyetikler, köprü manyetiği seçili](docs/images/basics.png) |

Görüntülerdeki riff ve kayıt bilgisayarla üretilmiş örneklerdir.

## Kurulum

PowerShell'i aç ve sırayla çalıştır:

```powershell
winget install OpenJS.NodeJS.LTS
winget install Python.Python.3.11
```

PowerShell'i kapatıp yeniden aç (yeni programları görsün), sonra:

```powershell
npm install -g https://github.com/Emircan07/riffcoach/archive/refs/heads/main.tar.gz
riffcoach
```

Node.js 20 ya da daha yenisi ve Python 3.11 zaten kuruluysa ilk iki satırı atla. `riffcoach` ilk açılışta gereken paketleri kurar, birkaç dakika sürer. Sonra uygulama tarayıcıda `http://127.0.0.1:8321` adresinde açılır. Sonraki açılışlarda yalnızca `riffcoach` yazman yeter.

- **Güncelleme:** `npm install -g` satırını yeniden çalıştır. Kayıtların silinmez.
- **Kaldırma:** `npm uninstall -g riffcoach`. Kayıtların kullanıcı klasöründeki `guitarApp-data` içinde kalır.
- **"running scripts is disabled" hatası:** `npm.cmd` ve `riffcoach.cmd` yaz.
- **Terminal kullanmadan:** Node.js ve Python 3.11'i kur, Code → Download ZIP ile indir, klasöre çıkar, `baslat.cmd` dosyasına çift tıkla.
- **macOS ve Linux:** Python 3.11 ve Node.js kuruluysa aynı `npm` satırı ve `riffcoach` komutu kullanılır, ama denenmedi.

## Ses girişini seç

USB ile bağlı Blackstar ID:Core amfi kendiliğinden seçilir. Başka amfi, ses kartı ya da mikrofon için kayıt sayfasında **Ses, kanal ve ölçü ayarları**'nı aç ve **Ses girişi**'nden seç. Blackstar yoksa sen seçene kadar "Amfi bağlı değil" yazar. Mikrofonla kaydederken kulaklık tak, yoksa tab sesi de kayda karışır.

## Yapay zekânı bağla

Uygulamada **Ayarlar**'ı aç, birini seç ve **Kaydet ve dene**'ye bas.

| Seçenek | Ne gerekir | Web araması |
|---|---|---|
| Claude Code | [Claude Code](https://code.claude.com/docs) kurulu ve giriş yapılmış | Var |
| Codex | [Codex CLI](https://github.com/openai/codex) kurulu ve giriş yapılmış | Var |
| API | OpenAI uyumlu bir adres, anahtar ve model adı (OpenAI, Gemini, Anthropic, OpenRouter...) | Yok |
| Yerel model | Ollama ya da LM Studio; anahtar gerekmez | Yok |

- Web araması olmayan seçenekte program videoları yalnızca [müfredattaki listeden](docs/egitim-mufredati.md) seçilir, ton ayarı da daha az güvenilirdir.
- API kullanımı sağlayıcının fiyatına göre ücretlidir.
- Program isteği uzundur. Yerel modelin bağlam penceresi en az 32 bin token olmalı; Ollama'da `OLLAMA_CONTEXT_LENGTH=32768` ile açılır. Küçük modeller beklenen biçimi tutturamayabilir.
- El ve duruş yorumu için modelin görüntü okuyabilmesi gerekir.

Yapay zekâ bağlamadan kayıt, ölçüm, seviye testi ve teori çalışır.

## Verilerin

- Kayıtlar, programlar ve ayarlar yalnızca bilgisayarındaki `guitarApp-data` klasöründe (kullanıcı klasöründe) durur.
- API anahtarı aynı yerdeki `ai.json` dosyasında şifrelenmeden saklanır. Bu dosyayı paylaşma.
- Yapay zekâya ölçüm sonuçları, yazdıkların ve kamerayla kaydettiysen videodan alınan kareler gider. Ses ve video dosyası gitmez.
- Uygulamanın kullanıcı girişi yoktur ve yalnızca kendi bilgisayarından açılır. İnternete açma.
- Ortak bilgisayarda dikkat: uygulama açıkken aynı bilgisayarda oturumu olan başka hesaplar kayıtlarını görebilir ve bağladığın yapay zekâyı kullanabilir. İşin bitince kapat.

## Sınırları

- Bend'in tam sese ulaşması, vibrato ve tını ölçülmez.
- Kayıtta yalnızca gitar duyulmalı; arkada şarkı çalarsa ölçüm yanılır.
- Seviye testinin geçme sınırları yapay gitar sesiyle ayarlandı. Yanlış işaretlenen notaya "hata değil" diyebilirsin.

## Görüş bildir

Hata, eksik ya da fikir için [GitHub'da yaz](https://github.com/Emircan07/riffcoach/issues/new/choose); Türkçe ya da İngilizce olabilir. Uygulamada **Ayarlar → Görüş bildir** aynı yere götürür.

## Geliştirme

```sh
python -m pytest -q
node --test tests/*.mjs
```

Python kodu `coach/`, arayüz `web/`, yapay zekâ bağlantısı `coach/ai.py` içindedir. Nota tespiti [Basic Pitch](https://github.com/spotify/basic-pitch), tab [alphaTab](https://github.com/CoderLine/alphaTab) iledir.

## Lisans

[MIT](LICENSE)
