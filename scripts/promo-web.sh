#!/usr/bin/env bash
# 把宣传片成片转成网页版：H.264 + AAC、faststart（边下边播），并各截一张封面。
# 用法：./scripts/promo-web.sh <竖版成片.mp4> <横版成片.mp4>
# 输出到 public/media/，文件名固定，页面无需改动：手机与竖屏用竖版，宽屏用横版。
set -euo pipefail
abs() { printf '%s/%s' "$(cd "$(dirname "$1")" && pwd)" "$(basename "$1")"; }
tall="$(abs "${1:?Usage: promo-web.sh <vertical.mp4> <landscape.mp4>}")"
wide="$(abs "${2:?Usage: promo-web.sh <vertical.mp4> <landscape.mp4>}")"
cd "$(dirname "$0")/.."
out=public/media
mkdir -p "$out"
encode() {
  ffmpeg -v error -y -i "$1" \
    -c:v libx264 -preset slow -crf "${CRF:-28}" -profile:v high -pix_fmt yuv420p -maxrate 2M -bufsize 4M \
    -c:a aac -b:a 112k -movflags +faststart "$out/contexta-film-$2.mp4"
  ffmpeg -v error -y -ss "${POSTER_AT:-1}" -i "$1" -frames:v 1 -vf "scale='min(1280,iw)':-2" -q:v 4 \
    "$out/contexta-film-$2.jpg"
}
encode "$tall" tall
encode "$wide" wide
ls -l "$out"
