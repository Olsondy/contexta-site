#!/usr/bin/env python3
"""Exercise archive validation and release activation without SSH or live files."""

import hashlib
import importlib.util
import io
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


if __name__ == "__main__":
    unittest.main()
