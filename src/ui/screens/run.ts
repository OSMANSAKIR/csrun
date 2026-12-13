/* Koşu: başlangıç kapısı (seviye) seçimi, jokerler ve son koşular. */
import { isLevel, LEVELS, LV } from "../../config/sections";
import { POOL } from "../../core/pool";
import { jokerProgress } from "../../core/stats";
import { S, Store } from "../../core/store";
import { esc, fmtSec, pct } from "../../lib/format";
import type { RunRecord } from "../../types";
import { closest } from "../dom";
import { ICON } from "../icons";
import { PLAY } from "../play";
import { render, UI } from "../shell";

export function screenRun(): string {
  const avail = LEVELS.filter(l => [...POOL.values()].some(q => q.level === l));
  if (!avail.includes(UI.runStart) && avail[0]) UI.runStart = avail[0];
  const badges = S().badges || {};
  const jp = jokerProgress();
  const runs = Object.values(Store.runs).filter((r): r is RunRecord => r.type === "run").sort((a, b) => b.ts - a.ts);
  const best = runs.reduce((m, r) => Math.max(m, r.score || 0), 0);
  return `
  <div class="section-title"><h2 class="display">Koşu</h2><span class="muted">En iyi: <b class="mono">${best}</b></span></div>
  <p class="muted">101'den 402'ye kapı kapı ilerle. Her kapıda farklı dallardan sorular var; hedef puana ulaşırsan sonraki kapı açılır. 5 kalbin var. Başlangıç kapısını seç:</p>
  <div class="gates">${LEVELS.map((l, i) => { const b = badges[l]; return `
    <button class="gate" data-gate="${l}" aria-pressed="${UI.runStart === l}" ${avail.includes(l) ? "" : "disabled"}>
      ${b ? ICON.medal(b) : ""}
      <span class="n">KAPI ${i + 1}</span><span class="nm mono">${l}</span><span class="ch">${esc(LV[l].tr)} · ${LV[l].chips} çip · par ${fmtSec(LV[l].par)}</span>
    </button>`; }).join("")}</div>
  <button class="btn primary block" data-act="run:${UI.runStart}">${UI.runStart} kapısından başla</button>
  <section class="stack" style="gap:10px">
    <div class="section-title"><h3>Jokerler</h3><span class="note">Ustalaştıkça açılır · en fazla 3 slot</span></div>
    <div class="jokers">
      <div class="jcard flip"><div class="in"><div class="face back"></div><div class="face front"><span class="jn">Eleme Kartı</span><span class="jd">Cevaplamadan önce 2 şıkkı karart. İkisi de yanlışsa +0,5 çarpan. Koşu başına 2, altın kapıda +1.</span></div></div></div>
      ${jp.map(j => `<div class="jcard ${j.unlocked ? "flip" : ""}" data-joker="${j.id}"><div class="in">
        <div class="face back"><span class="jn">${esc(j.name)}</span><span class="jd">Kilitli: ${j.need} ${esc(j.label)}.</span><div class="prog"><i style="width:${pct(j.have, j.need)}%"></i></div><span class="note mono">${Math.min(j.have, j.need)}/${j.need}</span></div>
        <div class="face front"><span class="jn">${esc(j.name)}</span><span class="jd">${esc(j.desc)}</span><span class="note" style="margin-top:auto">Açık</span></div>
      </div></div>`).join("")}
    </div>
  </section>
  <section class="panel">
    <h3>Puan nasıl hesaplanır?</h3>
    <p class="muted" style="margin-top:6px;font-size:14.5px">Puan = <b>Çip</b> × <b class="accent">Çarpan</b>. Çip seviyeyle artar (101: 10, 402: 30). Her ardışık doğru çarpana +0,25 ekler (en fazla ×3). Par süre altında cevap +0,5. "Eminim" deyip doğru bilirsen ×1,5. Kapıyı %80+ ile geçersen 1 kalp geri gelir.</p>
  </section>
  ${runs.length ? `<section class="panel"><h3>Son koşular</h3><div class="tblwrap"><table class="tbl"><thead><tr><th>Tarih</th><th>Kapı</th><th class="n">Doğru</th><th class="n">Puan</th></tr></thead><tbody>${runs.slice(0, 6).map(r => `<tr><td>${new Date(r.ts).toLocaleDateString("tr-TR", { day: "numeric", month: "short" })} ${new Date(r.ts).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</td><td>${r.start ? r.start + " → " : ""}${r.passed}/${r.gates}</td><td class="n">${r.correct}/${r.total}</td><td class="n">${r.score}</td></tr>`).join("")}</tbody></table></div></section>` : ""}`;
}

export function installRun(): void {
  document.addEventListener("click", e => {
    const g = closest(e, "[data-gate]"); const l = Number(g?.dataset.gate);
    if (g && UI.screen === "run" && !PLAY.active && isLevel(l)) { UI.runStart = l; render(); }
  });
}
