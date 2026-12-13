import type { Level, Section } from "../src/config/sections";
import { PASSAGES, POOL } from "../src/core/pool";
import { bump, DEFAULT_SETTINGS, Store } from "../src/core/store";
import type { Attempt, Question } from "../src/types";

/** Her testten önce: boş havuz, boş kayıtlar, varsayılan ayarlar. */
export function reset(): void {
  POOL.clear(); PASSAGES.clear();
  Store.attempts = {}; Store.srs = {}; Store.runs = {}; Store.gen = {};
  Store.settings = { ...DEFAULT_SETTINGS };
  bump();
}

export function makeQ(id: string, section: Section, extra: Partial<Question> = {}): Question {
  const q: Question = { id, section, level: 101, stem: "Hangisi?", options: { A: "a", B: "b", C: "c", D: "d", E: "e" }, answer: "A", tags: [], origin: "file", ...extra };
  POOL.set(id, q);
  return q;
}

let n = 0;
/** Bir dal ve seviyeye `ok` doğru, `bad` yanlış cevap ekler (ts artan sırayla). */
export function answer(section: Section, ok: number, bad: number, level: Level = 101, ts = Date.now() - 86_400_000 * 2): void {
  for (let i = 0; i < ok + bad; i++) {
    const id = `${section}-${++n}`;
    makeQ(id, section, { level });
    const a: Attempt = { qid: id, section, level, tags: [], chosen: i < ok ? "A" : "B", correct: i < ok, confidence: "sure", timeMs: 30_000, mode: "practice", ts: ts + n };
    Store.attempts[id] = a;
  }
  bump();
}
