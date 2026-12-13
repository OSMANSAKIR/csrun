"""Soru JSON'larını SCHEMA.md'ye göre denetler.

Kullanım: python3 -I tools/validate.py [dosya.json ...]   (dosya verilmezse data/manifest.json'daki hepsi)
Hata varsa çıkış kodu 1. Uyarılar (uzun doğru şık, harf dengesi...) yazdırılır ama derlemeyi durdurmaz.
"""
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TAX = json.loads((ROOT / "data/taxonomy.json").read_text(encoding="utf-8"))
BRANCH_TAGS = {b["id"]: set(b["tags"]) for b in TAX["branches"]}
LEVELS = {int(k) for k in TAX["levels"]}
LETTERS = list("ABCDE")
BANNED_OPTS = re.compile(r"^(hepsi|hiçbiri|yukarıdakilerin hepsi|yukarıdakilerin hiçbiri)\b|\b[A-E] ve [A-E]\b", re.I)


def check(path):
    d = json.loads(Path(path).read_text(encoding="utf-8"))
    errs, warns = [], []
    fid = d.get("id") or Path(path).stem
    qs = d.get("questions", [])
    passages = {p["id"]: p for p in d.get("passages", [])}
    ids = Counter(q.get("id") for q in qs)
    errs += [f"{i} kimliği {c} kez var" for i, c in ids.items() if c > 1]
    stems = Counter(re.sub(r"\W+", " ", str(q.get("stem", "")).lower()).strip() for q in qs)
    warns += [f"aynı kök {c} kez: {s[:60]}…" for s, c in stems.items() if c > 1 and s]
    longest = 0
    for q in qs:
        t = q.get("id", "?")
        if not str(t).startswith(fid + "-"):
            errs.append(f"{t} kimliği '{fid}-' ile başlamıyor")
        if q.get("section") not in BRANCH_TAGS:
            errs.append(f"{t} bilinmeyen dal {q.get('section')}")
            continue
        if q.get("level") not in LEVELS:
            errs.append(f"{t} geçersiz seviye {q.get('level')}")
        if not str(q.get("stem", "")).strip():
            errs.append(f"{t} soru kökü boş")
        code = q.get("code")
        if code is not None and (not str(code).strip() or len(str(code).splitlines()) > 8):
            errs.append(f"{t} code boş ya da 8 satırdan uzun")
        opts = q.get("options") or {}
        if sorted(opts) != LETTERS or not all(str(v).strip() for v in opts.values()):
            errs.append(f"{t} şıklar eksik")
        elif len({str(v).strip().lower() for v in opts.values()}) < 5:
            errs.append(f"{t} aynı şık iki kez var")
        if any(BANNED_OPTS.search(str(v)) for v in opts.values()):
            warns.append(f"{t} 'hepsi/hiçbiri/A ve B' türü şık")
        ans = q.get("answer")
        if ans not in LETTERS:
            errs.append(f"{t} cevap yok")
        elif opts and len(opts) == 5 and max(LETTERS, key=lambda L: len(str(opts[L]))) == ans:
            longest += 1
        lvl = q.get("level")
        if (lvl == 402) != bool(q.get("passage")):
            errs.append(f"{t} 402 soruları senaryoya bağlı olmalı, diğerleri bağlı olmamalı")
        if q.get("passage") and q["passage"] not in passages:
            errs.append(f"{t} senaryo {q['passage']} bulunamadı")
        ex = q.get("explain") or {}
        for k in ("short", "why", "tip"):
            if not str(ex.get(k, "")).strip():
                errs.append(f"{t} açıklamada '{k}' eksik")
        if set(ex.get("others") or {}) != set(LETTERS) - {ans}:
            errs.append(f"{t} yanlış şık açıklamaları dört harfi kapsamıyor")
        hay = (str(q.get("stem", "")) + "\n" + str(code or "")).lower()
        for c in ex.get("clues") or []:
            if str(c).lower() not in hay:
                warns.append(f"{t} ipucu kökte yok: {c!r}")
        tags = q.get("tags") or []
        if not tags or not set(tags) <= BRANCH_TAGS[q["section"]]:
            errs.append(f"{t} etiket sorunu {tags} (dal {q['section']})")
        if re.search(r"mülakat", json.dumps(q, ensure_ascii=False), re.I):
            errs.append(f"{t} 'mülakat' kelimesi geçiyor")
    for pid in passages:
        n = sum(q.get("passage") == pid for q in qs)
        if n < 3:
            errs.append(f"senaryo {pid}: {n} soru (en az 3)")
        secs = {q.get("section") for q in qs if q.get("passage") == pid}
        if n and len(secs) < 3:
            warns.append(f"senaryo {pid}: yalnızca {len(secs)} dal")
    if qs and longest / len(qs) > 0.35:
        warns.append(f"doğru şık sorularının %{100 * longest // len(qs)}'inde en uzun şık")
    return d, errs, warns


def summary(books):
    qs = [q for d in books for q in d.get("questions", [])]
    if not qs:
        return
    c = Counter(q.get("answer") for q in qs)
    print("\nCevap harfi: " + " ".join(f"{L} %{100 * c[L] / len(qs):.0f}" for L in LETTERS))
    lv = Counter(q.get("level") for q in qs)
    print("Seviye: " + " ".join(f"{k}:{lv[k]}" for k in sorted(lv)))
    br = Counter(q.get("section") for q in qs)
    print("Dal: " + " ".join(f"{k}:{br[k]}" for k in BRANCH_TAGS if br[k]) + f"  · toplam {len(qs)}")


def main():
    if sys.argv[1:]:
        paths = sys.argv[1:]
    else:
        man = json.loads((ROOT / "data/manifest.json").read_text(encoding="utf-8"))
        paths = [str(ROOT / e["file"]) for e in man.get("files", [])]
    books, bad = [], False
    for p in paths:
        d, errs, warns = check(p)
        books.append(d)
        print(f"\n## {Path(p).name}: {len(d.get('questions', []))} soru · {len(errs)} hata · {len(warns)} uyarı")
        for e in errs:
            print("  HATA ", e)
        for w in warns:
            print("  uyarı", w)
        bad |= bool(errs)
    summary(books)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
