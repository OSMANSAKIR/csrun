import { beforeEach, describe, expect, it } from "vitest";
import { SECTIONS } from "../src/config/sections";
import { allAttempts } from "../src/core/attempts";
import { pickExamQuestions, sectionShares } from "../src/core/selection";
import { levelProgress, predicted, secStats, weakTags } from "../src/core/stats";
import { answer, makeQ, reset } from "./helpers";

beforeEach(reset);

describe("genel puan", () => {
  it("veri yoksa puan yok", () => {
    expect(predicted([]).score).toBeNull();
  });

  it("her dalda tam isabet → 100", () => {
    for (const s of SECTIONS) answer(s, 3, 0);
    expect(predicted(allAttempts())).toMatchObject({ score: 100, missing: 0 });
  });

  it("verisiz dallar bilinenlerin ortalamasıyla doldurulur", () => {
    for (const s of SECTIONS) makeQ("pool-" + s, s);   // her dal havuzda eşit ağırlıkta
    answer("algo", 1, 1);                              // %50
    expect(predicted(allAttempts())).toMatchObject({ score: 50, missing: SECTIONS.length - 1 });
  });

  it("dal başarısı son 20 cevaba göre", () => {
    answer("ds", 0, 10);
    answer("ds", 20, 0);
    const st = secStats(allAttempts()).ds;
    expect(st.acc).toBeCloseTo(20 / 30);
    expect(st.racc).toBe(1);
  });
});

describe("seviye ilerlemesi", () => {
  it("hiç cevap yoksa seviye yok, sıradaki 101", () => {
    expect(levelProgress([])).toMatchObject({ reached: null, next: 101 });
  });

  it("101 geçilince 201 sıradaki; 8 cevaptan azı sayılmaz", () => {
    answer("algo", 8, 0, 101);
    answer("algo", 5, 0, 201);
    expect(levelProgress(allAttempts())).toMatchObject({ reached: 101, next: 201, n: 5 });
  });

  it("%70'in altı geçmez; zincir kırılınca üst seviyeler sayılmaz", () => {
    answer("os", 5, 5, 101);
    answer("os", 10, 0, 201);
    expect(levelProgress(allAttempts())).toMatchObject({ reached: null, next: 101 });
  });

  it("401'e kadar hepsi geçilince sıradaki yok", () => {
    for (const l of [101, 201, 301, 401] as const) answer("db", 9, 1, l);
    expect(levelProgress(allAttempts())).toMatchObject({ reached: 401, next: null });
  });
});

describe("zayıf etiketler", () => {
  it("düşük isabetten yükseğe, %100 olanlar hariç", () => {
    const base = { section: "algo" as const, chosen: null, confidence: null, timeMs: 0, mode: "practice" as const, qid: "x" };
    const atts = [
      { ...base, tags: ["a"], correct: false, ts: 1 }, { ...base, tags: ["a"], correct: true, ts: 2 },
      { ...base, tags: ["b"], correct: false, ts: 3 }, { ...base, tags: ["b"], correct: false, ts: 4 },
      { ...base, tags: ["c"], correct: true, ts: 5 }, { ...base, tags: ["c"], correct: true, ts: 6 }
    ];
    expect(weakTags(atts).map(w => w.tag)).toEqual(["b", "a"]);
  });
});

describe("test seçimi", () => {
  it("paylar toplamı tutar ve her dala en az 1 soru düşer", () => {
    const sh = sectionShares(40, { algo: 65, ds: 55, math: 25, ml: 30, sec: 3 });
    expect(Object.values(sh).reduce((a, b) => a + b, 0)).toBe(40);
    expect(sh.sec).toBeGreaterThanOrEqual(1);
    expect(sh.algo).toBeGreaterThan(sh.math!);
  });

  it("seviye testi her daldan bir kolay ve bir zor soru alır, 101 → 401 sıralı", () => {
    for (const s of SECTIONS) { makeQ(s + "-k", s, { level: 101 }); makeQ(s + "-z", s, { level: 401 }); makeQ(s + "-s", s, { level: 402, passage: "p" }); }
    const { qids } = pickExamQuestions("placement");
    expect(qids).toHaveLength(SECTIONS.length * 2);
    expect(qids.slice(0, SECTIONS.length).every(id => id.endsWith("-k"))).toBe(true);
    expect(qids.some(id => id.endsWith("-s"))).toBe(false);
  });
});
