"""Join the project into one HTML file that works offline.

Usage: python build.py [output file]
"""

import base64
import re
import sys
from pathlib import Path

ROOT = Path(__file__).parent


def build() -> str:
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    css = (ROOT / "css/style.css").read_text(encoding="utf-8")
    font = base64.b64encode((ROOT / "fonts/figtree.woff2").read_bytes()).decode()
    css = re.sub(r"url\(['\"]?\.\./fonts/figtree\.woff2['\"]?\)", f"url(data:font/woff2;base64,{font})", css)
    html = re.sub(r'<link rel="stylesheet" href="css/style\.css"\s*/?>', lambda _: f"<style>\n{css}</style>", html)

    def inline(match: re.Match) -> str:
        return "<script>\n" + (ROOT / match.group(1)).read_text(encoding="utf-8") + "</script>"

    return re.sub(r'<script src="(js/[^"]+)"></script>', inline, html)


if __name__ == "__main__":
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist/aurora.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(build(), encoding="utf-8")
    print(f"Built {out}")
