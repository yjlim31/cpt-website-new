"""Build the Chinese site in zh/ from the English pages, and add the language switch and hreflang tags to both.
Run from the site root after changing any English page:  python3 tools/build_zh.py
Wording lives in tools/zh.json (English text -> Malaysian Chinese). Text without an entry stays in English and is listed."""
import re, json, glob, os, copy
# WhatsApp opening line where the page title does not fit the sentence
WA = {'about.html': '贵公司的服务', 'faq.html': '贵公司的服务', 'hrd-corp-claim-guide.html': '怎样用 HRD Corp 申请团建'}
from urllib.parse import quote, unquote
from bs4 import BeautifulSoup, Comment, Doctype
B = re.search(r'rel="canonical" href="([^"]+)"', open('index.html').read())[1]
Z = json.load(open('tools/zh.json')); META = json.load(open('tools/zh-meta.json'))
KEEP = json.load(open('tools/zh-keep.json'))
norm = lambda t: ' '.join(t.split())
missing = {}
def tr(t, f):
    k = norm(t)
    if not re.search('[A-Za-z]', k): return t
    if k in Z: return t[:len(t)-len(t.lstrip())] + Z[k] + t[len(t.rstrip()):]
    if k not in KEEP: missing.setdefault(k, f)
    return t
pages = [f for f in sorted(glob.glob('*.html')) if len(open(f).read()) > 2000 and f != 'privacy.html']
url = lambda f, zh=False: B + ('zh/' if zh else '') + ('' if f == 'index.html' else f)
os.makedirs('zh', exist_ok=True)
for f in pages:
    s = open(f).read()
    # English page: alternates + switch (idempotent)
    s = re.sub(r'<link rel="alternate" hreflang[^>]*>\n', '', s)
    alts = ''.join(f'<link rel="alternate" hreflang="{l}" href="{u}">\n' for l, u in (('en-MY', url(f)), ('zh-MY', url(f, True)), ('x-default', url(f))))
    s = re.sub(r'(<link rel="canonical"[^>]*>\n)', lambda m: m[1] + alts, s, count=1)
    s = re.sub(r'\n    <div class="lang".*?</div>', '', s, flags=re.S)
    s = re.sub(r'(\n    <a href="[^"]*" class="nav-cta">)', lambda m: f'\n    <div class="lang" role="group" aria-label="Language"><a href="{f}" lang="en" aria-current="true">EN</a><a href="zh/{f}" lang="zh-Hans" hreflang="zh-MY">中文</a></div>' + m[1], s, count=1)
    open(f, 'w').write(s)
    b = BeautifulSoup(s, 'html.parser'); t, d = META[f]
    b.html['lang'] = 'zh-Hans-MY'
    for n in list(b.find_all(string=True)):
        if isinstance(n, (Comment, Doctype)) or n.parent.name in ('script', 'style', 'title'): continue
        if n.parent.name == 'option' and not n.parent.get('value'): n.parent['value'] = norm(n)
        new = tr(str(n), f)
        if new != str(n): n.replace_with(new)
    for e in b.find_all(True):
        for a in ('alt', 'aria-label', 'title', 'placeholder'):
            if e.get(a): e[a] = tr(e[a], f)
        for a in ('href', 'src'):
            v = e.get(a)
            if v and v.startswith('assets/'): e[a] = '../' + v
            elif v and v.startswith('privacy.html'): e[a] = '../' + v
            elif v and v.startswith('https://wa.me/') and '?text=' in v:
                e[a] = v.split('?')[0] + '?text=' + quote('您好 CPT，我想了解' + WA.get(f, t.split('｜')[0].strip()) + '。')
        if 'url(assets/' in e.get('style', ''): e['style'] = e['style'].replace('url(assets/', 'url(../assets/')
    for e in b.select('.tw-title span'):
        if not e.get_text(strip=True): e.decompose()   # Chinese slogan has fewer pieces
    b.title.string = t
    for q, v in (({'name': 'description'}, d), ({'property': 'og:title'}, t), ({'property': 'og:description'}, d), ({'property': 'og:url'}, url(f, True))): b.find('meta', q)['content'] = v
    b.find('link', rel='canonical')['href'] = url(f, True)
    loc = b.new_tag('meta', attrs={'property': 'og:locale', 'content': 'zh_CN'}); b.find('meta', {'property': 'og:url'}).insert_after(loc)
    def walk(o, key=''):
        if isinstance(o, dict): return {k: walk(v, k) for k, v in o.items()}
        if isinstance(o, list): return [walk(v, key) for v in o]
        if isinstance(o, str):
            if key in ('name', 'text', 'serviceType', 'jobTitle') and norm(o) in Z: return Z[norm(o)]
            if key in ('url', 'item') and o.startswith(B) and 'assets/' not in o: return B + 'zh/' + o[len(B):]
        return o
    for e in b.find_all(string=re.compile(r'^\.\s*$')): e.replace_with(e.replace('.', '。'))   # full stop left alone after a link
    for j in b.find_all('script', type='application/ld+json'):
        g = json.loads(j.string)
        for n in g.get('@graph', [g]):
            ty = n.get('@type'); m = walk(n)
            if '#organization' in str(n.get('@id', '')) or ty == 'WebSite': m = n   # one organisation, same facts in both languages
            if ty == 'Service': m['description'] = d
            if ty in ('FAQPage', 'Service'): m['inLanguage' if ty == 'FAQPage' else 'availableLanguage'] = 'zh-MY'
            if ty == 'Service': m.pop('availableLanguage'); m['provider'] = n['provider']
            n.clear(); n.update(m) if m is not n else None
        j.string = json.dumps(g, ensure_ascii=False)
    l = b.find('div', class_='lang'); l['aria-label'] = '语言'; en, zh = l.find_all('a')
    en['href'] = '../' + f; en['hreflang'] = 'en-MY'; del en['aria-current']; zh['href'] = f; zh['aria-current'] = 'true'; del zh['hreflang']
    for sc in b.find_all('script', src=True):
        sc['src'] = re.sub(r'(team-work|consent)\.js', r'\1.zh.js', sc['src'])
    for g in b.find_all('iframe', id='gameFrame'): g['src'] = g['src'].replace('team-trail.html', 'team-trail.zh.html')
    out = str(b); han = '[\u4e00-\u9fff，。、？！]'; tag = '(?:em|b|strong|span|a)'   # no spaces between Chinese words
    out = re.sub(f'({han}) +(<{tag}[ >])', r'\1\2', out); out = re.sub(f'(</{tag}>) +({han})', r'\1\2', out); out = re.sub(f'({han}</{tag}>) +(<{tag}[ >])', r'\1\2', out)
    open('zh/' + f, 'w').write(out)
