# เปิดเกมหนึ่งครั้ง ปิดเซิร์ฟเวอร์และตัดเน็ต แล้วต้องเปิดใหม่และเล่นกับทุกเอนจินได้
from playwright.sync_api import sync_playwright
from pathlib import Path
import functools, http.server, threading
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8766), functools.partial(H, directory=str(Path(__file__).parent.parent)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    c = p.chromium.launch().new_context(viewport={'width': 390, 'height': 844}); g = c.new_page()
    g.on('pageerror', lambda e: print('ERR', e))
    def start(lv='', side='0'):
        g.click('nav a[href="#play"]'); g.wait_for_timeout(80)
        if g.locator('#new').is_visible(): g.click('#new')
        g.wait_for_selector('#start')
        if lv: g.click(f'[data-l="{lv}"]')
        g.click(f'[data-s="{side}"]'); g.click('#start'); g.wait_for_selector('#board')
    g.goto('http://127.0.0.1:8766/'); g.click('nav a[href="#options"]'); g.wait_for_function("document.querySelector('#off').textContent.includes('ได้แล้ว')", timeout=20000)
    srv.shutdown(); srv.server_close(); c.set_offline(True)
    g.close(); g = c.new_page(); g.on('pageerror', lambda e: print('ERR', e)); g.goto('http://127.0.0.1:8766/?x=1#play'); start('3')
    g.wait_for_function("/Fairy/.test(document.querySelector('#stat').textContent)", timeout=20000)
    def mv(a, z):
        q = g.locator('#board').bounding_box()
        for s in (a, z): g.mouse.click(q['x'] + ('abcdefgh'.index(s[0]) + .5) * q['width'] / 8, q['y'] + (8.5 - int(s[1])) * q['height'] / 8)
    for lv in ('1', '4'):
        start(lv)
        for a, z in [('a3', 'a4'), ('h3', 'h4'), ('b1', 'd2'), ('d1', 'c2')]:
            mv(a, z); g.wait_for_timeout(100); g.wait_for_function("document.querySelector('#msg strong').textContent.includes('คุณ')", timeout=20000)
        print('ออฟไลน์ ระดับ', lv, 'เดินไป', g.locator('#mv button').count(), 'ตา')
    print('ฟอนต์', g.evaluate("[...document.fonts].filter(f => f.status === 'loaded').length"), 'เอนจิน', g.evaluate("JSON.parse(localStorage['makruk-v1']).eng"))
    g.click('nav a[href="#options"]'); g.screenshot(path='/tmp/offline.png')
