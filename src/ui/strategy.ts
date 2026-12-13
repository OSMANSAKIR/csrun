import { LEVELS, LV, type Level } from "../config/sections";
import { STRATEGY } from "../config/strategy";
import { esc, fmtSec } from "../lib/format";
import { modal } from "./modal";

export function strategyHtml(lv: Level): string {
  return `<p class="eyebrow">Yaklaşım kartı · ${lv} ${esc(LV[lv].tr)}</p><ul>${STRATEGY[lv].map(t => `<li>${esc(t)}</li>`).join("")}</ul><p class="note">Par süre: ${fmtSec(LV[lv].par)} / soru</p>`;
}

export function showAllStrategy(): void {
  modal(`<h2>Yaklaşım kartları</h2>${LEVELS.map(l => `<div class="stack" style="gap:6px"><h3><span class="code-badge">${l}</span> ${esc(LV[l].tr)}</h3><p class="note">${esc(LV[l].desc)}</p><ul>${STRATEGY[l].map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>`).join("")}<button class="btn primary block" data-close>Kapat</button>`);
}
