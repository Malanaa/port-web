"""Validate canonical pages, identity metadata, and the public sitemap."""
import json
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
ORIGIN = 'https://syedimam.work'
class Document(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.meta, self.links, self.schemas = {}, [], []
        self.in_script = self.in_title = False
        self.current_script = self.title = ''
        self.json_script = False
        self.feed(source)
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'meta': self.meta[a.get('name', a.get('property', ''))] = a.get('content', '')
        if tag == 'link': self.links.append(a)
        if tag == 'title': self.in_title = True
        if tag == 'script':
            self.in_script = True
            self.json_script = a.get('type') == 'application/ld+json'
            self.current_script = ''
    def handle_endtag(self, tag):
        if tag == 'title': self.in_title = False
        if tag == 'script':
            if self.json_script: self.schemas.append(json.loads(self.current_script))
            self.in_script = self.json_script = False
    def handle_data(self, value):
        if self.in_script:
            self.current_script += value
        elif self.in_title: self.title += value

def require(condition, message):
    if not condition: raise AssertionError(message)

def local(url):
    path = ROOT / urlsplit(url).path.lstrip('/')
    if path.is_dir(): path /= 'index.html'
    return path

paths = ['index.html', 'about/index.html', 'privacy/privacy.html']
paths.extend(str(path.relative_to(ROOT)) for path in sorted((ROOT / 'projects').rglob('*.html')))
titles, descriptions, canonicals = set(), set(), set()
for path in paths:
    page = Document((ROOT / path).read_text())
    require(page.meta.get('author') == 'Syed Abdullah Imam', f'{path}: author metadata missing')
    require(page.title not in titles, f'{path}: duplicate title')
    titles.add(page.title)
    desc = page.meta.get('description', '')
    require(0 < len(desc) <= 200, f'{path}: missing or unreasonable description')
    require(desc not in descriptions, f'{path}: duplicate description')
    descriptions.add(desc)
    canonical = [link['href'] for link in page.links if link.get('rel') == 'canonical']
    require(len(canonical) == 1 and canonical[0].startswith(ORIGIN + '/'), f'{path}: canonical invalid')
    require(local(canonical[0]).resolve() == (ROOT / path).resolve(), f'{path}: canonical does not resolve to this page')
    require(canonical[0] not in canonicals, f'{path}: duplicate canonical')
    canonicals.add(canonical[0])
    require('noindex' not in page.meta.get('robots', ''), f'{path}: indexing blocked')
    require(page.meta.get('og:url') == canonical[0], f'{path}: Open Graph URL mismatch')
    require(page.meta.get('og:title') == page.title, f'{path}: Open Graph title mismatch')
    require(page.meta.get('og:description') == desc, f'{path}: Open Graph description mismatch')
    nodes = [node for graph in page.schemas for node in graph.get('@graph', [])]
    require(any(node.get('@type') == 'Person' and node.get('name') == 'Syed Abdullah Imam' for node in nodes), f'{path}: missing Person identity')
    if path.startswith('projects/'):
        require(any(node.get('@type') == 'CreativeWork' for node in nodes), f'{path}: missing work schema')
sitemap = ET.parse(ROOT / 'sitemap.xml')
ns = {'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
listed = {node.text for node in sitemap.findall('s:url/s:loc', ns)}
require(listed == canonicals, 'Sitemap and canonical page set differ')
not_found = Document((ROOT / '404.html').read_text())
require('noindex' in not_found.meta.get('robots',''), '404 page should not be indexed')
require((ROOT / 'CNAME').read_text().strip() == 'syedimam.work', 'Custom domain changed')
print(f'Passed: {len(paths)} canonical pages, identity metadata, project metadata, sitemap, and 404 indexing.')
