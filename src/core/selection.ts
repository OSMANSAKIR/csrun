/* Soru seçimi: senaryolu sorular birlikte (birim) seçilir; önce hiç çözülmemişler, sonra yanlışlar, sonra doğrular. */
import { EXAM_SIZE, type ExamKind } from "../config/exams";
import { LEVELS, SECTIONS, type Level, type Section } from "../config/sections";
import { shuffle } from "../lib/random";
import type { Question } from "../types";
import { lastAttempt } from "./attempts";
import { POOL, Q } from "./pool";
import { gateTarget } from "./scoring";

export interface Unit { qids: string[]; p?: string; rank: number; section: Section }

/** 0: hiç çözülmedi, 1: son cevap yanlış, 2: son cevap doğru. */
export function rankOf(qid: string): number {
  const la = lastAttempt(qid);
  if (!la) return 0;
  return la.correct ? 2 : 1;
}

export function buildUnits(qs: readonly Question[]): Unit[] {
  const units: Unit[] = []; const byP = new Map<string, Unit>();
  for (const q of qs) {
    if (q.passage) {
      let u = byP.get(q.passage);
      if (!u) { u = { qids: [], p: q.passage, rank: 0, section: q.section }; byP.set(q.passage, u); units.push(u); }
      u.qids.push(q.id);
    } else units.push({ qids: [q.id], rank: 0, section: q.section });
  }
  for (const u of units) { u.qids.sort((a, b) => (Q(a).n || 0) - (Q(b).n || 0)); u.rank = Math.min(...u.qids.map(rankOf)); }
  return [0, 1, 2].flatMap(r => shuffle(units.filter(u => u.rank === r)));
}

/** Birimlerden en az n soru (birim bölünmez); en fazla maxUnits birim. */
export function takeUnits(units: readonly Unit[], n: number, maxUnits = 99): string[] {
  const out: string[] = []; let used = 0;
  for (const u of units) { if (out.length >= n || used >= maxUnits) break; out.push(...u.qids); used++; }
  return out;
}

/** n tek soruluk birim; mümkünse her biri farklı daldan (öncelik sırası korunur). */
function spread(units: readonly Unit[], n: number): string[] {
  const out: Unit[] = []; const used = new Set<Section>();
  for (const u of units) if (out.length < n && !used.has(u.section)) { out.push(u); used.add(u.section); }
  for (const u of units) if (out.length < n && !out.includes(u)) out.push(u);
  return out.flatMap(u => u.qids);
}

const fromFiles = (q: Question): boolean => q.origin !== "claude";

export interface Gate { level: Level; qids: string[]; i: number; target: number; score: number; correct: number; total: number }

/** Koşu kapısı: 402'de bir senaryo (4 soru), diğerlerinde farklı dallardan 5 soru. Claude üretimleri girmez. */
export function buildGate(level: Level): Gate {
  const units = buildUnits([...POOL.values()].filter(q => q.level === level && fromFiles(q)));
  const qids = level === 402 ? takeUnits(units, 1, 1) : spread(units, 5);
  return { level, qids, i: 0, target: gateTarget(qids.map(Q)), score: 0, correct: 0, total: 0 };
}

// Payları dalın havuzdaki soru sayısıyla orantılı dağıtır (en büyük kalan yöntemi); her dala en az 1 soru.
export function sectionShares(total: number, counts: Partial<Record<Section, number>>): Partial<Record<Section, number>> {
  const secs = SECTIONS.filter(s => counts[s]); const sum = secs.reduce((a, s) => a + counts[s]!, 0);
  const out: Partial<Record<Section, number>> = {}; let used = 0;
  for (const s of secs) { const n = Math.max(1, Math.floor(counts[s]! * total / sum)); out[s] = n; used += n; }
  const rest = secs.map(s => [s, counts[s]! * total / sum % 1] as const).sort((a, b) => b[1] - a[1]);
  for (let i = 0; used < total && rest.length; i++) { const s = rest[i % rest.length]![0]; out[s]! += 1; used++; }
  return out;
}

/** Test soruları. Seviye testi: her daldan bir kolay (101/201) ve bir zor (301/401). Genel test: dal ağırlığına göre 40 soru. İkisi de 101 → 401 sıralı. */
export function pickExamQuestions(kind: ExamKind): { qids: string[]; want: number } {
  const pool = [...POOL.values()].filter(q => fromFiles(q) && q.level !== 402);
  const qids: string[] = [];
  if (kind === "placement") {
    for (const s of SECTIONS) for (const lv of [[101, 201], [301, 401]]) {
      const u = buildUnits(pool.filter(q => q.section === s && lv.includes(q.level)))[0];
      if (u) qids.push(u.qids[0]!);
    }
  } else {
    const counts: Partial<Record<Section, number>> = {};
    for (const q of pool) counts[q.section] = (counts[q.section] || 0) + 1;
    const share = sectionShares(EXAM_SIZE.general, counts);
    for (const s of SECTIONS) qids.push(...takeUnits(buildUnits(pool.filter(q => q.section === s)), share[s] || 0));
  }
  const order = (id: string) => LEVELS.indexOf(Q(id).level) * 100 + SECTIONS.indexOf(Q(id).section);
  return { qids: qids.sort((a, b) => order(a) - order(b)), want: EXAM_SIZE[kind] };
}
