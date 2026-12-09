"""Compose concept prototypes: src/<concept>.html blocks into the shared shell."""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent
PAGES = {'lens': 'd-lens.html', 'nebula': 'e-nebula.html', 'cards': 'f-cards.html'}
shell = (ROOT / 'shell.html').read_text()

for name, out in PAGES.items():
    src = ROOT / f'{name}.html'
    if not src.exists():
        continue
    text = src.read_text()
    blocks = dict(re.findall(r'<!--@(\w+)-->\n(.*?)<!--@end-->', text, re.S))
    page = shell
    for key in ('STYLE', 'HERO', 'LOOP', 'SCRIPT'):
        page = page.replace('{{%s}}' % key, blocks.get(key.lower(), '').rstrip())
    assert '{{' not in page, out
    (ROOT.parent / out).write_text(page)
    print('built', out)

# Edition Loom (/studio/) directions share their own shell.
STUDIO = {'studio-split': 'studio-f-split.html', 'studio-tour': 'studio-h-tour.html', 'studio-story': 'studio-i-story.html'}
studio_shell = (ROOT / 'studio-shell.html').read_text()
for name, out in STUDIO.items():
    src = ROOT / f'{name}.html'
    if not src.exists():
        continue
    blocks = dict(re.findall(r'<!--@(\w+)-->\n(.*?)<!--@end-->', src.read_text(), re.S))
    page = studio_shell
    for key in ('STYLE', 'HERO', 'ACT', 'SCRIPT'):
        page = page.replace('{{%s}}' % key, blocks.get(key.lower(), '').rstrip())
    assert '{{' not in page, out
    (ROOT.parent / out).write_text(page)
    print('built', out)

