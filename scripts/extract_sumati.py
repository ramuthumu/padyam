#!/usr/bin/env python3
"""Extract Sumati Satakam padyalu (verse + Telugu meaning) from Telugu Wikisource.

Sources (both parts, with meanings):
  https://te.wikisource.org/wiki/సుమతీ_శతకము
  https://te.wikisource.org/wiki/సుమతీ_శతకము_-_రెండవభాగం
Community transcription CC BY-SA; Baddena's 13th-century work is public domain.

Usage:
  CONTACT=you@example.com python3 scripts/extract_sumati.py
  python3 scripts/extract_sumati.py --wikitext /tmp/sumati.json [/tmp/sumati2.json]

Writes assets/padyam-data.js with a deduplicated, validated list.
One polite API request per page is made when --wikitext is not supplied.
"""
from __future__ import annotations

import difflib
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "padyam-data.js"
API = "https://te.wikisource.org/w/api.php"

PAGES = [
    ("సుమతీ శతకము", r"\n==ఇవి కూడా చూడండి=="),
    ("సుమతీ శతకము - రెండవభాగం", r"\n==వనరులు=="),
]


def page_url(page: str) -> str:
    return "https://te.wikisource.org/wiki/" + urllib.parse.quote(page.replace(" ", "_"))


def clean(text: str) -> str:
    text = re.sub(r"\[\[([^\]|]+)\|([^\]]+)\]\]", r"\2", text)
    text = re.sub(r"\[\[([^\]]+)\]\]", r"\1", text)
    text = re.sub(r"'''?", "", text)
    text = re.sub(r"\{\{[^}]*\}\}", "", text)
    text = re.sub(r"<[^>]+>", "", text)
    text = re.sub(r"\[\d+\]\s*$", "", text)  # stray proofreading markers like [105]
    text = text.replace("\u200c", "").replace("\u200d", "")
    text = re.sub(r"[ \t]+", " ", text)
    return text.strip()


def parse_part(wikitext: str, page: str, stop_pattern: str, part: int) -> list[dict]:
    wikitext = re.split(stop_pattern, wikitext)[0]
    chunks = re.split(r"\n===\s*(\d+)\s*===\s*\n", wikitext)
    items: list[dict] = []
    for i in range(1, len(chunks) - 1, 2):
        number = int(chunks[i])
        body = chunks[i + 1]
        split = re.split(r"'''భావం:'''", body, maxsplit=1)
        verse_raw = split[0].strip()
        meaning = clean(split[1]) if len(split) > 1 else ""
        lines = [clean(l) for l in verse_raw.split("\n") if clean(l)]
        # Some entries put the meaning on the last verse line prefixed "భావం:".
        for idx, line in enumerate(lines):
            if line.startswith("భావం:"):
                if not meaning:
                    meaning = clean(" ".join(lines[idx:]).split(":", 1)[1])
                lines = lines[:idx]
                break
        meaning = re.sub(r"\n\s*\n+", "\n\n", meaning).strip()
        if not meaning or not (3 <= len(lines) <= 6):
            print(f"skipping {page} padyam {number}: missing meaning or malformed verse", file=sys.stderr)
            continue
        items.append({
            "n": number,
            "part": part,
            "source": page_url(page),
            "lines": lines,
            "meaning": meaning,
        })
    return items


def fetch_wikitext(page: str) -> str:
    contact = os.environ.get("CONTACT")
    if not contact:
        raise SystemExit("Set CONTACT=you@example.com for the polite Wikisource API request.")
    query = urllib.parse.urlencode(
        {"action": "parse", "page": page, "prop": "wikitext", "format": "json"}
    )
    req = urllib.request.Request(
        API + "?" + query,
        headers={"User-Agent": f"PadyamDaily/0.2 (personal project; contact {contact})"},
    )
    with urllib.request.urlopen(req, timeout=25) as resp:
        data = json.load(resp)
    return data["parse"]["wikitext"]["*"]


def normalized_verse(item: dict) -> str:
    """Compare verses ignoring spacing, punctuation and the trailing 'సుమతీ'."""
    text = "".join(item["lines"])
    text = re.sub(r"[^\w\u0c00-\u0c7f]", "", text)
    return text.removesuffix("సుమతీ")


def main() -> None:
    texts: list[str] = []
    if len(sys.argv) >= 4 and sys.argv[1] == "--wikitext":
        for path in sys.argv[2:]:
            payload = json.loads(Path(path).read_text(encoding="utf-8"))
            texts.append(payload["parse"]["wikitext"]["*"])
    elif len(sys.argv) == 3 and sys.argv[1] == "--wikitext":
        payload = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8"))
        texts.append(payload["parse"]["wikitext"]["*"])
    else:
        texts = [fetch_wikitext(page) for page, _ in PAGES]

    items: list[dict] = []
    seen: list[tuple[int, str]] = []  # (padyam number, normalised verse)
    for idx, text in enumerate(texts):
        page, stop_pattern = PAGES[idx] if idx < len(PAGES) else PAGES[-1]
        for item in parse_part(text, page, stop_pattern, idx + 1):
            key = normalized_verse(item)
            match = next(
                (num for num, other in seen
                 if key == other or difflib.SequenceMatcher(None, key, other).ratio() > 0.9),
                None,
            )
            if match is not None:
                print(f"skipping duplicate padyam {item['n']} (matches {match})", file=sys.stderr)
                continue
            seen.append((item["n"], key))
            items.append(item)

    items.sort(key=lambda it: it["n"])
    numbers = [it["n"] for it in items]
    assert len(numbers) == len(set(numbers)), "duplicate padyam numbers"
    assert all(it["meaning"] for it in items)
    assert all(3 <= len(it["lines"]) <= 6 for it in items)

    OUT.write_text(
        "// Generated by scripts/extract_sumati.py\n"
        "// Source: Telugu Wikisource (సుమతీ శతకము, 1 & 2 parts)\n"
        "window.PADYALU = " + json.dumps(items, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    print(f"wrote {len(items)} padyalu to {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
