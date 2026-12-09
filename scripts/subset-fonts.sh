#!/usr/bin/env bash
# 修改页面中文文案后运行：按 index.html、studio/index.html 与 src/ 中实际用到的字符，重新生成仓耳渔阳体子集。
# 需要 fonttools（pip install fonttools brotli）与 contexta-client 仓库中的完整字体。
set -euo pipefail
cd "$(dirname "$0")/.."
FULL="${CTXA_FONT_DIR:-../contexta-client/resources/fonts/full}"
CHARS="$(mktemp)"
python3 - "$CHARS" <<'PY'
import sys
from pathlib import Path
files = [Path('index.html'), Path('studio/index.html')]
files += sorted(p for p in Path('src').rglob('*') if p.suffix in {'.ts', '.tsx', '.css'})
text = ''.join(p.read_text(encoding='utf-8') for p in files)
chars = {c for c in text if ord(c) > 127} | set('０１２３４５６７８９，。！？：；、「」『』（）《》—…·｜')
open(sys.argv[1], 'w', encoding='utf-8').write(''.join(sorted(chars)))
PY
for pair in "W02-400:400" "W05-700:700"; do
  pyftsubset "$FULL/tsanger-yuyang-${pair%%:*}.woff2" --text-file="$CHARS" --unicodes="U+0020-007E" \
    --flavor=woff2 --layout-features='*' --output-file="src/fonts/tsanger-yuyang-${pair##*:}.subset.woff2"
done
rm -f "$CHARS"
echo "done"
