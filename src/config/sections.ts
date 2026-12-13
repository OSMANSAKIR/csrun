// Dallar (kodda "section"), seviyeler, şık harfleri ve güven seçenekleri.
// Dal adları ve etiketler data/taxonomy.json'dan gelir; kimlik listesi tip güvenliği için burada da yazılı (tests/data.test.ts eşitliği denetler).
import TAX from "../../data/taxonomy.json";

export const SECTIONS = ["math", "ds", "algo", "pl", "arch", "os", "conc", "net", "db", "se", "dist", "sec", "ml"] as const;
export type Section = (typeof SECTIONS)[number];

export interface SectionInfo { tr: string; short: string }
export const SEC = Object.fromEntries(TAX.branches.map(b => [b.id, { tr: b.tr, short: b.short }])) as Record<Section, SectionInfo>;

export const isSection = (x: unknown): x is Section => typeof x === "string" && (SECTIONS as readonly string[]).includes(x);

// Seviye = sorunun derinliği (ders yılı değil). Koşu bu sırayla ilerler.
export const LEVELS = [101, 201, 301, 401, 402] as const;
export type Level = (typeof LEVELS)[number];

export interface LevelInfo {
  tr: string;      // "Temel", "Uygulama"...
  desc: string;
  par: number;     // soru başına hedef süre (sn)
  chips: number;   // koşuda doğru cevabın taban puanı
}
const LV_EXTRA: Record<Level, Pick<LevelInfo, "par" | "chips">> = {
  101: { par: 40, chips: 10 }, 201: { par: 60, chips: 15 }, 301: { par: 75, chips: 20 }, 401: { par: 90, chips: 25 }, 402: { par: 100, chips: 30 }
};
export const LV = Object.fromEntries(LEVELS.map(l => [l, { ...TAX.levels[l], ...LV_EXTRA[l] }])) as Record<Level, LevelInfo>;

export const isLevel = (x: unknown): x is Level => (LEVELS as readonly unknown[]).includes(x);
/** Uzun okumalı seviyeler: müzik otomatik kısılır. */
export const DUCK_LEVELS: ReadonlySet<Level> = new Set<Level>([401, 402]);

export const LETTERS = ["A", "B", "C", "D", "E"] as const;
export type Letter = (typeof LETTERS)[number];
export const isLetter = (x: unknown): x is Letter => typeof x === "string" && (LETTERS as readonly string[]).includes(x);

export const CONF = { sure: "Eminim", unsure: "Kararsızım", guess: "Tahmin" } as const;
export type Confidence = keyof typeof CONF;
