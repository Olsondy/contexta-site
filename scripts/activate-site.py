#!/usr/bin/env python3
"""Run on the Linux host to validate and atomically activate a static release."""

import argparse
import fcntl
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import tarfile
import tempfile


# The archive carries the built site under site/; Nginx serves current/site/.
ALLOWED_SUFFIXES = {".html", ".js", ".css", ".woff2", ".svg", ".png", ".jpg", ".webp", ".mp4", ".txt"}
REQUIRED = ("site/index.html", "site/studio/index.html")
# Optional archive member listing every file of the release with its SHA-256. Files the
# archive omits are reused from the current release after their hashes are verified, so
# unchanged media does not have to be uploaded again.
MANIFEST = "manifest.json"
MAX_FILES = 2000
MAX_BYTES = 100 * 1024 * 1024
SHA256 = re.compile(r"[0-9a-f]{64}")


def check_path(name):
    path = PurePosixPath(name)
    if (
        path.is_absolute()
        or ".." in path.parts
        or any(part.startswith(".") for part in path.parts)
        or len(path.parts) < 2
        or path.parts[0] != "site"
        or path.suffix not in ALLOWED_SUFFIXES
    ):
        raise ValueError(f"Unsupported archive member: {name}")
    return path


def file_sha256(path):
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        while chunk := stream.read(1024 * 1024):
            digest.update(chunk)
    return digest.hexdigest()


def parse_manifest(body):
    try:
        manifest = json.loads(body)
    except (UnicodeDecodeError, json.JSONDecodeError) as error:
        raise ValueError("Manifest is not valid JSON") from error
    if not isinstance(manifest, dict) or len(manifest) > MAX_FILES:
        raise ValueError("Manifest must map at most 2000 paths to SHA-256 digests")
    files = {}
    for name, digest in manifest.items():
        if not isinstance(digest, str) or not SHA256.fullmatch(digest):
            raise ValueError(f"Invalid manifest digest for {name}")
        files[check_path(name)] = digest
    return files


def current_manifest(root):
    """Map every public file of the active release to its SHA-256 (empty before the first release)."""
    current = root / "current"
    if not current.is_symlink():
        return {}
    release = current.resolve()
    if release.parent != (root / "releases").resolve():
        raise ValueError("current must point into releases/")
    site = release / "site"
    return {
        "site/" + path.relative_to(site).as_posix(): file_sha256(path)
        for path in sorted(site.rglob("*"))
        if path.is_file() and not path.is_symlink()
    }


def reuse_unchanged(staging, current, manifest, uploaded):
    """Fill files the archive omitted from the current release, verifying each hash."""
    release = current.resolve() if current.is_symlink() else None
    total = 0
    for path, digest in manifest.items():
        destination = staging / path
        if path in uploaded:
            if file_sha256(destination) != digest:
                raise ValueError(f"Uploaded file does not match the manifest: {path}")
            continue
        source = release / path if release else None
        if source is None or source.is_symlink() or not source.is_file() or file_sha256(source) != digest:
            raise ValueError(f"Unchanged file is missing from the current release: {path}; redeploy in full")
        total += source.stat().st_size
        if total > MAX_BYTES:
            raise ValueError("Static archive exceeds the site's size/file budget")
        destination.parent.mkdir(parents=True, exist_ok=True, mode=0o755)
        try:
            os.link(source, destination)
        except OSError:
            shutil.copyfile(source, destination)
        destination.chmod(0o644)
    extra = uploaded - manifest.keys()
    if extra:
        raise ValueError(f"Archive member is not listed in the manifest: {sorted(extra)[0]}")
    return total


def activate(root, archive_path, release, checksum):
    if not re.fullmatch(r"[0-9a-f]{40}-[0-9]+-[0-9]+", release):
        raise ValueError("Invalid commit/run/attempt release identifier")
    if not re.fullmatch(r"[0-9a-f]{64}", checksum):
        raise ValueError("Invalid SHA-256")
    if hashlib.sha256(archive_path.read_bytes()).hexdigest() != checksum:
        raise ValueError("Archive checksum mismatch")
    releases = root / "releases"
    releases.mkdir(parents=True, exist_ok=True, mode=0o755)
    with (root / ".deploy.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        current = root / "current"
        if current.exists() and not current.is_symlink():
            raise ValueError("current must be a symlink, not a real directory")
        target = releases / release
        if target.exists():
            raise ValueError("Release already exists; use a new workflow attempt")
        with tempfile.TemporaryDirectory(prefix=".upload-", dir=releases) as tmp:
            staging = Path(tmp)
            total = 0
            seen = set()
            manifest = None
            with tarfile.open(archive_path, "r:gz") as archive:
                for member in archive:
                    if member.name == MANIFEST and member.isfile() and manifest is None and member.size <= 1024 * 1024:
                        with archive.extractfile(member) as source:
                            manifest = parse_manifest(source.read())
                        continue
                    if not member.isfile():
                        raise ValueError(f"Unsupported archive member: {member.name}")
                    path = check_path(member.name)
                    if path in seen:
                        raise ValueError(f"Unsupported archive member: {member.name}")
                    seen.add(path)
                    total += member.size
                    if total > MAX_BYTES or len(seen) > MAX_FILES:
                        raise ValueError("Static archive exceeds the site's size/file budget")
                    destination = staging / path
                    destination.parent.mkdir(parents=True, exist_ok=True, mode=0o755)
                    with archive.extractfile(member) as source, destination.open("xb") as output:
                        shutil.copyfileobj(source, output)
                    destination.chmod(0o644)
            if manifest is not None:
                total += reuse_unchanged(staging, current, manifest, seen)
                if total > MAX_BYTES:
                    raise ValueError("Static archive exceeds the site's size/file budget")
            for required in REQUIRED:
                if not (staging / required).is_file() or (staging / required).stat().st_size == 0:
                    raise ValueError(f"Required file missing or empty: {required}")
            (staging / "release.txt").write_text(f"release={release}\nsha256={checksum}\n", encoding="ascii")
            staging.chmod(0o755)
            os.rename(staging, target)
        link = root / f".current-{release}"
        try:
            link.symlink_to(Path("releases") / release)
            os.replace(link, current)
        finally:
            link.unlink(missing_ok=True)
    archive_path.unlink()
    print(f"Activated static site release {release}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("release")
    parser.add_argument("checksum")
    parser.add_argument("--root", type=Path, default=Path("/srv/contexta/site"))
    args = parser.parse_args()
    os.umask(0o022)
    root = args.root.resolve()
    activate(root, root / "incoming" / f"{args.release}.tar.gz", args.release, args.checksum)


if __name__ == "__main__":
    main()
