#!/usr/bin/env python3
"""Sync #gameVersion badge and all local JS/CSS ?v= query strings in index.html."""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX = ROOT / "index.html"

def normalize_version(raw: str):
    v = raw.strip()
    if v.lower().startswith("m3."):
        return v.lower(), v.upper()
    if v.replace(".", "").isdigit():
        return f"m3.{v}", f"M3.{v}"
    return v, v

def main():
    args = [a for a in sys.argv[1:] if a != "--check"]
    check_only = "--check" in sys.argv[1:]
    if len(args) != 1:
        print("Usage: bump-m3-version.py <version> [--check]", file=sys.stderr)
        return 2
    slug, label = normalize_version(args[0])
    html = INDEX.read_text(encoding="utf-8")

    updated = re.sub(
        r'(<span id="gameVersion"[^>]*>)[^<]+(</span>)',
        rf'\1{label} 预览\2',
        html,
        count=1,
    )
    # Only rewrite local href/src ending in .js or .css with existing ?v= query (skip external http(s) URLs)
    pattern = re.compile(r'((?:href|src)="(?!https?://)[^"]+\.(?:js|css)\?v=)[^"]+(")')
    updated, count = pattern.subn(rf'\1{slug}\2', updated)

    if check_only:
        if updated != html:
            print(f"OUT OF SYNC with {slug} ({count} local assets checked)", file=sys.stderr)
            return 1
        print(f"OK: all {count} local assets and badge match {slug}")
        return 0

    INDEX.write_text(updated, encoding="utf-8")
    print(f"Updated index.html badge to '{label} 预览' and {count} local JS/CSS ?v= tags to '{slug}'")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
