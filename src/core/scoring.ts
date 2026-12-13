/* Koşu puanı = Çip × Çarpan. Ekrandan bağımsız, saf hesaplar (testlerde doğrudan denenir). */
import { JOKERS, type JokerId } from "../config/jokers";
import { LV } from "../config/sections";
import type { Question } from "../types";

/** Her ardışık doğru çarpana +0,25 ekler, en fazla ×3. */
export const multOf = (combo: number): number => Math.min(3, 1 + 0.25 * combo);

/** Joker etkisiyle çip çarpanı (×1 ya da ×2). */
export function chipMul(q: Pick<Question, "section">, jokers: readonly JokerId[]): number {
  return JOKERS.some(j => jokers.includes(j.id) && j.secs?.includes(q.section)) ? 2 : 1;
}

/** Soru başına par süre (sn); Hızlı Düşünür jokeri 401/402'ye +30 sn verir. */
export function parOf(q: Pick<Question, "level">, jokers: readonly JokerId[]): number {
  return LV[q.level].par + (jokers.includes("fast") && q.level >= 401 ? 30 : 0);
}

export interface CorrectBonus {
  underPar: boolean;     // par süre altında cevap: +0,5
  elimHit: boolean;      // eleme kartıyla karartılan 2 şık da yanlıştı: +0,5
  sure: boolean;         // "Eminim" deyip doğru: ×1,5
}

export function scoreCorrect(chips: number, combo: number, b: CorrectBonus): { m: number; pts: number; bonus: string[] } {
  let m = multOf(combo);
  const bonus: string[] = [];
  if (b.underPar) { m += .5; bonus.push("par +0,5"); }
  if (b.elimHit) { m += .5; bonus.push("eleme +0,5"); }
  if (b.sure) { m *= 1.5; bonus.push("eminim ×1,5"); }
  return { m, pts: Math.round(chips * m), bonus };
}

/** Kapının hedefi: soruların hepsi ×1 çarpanla doğru olsa alınacak puanın %80'i. */
export const gateTarget = (qs: readonly Pick<Question, "level">[]): number => Math.round(qs.reduce((a, q) => a + LV[q.level].chips, 0) * 0.8);
