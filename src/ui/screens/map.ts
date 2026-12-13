/* Harita: ulaşılan seviye, genel puan, müfredat haritası (dal × seviye), günün önerisi ve en zayıf konular. */
import { LEVELS, LV, SEC, SECTIONS, type Level, type Section } from "../../config/sections";
import { tagName } from "../../config/tags";
import { allAttempts } from "../../core/attempts";
import { POOL } from "../../core/pool";
import { dueQuestions, srsBoxes } from "../../core/srs";
import { levelOf, levelProgress, PASS_ACC, PASS_MIN, predicted, secStats, streakDays, weakTags, type WeakTag } from "../../core/stats";
import { S, Store } from "../../core/store";
import { esc } from "../../lib/format";
import { startOfDay } from "../../lib/time";
import type { Attempt } from "../../types";
import { ICON } from "../icons";

export const weakRowsHtml = (weak: readonly WeakTag[]): string =>
  weak.map(w => `<div class="weak"><span><b>${esc(tagName(w.tag))}</b></span><span class="mono muted">%${Math.round(w.acc * 100)} · ${w.n}</span><div class="bar"><i style="width:${Math.max(3, Math.round(w.acc * 100))}%"></i></div></div>`).join("");

const MAP_LEVELS = [101, 201, 301, 401] as const;

/** Dal × seviye hücresi: son 10 cevabın isabeti. */
function cells(atts: readonly Attempt[]): Map<string, boolean[]> {
  const m = new Map<string, boolean[]>();
  for (const a of atts) { const k = a.section + ":" + levelOf(a); let r = m.get(k); if (!r) m.set(k, r = []); r.push(a.correct); }
  return m;
}
function heat(r: boolean[] | undefined): { cls: string; label: string } {
  if (!r || !r.length) return { cls: "h0", label: "veri yok" };
  const x = r.slice(-10), acc = x.filter(Boolean).length / x.length;
  return { cls: acc >= .85 ? "h4" : acc >= PASS_ACC ? "h3" : acc >= .5 ? "h2" : "h1", label: `%${Math.round(acc * 100)} · ${x.length} cevap` };
}

