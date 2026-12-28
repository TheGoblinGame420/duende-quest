"""Saca la imagen de Gemini del texto que devuelve la pagina (el .txt mas nuevo de tool-results) a tools/poses/fuentes/<nombre>.png
    python tools/poses/sacar.py <carpeta tool-results> <nombre>"""
import sys, os, re, base64, glob
t = max(glob.glob(os.path.join(sys.argv[1], '*javascript_tool*.txt')), key=os.path.getmtime)
m = re.search(r'data:image/png;base64,([A-Za-z0-9+/=]+)', open(t, encoding='utf-8').read())
s = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fuentes', sys.argv[2] + '.png')
open(s, 'wb').write(base64.b64decode(m.group(1))); print(os.path.basename(t), '->', s)
# Si Gemini tarda, la pagina devuelve la imagen anterior: avisa y la borra.
import hashlib, os, glob
_n = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fuentes', sys.argv[2] + '.png'); _h = hashlib.md5(open(_n, 'rb').read()).hexdigest()
for _f in glob.glob(os.path.join(os.path.dirname(_n), '*.png')):
    if _f != _n and hashlib.md5(open(_f, 'rb').read()).hexdigest() == _h:
        os.remove(_n); raise SystemExit('REPETIDA: es la misma imagen que ' + os.path.basename(_f))
