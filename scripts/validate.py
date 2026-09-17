"""Validate portfolio structure and local destinations without browser dependencies."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import re
import hashlib

ROOT = Path(__file__).resolve().parent.parent
PAGES = ['index.html', 'about/index.html', '404.html'] + [str(path.relative_to(ROOT)) for path in sorted(list((ROOT / 'articles').rglob('*.html')) + list((ROOT / 'projects').rglob('*.html')))]
class Page(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.ids, self.refs, self.labels, self.buttons, self.external = [], [], [], [], []
        self.h1 = 0
        self.feed(source)
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a: self.ids.append(a['id'])
        if tag == 'h1': self.h1 += 1
        if tag == 'label' and 'for' in a: self.labels.append(a['for'])
        if tag in ['button', 'a'] and 'data-project' in a: self.buttons.append(a['data-project'])
        if tag in ['a', 'link', 'script', 'img']:
            url = a.get('href', a.get('src', ''))
            if url: self.refs.append(url)
        if tag == 'a' and a.get('target') == '_blank': self.external.append(a)

pages = {name: Page((ROOT / name).read_text()) for name in PAGES}
checks = 0
for name, page in pages.items():
    assert page.h1 == 1, f'{name}: expected one H1'
    duplicates = [key for key, count in Counter(page.ids).items() if count > 1]
    assert not duplicates, f'{name}: duplicate IDs: {duplicates}'
    assert all(label in page.ids for label in page.labels), f'{name}: orphan label'
    for a in page.external: assert 'noopener' in a.get('rel', ''), f'{name}: external tab without noopener'
    for ref in page.refs:
        url = urlsplit(ref)
        if url.scheme or ref.startswith('//'): continue
        target = (ROOT / unquote(url.path).lstrip('/')) if url.path.startswith('/') else ((ROOT / name).parent / unquote(url.path) if url.path else ROOT / name)
        if target.is_dir(): target /= 'index.html'
        assert target.exists(), f'{name}: missing destination {ref}'
        if url.fragment and target.suffix == '.html':
            target_name = str(target.resolve().relative_to(ROOT))
            target_page = pages.get(target_name) or Page(target.read_text())
            assert url.fragment in target_page.ids, f'{name}: missing anchor {ref}'
        checks += 1

main = (ROOT / 'index.html').read_text()
js = (ROOT / 'assets/app.js').read_text()
reader_js = (ROOT / 'assets/notebook.js').read_text()
# Every statically named JS target must exist on a portfolio or writing page.
all_ids = {key for page in pages.values() for key in page.ids}
for selector in re.findall(r"\$\(['\"]#([\w-]+)['\"]", js + reader_js):
    assert selector in all_ids, f'Missing JS target #{selector}'
for key in pages['index.html'].buttons:
    assert key in __import__('json').loads((ROOT / 'content/projects.json').read_text()), f'Project {key} has no content'
assert len(pages['index.html'].buttons) == 5
# The redesign must not change the user's essay.
article = (ROOT / 'articles/documents/1.html').read_text()
body = re.search(r'<article[^>]*class="[^"]*article-body[^"]*"[^>]*>(.*?)<footer', article, re.S).group(1)
current_paragraphs = re.findall(r'<p>(.*?)</p>', body, re.S)
assert hashlib.sha256('\n'.join(current_paragraphs).encode()).hexdigest() == '24433d95f38ea634c97f0127a4a34049a0b57c0f356cbfa4bdf0d05c5909e193', 'Original essay content changed'
assert (ROOT / 'info/resume_syed_imam.pdf').read_bytes().startswith(b'%PDF-')
css = '\n'.join(path.read_text() for path in (ROOT / 'assets').glob('*.css'))
assert css.count('{') == css.count('}'), 'Unbalanced CSS braces'
assert css.count('(') == css.count(')'), 'Unbalanced CSS parentheses'
assert '@media(prefers-reduced-motion:reduce)' in css
assert (ROOT / 'CNAME').read_text().strip() == 'syedimam.work'
assert (ROOT / '.nojekyll').exists()
assert not (ROOT / '.openai/hosting.json').exists(), 'Unexpected hosted-site configuration'
print(f'Passed: {len(pages)} pages, {checks} local links/assets, unique IDs, labels, 5 project bindings, JS targets, essay preservation, résumé, and CSS structure.')
