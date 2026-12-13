import type { Level } from "./sections";

// Her seviyenin yaklaşım kartı. "⚠️" ile başlayan madde, en sık düşülen tuzak.
export const STRATEGY: Record<Level, string[]> = {
  101: ["Önce terimi kendi cümlenle tanımla, sonra şıklara bak. Şıklar seni yönlendirmeden önce cevabın kafanda olsun.",
    "⚠️ Sık tuzak: birbirine yakın iki terimi karıştırmak (process ↔ thread, hash ↔ şifreleme). Farkı tek cümleyle söyleyebiliyor musun?",
    "Bir terimin ne olduğu kadar ne olmadığını da bil; çeldiriciler genelde komşu kavramdan gelir."],
  201: ["Kavramı küçük bir örnekle zihninde çalıştır: n = 4 ya da iki thread gibi minik bir durum çoğu soruyu çözer.",
    "Pseudocode'da önce en içteki döngünün kaç kez döndüğünü say, sonra dışarı çık.",
    "⚠️ Sık tuzak: ortalama durumla en kötü durumu karıştırmak. Soru hangisini soruyor, kökte bak."],
  301: ["İki yaklaşımı karşılaştırırken ölçütü bul: hız mı, bellek mi, tutarlılık mı, basitlik mi?",
    "Bir hatanın sebebini ararken \"bu şık doğru olsaydı başka hangi belirti görülürdü?\" diye sor.",
    "⚠️ Sık tuzak: doğru ama soruyla ilgisiz bir bilgiyi seçmek. Şık kendi içinde doğru olabilir, soruya cevap mı?"],
  401: ["Önce kökteki kısıtların altını çiz: trafik, okuma/yazma oranı, gecikme hedefi, kabul edilen bayatlık, ekip büyüklüğü.",
    "Her şık için \"hangi kısıtı karşılıyor, hangisini çiğniyor?\" diye sor. Kısıtlardan birini çiğneyen şık elenir.",
    "⚠️ Sık tuzak: en gösterişli mimariyi seçmek. Kısıtlar basit bir çözümü yeterli kılıyorsa doğru cevap odur.",
    "\"En büyük risk\" sorusunda, olasılığı ve etkisi en yüksek olanı seç; teorik ama uzak riskleri değil."],
  402: ["Senaryoyu bir kez baştan sona oku ve sayıları not et; dört soru da bu sayılara dayanır.",
    "Her soru farklı bir katmanı yoklar: veri yapısı, veritabanı, cache, güvenlik… Hangi katmanda olduğunu önce belirle.",
    "⚠️ Sık tuzak: önceki sorunun cevabını sonrakine taşımak. Her soru kendi kısıtına bakar."]
};
