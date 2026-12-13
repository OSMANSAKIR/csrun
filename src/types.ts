// Uygulamanın veri modeli. Soru dosyalarının biçimi: tools/SCHEMA.md.
import type { ExamKind } from "./config/exams";
import type { JokerId } from "./config/jokers";
import type { Confidence, Letter, Level, Section } from "./config/sections";

/* ---------- Sorular ---------- */

export interface Explain {
  short?: string;                              // tek cümlelik özet
  why?: string;                                // neden doğru
  others?: Partial<Record<Letter, string>>;    // her yanlış şık neden elenir
  clues?: string[];                            // kök ya da kodda vurgulanacak ipucu ifadeler
  tip?: string;                                // akılda kalacak kural
}

export type Origin = "file" | "claude";

export interface Question {
  id: string;
  n?: number | null;                // dosyadaki sıra (senaryo sorularını sıralar)
  section: Section;                 // dal
  level: Level;
  passage?: string | null;          // 402: senaryo kimliği
  stem: string;
  code?: string | null;             // en fazla 8 satır pseudocode
  options: Record<Letter, string>;
  answer: Letter;
  tags?: string[];
  explain?: Explain;
  booklet?: string;                 // hangi dosyadan
  origin?: Origin;
  generatedFrom?: string;
}

export interface Passage {
  id: string;
  kind?: string;                    // "scenario"
  title?: string;
  text: string;
  booklet?: string;
}

export interface Booklet { id: string; title: string; count: number }

/* ---------- Kayıtlar (Store koleksiyonları) ---------- */

// Her kayıt, eşitleme için kimliğini ve son değişiklik zamanını taşır (Store.put doldurur).
export interface DocMeta { id?: string; u?: number }

export type PlayMode = "run" | "practice" | "review" | "inspect";
export type AttemptMode = PlayMode | "gen" | "exam";

export interface Attempt extends DocMeta {
  qid: string;
  booklet?: string;
  section: Section;
  level?: Level;
  tags: string[];
  chosen: Letter | null;
  correct: boolean;
  confidence: Confidence | null;
  timeMs: number;
  mode: AttemptMode;
  ts: number;
}

// Leitner kutuları: 0 = aynı oturumda tekrar, 1-3 = 1/3/6 gün sonra, 4 = öğrenildi.
export interface SrsQuestion extends DocMeta {
  kind: "q";
  qid: string;
  box: number;
  due: number | null;
  last: number;
  red: boolean;                     // "Eminim" deyip yanılınan: kırmızı deste
  reAfter?: number;                 // kutu 0: oturumdaki kaçıncı sorudan sonra
  sess?: string;
  wrong?: number;
}
export type SrsEntry = SrsQuestion;

export type RunEndReason = "complete" | "hearts" | "target" | "quit";
export interface RunRecord extends DocMeta {
  type: "run";
  ts: number;
  score: number;
  gates: number;
  passed: number;
  correct: number;
  total: number;
  reason: RunEndReason;
  start?: Level;
}
export interface ExamRecord extends DocMeta {
  type: "exam";
  kind: ExamKind;
  ts: number;
  total: number;
  correct: number;
  blank: number;
  score: number;
  by: Partial<Record<Section, [number, number]>>;   // dal → [doğru, toplam]
  usedMs: number;
}
export type HistoryRecord = RunRecord | ExamRecord;

// Claude'un ürettiği ve doğrulanan soru: diğer cihazlarda da görünsün diye saklanır.
export interface GenDoc extends DocMeta { q: Question; passage: Passage | null; src: string; ts: number }

/* ---------- Ayarlar ---------- */

export type Medal = "gold" | "silver";

export interface Settings extends DocMeta {
  music: boolean;
  sfx: boolean;
  volume: number;
  theme: "auto" | "dark" | "light";
  vibrate: boolean;
  seenStrategy: Partial<Record<Level, boolean>>;
  badges: Partial<Record<Level, Medal>>;
  jokersSeen: JokerId[];
  placementTs?: number;
  placementAsked?: boolean;
  aiModel?: string;
}
