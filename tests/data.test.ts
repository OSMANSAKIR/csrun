// Yayındaki soru dosyaları uygulamanın beklediği biçimde mi? (Python'daki tools/validate.py daha ayrıntılı denetler.)
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import TAX from "../data/taxonomy.json";
import { SECTIONS } from "../src/config/sections";
import { TAG_TR } from "../src/config/tags";
import { addBooklet, POOL, validQ } from "../src/core/pool";

interface Manifest { files: { file: string; title: string }[] }
const man = JSON.parse(readFileSync("data/manifest.json", "utf8")) as Manifest;
const files = man.files.map(f => f.file).filter(f => existsSync(f));   // soru üretimi sürerken eksik dosyalar atlanır
const read = (f: string) => JSON.parse(readFileSync(f, "utf8")) as { passages?: { id: string }[]; questions: { id: string; passage?: string | null; tags?: string[] }[] };

describe("taksonomi", () => {
  it("koddaki dal listesi data/taxonomy.json ile aynı", () => {
    expect(TAX.branches.map(b => b.id)).toEqual([...SECTIONS]);
  });
});

describe.skipIf(!files.length)("yayındaki veri", () => {
  it.each(files)("%s: her soru geçerli, etiketler tanımlı, senaryolar mevcut", f => {
    const d = read(f);
    const pids = new Set((d.passages || []).map(p => p.id));
    expect(d.questions.length).toBeGreaterThan(0);
    for (const q of d.questions) {
      expect(validQ(q), q.id).toBe(true);
      for (const t of q.tags || []) expect(TAG_TR[t], `${q.id}: ${t}`).toBeDefined();
      if (q.passage) expect(pids.has(q.passage), `${q.id}: ${q.passage}`).toBe(true);
    }
  });

  it("soru kimlikleri bütün dosyalarda benzersiz", () => {
    POOL.clear();
    let total = 0;
    for (const f of files) { const d = read(f); total += d.questions.length; addBooklet(d, { file: f }); }
    expect(POOL.size).toBe(total);
  });
});
