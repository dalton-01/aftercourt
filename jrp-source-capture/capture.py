"""Save public Wix HTML, directly linked Wix CSS/JS, and identified image URLs.
Run: python capture.py
No authentication, form submissions, or private data retrieval.
"""
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urljoin, urlsplit
from html.parser import HTMLParser
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import re

BASE = 'https://judgmentrp.wixsite.com/judgement-recover-pr'
PAGES = {'home': BASE, 'case-intake': BASE + '/contact-8',
         'book-online': BASE + '/book-online', 'file-share': BASE + '/file-share',
         'members': BASE + '/members'}
ROOT = Path(__file__).resolve().parent / 'captured-site'
ASSETS = json.loads((Path(__file__).resolve().parent / 'image-urls.json').read_text(encoding='utf-8'))
AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'

class LinkedFiles(HTMLParser):
    def __init__(self, base):
        super().__init__()
        self.base = base
        self.urls = set()
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'script' and attrs.get('src'):
            self.urls.add(urljoin(self.base, attrs['src']))
        if tag == 'link' and attrs.get('href'):
            rel = attrs.get('rel', '').lower().split()
            if 'stylesheet' in rel or 'modulepreload' in rel or (('preload' in rel) and attrs.get('as') in ('script', 'style')):
                self.urls.add(urljoin(self.base, attrs['href']))

def allowed(url):
    p = urlsplit(url)
    return p.scheme == 'https' and any(p.hostname == d or (p.hostname or '').endswith('.' + d) for d in ('wixsite.com','wix.com','wixstatic.com','parastorage.com'))

def fetch(url, path):
    try:
        if not allowed(url):
            raise ValueError('URL is not on an allowed public Wix host')
        with urlopen(Request(url, headers={'User-Agent': AGENT}), timeout=25) as response:
            if not allowed(response.geturl()):
                raise ValueError('Redirected outside expected Wix hosts')
            data = response.read(30_000_001)
            if len(data) > 30_000_000:
                raise ValueError('File exceeds 30 MB safety limit')
            content_type = response.headers.get('Content-Type', '')
            if path.parent.name == 'images' and not content_type.lower().startswith('image/'):
                raise ValueError('Expected image, received ' + content_type)
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
            return {'url': url, 'final_url': response.geturl(), 'file': str(path.relative_to(ROOT)), 'status': 'saved', 'bytes': len(data), 'content_type': content_type}
    except Exception as e:
        return {'url': url, 'file': str(path.relative_to(ROOT)), 'status': 'failed', 'error': str(e)}

def linked_path(url):
    name = re.sub(r'[^A-Za-z0-9._-]', '_', urlsplit(url).path.rsplit('/', 1)[-1])[:100] or 'resource'
    return ROOT / 'linked' / (hashlib.sha256(url.encode()).hexdigest()[:12] + '-' + name)

def run():
    ROOT.mkdir(parents=True, exist_ok=True)
    results = []
    links = set()
    for name, url in PAGES.items():
        path = ROOT / 'pages' / (name + '.html')
        result = fetch(url, path)
        results.append(result)
        print(name + ': ' + result['status'])
        if result['status'] == 'saved':
            parser = LinkedFiles(result['final_url'])
            parser.feed(path.read_text(encoding='utf-8', errors='replace'))
            links.update(u for u in parser.urls if allowed(u))
    jobs = [(url, ROOT / 'images' / name) for name, url in ASSETS.items()]
    jobs += [(url, linked_path(url)) for url in sorted(links)]
    with ThreadPoolExecutor(max_workers=4) as pool:
        for result in pool.map(lambda job: fetch(*job), jobs):
            results.append(result)
            print(result['status'] + ': ' + result['file'])
    (ROOT / 'capture-report.json').write_text(json.dumps(results, indent=2), encoding='utf-8')
    print(f"Saved {sum(r['status'] == 'saved' for r in results)} of {len(results)} files. See captured-site/capture-report.json for details.")

if __name__ == '__main__':
    run()