# scripts that carry visible words
for name in ('team-work', 'consent'):
    s = open(f'assets/js/{name}.js').read()
    for a, c in json.load(open('tools/zh-scripts.json'))[name]:
        assert a in s, (name, a); s = s.replace(a, c)
    open(f'assets/js/{name}.zh.js', 'w').write('/* built by tools/build_zh.py */\n' + s)
# the mini game inside the homepage
s = open('assets/game/team-trail.html').read()
for a, c in json.load(open('tools/zh-game.json')):
    assert a in s, ('game', a); s = s.replace(a, c)
open('assets/game/team-trail.zh.html', 'w').write(s)
# sitemap with both languages
every = [(url(f), url(f), url(f, True)) for f in pages] + [(url(f, True), url(f), url(f, True)) for f in pages]
x = ''.join(f'  <url><loc>{u}</loc><xhtml:link rel="alternate" hreflang="en-MY" href="{e}"/><xhtml:link rel="alternate" hreflang="zh-MY" href="{z}"/></url>\n' for u, e, z in every)
open('sitemap.xml', 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + x + f'  <url><loc>{url("privacy.html")}</loc></url>\n</urlset>\n')
print(len(pages), 'pages; not translated:', missing)

# headline font: Noto Sans SC Black (OFL), cut down to the characters the headings use
chars = set()
for f in pages:
    for h in BeautifulSoup(open('zh/' + f).read(), 'html.parser').select('h1,h2,h3,.tw-title,.tw-head'): chars |= set(h.get_text())
src = os.environ.get('ZH_FONT')   # path to NotoSansSC[wght].ttf from github.com/google/fonts; needs fonttools and brotli
if src:
    from fontTools.ttLib import TTFont; from fontTools.varLib.instancer import instantiateVariableFont; from fontTools import subset
    ft = TTFont(src); o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern']
    sb = subset.Subsetter(o); sb.populate(text=''.join(chars)); sb.subset(ft); ft = instantiateVariableFont(ft, {'wght': 900}); ft.flavor = 'woff2'; ft.save('assets/fonts/zh-heading.woff2')
    print('heading font', len(chars), 'characters,', os.path.getsize('assets/fonts/zh-heading.woff2') // 1024, 'KB')
