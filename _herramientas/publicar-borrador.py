#!/usr/bin/env python3
"""Pasa un borrador de _borradores/ a guias/ dejándolo listo para publicar.

Uso (modo simulación, no cambia nada):
    python3 _herramientas/publicar-borrador.py cursos-frances-gratis-quebec
Para aplicar, cuando ya revisaste TODOS los puntos "Por verificar":
    python3 _herramientas/publicar-borrador.py cursos-frances-gratis-quebec --ya-verifique

Hace: quita noindex, el aviso de BORRADOR y la caja "Por verificar"; agrega canonical, og:url y
datos estructurados; mueve el archivo a guias/; lo agrega a sitemap.xml, mapa-del-sitio.html y
novedades.json. Después tienes que enlazarlo a mano desde index.html (donde dice "En preparación").
Solo usa la librería estándar.
"""
import sys, re, os, json, datetime
BASE = 'https://dionisioafk.github.io/astrolabe-info'
if len(sys.argv) < 2:
    sys.exit(__doc__)
slug = sys.argv[1].replace('.html', '')
aplicar = '--ya-verifique' in sys.argv
src = f'_borradores/{slug}.html'
dst = f'guias/{slug}.html'
if not os.path.exists(src):
    sys.exit(f'No existe {src}')
hoy = datetime.date.today().isoformat()
s = open(src, encoding='utf-8').read()
titulo = re.search(r'<title>(.*?) \| Astrolabe Info</title>', s).group(1)
desc = re.search(r'<meta name="description" content="([^"]*)"', s).group(1)
url = f'{BASE}/guias/{slug}.html'
s = re.sub(r'<meta name="robots" content="noindex,nofollow">\n?', '', s)
s = re.sub(r'\s*<p class="draft">BORRADOR.*?</p>', '', s, flags=re.S)
s, n = re.subn(r'\s*<div class="note-box">\s*<p><strong>Por verificar antes de publicar:</strong></p>.*?</div>', '', s, flags=re.S)
extra = f'<link rel="canonical" href="{url}">\n<meta property="og:url" content="{url}">\n'
ld = json.dumps({"@context": "https://schema.org", "@type": "Article", "headline": titulo, "description": desc,
                 "inLanguage": "es", "datePublished": hoy, "dateModified": hoy, "mainEntityOfPage": url,
                 "publisher": {"@type": "Organization", "name": "Astrolabe Info"}}, ensure_ascii=False)
if 'rel="canonical"' not in s:
    s = s.replace('</title>', '</title>\n' + extra + f'<script type="application/ld+json">{ld}</script>', 1)
print(f'Borrador: {titulo}\nCaja "Por verificar" quitada: {"sí" if n else "NO (revisa a mano)"}\nDestino: {dst}')
if not aplicar:
    sys.exit('Simulación: no se cambió nada. Agrega --ya-verifique cuando hayas revisado los puntos pendientes.')
open(dst, 'w', encoding='utf-8').write(s)
os.remove(src)
sm = open('sitemap.xml', encoding='utf-8').read()
if url not in sm:
    sm = sm.replace('</urlset>', f'  <url>\n    <loc>{url}</loc>\n    <lastmod>{hoy}</lastmod>\n  </url>\n</urlset>')
    open('sitemap.xml', 'w', encoding='utf-8').write(sm)
mp = open('mapa-del-sitio.html', encoding='utf-8').read()
li = f'      <li><a href="guias/{slug}.html">{titulo}</a></li>\n'
m = list(re.finditer(r'      <li><a href="guias/[^"]+">[^<]*</a></li>\n', mp))
if m and li not in mp:
    mp = mp[:m[-1].end()] + li + mp[m[-1].end():]
    open('mapa-del-sitio.html', 'w', encoding='utf-8').write(mp)
nv = json.load(open('novedades.json', encoding='utf-8'))
nv['items'].insert(0, {"etiqueta": "Nuevo", "titulo": titulo, "url": f'guias/{slug}.html', "fecha": hoy})
nv['actualizado'] = hoy
json.dump(nv, open('novedades.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('Listo. Falta: enlazarlo desde index.html (donde dice "En preparación") y correr verificar.py --publicar.')
