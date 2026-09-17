"""Verify the static publication graph, punctuation, image free presentation, and crawl metadata."""
import json
import re
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, urljoin
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
ORIGIN = 'https://syedimam.work'
ESSAYS = json.loads((ROOT / 'content/essays.json').read_text())
PROJECTS = json.loads((ROOT / 'content/projects.json').read_text())
class Document(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.meta, self.links, self.images, self.schemas, self.visible = {}, [], [], [], []
        self.in_script = self.in_title = self.skip = False
        self.current_script = self.title = ''
        self.json_script = False
        self.feed(source)
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'meta': self.meta[a.get('name', a.get('property', ''))] = a.get('content', '')
        if tag == 'link': self.links.append(a)
        if tag == 'img': self.images.append(a)
        if tag == 'title': self.in_title = True
        if tag == 'script':
            self.in_script = True
            self.json_script = a.get('type') == 'application/ld+json'
            self.current_script = ''
        if tag == 'style': self.skip = True
    def handle_endtag(self, tag):
        if tag == 'title': self.in_title = False
        if tag == 'style': self.skip = False
        if tag == 'script':
            if self.json_script: self.schemas.append(json.loads(self.current_script))
            self.in_script = self.json_script = False
    def handle_data(self, value):
        if self.in_script:
            self.current_script += value
        elif self.in_title: self.title += value
        elif not self.skip: self.visible.append(value)

def require(condition, message):
    if not condition: raise AssertionError(message)

def local(url):
    path = ROOT / urlsplit(url).path.lstrip('/')
    if path.is_dir(): path /= 'index.html'
    return path

paths = ['index.html', 'about/index.html'] + [str(path.relative_to(ROOT)) for path in sorted(list((ROOT / 'articles').rglob('*.html')) + list((ROOT / 'projects').rglob('*.html')))]
titles, descriptions, canonicals = set(), set(), set()
for path in paths:
    page = Document((ROOT / path).read_text())
    require('Syed Abdullah Imam' not in page.title, f'{path}: repeated full name in title')
    require(page.meta.get('author') == 'Syed Abdullah Imam', f'{path}: author metadata missing')
    require(page.title not in titles, f'{path}: duplicate title')
    titles.add(page.title)
    desc = page.meta.get('description', '')
    require(70 <= len(desc) <= 200, f'{path}: missing or unreasonable description')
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
    require(page.meta.get('twitter:description') == desc, f'{path}: X description mismatch')
    nodes = [node for graph in page.schemas for node in graph.get('@graph', [])]
    require(any(node.get('@type') == 'Person' and node.get('name') == 'Syed Abdullah Imam' for node in nodes), f'{path}: missing Person identity')
    require(any(node.get('@type') == 'WebSite' for node in nodes), f'{path}: missing site entity')
    text = ' '.join(page.visible)
    require(not re.search(r'[;\u2010\u2011\u2013\u2014]|(?<=\w)-(?=\w)', text), f'{path}: forbidden prose punctuation')
    require(not page.images, f'{path}: image remains on the page')
    require(not re.search(r'AI[ \u2010\u2011-]?assist', text, re.I), f'{path}: unwanted editorial label')
    if any(essay['path'] == path for essay in ESSAYS):
        require(any(node.get('@type') == 'BlogPosting' for node in nodes), f'{path}: no article schema')
        require(any(node.get('@type') == 'BreadcrumbList' for node in nodes), f'{path}: no breadcrumb schema')
        posting = next(node for node in nodes if node.get('@type') == 'BlogPosting')
        essay = next(essay for essay in ESSAYS if essay['path'] == path)
        require(posting['datePublished'] == essay['date'], f'{path}: wrong publication date')
        require(posting['wordCount'] > 350, f'{path}: incomplete essay')
        require(posting['headline'] == essay['title'], f'{path}: headline mismatch')
        require(posting['genre'] == 'Opinion', f'{path}: missing opinion context')
        require(posting['author']['name'] == 'Syed Abdullah Imam', f'{path}: missing authorship')
        require('image' not in posting, f'{path}: stale image schema')
    if path.startswith('projects/'):
        require(any(node.get('@type') == 'CreativeWork' for node in nodes), f'{path}: missing work schema')
for essay in ESSAYS:
    for section in essay.get('sections', []):
        for paragraph in section['paragraphs']:
            require(not re.search(r'[-;\u2010\u2011\u2013\u2014]', paragraph), f'{essay["slug"]}: forbidden punctuation')
    require(len(essay['related']) == 2, f'{essay["slug"]}: missing related essays')
    require(all(any(other['slug'] == slug for other in ESSAYS) for slug in essay['related']), 'Broken related essay reference')
    for source in essay.get('sources', []):
        require(source['url'].startswith('https://') and source['label'], f'{essay["slug"]}: invalid source link')
require(len({essay['slug'] for essay in ESSAYS}) == len(ESSAYS), 'Duplicate essay slug')
require(not (ROOT / 'assets/photos').exists(), 'Unused blog photos remain')
sitemap = ET.parse(ROOT / 'sitemap.xml')
ns = {'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
listed = {node.text for node in sitemap.findall('s:url/s:loc', ns)}
require(listed == canonicals, 'Sitemap and canonical page set differ')
feed = ET.parse(ROOT / 'feed.xml')
items = feed.findall('channel/item')
require(len(items) == len(ESSAYS), 'RSS feed is incomplete')
require(all(item.findtext('link') in canonicals for item in items), 'RSS points outside canonical pages')
not_found = Document((ROOT / '404.html').read_text())
require('noindex' in not_found.meta.get('robots',''), '404 page should not be indexed')
require((ROOT / 'CNAME').read_text().strip() == 'syedimam.work', 'Custom domain changed')
print(f'Passed: {len(paths)} canonical pages, identity graph, article metadata, sitemap, RSS, image free pages, source references, internal recommendations, and prose punctuation.')
