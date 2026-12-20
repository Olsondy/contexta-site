#!/usr/bin/env python3
"""Exercise archive validation and release activation without SSH or live files."""

import hashlib
import importlib.util
import io
import json
import os
from pathlib import Path
import tarfile
import tempfile
import unittest


def load_script(name):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(name + ".py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


package = load_script("package-site")
activation = load_script("activate-site")
receiver = load_script("receive-site")


class DeploymentTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        (self.root / "incoming").mkdir()

    def archive(self, version, extra=None):
        release = "a" * 40 + f"-10-{version}"
        archive = self.root / "incoming" / f"{release}.tar.gz"
        entries = {
            "site/index.html": f"version {version}".encode(),
            "site/learn/index.html": b"learn",
            "site/studio/index.html": b"studio",
            "site/assets/contexta-abc123.js": b"'use strict'",
        }
        entries.update(extra or {})
        with tarfile.open(archive, "w:gz") as output:
            for name, body in entries.items():
                member = tarfile.TarInfo(name)
                member.size = len(body)
                output.addfile(member, io.BytesIO(body))
        checksum = hashlib.sha256(archive.read_bytes()).hexdigest()
        return archive, release, checksum

    def activate(self, args):
        activation.activate(self.root, *args)

    def test_successive_releases_keep_previous_files(self):
        first = self.archive(1)
        self.activate(first)
        self.assertFalse(first[0].exists())
        self.assertEqual((self.root / "current/site/index.html").read_text(), "version 1")
        self.assertEqual((self.root / "current/site/learn/index.html").read_text(), "learn")
        self.activate(self.archive(2))
        self.assertEqual((self.root / "current/site/index.html").read_text(), "version 2")
        self.assertEqual((self.root / "releases" / first[1] / "site/index.html").read_text(), "version 1")

    def test_checksum_failure_keeps_current(self):
        self.activate(self.archive(1))
        archive, release, _ = self.archive(2)
        with self.assertRaisesRegex(ValueError, "checksum mismatch"):
            self.activate((archive, release, "0" * 64))
        self.assertEqual((self.root / "current/site/index.html").read_text(), "version 1")

    def test_invalid_members_never_activate(self):
        for index, member in enumerate(["../escape", "promo/film.mp4", "product/index.html", "site/../escape", "site/assets/.env", "site/run.sh", "site"], 1):
            with self.subTest(member=member), self.assertRaises(ValueError):
                self.activate(self.archive(index, {member: b"invalid"}))
        self.assertFalse((self.root / "current").exists())

    def test_missing_required_file_never_activates(self):
        with self.assertRaisesRegex(ValueError, "missing or empty"):
            self.activate(self.archive(1, {"site/studio/index.html": b""}))
        self.assertFalse((self.root / "current").exists())

    def test_existing_real_directory_is_not_replaced(self):
        (self.root / "current").mkdir()
        with self.assertRaisesRegex(ValueError, "must be a symlink"):
            self.activate(self.archive(1))
        self.assertFalse((self.root / "current").is_symlink())

    def test_release_permissions_allow_nginx_reads(self):
        previous = os.umask(0o022)
        try:
            self.activate(self.archive(1))
        finally:
            os.umask(previous)
        for path in (self.root / "current/site").rglob("*"):
            self.assertEqual(path.stat().st_mode & 0o777, 0o755 if path.is_dir() else 0o644)

    def dist(self, files):
        dist = self.root / "dist"
        for name, body in files.items():
            (dist / name).parent.mkdir(parents=True, exist_ok=True)
            (dist / name).write_text(body)
        return dist

    def test_packager_accepts_built_site(self):
        dist = self.dist({
            "index.html": '<link href="/assets/a.css" rel="stylesheet"><a href="/learn/">l</a><a href="/studio/">s</a>',
            "learn/index.html": '<a href="/">c</a><video poster="/media/p.jpg"></video>',
            "studio/index.html": '<a href="/learn/">l</a><script src="/assets/b.js"></script>',
            "assets/a.css": '@font-face { src: url("/assets/f.woff2") }',
            "assets/b.js": "'use strict'",
            "assets/f.woff2": "font",
            "media/p.jpg": "jpg",
        })
        self.assertEqual(len(package.validate(dist)), 7)

    def test_packager_requires_learner_page(self):
        dist = self.dist({"index.html": "c", "studio/index.html": "s"})
        with self.assertRaisesRegex(ValueError, "Required file missing or empty: dist/learn/index.html"):
            package.validate(dist)

    def test_packager_rejects_missing_assets(self):
        dist = self.dist({"index.html": '<img src="/assets/missing.png">', "learn/index.html": "learn", "studio/index.html": "studio"})
        with self.assertRaisesRegex(ValueError, "Missing reference"):
            package.validate(dist)

    def test_packager_rejects_pages_that_were_not_prerendered(self):
        for page in package.REQUIRED:
            with self.subTest(page=page):
                dist = self.dist({name: '<div id="root"><!--app--></div>' if name == page else "content" for name in package.REQUIRED})
                with self.assertRaisesRegex(ValueError, f"dist/{page} was not prerendered"):
                    package.validate(dist)

    def test_packager_rejects_unexpected_files(self):
        for name in ("assets/.env", "assets/tool.sh"):
            with self.subTest(name=name):
                dist = self.dist({"index.html": "c", "learn/index.html": "l", "studio/index.html": "s", name: "x"})
                with self.assertRaises(ValueError):
                    package.validate(dist)
                (dist / name).unlink()

    def test_receiver_deploys_archive_without_running_client_code(self):
        archive, release, checksum = self.archive(1)
        body = archive.read_bytes()
        archive.unlink()
        receiver.receive(self.root, io.BytesIO(body), f"contexta-site deploy {release} {checksum}")
        self.assertEqual((self.root / "current/site/index.html").read_text(), "version 1")
        self.assertEqual(list((self.root / "incoming").iterdir()), [])

    def test_receiver_rejects_commands_before_reading_input(self):
        archive, release, checksum = self.archive(1)
        valid = f"contexta-site deploy {release} {checksum}"
        commands = [
            "", "id", "sudo -n id", "internal-sftp", "/usr/lib/openssh/sftp-server",
            f"python3 - '{release}' '{checksum}'",
            valid + "; id", valid + "\nid", valid + " --root /tmp",
        ]
        for command in commands:
            with self.subTest(command=command), self.assertRaisesRegex(ValueError, "Only static"):
                receiver.receive(self.root, None, command)
        self.assertFalse((self.root / "current").exists())
        self.assertEqual(list((self.root / "incoming").iterdir()), [archive])

    def test_receiver_bad_checksum_removes_upload_and_keeps_current(self):
        self.activate(self.archive(1))
        archive, release, checksum = self.archive(2)
        body = archive.read_bytes()
        archive.unlink()
        with self.assertRaisesRegex(ValueError, "checksum mismatch"):
            receiver.receive(self.root, io.BytesIO(body), f"contexta-site deploy {release} {'0' * 64}")
        self.assertEqual((self.root / "current/site/index.html").read_text(), "version 1")
        self.assertEqual(list((self.root / "incoming").iterdir()), [])

    def test_receiver_oversized_upload_removes_partial_file_and_keeps_current(self):
        self.activate(self.archive(1))
        previous_limit = receiver.MAX_ARCHIVE_BYTES
        self.addCleanup(setattr, receiver, "MAX_ARCHIVE_BYTES", previous_limit)
        receiver.MAX_ARCHIVE_BYTES = 10
        command = f"contexta-site deploy {'b' * 40}-10-1 {'0' * 64}"
        with self.assertRaisesRegex(ValueError, "upload budget"):
            receiver.receive(self.root, io.BytesIO(b"x" * 11), command)
        self.assertEqual((self.root / "current/site/index.html").read_text(), "version 1")
        self.assertEqual(list((self.root / "incoming").iterdir()), [])

    def test_receiver_rejects_symlink_archive_member(self):
        archive, release, checksum = self.archive(1)
        with tarfile.open(archive, "w:gz") as output:
            member = tarfile.TarInfo("site/assets/escape.js")
            member.type = tarfile.SYMTYPE
            member.linkname = "/home/deploy/.ssh/authorized_keys"
            output.addfile(member)
        body = archive.read_bytes()
        checksum = hashlib.sha256(body).hexdigest()
        archive.unlink()
        with self.assertRaisesRegex(ValueError, "Unsupported archive member"):
            receiver.receive(self.root, io.BytesIO(body), f"contexta-site deploy {release} {checksum}")
        self.assertFalse((self.root / "current").exists())
        self.assertEqual(list((self.root / "incoming").iterdir()), [])

    def incremental(self, version, files, manifest):
        release = "c" * 40 + f"-20-{version}"
        archive = self.root / "incoming" / f"{release}.tar.gz"
        entries = {"manifest.json": json.dumps(manifest).encode(), **files}
        with tarfile.open(archive, "w:gz") as output:
            for name, body in entries.items():
                member = tarfile.TarInfo(name)
                member.size = len(body)
                output.addfile(member, io.BytesIO(body))
        return archive, release, hashlib.sha256(archive.read_bytes()).hexdigest()

    def test_incremental_release_reuses_unchanged_files(self):
        self.activate(self.archive(1, {"site/media/film.mp4": b"film"}))
        before = receiver.load_activation().current_manifest(self.root)
        manifest = {**before, "site/index.html": sha("version 2")}
        self.activate(self.incremental(2, {"site/index.html": b"version 2"}, manifest))
        self.assertEqual((self.root / "current/site/index.html").read_text(), "version 2")
        self.assertEqual((self.root / "current/site/media/film.mp4").read_text(), "film")
        self.assertEqual(receiver.load_activation().current_manifest(self.root), manifest)

    def test_incremental_release_drops_files_missing_from_manifest(self):
        self.activate(self.archive(1, {"site/media/old.jpg": b"old"}))
        manifest = receiver.load_activation().current_manifest(self.root)
        del manifest["site/media/old.jpg"]
        self.activate(self.incremental(2, {}, manifest))
        self.assertFalse((self.root / "current/site/media/old.jpg").exists())

    def test_incremental_release_rejects_hash_mismatches(self):
        self.activate(self.archive(1))
        manifest = receiver.load_activation().current_manifest(self.root)
        cases = {
            "reused file differs": ({}, {**manifest, "site/learn/index.html": "0" * 64}),
            "reused file missing": ({}, {**manifest, "site/media/film.mp4": sha("film")}),
            "upload differs": ({"site/index.html": b"tampered"}, {**manifest, "site/index.html": sha("version 2")}),
            "upload unlisted": ({"site/extra.js": b"x"}, manifest),
            "bad manifest path": ({}, {**manifest, "site/run.sh": sha("x")}),
        }
        for index, (label, (files, listed)) in enumerate(cases.items(), 2):
            with self.subTest(label), self.assertRaises(ValueError):
                self.activate(self.incremental(index, files, listed))
        self.assertEqual((self.root / "current/site/index.html").read_text(), "version 1")

    def test_receiver_manifest_lists_current_release(self):
        out = io.StringIO()
        receiver.manifest(self.root, out)
        self.assertEqual(json.loads(out.getvalue()), {})
        self.activate(self.archive(1))
        out = io.StringIO()
        receiver.manifest(self.root, out)
        self.assertEqual(json.loads(out.getvalue())["site/index.html"], sha("version 1"))

    def test_packager_uploads_only_changed_files(self):
        dist = self.dist({"index.html": "new", "learn/index.html": "l", "studio/index.html": "s", "media/film.mp4": "film"})
        files = package.validate(dist)
        base = {"site/index.html": sha("old"), "site/learn/index.html": sha("l"), "site/studio/index.html": sha("s"), "site/media/film.mp4": sha("film")}
        output = self.root / "site.tar.gz"
        package.package(dist, files, output, base)
        with tarfile.open(output) as archive:
            self.assertEqual(archive.getnames(), ["manifest.json", "site/index.html"])
            manifest = json.loads(archive.extractfile("manifest.json").read())
        self.assertEqual(len(manifest), 4)


def sha(text):
    return hashlib.sha256(text.encode()).hexdigest()


if __name__ == "__main__":
    unittest.main()