export function screenMap(): string {
  const atts = allAttempts(); const p = predicted(atts); const lp = levelProgress(atts);
  const st = secStats(atts); const cm = cells(atts);
  const streak = streakDays(); const due = dueQuestions().length; const red = srsBoxes().red;
  const today = Object.values(Store.attempts).filter(a => a.ts >= startOfDay()).length;
  const weak = weakTags(atts, 3);
  const has = (s: Section, l: Level) => [...POOL.values()].some(q => q.section === s && q.level === l);
  const ladder = LEVELS.map(l => {
    const state = lp.reached != null && l <= lp.reached ? "done" : l === lp.next ? "now" : "";
    return `<li class="${state}"><span class="mono">${l}</span><small>${esc(LV[l].tr)}</small></li>`;
  }).join("");
  return `
  <section class="hero">
    <div>
      <p class="eyebrow">Seviyen</p>
      <div class="big mono">${lp.reached ?? "000"}</div>
      <p class="sub">${lp.next ? `${lp.next}'i geçmek için ${lp.next} sorularında son ${PASS_MIN}+ cevapta %${PASS_ACC * 100} gerekiyor. Şu an ${lp.acc == null ? "veri yok" : `%${Math.round(lp.acc * 100)} (${lp.n} cevap)`}.` : "101'den 401'e bütün seviyeleri geçtin. Sırada 402 senaryoları var."}</p>
    </div>
    <div class="predict">
      <p class="eyebrow">Genel puan</p>
      <div class="num mono">${p.score ?? "—"}</div>
      <p class="note">${p.score == null ? "soru çözdükçe oluşur" : p.missing ? `${p.missing} dal henüz verisiz` : "13 dalın hepsinden veri var"}</p>
    </div>
    <ol class="ladder" aria-label="Seviye merdiveni">${ladder}</ol>
  </section>
  <div class="stats3">
    <div class="stat"><div class="v" style="display:flex;align-items:center;gap:6px">${ICON.flame}${streak.n}</div><div class="l">${streak.n ? "gün üst üste" : "seri yok"}${streak.n && !streak.today ? " · bugün çöz" : ""}</div></div>
    <div class="stat"><div class="v">${today}</div><div class="l">bugün çözülen</div></div>
    <div class="stat"><div class="v">${due}</div><div class="l">vadesi gelen tekrar</div></div>
  </div>
  ${!S().placementTs && atts.length < 30 ? `<section class="panel callout">
    <div><h3>Seviye testiyle başla</h3><p class="muted">13 daldan 26 soru, 30 dakika. Her daldan bir kolay, bir zor soru. Haritan ilk sonuçlarla dolar.</p></div>
    <button class="btn primary" data-act="exam:placement">Seviye testine başla</button>
  </section>` : ""}
  <section class="panel">
    <div class="section-title"><h3>Bugün için</h3></div>
    <div class="todo">${suggestions(st, lp.next, due, red).map(([t, d, act, label]) => `<div class="task"><div><b class="t">${esc(t)}</b><p class="d">${esc(d)}</p></div><button class="btn small" data-act="${act}">${esc(label)}</button></div>`).join("")}</div>
  </section>
  <section class="panel">
    <div class="section-title"><h3>Müfredat haritası</h3><span class="legend"><span><i class="h1"></i>&lt;%50</span><span><i class="h2"></i>%50+</span><span><i class="h3"></i>%70+</span><span><i class="h4"></i>%85+</span></span></div>
    <div class="map" role="table" aria-label="Dal ve seviyeye göre son 10 cevabın isabeti">
      <div class="map-row head" role="row"><span role="columnheader">Dal</span>${MAP_LEVELS.map(l => `<span role="columnheader" class="mono">${l}</span>`).join("")}<span role="columnheader" class="n">Son 20</span></div>
      ${SECTIONS.map(s => { const x = st[s]; return `<button class="map-row" role="row" data-act="practice:${s}" aria-label="${esc(SEC[s].tr)} antrenmanı">
        <span class="nm" role="rowheader">${esc(SEC[s].tr)}</span>
        ${MAP_LEVELS.map(l => { const h = has(s, l) ? heat(cm.get(s + ":" + l)) : { cls: "hx", label: "soru yok" }; return `<span role="cell" class="cell ${h.cls}" title="${esc(SEC[s].short)} ${l}: ${h.label}"></span>`; }).join("")}
        <span role="cell" class="n mono">${x.racc == null ? "—" : "%" + Math.round(x.racc * 100)}</span>
      </button>`; }).join("")}
    </div>
    <p class="note" style="margin-top:8px">Bir dala dokun, o dalda antrenman başlasın. Hücre rengi o dal ve seviyedeki son 10 cevabının isabeti.</p>
  </section>
  <section class="panel">
    <div class="section-title"><h3>En zayıf 3 konun</h3><button class="btn small" data-act="practice:weak" ${weak.length ? "" : "disabled"}>Antrenman</button></div>
    <div style="margin-top:6px">${weak.length ? weakRowsHtml(weak) : `<p class="muted" style="padding-top:6px">Birkaç soru çözünce burada zayıf konuların görünecek.</p>`}</div>
  </section>
  <div class="row"><button class="btn primary grow" data-act="run:${lp.next ?? 402}">Koşuya başla · ${lp.next ?? 402}</button><button class="btn grow" data-act="strategy">Yaklaşım kartları</button></div>`;
}

type Suggestion = [title: string, desc: string, act: string, label: string];

// Günün önerisi: vadesi gelen tekrar, en zayıf (ya da hiç açılmamış) dal ve sıradaki seviye.
function suggestions(st: ReturnType<typeof secStats>, next: Level | null, due: number, red: number): Suggestion[] {
  const out: Suggestion[] = [];
  if (due) out.push(["Tekrar destesi", `${due} soru vadesi geldi${red ? `, ${red} tanesi kırmızı` : ""}. Unutmadan önce bir daha gör.`, "review", "Desteyi aç"]);
  const unseen = SECTIONS.find(s => !st[s].n);
  const weakest = SECTIONS.filter(s => st[s].rn >= 3).sort((a, b) => st[a].racc! - st[b].racc!)[0];
  const s = weakest && st[weakest].racc! < .6 ? weakest : unseen ?? weakest;
  if (s) out.push([`${SEC[s].tr} antrenmanı`, st[s].n ? `Son cevaplarında %${Math.round(st[s].racc! * 100)}. Haritadaki en zayıf dalın.` : "Bu dalı henüz hiç açmadın.", "practice:" + s, "Başla"]);
  if (next) out.push([`${next} · ${LV[next].tr} antrenmanı`, `Sıradaki seviye: ${LV[next].desc}`, "practicelv:" + next, "Başla"]);
  else out.push(["402 · Bitirme senaryoları", "Tek senaryoda birden çok dalı birleştiren sorular.", "run:402", "Başla"]);
  return out;
}
