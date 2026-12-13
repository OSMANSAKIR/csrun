import { describe, expect, it } from "vitest";
import { chipMul, gateTarget, multOf, parOf, scoreCorrect } from "../src/core/scoring";

describe("çarpan", () => {
  it("her ardışık doğru +0,25, en fazla ×3", () => {
    expect(multOf(0)).toBe(1);
    expect(multOf(3)).toBe(1.75);
    expect(multOf(100)).toBe(3);
  });

  it("par, eleme ve 'Eminim' bonusları sırasıyla uygulanır", () => {
    // (1 + 0,5 + 0,5) × 1,5 = 3 → 20 çip × 3 = 60
    const r = scoreCorrect(20, 0, { underPar: true, elimHit: true, sure: true });
    expect(r.m).toBe(3);
    expect(r.pts).toBe(60);
    expect(r.bonus).toEqual(["par +0,5", "eleme +0,5", "eminim ×1,5"]);
  });

  it("bonus yoksa yalnızca combo çarpanı", () => {
    expect(scoreCorrect(10, 2, { underPar: false, elimHit: false, sure: false })).toEqual({ m: 1.5, pts: 15, bonus: [] });
  });
});

describe("jokerler", () => {
  it("Big-O Gözü algoritma ve veri yapısı sorularında çipi ikiye katlar", () => {
    expect(chipMul({ section: "algo" }, ["bigo"])).toBe(2);
    expect(chipMul({ section: "ds" }, ["bigo"])).toBe(2);
    expect(chipMul({ section: "net" }, ["bigo"])).toBe(1);
    expect(chipMul({ section: "algo" }, [])).toBe(1);
  });

  it("Hızlı Düşünür yalnızca 401 ve 402'ye 30 sn ekler", () => {
    expect(parOf({ level: 401 }, ["fast"])).toBe(120);
    expect(parOf({ level: 402 }, ["fast"])).toBe(130);
    expect(parOf({ level: 201 }, ["fast"])).toBe(60);
  });
});

describe("kapı hedefi", () => {
  it("×1 çarpanla tam puanın %80'i", () => {
    expect(gateTarget([{ level: 101 }, { level: 101 }, { level: 101 }, { level: 101 }, { level: 101 }])).toBe(40);
    expect(gateTarget([{ level: 402 }, { level: 402 }, { level: 402 }, { level: 402 }])).toBe(96);
  });
});
