#!/usr/bin/env bash
set -euo pipefail

archive="${1:?Usage: deploy-site.sh <archive.tar.gz> <commit-run-attempt>}"
release="${2:?Set a commit-run-attempt release identifier}"
: "${SITE_SSH_CONFIG:?Set the SSH configuration file}"
if [[ ! "$release" =~ ^[0-9a-f]{40}-[0-9]+-[0-9]+$ ]]; then
  printf 'Invalid release identifier.\n' >&2
  exit 1
fi

# Ask the server which files the live release already has, then upload only what changed.
base="$(mktemp)"
trap 'rm -f "$base"' EXIT
ssh -F "$SITE_SSH_CONFIG" site-deploy "contexta-site manifest" > "$base"
python3 "$(dirname "$0")/package-site.py" --output "$archive" --base "$base"

checksum="$(python3 - "$archive" <<'PY'
import hashlib, sys
from pathlib import Path
print(hashlib.sha256(Path(sys.argv[1]).read_bytes()).hexdigest())
PY
)"

ssh -F "$SITE_SSH_CONFIG" site-deploy \
  "contexta-site deploy $release $checksum" < "$archive"
