# Everything Guitar

Çaldığını dinleyip tab ile karşılaştıran, hatalarını gösteren ve sana göre program hazırlayan yerel bir gitar uygulaması. Kendi yapay zekânı bağlarsın: Claude Code, Codex, bir API anahtarı ya da bilgisayarındaki model.

[English](README.md) | **Türkçe**

![Sonuç sayfası: notaların %95'i doğru, kart palm mute'un eksik olduğu yeri tab üzerinde gösteriyor](docs/images/result.png)

## Ne yapar

- **Çal:** Guitar Pro tabını seç, tab akarken ses kartından, USB'li amfiden ya da mikrofondan kaydet. **Backing track** açıkken seçtiğin gitar susar; tabdaki davul, bas ve öteki gitarlar sana eşlik eder. Zor yeri döngüye alınca her turda %5 hızlanabilir. Hazır video da yükleyebilirsin. Yanlış ve eksik notalar, tempo kaymaları ve palm mute hataları tab üzerinde, aynı yerdeki önceki denemelerinin yanında görünür. Tabın altındaki sap 3B görünebilir ve elini izler. Kaydı izlerken o anki nota, sap, akan tab ve bend ile vibratoyu gösteren ses çizgisi üstüne çizilir.
- **Program:** Hedefini seç, altı parçalık seviye testini çal. Sonucuna göre gün gün program hazırlanır; egzersizler YouTube derslerinden gelir ve uygulamanın içinde oynar.
- **Rank:** Çalarak kazanılan, Bronz'dan Usta'ya rank. Akor geçişinden palm mute'a, bend, vibrato, doğal armonik ve tapping'e on iki becerinin her rank'ında iki kısa parça var. Birini temposunda ve en az %85 doğru çalınca o beceride yükselirsin; bütün parçalar hep açıktır. Şarkılarda temiz çaldığın hız da sayılır. Her beceri, rank'ından beklenene göre 10 üzerinden not alır; seni hangisinin aşağı çektiğini görürsün. Yeni öğrendiğin şarkıdaki hatalar puanını düşürmez. Sayfada bütün rank'lar ve her birinin istediği hız görünür.
- **Araçlar:** Yedi düzenli akort aleti, davul ritimli ve kendiliğinden hızlanabilen metronom, çaldığın notayı sapta yakan akor ve gam sayfası, bir dakikalık nota bulma ve kulak dersleri. Kulak dersleri nota, aralık, akor, akor dizisi ve gamı gerçek gitar kayıtlarıyla çalıştırır, karıştırdıklarını daha sık sorar. Yapay zekâ gerekmez. **Koça sor** ise sorunu, ölçülen becerilerini ve son kayıtlarını bilerek senin yapay zekânla yanıtlar.
- **Yazılım amfisi:** Gitarını tak, kablolarını kendin bağladığın pedal panosundan canlı çal: bir pedaldan ötekine kablo çekince sıra değişir. Pedal yanlış yerdeyse nedenini söyler, düzeltir ve iki sırayı art arda dinletir. Bilinen ekipmanlar örnek alınarak yapılmış 12 amfi, 5 kabin ve 9 drive pedalı; yanında modülasyon, delay ve reverb. Hazır ton seç ya da istediğin tonu yaz, yapay zekân ayarlasın. Eklenti kurman gerekmez.
- **Kendi amfinle pedallar:** USB'li amfinin tonunu koru, pedalları arkasına ekle; ya da amfinin hoparlörü çalsın, bilgisayar yalnızca chorus, delay ve reverb eklesin.
- **Ton:** Kendi gitarına ve amfine göre ayar; şarkının riffi, temiz bölümü ve solosu için ayrı ayrı. Yalnızca amfinde olan düğmeler gösterilir, kayıttaki ekipman ve kaynaklar yazılır. Nasıl duyulduğunu yaz ("çok bulanık"), yapay zekân düğmeleri düzeltsin. Araştırılmış şarkı ve amfi yeniden aranmaz.
- **Temeller:** Manyetikler, volume ve tone düğmeleri, çalışan bir metronom ve temel teknikler; basit anlatım ve çizimlerle. Yapay zekâ gerekmez.
- **Teori:** 15 etkileşimli ders, dersi unutmadan yeniden soran günlük tekrar ve hangi nota ile aralıkları bildiğini gösteren sap oyunu. Gitarınla çalarak yanıtlayabilirsin. Yapay zekâ gerekmez.
- **Dil:** Türkçe ve İngilizce. İlk açılışta tarayıcının dili kullanılır, Ayarlar'dan değişir. Yapay zekâ da seçtiğin dilde yazar.

