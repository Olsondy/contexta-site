#!/usr/bin/env python3
"""Validate the built site (dist/) and package only its public files."""

import argparse
from html.parser import HTMLParser
from pathlib import Path
import re
import tarfile
from urllib.parse import unquote, urlsplit

# Pages every release must carry; Nginx serves /, /learn/, and /studio/ from these.
REQUIRED = ("index.html", "learn/index.html", "studio/index.html")
# Mirrors activate-site.py: anything else in dist/ blocks the release.
ALLOWED_SUFFIXES = {".html", ".js", ".css", ".woff2", ".svg", ".png", ".jpg", ".webp", ".mp4", ".txt"}
# Keep the compressed upload under the receiver's budget (receive-site.py).
UPLOAD_BUDGET = 32 * 1024 * 1024


class References(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if name in {"src", "href", "poster"} and value:
                self.urls.append(value)


def resolve(dist, source, url):
    parsed = urlsplit(url.strip())
    if parsed.scheme or parsed.netloc or not parsed.path:
        return None
    path = unquote(parsed.path)
    base = dist if path.startswith("/") else source.parent
    target = (base / path.lstrip("/")).resolve()
    # Directory URLs (/, /learn/, /studio/) are served by their index.html.
    return target / "index.html" if path.endswith("/") else target


def validate(dist):
    dist = dist.resolve()
    for relative in REQUIRED:
        path = dist / relative
        if not path.is_file() or path.stat().st_size == 0:
            raise ValueError(f"Required file missing or empty: dist/{relative} (run pnpm build)")
        if "<!--app-->" in path.read_text(encoding="utf-8"):
            raise ValueError(f"dist/{relative} was not prerendered")
    files = []
    for path in sorted(dist.rglob("*")):
        relative = path.relative_to(dist)
        if path.is_symlink() or any(part.startswith(".") for part in relative.parts):
            raise ValueError(f"Unsupported file: dist/{relative}")
        if path.is_file():
            if path.suffix not in ALLOWED_SUFFIXES:
                raise ValueError(f"Unsupported file type: dist/{relative}")
            files.append(path)
    urls = []
    for path in files:
        text = path.read_text(encoding="utf-8") if path.suffix in {".html", ".css"} else ""
        if path.suffix == ".html":
            references = References()
            references.feed(text)
            urls.extend((path, url) for url in references.urls)
        elif path.suffix == ".css":
            urls.extend((path, url) for url in re.findall(r"url\(\s*['\"]?([^'\")]+)", text))
    for source, url in urls:
        # Fragment-only URLs include the noise filter id inside inline SVG data URIs.
        if url.startswith("data:") or unquote(url).startswith("#"):
            continue
        target = resolve(dist, source, url)
        if target is None:
            continue
        if dist not in target.parents:
            raise ValueError(f"Reference escapes the site in {source.relative_to(dist)}: {url}")
        if not target.is_file():
            raise ValueError(f"Missing reference in {source.relative_to(dist)}: {url}")
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, help="Optional .tar.gz output; omit to validate only")
    args = parser.parse_args()
    dist = Path(__file__).resolve().parents[1] / "dist"
    files = validate(dist)
    if args.output:
        output = args.output.resolve()
        if dist in output.parents:
            raise ValueError("Archive must be outside dist/")
        with tarfile.open(output, "w:gz") as archive:
            for path in files:
                info = archive.gettarinfo(str(path), "site/" + path.relative_to(dist).as_posix())
                info.uid = info.gid = 0
                info.uname = info.gname = ""
                info.mode = 0o644
                info.mtime = 0
                with path.open("rb") as stream:
                    archive.addfile(info, stream)
        size = output.stat().st_size
        if size > UPLOAD_BUDGET:
            raise ValueError(f"Archive is {size / 2**20:.1f} MiB; the receiver accepts {UPLOAD_BUDGET // 2**20} MiB")
        print(f"Packaged {len(files)} public files ({size / 2**20:.1f} MiB): {output.name}")
    else:
        print(f"Validated {len(files)} public files.")


if __name__ == "__main__":
    main()
