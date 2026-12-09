#!/usr/bin/env python3
"""
Verificador de Astrolabe Info. Solo usa Python estándar (sin instalar nada).

Uso (desde la carpeta del proyecto):
    python3 _herramientas/verificar.py            # revisión completa local
    python3 _herramientas/verificar.py --publicar # además exige que no queden [PENDIENTE] ni borradores enlazados
    python3 _herramientas/verificar.py --externos # además comprueba los enlaces externos (necesita internet)

Sale con código 0 si todo está bien y 1 si hay errores.
"""
import sys, re, os, glob, urllib.request, urllib.error
from html.parser import HTMLParser
from urllib.parse import urlparse, urljoin, unquote

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(RAIZ)
PUBLICAR = '--publicar' in sys.argv
EXTERNOS = '--externos' in sys.argv
errores, avisos = [], []
def err(p, m): errores.append(f'ERROR  {p}: {m}')
def aviso(p, m): avisos.append(f'aviso  {p}: {m}')

class P(HTMLParser):
    def __init__(s):
        super().__init__(); s.h1=0; s.title=''; s.in_title=False; s.desc=None; s.canon=None
        s.links=[]; s.ids=set(); s.imgs=[]; s.scripts_inline=0; s.handlers=[]; s.style_attr=0
        s.lang=None; s.robots=None; s.csp=False; s.skip=False; s.viewport=False; s.text=[]; s._script=False; s.ldjson=False
    def handle_starttag(s, t, a):
        a=dict(a)
        if t=='html': s.lang=a.get('lang')
        if t=='title': s.in_title=True
        if t=='h1': s.h1+=1
        if t=='meta':
            n=(a.get('name') or '').lower()
            if n=='description': s.desc=a.get('content','')
            if n=='robots': s.robots=a.get('content','')
            if n=='viewport': s.viewport=True
            if (a.get('http-equiv') or '').lower()=='content-security-policy': s.csp=True
        if t=='link' and a.get('rel')=='canonical': s.canon=a.get('href')
        if t=='a':
            s.links.append(a.get('href'))
            if a.get('class')=='skip': s.skip=True
            h=a.get('href') or ''
            if h.startswith('http') and not h.startswith('https://dionisioafk.github.io/astrolabe-info/') and 'noopener' not in (a.get('rel') or ''): s.handlers.append('enlace externo sin rel=noopener: '+h)
        if t=='img':
            s.imgs.append(a)
        if t=='script':
            s._script=True
            if a.get('src'): s.links.append(a['src'])
            elif a.get('type')=='application/ld+json': s.ldjson=True
            else: s.scripts_inline+=1
        if t=='link' and a.get('href') and a.get('rel') in ('stylesheet','icon'): s.links.append(a['href'])
        if 'id' in a: s.ids.add(a['id'])
        for k in a:
            if k.startswith('on'): s.handlers.append('manejador en línea '+k)
        if 'style' in a: s.style_attr+=1
    def handle_endtag(s,t):
        if t=='title': s.in_title=False
        if t=='script': s._script=False
    def handle_data(s,d):
        if s.in_title: s.title+=d
        if not s._script: s.text.append(d)

paginas=sorted(glob.glob('*.html')+glob.glob('guias/*.html')+glob.glob('_borradores/*.html'))
datos={}
for f in paginas:
    src=open(f,encoding='utf-8').read(); p=P(); p.feed(src); datos[f]=(p,src)
    borrador=f.startswith('_borradores/')
    if p.lang!='es': err(f,'falta lang="es"')
    if not p.viewport: err(f,'falta meta viewport')
    if p.h1!=1: err(f,f'debe tener exactamente un h1 (tiene {p.h1})')
    t=p.title.strip()
    if not t: err(f,'sin title')
    elif len(t)>70: aviso(f,f'title largo ({len(t)} caracteres)')
    if p.desc is None: err(f,'sin meta description')
    elif not 70<=len(p.desc)<=170: aviso(f,f'meta description de {len(p.desc)} caracteres (ideal 70-160)')
    if not p.csp: err(f,'sin política de seguridad (CSP)')
    if not p.skip: aviso(f,'sin enlace "Saltar al contenido"')
    if p.scripts_inline: err(f,f'{p.scripts_inline} script(s) en línea: la CSP los bloquea')
    for h in p.handlers: err(f,h)
    if p.style_attr: err(f,f'{p.style_attr} atributo(s) style en línea: la CSP los bloquea')
    for im in p.imgs:
        if 'alt' not in im: err(f,'imagen sin alt: '+str(im.get('src')))
    if not borrador and f!='404.html':
        if not p.canon: err(f,'sin canonical')
        if p.robots and 'noindex' in p.robots: err(f,'página pública con noindex')
    if borrador and not (p.robots and 'noindex' in p.robots): err(f,'borrador sin noindex')
    if re.search(r'\[PENDIENTE',src):
        (err if PUBLICAR and not borrador else aviso)(f,'tiene campos [PENDIENTE] por completar')
    if re.search(r'ca-pub-\d{6,}|pub-\d{10,}',src): aviso(f,'contiene un ID de AdSense real: confirma que es el tuyo')
    if re.search(r'(?i)(api[_-]?key|secret|token|password)\s*[:=]\s*["\'][^"\']{6,}',src): err(f,'posible clave o secreto en el código')
    if re.search(r'fonts\.googleapis|fonts\.gstatic|googletagmanager|google-analytics|facebook\.net',src): err(f,'recurso externo de seguimiento o fuentes de terceros')
    # enlaces locales
    base=os.path.dirname(f)
    for h in p.links:
        if not h or h.startswith(('mailto:','tel:','javascript:')): continue
        if h.startswith('http'):
            if h.startswith('https://dionisioafk.github.io/astrolabe-info/') and not f=='404.html':
                aviso(f,'enlace absoluto al propio sitio: '+h)
            continue
        ruta,_,frag=h.partition('#')
        destino=os.path.normpath(os.path.join(base,unquote(ruta))) if ruta else f
        if ruta and not os.path.exists(destino): err(f,'enlace roto: '+h); continue
        if frag and destino.endswith('.html') and destino in datos or (frag and destino==f):
            pass
    if PUBLICAR and not borrador:
        for h in p.links:
            if h and 'borradores/' in h: err(f,'enlaza un borrador: '+h)