## Ekran görüntüleri

Görüntüler İngilizce arayüzden; uygulama Türkçe de çalışır.

**Kayıt:** tab akar, gitar sapında çalınan ve sıradaki nota görünür.

![Kayıt sayfası: akan tab, gitar sapı ve giriş seviyesi](docs/images/play.png)

**Rank:** rank'ın, bütün merdiven ve her becerinin notu.

![Rank sayfası: 625 puanla Altın rank, Bronz'dan Usta'ya merdiven ve beceri kartları](docs/images/rank.png)

**Araçlar:** seçtiğin gamın ya da akorun saptaki sesleri; dinlemeyi başlatınca çaldığın nota yanar.

![Araçlar sayfası: sapta La minör pentatonik, üstte akort, ritim, nota bulma, kulak ve koç sekmeleri](docs/images/tools.png)

**Yazılım amfisi:** pedallar, kablolar ve düğmeler canlıdır.

![Yazılım amfisi sayfası: kablolarla bağlı pedallar, amfi ve kabin](docs/images/amp.png)

| Hedef ve seviye testi | Gitar temelleri |
|---|---|
| ![Hedef seçenekleri ve seviye testiyle yeni program sayfası](docs/images/plan.png) | ![Gitar gövdesinde manyetikler, köprü manyetiği seçili](docs/images/basics.png) |

Görüntülerdeki riff, kayıt ve puanlar bilgisayarla üretilmiş örneklerdir.

## Kurulum

PowerShell'i aç ve sırayla çalıştır:

```powershell
winget install OpenJS.NodeJS.LTS
winget install Python.Python.3.11
```

PowerShell'i kapatıp yeniden aç (yeni programları görsün), sonra:

```powershell
npm install -g https://github.com/Emircan07/everything-guitar/archive/refs/heads/main.tar.gz
guitar
```

Node.js 20 ya da daha yenisi ve Python 3.11 zaten kuruluysa ilk iki satırı atla. `guitar` ilk açılışta gereken paketleri kurar, birkaç dakika sürer. Sonra uygulama tarayıcıda `http://127.0.0.1:8321` adresinde açılır. Sonraki açılışlarda yalnızca `guitar` yazman yeter.

- **Güncelleme:** Uygulamayı kapat, sonra `guitar update` yaz. Kayıtların silinmez. Bu komut eklenmeden önce kurduysan bir kez yukarıdaki `npm install -g` satırını çalıştır.
- **RiffCoach adıyla mı kurmuştun?** Bir kez `npm uninstall -g riffcoach` yaz, sonra yukarıdaki `npm install -g` satırını çalıştır. Kayıtların durur.
- **Kaldırma:** `npm uninstall -g everything-guitar`. Kayıtların kullanıcı klasöründeki `guitarApp-data` içinde kalır.
- **"running scripts is disabled" hatası:** `npm.cmd` ve `guitar.cmd` yaz.
- **macOS ve Linux:** Python 3.11 ve Node.js kuruluysa aynı `npm` satırı ve `guitar` komutu kullanılır, ama denenmedi.

## Ses girişini seç

Bilgisayarının gördüğü her giriş kullanılabilir, belli bir marka ya da model gerekmez. Kayıt sayfasındaki **Ses girişi** listesinden seç; seçimin hatırlanır.

