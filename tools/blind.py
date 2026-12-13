"""Bir soru dosyasını cevapsız ve açıklamasız yazdırır (kör çözüm için).

Kullanım: python3 -I tools/blind.py data/q/<parça>.json [soru-kimliği ...]   (kimlik verilirse yalnızca onlar)
"""
import json
import sys
from pathlib import Path

d = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
passages = {p["id"]: p for p in d.get("passages", [])}
only = set(sys.argv[2:])
shown = set()
for q in d.get("questions", []):
    if only and q["id"] not in only:
        continue
    pid = q.get("passage")
    if pid and pid not in shown:
        shown.add(pid)
        p = passages.get(pid, {})
        print(f"\n=== SENARYO {pid}: {p.get('title', '')}\n{p.get('text', '')}")
    print(f"\n--- {q['id']}  (seviye {q.get('level')})\n{q.get('stem', '')}")
    if q.get("code"):
        print("```\n" + q["code"] + "\n```")
    for L in "ABCDE":
        print(f"{L}) {q.get('options', {}).get(L, '')}")
