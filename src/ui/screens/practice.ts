/* Antrenman: dal, seviye ya da konu seçip hedefli çalışma. */
import { isLevel, isSection, LEVELS, LV, SEC, SECTIONS } from "../../config/sections";
import { tagName, tagsOf } from "../../config/tags";
import { allAttempts } from "../../core/attempts";
import { POOL } from "../../core/pool";
import { secStats, weakTags } from "../../core/stats";
import { esc } from "../../lib/format";
import { closest } from "../dom";
import { PLAY, startPractice } from "../play";
import { render, UI } from "../shell";

export function screenPractice(): string {
  const atts = allAttempts();
  const st = secStats(atts);
  const qs = [...POOL.values()];
  const tagCount: Record<string, number> = {};
  for (const q of qs) if (!UI.prSec || q.section === UI.prSec) for (const t of q.tags || []) tagCount[t] = (tagCount[t] || 0) + 1;
  const weakMap: Record<string, number> = Object.fromEntries(weakTags(atts, 999, 1).map(w => [w.tag, w.acc]));
  const tags = UI.prSec ? tagsOf(UI.prSec).filter(t => tagCount[t]) : Object.keys(weakMap).filter(t => tagCount[t]).slice(0, 12);
  const secN = (s: string) => qs.filter(q => q.section === s).length;
  const n = qs.filter(q => (!UI.prSec || q.section === UI.prSec) && (!UI.prLevel || q.level === UI.prLevel) && (!UI.prTag || (q.tags || []).includes(UI.prTag))).length;
  const label = [UI.prSec ? SEC[UI.prSec].short : UI.prTag ? tagName(UI.prTag) : "", UI.prLevel ? String(UI.prLevel) : ""].filter(Boolean).join(" · ");
  return `
  <h2 class="display">Antrenman</h2>
  <p class="muted">Bir dal, bir seviye ya da ikisini birden seç. Önce hiç çözmediklerin, sonra yanlış yaptıkların gelir. Yanlışlar ~10 soru sonra tekrar sorulur.</p>
  <section class="panel stack">
    <h3>Dal</h3>
    <div class="chips">${SECTIONS.filter(s => secN(s)).map(s => { const acc = st[s].acc; return `<button class="chipbtn" data-prsec="${s}" aria-pressed="${UI.prSec === s}">${esc(SEC[s].tr)}<small>${acc == null ? secN(s) : "%" + Math.round(acc * 100)}</small></button>`; }).join("")}</div>
    <h3>Seviye</h3>
    <div class="chips">${LEVELS.map(l => `<button class="chipbtn" data-prlevel="${l}" aria-pressed="${UI.prLevel === l}"><span class="mono">${l}</span><small>${esc(LV[l].tr)}</small></button>`).join("")}</div>
    <h3>Konu <span class="note">· ${UI.prSec ? esc(SEC[UI.prSec].short) + " dalının konuları" : "en zayıf konuların"}</span></h3>
    <div class="chips">${tags.map(t => `<button class="chipbtn" data-prtag="${esc(t)}" aria-pressed="${UI.prTag === t}">${esc(tagName(t))}<small>${weakMap[t] != null ? "%" + Math.round(weakMap[t] * 100) : tagCount[t]}</small></button>`).join("") || `<span class="muted">${UI.prSec ? "Bu dalda etiketli soru yok." : "Birkaç soru çözünce zayıf konuların burada çıkar; bir dal seçersen o dalın konuları görünür."}</span>`}</div>
    <div class="row"><span class="muted">Soru sayısı</span>${[10, 20, 0].map(c => `<button class="chipbtn" data-prcount="${c}" aria-pressed="${UI.prCount === c}">${c || "Hepsi"}</button>`).join("")}</div>
    <button class="btn primary block" id="prStart" ${label && n ? "" : "disabled"}>${label ? `${esc(label)} antrenmanı · ${n} soru` : "Dal, seviye ya da konu seç"}</button>
  </section>`;
}

export function installPractice(): void {
  document.addEventListener("click", e => {
    if (UI.screen !== "practice" || PLAY.active) return;
    const s = closest(e, "[data-prsec],[data-prtag],[data-prlevel],[data-prcount],#prStart");
    if (!s) return;
    if (s.id === "prStart") return startPractice({ section: UI.prSec, level: UI.prLevel, tags: UI.prTag ? [UI.prTag] : null, count: UI.prCount });
    const { prsec, prtag, prlevel, prcount } = s.dataset;
    if (isSection(prsec)) { UI.prSec = UI.prSec === prsec ? null : prsec; UI.prTag = null; }
    if (prtag) UI.prTag = UI.prTag === prtag ? null : prtag;
    const l = Number(prlevel); if (prlevel && isLevel(l)) UI.prLevel = UI.prLevel === l ? null : l;
    if (prcount != null) UI.prCount = +prcount;
    render();
  });
}
