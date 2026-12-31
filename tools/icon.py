# สร้างไอคอนเกม: python3 tools/icon.py (ต้องมี playwright)
from playwright.sync_api import sync_playwright
from pathlib import Path
D = Path(__file__).parent.parent / 'icons'; D.mkdir(exist_ok=True)
P = [(0,2),(4,9),(4,14),(15,22),(7,25),(7,30),(22,40),(10,43),(10,48),(29,59),(16,62),(18,72),(27,80),(38,85),(38,97),(0,97)]
khun = 'M' + 'L'.join([f'{50+x} {y}' for x, y in P] + [f'{50-x} {y}' for x, y in reversed(P)]) + 'Z'
petal = 'M0 -47C13 -36 13 -22 0 -12C-13 -22 -13 -36 0 -47Z'
lotus = ''.join(f'<path d="{petal}" transform="rotate({a})" fill="{"#f2c14e" if a % 90 == 0 else "#c98a2b"}"/>' for a in (45,135,225,315,0,90,270))
def art(scale, rad):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><radialGradient id="r" cy=".38"><stop offset="0" stop-color="#b3222f"/><stop offset="1" stop-color="#5d0a15"/></radialGradient><linearGradient id="i"><stop offset=".1" stop-color="#f8e6c2"/><stop offset=".38" stop-color="#fffdf6"/><stop offset=".62" stop-color="#f3dcb0"/><stop offset="1" stop-color="#bd8a4c"/></linearGradient></defs>
<rect width="512" height="512" rx="{rad}" fill="url(#r)"/><g transform="translate(256 256) scale({scale})"><g transform="scale(4.7)">{lotus}<circle r="17" fill="#5d0a15"/></g>
<g transform="translate(-186 -192) scale(3.72)"><path d="{khun}" fill="#2a0307" opacity=".45" transform="translate(4 3)"/><path d="{khun}" fill="url(#i)" stroke="#4a0711" stroke-width="3.4" stroke-linejoin="round"/><path d="M36 23Q50 28 64 23M29 41Q50 48 71 41M22 60Q50 68 78 60M14 87Q50 95 86 87" fill="none" stroke="#a4682c" stroke-width="2.6" stroke-linecap="round"/><circle cx="50" cy="75" r="5.5" fill="#c4162a" stroke="#4a0711" stroke-width="1.6"/></g></g></svg>'''
(D / 'icon.svg').write_text(art(1, 112))
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page()
    def shot(svg, w, h, name, bg='transparent'):
        g.set_viewport_size({'width': w, 'height': h}); g.set_content(f'<body style="margin:0;background:{bg};overflow:hidden">{svg}</body>'); g.screenshot(path=str(D / name), omit_background=True)
    for n in (32, 192, 512): shot(art(1, 112).replace('<svg ', f'<svg width="{n}" height="{n}" style="display:block" '), n, n, f'icon-{n}.png')
    shot(art(.95, 0).replace('<svg ', '<svg width="180" height="180" style="display:block" '), 180, 180, 'icon-180.png')
    shot(art(.78, 0).replace('<svg ', '<svg width="512" height="512" style="display:block" '), 512, 512, 'icon-maskable-512.png')
    g.set_viewport_size({'width': 1200, 'height': 630})
    g.goto((D.parent / 'index.html').as_uri()); g.wait_for_timeout(500)
    g.screenshot(path=str(D / 'thumb.png'))
