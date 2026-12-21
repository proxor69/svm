import glob, json, os, re, sys, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITEMAP = os.path.join(ROOT, 'sitemap.xml')
HOST = 'proxor69.github.io'
BASE = 'https://proxor69.github.io/svm/'

def key():
    for p in glob.glob(os.path.join(ROOT, '*.txt')):
        name = os.path.splitext(os.path.basename(p))[0]
        if re.fullmatch(r'[0-9a-f]{32}', name):
            return name
    raise SystemExit('IndexNow key file not found')

def urls_from_sitemap():
    t = open(SITEMAP, encoding='utf-8').read()
    return re.findall(r'<loc>([^<]+)</loc>', t)

def main():
    k = key()
    urls = sys.argv[1:] or urls_from_sitemap()
    if not urls:
        raise SystemExit('No URLs')
    payload = {
        'host': HOST,
        'key': k,
        'keyLocation': BASE + k + '.txt',
        'urlList': urls[:10000],
    }
    data = json.dumps(payload).encode('utf-8')
    for endpoint in ('https://api.indexnow.org/indexnow', 'https://yandex.com/indexnow'):
        req = urllib.request.Request(endpoint, data=data, headers={'Content-Type': 'application/json; charset=utf-8'}, method='POST')
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                print(endpoint, r.status, len(urls))
        except Exception as e:
            print(endpoint, 'ERR', e)

if __name__ == '__main__':
    main()
