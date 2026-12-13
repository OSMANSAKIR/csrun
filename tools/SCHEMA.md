# CSRUN — soru verisi şeması ve yazım kuralları

Sorular `data/manifest.json` üzerinden yüklenir. Dallar, etiketler ve seviyeler `data/taxonomy.json`'dadır.
Doğrulama: `python3 -I tools/validate.py [dosya.json ...]`

## Dosya: `data/q/<parça>.json`

```jsonc
{
  "id": "algo-a",                        // parça kimliği = dosya adı
  "title": "Algoritmalar ve karmaşıklık · A",
  "passages": [                          // yalnızca 402 senaryolarında; diğer dosyalarda []
    {
      "id": "s402-a-p1",                 // <parça>-p<sıra>
      "kind": "scenario",
      "title": "Elif'in link kısaltıcısı",
      "text": "Senaryo metni: 5-10 cümle, sayısal kısıtlarla (günde 50 milyon tıklama, okuma yazmanın 100 katı...)."
    }
  ],
  "questions": [
    {
      "id": "algo-a-07",                 // <parça>-<iki haneli sıra>
      "n": 7,                            // dosyadaki sıra (1'den başlar)
      "section": "algo",                 // dal kimliği (taxonomy.json)
      "level": 201,                      // 101 | 201 | 301 | 401 | 402
      "passage": null,                   // 402'de senaryo kimliği
      "stem": "Türkçe soru kökü. Teknik terimler İngilizce kalır; `inline code` serbest.",
      "code": "for i in 1..n:\n  j = 1\n  while j < n:\n    j = j * 2",   // isteğe bağlı, en fazla 8 satır pseudocode
      "options": { "A": "O(n)", "B": "O(n log n)", "C": "O(n²)", "D": "O(log n)", "E": "O(n √n)" },
      "answer": "B",
      "tags": ["algo.complexity"],       // 1-2 etiket, yalnızca bu dalın etiketleri
      "explain": {
        "short": "Tek cümle: neden B.",
        "why": "2-5 cümle. Kuralı günlük hayattan bir örnekle anlat (Ayşe, John, Mehmet...).",
        "others": { "A": "Bu şıkkı seçtiren yanılgı ve neden yanlış (1 cümle)", "C": "...", "D": "...", "E": "..." },
        "tip": "Akılda kalacak kural ya da gerçek projede nasıl karşına çıkacağı (1-2 cümle).",
        "clues": ["j = j * 2"]           // isteğe bağlı: kök ya da kodda cevabı ele veren ifadeler, birebir alıntı
      }
    }
  ]
}
```

## Seviyeler (derinlik, ders yılı değil)
- **101 Temel:** Kavramı tanı. "Raft nedir?" 4. sınıf konusu olsa da 101 sorusudur. Yine de ezber değil, anlam sorulur.
- **201 Uygulama:** Kavramı somut bir duruma uygula. Kısa bir durum ya da pseudocode verilir, sonuç sorulur.
- **301 Analiz:** İki yaklaşımı karşılaştır, neden-sonuç kur, bir davranışın ya da hatanın sebebini bul.
- **401 Tasarım:** Gerçekçi bir durum, kısıtlar kökte açıkça yazılı. "En uygun karar" ya da "en büyük risk" sorulur; tek baskın cevap olmalı.
- **402 Bitirme:** Bir senaryo (passage), ona bağlı 4 soru. Her soru farklı bir dalı yoklar (section o dal olur), senaryo en az 3 dalı kapsar.

## Yazım kuralları
1. **Dil:** Kök, şıklar ve açıklamalar Türkçe. Teknik terimler Türkiye'de yazılımcıların günlük konuştuğu gibi İngilizce kalır:
   cache, thread, process, deadlock, race condition, mutex, hash table, stack, queue, heap, pointer, index, transaction, commit,
   load balancer, request, latency, throughput, runtime, garbage collector, compiler, interpreter, framework, deploy.
   Yerleşik Türkçe karşılığı olanlar Türkçe: bellek, işlemci, derleyici (ya da compiler, ama aynı dosyada tutarlı), ağ, sorgu, tablo, dosya.
2. **Kod yazdırma yok.** `code` alanında en fazla 8 satır, dilden bağımsız pseudocode okutulabilir. Kullanıcıdan kod yazması, eksik satırı tamamlaması istenmez.
3. **Ezber yasak.** Port numarası, OSI katman numarası, kişi/kâşif adı, yıl, RFC numarası, dile özgü sihirli sabit sorulmaz.
   Test: "Konuyu anlayan ama bu ayrıntıyı ezberlememiş biri akıl yürüterek bulabilir mi?" Hayırsa soru yazılmaz.
4. **Tek doğru cevap.** Uzman biri itiraz edemeyecek kadar net olmalı. Tartışmalı tercihler ("microservice her zaman daha iyidir") sorulmaz.
   401'de kısıtları köke yaz ("okuma yazmanın 100 katı, 5 sn bayat veri kabul"); "duruma göre değişir" cevabı oluşmamalı.
5. **Çeldiriciler gerçek yanılgılardan.** Her yanlış şık birinin gerçekten düşebileceği bir hatayı temsil eder; `others` açıklaması o yanılgıyı adıyla söyler.
   Saçma, esprili ya da açıkça alakasız şık yok. "Hepsi", "hiçbiri", "A ve B" şıkkı yok.
6. **Şık uzunlukları benzer.** Doğru şık sistematik olarak en uzun ya da en ayrıntılı olmamalı.
7. **Olumsuz kök az.** "Hangisi yanlıştır" tipi en fazla dosyadaki soruların %10'u; olumsuz kelime **kalın değil, BÜYÜK HARFLE** yazılır ("hangisi YANLIŞTIR").
8. **Cevap harfi:** Görevde verilen harf dizisine birebir uy (dengeli dağılım için). Sayısal şıkları istersen küçükten büyüğe diz; doğru değeri o harfe denk getirecek çeldiriciler seç.
9. **Açıklama:** `short` 1 cümle; `why` 2-5 cümle ve mümkünse günlük hayattan bir benzetme; `others` doğru cevap dışındaki 4 harfin tamamı; `tip` 1-2 cümle.
   Açıklamalarda "A şıkkı" gibi harf atfı yapma; içerikle anlat.
10. **Kişiler ve şirketler:** Ayşe, John, Mehmet, Elif, Can, Zeynep, Emre, Priya... Gerçek şirket adı yerine uydurma, nötr adlar (ör. "bir kargo takip servisi").
11. **Güncellik:** Bilgi 2026 itibarıyla doğru olmalı. Hızlı değişen konularda (LLM, protokol sürümleri) kalıcı kavramı sor, sürüm ayrıntısını değil.
12. **Uygulama "mülakat" kelimesini kullanmaz.** Sorular gerçek iş hayatından durumlar içerebilir ama "mülakatta sorulur" denmez.
13. **Tekrar yok:** Aynı parçada aynı kavram iki kez aynı açıdan sorulmaz; verilen etiketlerin hepsi dengeli kapsanır.
14. Biçim: stem/options/explain içinde yalnızca `ters tırnaklı kod` kullanılabilir; başka markdown yok. JSON geçerli UTF-8.