| Giriş | Nasıl bağlanır | Dikkat |
|---|---|---|
| Ses kartı | Gitarı kartın enstrüman (Hi-Z / Inst) girişine tak | Kazancı en sert vuruşunda bile ses bozulmayacak kadar aç. Kendini duymak için kartın direct monitor özelliğini kullan |
| USB'den ses veren amfi | Amfiyi USB kablosuyla bilgisayara bağla | Tab sesi amfiden geliyorsa **Tab nereden çalsın** listesinden başka bir çıkış seç |
| Mikrofon | Amfinin hoparlörüne ya da akustik gitara yakın koy; dizüstünün kendi mikrofonu da olur | Kulaklık tak, yoksa tab sesi de kayda karışır. Sessiz bir odada kaydet |

Ses kartı ve USB'li amfi mikrofondan daha temiz ses verir, ölçüm de daha güvenilir olur. Şimdiye kadarki denemelerin çoğu USB'li bir amfiyle yapıldı; sende bir sorun çıkarsa [bildir](https://github.com/Emircan07/everything-guitar/issues/new/choose).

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

Yapay zekâ bağlamadan kayıt, ölçüm, seviye testi, öteki araçlar ve teori çalışır.

## Verilerin

- Kayıtlar, programlar ve ayarlar yalnızca bilgisayarındaki `guitarApp-data` klasöründe (kullanıcı klasöründe) durur.
- API anahtarı aynı yerdeki `ai.json` dosyasında şifrelenmeden saklanır. Bu dosyayı paylaşma.
- Yapay zekâya ölçüm sonuçları, yazdıkların ve kamerayla kaydettiysen videodan alınan kareler gider. Koça sorunca sorun ile becerilerinin, son kayıtlarının ve programının özeti de gider. Ses ve video dosyası gitmez.
- Uygulamanın kullanıcı girişi yoktur ve yalnızca kendi bilgisayarından açılır. İnternete açma.
- Ortak bilgisayarda dikkat: uygulama açıkken aynı bilgisayarda oturumu olan başka hesaplar kayıtlarını görebilir ve bağladığın yapay zekâyı kullanabilir. İşin bitince kapat.

## Sınırları

- Bend'in tam sese ulaşması, vibrato ve tını ölçülmez.
- Akort aleti ve dinleyen sap aynı anda tek nota duyar, akoru tanımaz; hangi telde çaldığını da ayırt edemez.
- Amfiler ve pedallar bilinen ekipmanların kopyası değil, bizim yaptığımız benzerleridir. Marka adları sahiplerine aittir, bu projeyle bağlantıları yoktur.
- Yazılım amfisinin gecikmesi ses kartına ve sürücüsüne bağlıdır, uygulama yaklaşık değerini gösterir. Kablolu kulaklık kullan.
- Kayıtta yalnızca gitar duyulmalı; arkada şarkı çalarsa ölçüm yanılır.
- Puan basamakları ve rank'lar uygulamanın kendi ölçeğidir, başka gitaristlerle karşılaştırma değildir. Penanın yönü sesten anlaşılmaz.
- Seviye testinin geçme sınırları yapay gitar sesiyle ayarlandı. Yanlış işaretlenen notaya "hata değil" diyebilirsin.

## Görüş bildir

Hata, eksik ya da fikir için [GitHub'da yaz](https://github.com/Emircan07/everything-guitar/issues/new/choose); Türkçe ya da İngilizce olabilir. Uygulamada **Ayarlar → Görüş bildir** aynı yere götürür.

## Geliştirme

```sh
python -m pytest -q
node --test tests/*.mjs
```

Python kodu `coach/`, arayüz `web/`, yapay zekâ bağlantısı `coach/ai.py` içindedir. Nota tespiti [Basic Pitch](https://github.com/spotify/basic-pitch), tab [alphaTab](https://github.com/CoderLine/alphaTab) iledir.

## Lisans

[PolyForm Noncommercial 1.0.0](LICENSE): ticari olmayan her amaçla kullanabilir, değiştirebilir ve paylaşabilirsin; ticari kullanım yasak. Tab sesleri S. Christian Collins'in [GeneralUser GS](https://github.com/mrbumpy409/GeneralUser-GS) ses paketiyle çalar; paketin [kendi lisansı](web/soundfont/LICENSE.txt) vardır.