# anclas (segunda pasada, cuando ya están todos los ids)
for f,(p,src) in datos.items():
    base=os.path.dirname(f)
    for h in p.links:
        if not h or h.startswith(('http','mailto:','tel:','javascript:')) or '#' not in h: continue
        ruta,_,frag=h.partition('#')
        if not frag: continue
        destino=os.path.normpath(os.path.join(base,unquote(ruta))) if ruta else f
        if destino in datos and frag not in datos[destino][0].ids: err(f,f'ancla inexistente: {h}')

# sitemap y robots
if os.path.exists('sitemap.xml'):
    sm=open('sitemap.xml',encoding='utf-8').read()
    locs=re.findall(r'<loc>(.*?)</loc>',sm)
    for l in locs:
        rel=l.split('astrolabe-info/',1)[-1] if 'astrolabe-info/' in l else urlparse(l).path.lstrip('/')
        rel=rel or 'index.html'
        if not os.path.exists(rel): err('sitemap.xml','apunta a una página que no existe: '+l)
        if rel.startswith('_borradores/'): err('sitemap.xml','incluye un borrador: '+l)
    publicas=[f for f in paginas if not f.startswith('_borradores/') and f!='404.html']
    for f in publicas:
        u=f if f!='index.html' else ''
        if not any(l.endswith('/'+u) or (u=='' and l.endswith('/')) for l in locs): aviso('sitemap.xml','falta la página: '+f)
else: err('sitemap.xml','no existe')
if not os.path.exists('robots.txt'): err('robots.txt','no existe')
for fnt in glob.glob('fonts/*.woff2'): pass
css=open('styles.css',encoding='utf-8').read()
for u in re.findall(r'url\(([^)]+)\)',css):
    u=u.strip('"\'')
    if u.startswith('data:'): continue
    if not os.path.exists(u): err('styles.css','archivo no encontrado: '+u)
if 'fonts.googleapis' in css: err('styles.css','usa Google Fonts')

# novedades.json
import json
try:
    nv=json.load(open('novedades.json',encoding='utf-8'))
    for it in nv.get('items',[]):
        if not os.path.exists(it['url']): err('novedades.json','url inexistente: '+it['url'])
except Exception as e: err('novedades.json','no se puede leer: '+str(e))

# enlaces externos (opcional)
if EXTERNOS:
    vistos=set()
    for f,(p,src) in datos.items():
        for h in p.links:
            if h and h.startswith('http') and h not in vistos:
                vistos.add(h)
                try:
                    r=urllib.request.Request(h,headers={'User-Agent':'Mozilla/5.0 (verificador astrolabe)'})
                    urllib.request.urlopen(r,timeout=20).close()
                except urllib.error.HTTPError as e:
                    (aviso if e.code in (401,403,405,429) else err)(f,f'enlace externo {e.code}: {h}')
                except Exception as e: aviso(f,f'no se pudo comprobar ({type(e).__name__}): {h}')

print(f'Páginas revisadas: {len(paginas)}')
for m in avisos: print(m)
for m in errores: print(m)
print(f'\nResultado: {len(errores)} errores, {len(avisos)} avisos')
sys.exit(1 if errores else 0)
