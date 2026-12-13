# CSRUN

Bilgisayar mühendisliği, 101'den 402'ye: bütün lisans müfredatını kapsayan, oyunlaştırılmış bir kavram çalışma uygulaması.

> *A gamified study app for the whole undergraduate computer engineering curriculum. Turkish interface; technical terms stay in English. No coding, conceptual multiple-choice questions only.*

**Hemen dene:** https://osmansakir.com/csrun/ · Kardeş proje: [ENGRUN](https://osmansakir.com/engrun/) (YDS, e-YDS ve YÖKDİL)

- 13 dal, 600 özgün soru: her sorunun neden doğru olduğu ve her yanlış şıkkın neden yanlış olduğu açıklanır.
- Kod yazdırmaz. Big-O ya da eşzamanlılık gibi konularda en fazla 8 satırlık pseudocode okutur.
- TypeScript, çerçevesiz ve çalışma anında bağımlılıksız. Sunucu yok, hesap yok; ilerleme tarayıcında saklanır.
- Telefonda ve bilgisayarda çalışır; açık ve koyu tema.

## Dallar
Ayrık matematik ve olasılık · Veri yapıları · Algoritmalar ve karmaşıklık · Programlama dilleri ve derleyiciler ·
Bilgisayar mimarisi · İşletim sistemleri · Eşzamanlılık · Ağlar ve web · Veritabanları · Yazılım mühendisliği ·
Dağıtık sistemler ve sistem tasarımı · Güvenlik · Yapay zekâ ve makine öğrenmesi

Dalların, etiketlerin ve seviyelerin tek kaynağı `data/taxonomy.json`.

## Seviyeler
Seviye, konunun hangi sınıfta okunduğunu değil sorunun derinliğini gösterir.

| Seviye | Ne ölçer |
|---|---|
| 101 Temel | Kavramı tanımak |
| 201 Uygulama | Kavramı küçük bir duruma uygulamak |
| 301 Analiz | Karşılaştırmak, bir davranışın sebebini bulmak |
| 401 Tasarım | Kısıtları verilmiş gerçek bir durumda en iyi kararı ya da en büyük riski seçmek |
| 402 Bitirme | Tek bir senaryo üzerinden birden çok dalı birleştiren bağlı sorular |

## Ekranlar
- **Harita:** Ulaştığın seviye, genel puan ve 13 dal × 4 seviyelik müfredat haritası. Haritada her hücre, o dal ve seviyedeki son 10 cevabının isabetini gösterir. Ayrıca günün önerisi ve en zayıf konular burada.
- **Koşu:** 101 → 201 → 301 → 401 → 402 kapıları; çip × çarpan puanı, 5 kalp, eleme kartı ve ustalıkla açılan jokerler.
- **Tekrar:** Aralıklı tekrar destesi (aynı gün, 1, 3 ve 6 gün sonra). "Eminim" deyip yanıldığın sorular kırmızı destede önce gelir.
- **Antrenman:** Dal, seviye ya da konu seçip hedefli çalışma.
- **Test:** Seviye testi (26 soru, 30 dk) ve genel test (40 soru, 50 dk); süreli, sessiz, açıklamasız.
- **Analiz:** Dal ve seviye başarısı, süre ve par karşılaştırması, güven kalibrasyonu, en zayıf konular.
- **İsteğe bağlı:** Kendi Anthropic API anahtarınla "Bunu farklı açıkla" ve "Benzer soru üret". Anahtar yalnızca tarayıcında durur.

## Çalıştırma
```bash
npm ci
npm run dev        # http://localhost:5174
npm run check      # tip denetimi + testler + soru doğrulama
npm run build      # dist/
```

## Soru ekleme
Biçim ve yazım kuralları `tools/SCHEMA.md`'de. Yeni dosyayı `data/q/` altına koy, `data/manifest.json`'a ekle,
sonra `python3 -I tools/validate.py` çalıştır. `python3 -I tools/blind.py <dosya>` soruları cevapsız yazdırır;
cevabı görmeden ikinci bir çözüm yaptırıp anahtarı doğrulamak için kullanılır.

## Lisans
Kod MIT (`LICENSE`). Sorular ve açıklamalar CC BY-NC 4.0 (`data/LICENSE.md`).
Yazı tipleri: IBM Plex Sans ve IBM Plex Mono; üst çubuktaki ENGRUN düğmesi için Bungee (hepsi SIL Open Font License, `fonts/OFL-*.txt`).
