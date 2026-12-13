/* Soru kartı: metin, ipucu vurgusu, pseudocode, senaryo, şıklar ve cevap sonrası açıklama. Hepsi HTML metni üretir. */
import { aiReady } from "../core/ai";
import { LETTERS, LV, SEC, type Letter } from "../config/sections";
import { tagName } from "../config/tags";
import { PASSAGES } from "../core/pool";
import { esc } from "../lib/format";
import type { Question } from "../types";

/** `ters tırnak` arası satır içi kod olur; geri kalanı kaçışlanır. */
export const inline = (t: string | null | undefined): string => esc(t).replace(/`([^`]+)`/g, "<code>$1</code>");

/** Metin + ipucu ifadelerini <mark> ile vurgulama (çakışan aralıklar birleştirilir).
 *  shortcut: bir ipucu `kod` sınırını keserse o parçadaki ters tırnaklar düz görünür; ipuçları kısa olduğu için yeterli. */
export function richText(text: string, clues?: readonly string[] | null, fmt: (s: string) => string = inline): string {
  const low = text.toLowerCase(); const ranges: [number, number][] = [];
  for (const c of clues || []) {
    const cl = String(c || "").toLowerCase().trim(); if (cl.length < 2) continue;
    let i = low.indexOf(cl);
    while (i >= 0) { ranges.push([i, i + cl.length]); i = low.indexOf(cl, i + cl.length); }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const r of ranges) { const l = merged[merged.length - 1]; if (l && r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else merged.push([r[0], r[1]]); }
  let out = "", pos = 0;
  for (const [a, b] of merged) { out += fmt(text.slice(pos, a)) + "<mark>" + fmt(text.slice(a, b)) + "</mark>"; pos = b; }
  return out + fmt(text.slice(pos));
}

export function stemHtml(q: Question, clues?: readonly string[] | null): string {
  return `<p>${richText(q.stem, clues)}</p>${q.code ? `<pre class="code" aria-label="Pseudocode">${richText(q.code, clues, esc)}</pre>` : ""}`;
}

export function passageHtml(q: Question, clues?: readonly string[] | null): string {
  const p = q.passage ? PASSAGES.get(q.passage) : undefined; if (!p) return "";
  return `<div class="passage" id="psg" tabindex="0" aria-label="Senaryo"><div class="ph"><span class="eyebrow">Senaryo${p.title ? " · " + esc(p.title) : ""}</span></div><div>${richText(p.text, clues)}</div></div>`;
}

export interface OptionsState { done?: boolean; chosen?: Letter | null; picked?: Letter | null; struck?: readonly Letter[] }

export function optionsHtml(q: Question, state: OptionsState = {}): string {
  return LETTERS.map(L => {
    let cls = "opt";
    if (state.done) {
      if (L === q.answer) cls += " correct";
      else if (L === state.chosen) cls += " wrong";
      else cls += " dim";
    } else if (state.picked === L) cls += " picked";
    const struck = !!state.struck?.includes(L);
    if (struck) cls += " struck";
    return `<button class="${cls}" data-opt="${L}" ${state.done || struck ? `aria-disabled="true"` : ""}><span class="L">${L}</span><span class="T">${inline(q.options[L])}</span></button>`;
  }).join("");
}

export function confHtml(): string {
  return `<div class="conf" id="conf" role="group" aria-label="Ne kadar eminsin?"><span class="q">Ne kadar eminsin? (1 · 2 · 3)</span>
    <button class="sure" data-conf="sure">Eminim<small>doğruysa ×1,5</small></button>
    <button data-conf="unsure">Kararsızım<small>tekrar gelir</small></button>
    <button class="guess" data-conf="guess">Tahmin<small>tekrar gelir</small></button></div>`;
}

export interface FeedbackOptions { blank?: boolean; scoreLine?: string; extra?: string }

export function feedbackHtml(q: Question, chosen: Letter | null | undefined, opts: FeedbackOptions = {}): string {
  const ex = q.explain || {}; const ok = chosen === q.answer;
  const others = ex.others || {};
  const otherList = LETTERS.filter(L => L !== q.answer && L !== (ok ? null : chosen) && others[L]);
  const head = opts.blank
    ? `<div class="fb-head bad"><span class="ic">–</span><div><div class="ttl">Boş bıraktın</div><div class="sub">Doğru cevap ${q.answer}</div></div></div>`
    : `<div class="fb-head ${ok ? "good" : "bad"}"><span class="ic">${ok ? "✓" : "✗"}</span><div><div class="ttl">${ok ? "Doğru" : "Yanlış"}</div><div class="sub">${ok ? (opts.scoreLine || "Doğru cevap " + q.answer) : `Senin cevabın ${chosen} · doğru cevap ${q.answer}`}${opts.extra ? " · " + esc(opts.extra) : ""}</div></div></div>`;
  return `${head}
    ${!ok && chosen && others[chosen] ? `<div class="fb-block chosen"><h4>${chosen} neden olmuyor?</h4><p>${inline(others[chosen])}</p></div>` : ""}
    <div class="fb-block answer"><h4>Doğru cevap · ${q.answer}</h4><p class="opttext">${inline(q.options[q.answer])}</p>${ex.short ? `<p class="lead">${inline(ex.short)}</p>` : ""}${ex.why ? `<p>${inline(ex.why)}</p>` : ""}</div>
    ${ex.tip ? `<div class="fb-block tip"><h4>Akılda kalsın</h4><p>${inline(ex.tip)}</p></div>` : ""}
    ${otherList.length ? `<details class="fb-block"><summary>Diğer şıklar neden yanlış</summary><ul class="others">${otherList.map(L => `<li><b>${L}</b><span>${inline(others[L])}</span></li>`).join("")}</ul></details>` : ""}
    <div class="row" style="gap:6px"><span class="tag lv">${q.level} · ${esc(LV[q.level].tr)}</span><span class="tag">${esc(SEC[q.section].short)}</span>${(q.tags || []).map(t => `<span class="tag">${esc(tagName(t))}</span>`).join("")}</div>
    <div class="fb-block" id="aiBox" ${aiReady() ? "" : "hidden"}>
      <h4>Claude'a sor</h4>
      <div class="ai-row"><button class="btn small" id="aiExplain">Bunu farklı açıkla</button><button class="btn small" id="aiSimilar">Benzer soru üret</button><button class="btn small" id="aiStop" hidden>Durdur</button></div>
      <div class="ai-out" id="aiOut" aria-live="polite"></div>
    </div>`;
}

/** Hata özetindeki tek satır başlığı: "Algoritmalar · 201". */
export const qLabel = (q: Question): string => esc(SEC[q.section].short) + " · " + q.level;
