/* Tekrar: Leitner kutuları ve kırmızı deste. */
import { dueQuestions, srsBoxes } from "../../core/srs";

export function screenReview(): string {
  const due = dueQuestions(); const bx = srsBoxes();
  const labels = ["Kutu 0 · bugün", "Kutu 1 · +1 gün", "Kutu 2 · +3 gün", "Kutu 3 · +6 gün", "Öğrenildi"];
  const max = Math.max(1, ...bx.c);
  return `
  <h2 class="display">Tekrar Destesi</h2>
  <p class="muted">Yanlış yaptığın, "Tahmin" ile doğru bildiğin ve kararsız kaldığın sorular aralıklı olarak geri gelir: aynı gün, sonra 1, 3 ve 6 gün sonra. Kırmızılar "Eminim" deyip yanıldıkların; önce onlar gelir.</p>
  <section class="panel stack">
    <div class="stats3">
      <div class="stat"><div class="v">${due.length}</div><div class="l">vadesi gelen</div></div>
      <div class="stat"><div class="v" style="color:var(--bad)">${bx.red}</div><div class="l">kırmızı</div></div>
      <div class="stat"><div class="v">${bx.c[4]}</div><div class="l">öğrenildi</div></div>
    </div>
    <div>${bx.c.map((n, i) => `<div class="hbar"><span class="lb">${labels[i]}</span><div class="track"><i style="width:${n / max * 100}%"></i></div><span class="val"><span>${n} soru</span></span></div>`).join("")}</div>
    <button class="btn primary block" data-act="review" ${due.length ? "" : "disabled"}>${due.length ? `Desteyi başlat (${Math.min(20, due.length)} soru)` : "Şu an vadesi gelen soru yok"}</button>
  </section>`;
}
