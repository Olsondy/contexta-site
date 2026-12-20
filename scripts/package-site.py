#!/usr/bin/env python3
"""Validate the built site (dist/) and package only its public files."""

import argparse
import hashlib
import io
import json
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


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def load_base(path):
    """Read the server's current manifest; files with the same hash are left out of the archive."""
    base = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(base, dict) or not all(isinstance(k, str) and isinstance(v, str) for k, v in base.items()):
        raise ValueError(f"{path} is not a path-to-SHA-256 manifest")
    return base


def package(dist, files, output, base=None):
    """Write manifest.json (every file and its hash) plus the files that differ from base."""
    dist = dist.resolve()
    names = {path: "site/" + path.relative_to(dist).as_posix() for path in files}
    manifest = {names[path]: sha256(path) for path in files}
    changed = [path for path in files if (base or {}).get(names[path]) != manifest[names[path]]]
    with tarfile.open(output, "w:gz") as archive:
        def add(name, stream, size):
            info = tarfile.TarInfo(name)
            info.size = size
            info.mode = 0o644
            archive.addfile(info, stream)

        body = json.dumps(manifest, separators=(",", ":"), sort_keys=True).encode()
        add("manifest.json", io.BytesIO(body), len(body))
        for path in changed:
            with path.open("rb") as stream:
                add(names[path], stream, path.stat().st_size)
    return changed


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, help="Optional .tar.gz output; omit to validate only")
    parser.add_argument("--base", type=Path, help="Server manifest; unchanged files are reused there instead of uploaded")
    args = parser.parse_args()
    dist = Path(__file__).resolve().parents[1] / "dist"
    files = validate(dist)
    if args.output:
        output = args.output.resolve()
        if dist in output.parents:
            raise ValueError("Archive must be outside dist/")
        changed = package(dist, files, output, load_base(args.base) if args.base else None)
        size = output.stat().st_size
        if size > UPLOAD_BUDGET:
            raise ValueError(f"Archive is {size / 2**20:.1f} MiB; the receiver accepts {UPLOAD_BUDGET // 2**20} MiB")
        print(f"Packaged {len(changed)} of {len(files)} public files ({size / 2**20:.1f} MiB): {output.name}")
    else:
        print(f"Validated {len(files)} public files.")


if __name__ == "__main__":
    main()
