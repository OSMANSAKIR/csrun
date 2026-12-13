/* İstatistik: dal ve seviye başarıları, genel puan, ulaşılan seviye, zayıf etiketler, seri ve joker ilerlemesi. */
import { JOKERS, type Joker, type JokerId } from "../config/jokers";
import { LEVELS, LV, SECTIONS, type Level, type Section } from "../config/sections";
import { DAY, dayKey } from "../lib/time";
import type { Attempt } from "../types";
import { allAttempts } from "./attempts";
import { POOL } from "./pool";
import { Store } from "./store";

export interface Stat {
  n: number; ok: number;
  times: number[];           // sn; test dışı cevaplar
  recent: boolean[];
  acc: number | null;        // tüm zamanlar
  racc: number | null;       // son 20 cevap
  rn: number;
  avgT: number | null;
}

const fresh = (): Stat => ({ n: 0, ok: 0, times: [], recent: [], acc: null, racc: null, rn: 0, avgT: null });
function finish(x: Stat): void {
  const r = x.recent.slice(-20);
  x.acc = x.n ? x.ok / x.n : null;
  x.racc = r.length ? r.filter(Boolean).length / r.length : null;
  x.rn = r.length;
  x.avgT = x.times.length ? x.times.reduce((p, c) => p + c, 0) / x.times.length : null;
}
function add(x: Stat, a: Attempt): void {
  x.n++; if (a.correct) x.ok++;
  if (a.timeMs && a.mode !== "exam") x.times.push(a.timeMs / 1000);
  x.recent.push(a.correct);
}
export const levelOf = (a: Attempt): Level | undefined => a.level ?? POOL.get(a.qid)?.level;

export function secStats(atts: readonly Attempt[]): Record<Section, Stat> {
  const m = Object.fromEntries(SECTIONS.map(s => [s, fresh()])) as Record<Section, Stat>;
  for (const a of atts) { const x = m[a.section]; if (x) add(x, a); }
  for (const s of SECTIONS) finish(m[s]);
  return m;
}

export function levelStats(atts: readonly Attempt[]): Record<Level, Stat> {
  const m = Object.fromEntries(LEVELS.map(l => [l, fresh()])) as Record<Level, Stat>;
  for (const a of atts) { const l = levelOf(a); if (l) add(m[l], a); }
  for (const l of LEVELS) finish(m[l]);
  return m;
}

/** Dalın havuzdaki payı (genel puanın ağırlığı). */
export function sectionWeights(): Record<Section, number> {
  const c = Object.fromEntries(SECTIONS.map(s => [s, 0])) as Record<Section, number>;
  for (const q of POOL.values()) if (q.origin !== "claude") c[q.section]++;
  const sum = Object.values(c).reduce((a, b) => a + b, 0) || 1;
  for (const s of SECTIONS) c[s] /= sum;
  return c;
}

export interface Prediction { score: number | null; missing: number }

// Genel puan (0-100): her dalın son 20 cevaptaki başarısı × dalın ağırlığı.
// Verisi olmayan dallar için bilinen dalların ağırlıklı ortalaması kullanılır.
export function predicted(atts: readonly Attempt[]): Prediction {
  const st = secStats(atts); const w = sectionWeights();
  const known = SECTIONS.filter(s => st[s].racc != null && w[s]);
  if (!known.length) return { score: null, missing: SECTIONS.length };
  let tot = 0, totN = 0;
  for (const s of known) { tot += st[s].racc! * st[s].rn; totN += st[s].rn; }
  const avg = tot / totN;
  let score = 0;
  for (const s of SECTIONS) score += (st[s].racc ?? avg) * w[s];
  return { score: Math.round(score * 100), missing: SECTIONS.length - known.length };
}

export const PASS_ACC = 0.7;
export const PASS_MIN = 8;

export interface LevelProgress { reached: Level | null; next: Level | null; acc: number | null; n: number }

/** Ulaşılan seviye: 101'den başlayarak, son 20 cevapta en az %70 ve en az 8 cevap olan seviyeler zinciri. 402 sayılmaz. */
export function levelProgress(atts: readonly Attempt[]): LevelProgress {
  const ls = levelStats(atts);
  let reached: Level | null = null;
  for (const l of LEVELS) {
    if (l === 402) break;
    const x = ls[l];
    if (x.rn >= PASS_MIN && x.racc! >= PASS_ACC) reached = l; else return { reached, next: l, acc: x.racc, n: x.rn };
  }
  return { reached, next: null, acc: null, n: 0 };
}

export interface WeakTag { tag: string; n: number; acc: number }

/** En zayıf k etiket (son 20 cevaba göre; en az minN cevap, %100 olanlar hariç). */
export function weakTags(atts: readonly Attempt[], k = 3, minN = 2): WeakTag[] {
  const m: Record<string, boolean[]> = {};
  for (const a of atts) for (const t of a.tags || []) (m[t] ??= []).push(a.correct);
  return Object.entries(m).map(([tag, arr]) => { const r = arr.slice(-20); return { tag, n: r.length, acc: r.filter(Boolean).length / r.length }; })
    .filter(x => x.n >= minN && x.acc < 1).sort((a, b) => a.acc - b.acc || b.n - a.n).slice(0, k);
}

/** Üst üste çalışılan gün sayısı; bugün henüz çözülmediyse dünden geriye sayar. */
export function streakDays(now = Date.now()): { n: number; today: boolean } {
  const days = new Set(Object.values(Store.attempts).map(a => dayKey(a.ts)));
  let n = 0, t = now;
  if (!days.has(dayKey(t))) t -= DAY;
  while (days.has(dayKey(t))) { n++; t -= DAY; }
  return { n, today: days.has(dayKey(now)) };
}

export interface JokerState extends Joker { have: number; unlocked: boolean }

export function jokerProgress(): JokerState[] {
  const p: Record<JokerId, number> = { bigo: 0, kernel: 0, architect: 0, fast: 0 };
  for (const a of allAttempts()) {
    if (!a.correct) continue;
    for (const j of JOKERS) if (j.secs?.includes(a.section)) p[j.id]++;
    const l = levelOf(a);
    if (l && l >= 401 && a.timeMs && a.timeMs <= LV[l].par * 1000) p.fast++;
  }
  return JOKERS.map(j => ({ ...j, have: p[j.id], unlocked: p[j.id] >= j.need }));
}

/** Gün gün genel puan (son 12 gün). */
export function predictedHistory(): { label: string; score: number }[] {
  const atts = allAttempts();
  const pts: { label: string; score: number }[] = [];
  const days = [...new Set(atts.map(a => dayKey(a.ts)))].sort();
  for (const d of days) {
    const end = new Date(d + "T23:59:59").getTime();
    const p = predicted(atts.filter(a => a.ts <= end));
    if (p.score != null) pts.push({ label: d.slice(8) + "." + d.slice(5, 7), score: p.score });
  }
  return pts.slice(-12);
}
