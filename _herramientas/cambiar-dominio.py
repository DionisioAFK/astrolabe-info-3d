#!/usr/bin/env python3
"""Cambia la dirección base del sitio (por ejemplo al comprar un dominio propio).

Uso:
    python3 _herramientas/cambiar-dominio.py https://www.midominio.com
    python3 _herramientas/cambiar-dominio.py https://www.midominio.com --aplicar

Sin --aplicar solo muestra qué cambiaría (modo seguro). Solo usa la librería estándar.
Si el sitio pasa a la raíz de un dominio, también hay que poner ads.txt en esa raíz.
"""
import sys, glob, re
ANTIGUA = 'https://dionisioafk.github.io/astrolabe-info'
if len(sys.argv) < 2 or not sys.argv[1].startswith('https://'):
    sys.exit(__doc__)
nueva = sys.argv[1].rstrip('/')
aplicar = '--aplicar' in sys.argv
archivos = glob.glob('*.html') + glob.glob('guias/*.html') + glob.glob('_borradores/*.html') + ['sitemap.xml', 'robots.txt', 'novedades.json']
total = 0
for f in archivos:
    try:
        s = open(f, encoding='utf-8').read()
    except FileNotFoundError:
        continue
    n = s.count(ANTIGUA)
    if n:
        total += n
        print(f'{f}: {n} cambio(s)')
        if aplicar:
            open(f, 'w', encoding='utf-8').write(s.replace(ANTIGUA, nueva))
print(f'Total: {total}', '(aplicado)' if aplicar else '(simulación: agrega --aplicar para guardar)')
