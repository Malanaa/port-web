"""Validate portfolio structure and local destinations without browser dependencies."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import json

ROOT = Path(__file__).resolve().parent.parent
PAGES = ['index.html', 'about/index.html', 'privacy/privacy.html', '404.html']
PAGES += [str(path.relative_to(ROOT)) for path in sorted((ROOT / 'projects').rglob('*.html'))]

class Page(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.ids, self.refs, self.labels, self.external = [], [], [], []
        self.h1 = 0
        self.feed(source)
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a: self.ids.append(a['id'])
        if tag == 'h1': self.h1 += 1
        if tag == 'label' and 'for' in a: self.labels.append(a['for'])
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

papers = json.loads((ROOT / 'content/research.json').read_text())
home_links = pages['index.html'].refs
paper_links = [p['url'] for p in papers]
assert len(set(paper_links)) == len(papers), 'Duplicate research link'
assert all(home_links.count(link) == 1 for link in paper_links), 'Missing or repeated paper'
scholar = 'https://scholar.google.com/citations?user=g1M2hWkAAAAJ&hl=en'
assert papers and all(home_links.index(link) < home_links.index(scholar) for link in paper_links)
assert 'https://paintbysyed.com/' in home_links
for key in json.loads((ROOT / 'content/projects.json').read_text()):
    assert f'../projects/{key}/' in pages['about/index.html'].refs
assert not (ROOT / 'articles').exists() and not (ROOT / 'feed.xml').exists(), 'Retired archive is public'
assert (ROOT / 'info/resume_syed_imam.pdf').read_bytes().startswith(b'%PDF-')
assert (ROOT / 'CNAME').read_text().strip() == 'syedimam.work'
assert (ROOT / '.nojekyll').exists()
print(f'Passed: {len(pages)} pages, {checks} local destinations, {len(papers)} research links, painting site, Scholar profile, and résumé.')
