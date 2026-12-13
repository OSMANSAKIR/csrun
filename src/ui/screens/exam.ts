/* Test ekranı: seviye testi, genel test, yarım kalan test ve geçmiş. */
import { EXAM_MIN, EXAM_NAME, EXAM_SIZE } from "../../config/exams";
import { S, Store } from "../../core/store";
import { fmtHMS, fmtNum } from "../../lib/format";
import type { ExamRecord } from "../../types";
import { closest } from "../dom";
import { clearExamState, loadExamState, resumeExam } from "../exam";
import { confirmBox } from "../modal";
import { render } from "../shell";

export function screenExam(): string {
  const saved = loadExamState();
  const exams = Object.values(Store.runs).filter((r): r is ExamRecord => r.type === "exam").sort((a, b) => b.ts - a.ts);
  const pts = S().placementTs;
  return `
  <h2 class="display">Test</h2>
  <p class="muted">Süreli, sessiz ve açıklamasız. Soruları atlayabilir, işaretleyip geri dönebilirsin. Bitince puanın /100 ve dal dökümü gelir, sonra hatalarını açıklamalarıyla incelersin.</p>
  ${saved ? `<section class="panel stack"><h3>Yarım kalan test</h3><p class="muted">${saved.qids.length} soru · ${Object.keys(saved.answers).length} cevaplı · kalan ${fmtHMS(saved.duration - saved.elapsed)}</p><div class="row"><button class="btn primary grow" id="exResume">Devam et</button><button class="btn grow" id="exDrop">Sil</button></div></section>` : ""}
  <section class="panel stack">
    <h3>Seviye testi</h3>
    <p class="muted" style="font-size:14.5px">${EXAM_SIZE.placement} soru, ${EXAM_MIN.placement} dakika. 13 dalın her birinden bir kolay (101/201) ve bir zor (301/401) soru. Bitince hangi dallardan başlaman gerektiğini gösterir.${pts ? ` Son seviye testin: ${new Date(pts).toLocaleDateString("tr-TR", { day: "numeric", month: "long" })}.` : ""}</p>
    <button class="btn primary block" data-act="exam:placement" ${saved ? "disabled" : ""}>Seviye testine başla</button>
  </section>
  <section class="panel stack">
    <h3>Genel test</h3>
    <p class="muted" style="font-size:14.5px">${EXAM_SIZE.general} soru, ${EXAM_MIN.general} dakika. Bütün dallardan, ağırlıklarına göre; 101'den 401'e doğru zorlaşır. Önce hiç çözmediğin sorular gelir.</p>
    <button class="btn block" data-act="exam:general" ${saved ? "disabled" : ""}>Genel teste başla</button>
  </section>
  ${exams.length ? `<section class="panel"><h3>Geçmiş testler</h3><div class="tblwrap"><table class="tbl"><thead><tr><th>Tarih</th><th>Tür</th><th class="n">Doğru</th><th class="n">Puan</th></tr></thead><tbody>${exams.map(r => `<tr><td>${new Date(r.ts).toLocaleDateString("tr-TR", { day: "numeric", month: "short" })}</td><td>${EXAM_NAME[r.kind] || ""}</td><td class="n">${r.correct}/${r.total}</td><td class="n">${fmtNum(r.score)}</td></tr>`).join("")}</tbody></table></div></section>` : ""}`;
}

export function installExamScreen(): void {
  document.addEventListener("click", async e => {
    if (closest(e, "#exResume")) resumeExam();
    if (closest(e, "#exDrop") && await confirmBox("Yarım kalan test silinsin mi?", "Sil")) { clearExamState(); render(); }
  });
}
