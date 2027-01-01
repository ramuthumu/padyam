#!/usr/bin/env python3
"""Sanity checks for assets/padyam-data.js and the static site files."""
from __future__ import annotations

import difflib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def main() -> int:
    text = (ROOT / "assets" / "padyam-data.js").read_text(encoding="utf-8")
    match = re.search(r"window\.PADYALU\s*=\s*(\[.*\]);\s*$", text, re.S)
    if not match:
        print("FAIL: could not parse window.PADYALU")
        return 1
    items = json.loads(match.group(1))
    errors: list[str] = []
    if len(items) < 100:
        errors.append(f"expected at least 100 padyalu, got {len(items)}")
    seen = set()
    for it in items:
        n = it.get("n")
        if not isinstance(n, int) or n <= 0:
            errors.append(f"invalid number: {n!r}")
        if n in seen:
            errors.append(f"duplicate padyam number {n}")
        seen.add(n)
        lines = it.get("lines") or []
        if not (3 <= len(lines) <= 6):
            errors.append(f"padyam {n}: unexpected line count {len(lines)}")
        for line in lines:
            if not line.strip():
                errors.append(f"padyam {n}: empty line")
        if not (it.get("meaning") or "").strip():
            errors.append(f"padyam {n}: missing meaning")
        if it.get("part") not in (1, 2):
            errors.append(f"padyam {n}: invalid part {it.get('part')!r}")
        if not str(it.get("source") or "").startswith("https://te.wikisource.org/wiki/"):
            errors.append(f"padyam {n}: missing or invalid source URL")
        blob = json.dumps(it, ensure_ascii=False)
        if any(marker in blob for marker in ("[[", "'''", "{{", "}}")):
            errors.append(f"padyam {n}: unparsed wiki markup")
        if "\u200c" in blob or "\u200d" in blob:
            errors.append(f"padyam {n}: stray zero-width joiner")
    normalized = []
    for it in items:
        text = re.sub(r"[^\w\u0c00-\u0c7f]", "", "".join(it.get("lines") or []))
        text = text.removesuffix("సుమతీ")
        for other_n, other in normalized:
            if difflib.SequenceMatcher(None, text, other).ratio() > 0.9:
                errors.append(f"padyam {it.get('n')}: near-duplicate of padyam {other_n}")
        normalized.append((it.get("n"), text))
    for rel in ("index.html", "about.html", "assets/style.css", "assets/app.js",
                "assets/fonts/notoseriftelugu.ttf", "assets/fonts/notosanstelugu.ttf",
                "assets/fonts/balootammudu2.ttf"):
        if not (ROOT / rel).is_file():
            errors.append(f"missing file {rel}")
    if errors:
        print("FAIL")
        for e in errors:
            print(" -", e)
        return 1
    print(f"OK: {len(items)} padyalu, structure and assets valid")
    return 0


if __name__ == "__main__":
    sys.exit(main())
