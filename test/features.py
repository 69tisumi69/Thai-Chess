# จับเวลา หยุดคิดทันที ฝึกไล่จน วิเคราะห์ สำรองข้อมูล และบอทสำรอง
from playwright.sync_api import sync_playwright
from pathlib import Path
import functools, http.server, json, threading, time
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8767), functools.partial(H, directory=str(Path(__file__).parent.parent)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
bad = []
def ok(n, v, x=''):
    print('ผ่าน' if v else 'ไม่ผ่าน', n, x); v or bad.append(n)
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block'); g = c.new_page()
    g.on('pageerror', lambda e: ok('ไม่มี error', False, str(e)))
    msg = lambda: g.locator('#msg').inner_text().replace('\n', ' ')
    G = lambda: json.loads(g.evaluate("localStorage['makruk-v1']"))
    mine = lambda t=20000: g.wait_for_function("(m => m.className === 'end' || /ตาคุณ|คุณถูก/.test(m.textContent))(document.querySelector('#msg'))", timeout=t)
    def mv(a, z):
        g.wait_for_selector('#board')
        q = g.locator('#board').bounding_box()
        for s in (a, z): g.mouse.click(q['x'] + ('abcdefgh'.index(s[0]) + .5) * q['width'] / 8, q['y'] + (8.5 - int(s[1])) * q['height'] / 8)
    def fairy(): g.wait_for_function("/Fairy/.test(document.querySelector('#stat').textContent)", timeout=20000)
    def hint():
        g.click('#hint'); g.wait_for_function("document.querySelectorAll('.hint').length === 2", timeout=15000)
        i = g.evaluate("[...document.querySelectorAll('#sq button')].map((b, i) => b.classList.contains('hint') ? i : -1).filter(i => i >= 0)")
        g.evaluate("([a, z]) => { const c = document.querySelectorAll('#sq button'), k = b => b.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 })); const f = /ขาว/.test(c[a].ariaLabel) ? [a, z] : [z, a]; k(c[f[0]]); k(c[f[1]]); }", i)
    def start(lv='', side='0'):
        g.click('nav a[href="#play"]'); g.wait_for_timeout(80)
        if g.locator('#new').is_visible(): g.click('#new')
        g.wait_for_selector('#start')
        if lv: g.click(f'[data-l="{lv}"]')
        g.click(f'[data-s="{side}"]'); g.click('#start'); g.wait_for_selector('#board')
    g.goto('http://127.0.0.1:8767/'); ok('เปิดมาเจอหน้าเลือกระดับ', g.locator('#start').is_visible() and not g.locator('#board').is_visible()); g.screenshot(path='/tmp/home.png'); start(); fairy()
    ok('มี 7 ระดับเรียงถูก', g.locator('#lv button').evaluate_all('o => o.map(x => x.dataset.l).join()') == '0,1,2,5,6,3,4')
    for lv in ('5', '6'):
        start(lv)
        for m in [('a3', 'a4'), ('h3', 'h4'), ('b1', 'd2'), ('d1', 'c2'), ('g3', 'g4')]: mv(*m); g.wait_for_timeout(60); mine()
        ok('ระดับใหม่ ' + lv, g.locator('#mv button').count() == 10)
    # หยุดคิดทันที
    start('4')
    for m in [('a3', 'a4'), ('h3', 'h4'), ('b1', 'd2')]: mv(*m); g.wait_for_timeout(60); mine()
    mv('d1', 'c2'); g.wait_for_timeout(700); g.click('#undo'); start('3'); t = time.time(); mv('d3', 'd4'); g.wait_for_timeout(60); mine(); d = time.time() - t
    ok('ย้อนตาหรือเริ่มใหม่ไม่ต้องรอความคิดเดิม', d < 2.5, f'{d:.1f} วินาที')
    # จับเวลา
    g.click('nav a[href="#options"]'); g.select_option('#tc', '3'); ok('บอกว่าเริ่มเกมหน้า', g.locator('#tcn').is_visible()); g.click('nav a[href="#play"]'); ok('เกมเดิมไม่จับเวลา', g.locator('.clock').count() == 0)
    start(); g.wait_for_timeout(1200); ok('นาฬิกาเริ่มหลังเดินตาแรก', g.locator('.clock').all_inner_texts() == ['3:00', '3:00'])
    mv('a3', 'a4'); g.wait_for_timeout(60); mine(); g.wait_for_timeout(2300); ok('เวลาเดิน', g.locator('.clock').nth(1).inner_text() in ('2:57', '2:58'), str(g.locator('.clock').all_inner_texts())); ok('ปิดย้อนตา', g.locator('#undo').is_disabled())
    g.screenshot(path='/tmp/clock.png'); g.reload(); g.wait_for_timeout(300); ok('เปิดใหม่เวลายังอยู่', g.locator('.clock').nth(1).inner_text() in ('2:56', '2:57', '2:58'))
    x = G(); x['clk']['left'][0] = 1500
    g.add_init_script("if (!sessionStorage.t) { sessionStorage.t = 1; localStorage['makruk-v1'] = " + json.dumps(json.dumps(x)) + " }"); g.evaluate('sessionStorage.clear()'); g.reload(); g.wait_for_timeout(2500); ok('หมดเวลาแพ้', 'คุณหมดเวลา' in msg(), msg())
    # ฝึกไล่จน: เดินตามคำใบ้จนจบ
    for k in ('r', 'ss', 'mmm'):
        g.click('#new'); g.click(f'[data-k="{k}"]'); fairy() if False else g.wait_for_timeout(300)
        if k == 'r': g.screenshot(path='/tmp/drill.png')
        for _ in range(70):
            mine()
            if g.evaluate("document.querySelector('#msg').className") == 'end': break
            hint(); g.wait_for_timeout(80)
        ok('ฝึก ' + k, 'ไล่จนสำเร็จ' in msg(), msg() + ' ' + g.locator('#mv button').last.inner_text())
    g.click('#nextd'); g.wait_for_timeout(200); ok('ข้อต่อไป', g.locator('#mv button').count() == 0); g.reload(); g.wait_for_timeout(300); ok('ฝึกค้างไว้เปิดใหม่ได้', 'ไล่จนด้วย' in msg(), msg())
    # วิเคราะห์ + สำรอง
    g.click('nav a[href="#options"]'); g.select_option('#tc', '0'); g.click('nav a[href="#play"]'); start('0')
    for m in [('a3', 'a4'), ('h3', 'h4'), ('b1', 'd2'), ('b3', 'b4')]: mv(*m); g.wait_for_timeout(60); mine()
    g.click('#give'); g.click('#give'); g.click('nav a[href="#stats"]')
    g.wait_for_function("JSON.parse(localStorage['makruk-log']).every(x => x.an || x.mv.length < 6)", timeout=60000); ok('วิเคราะห์เสร็จ', True)
    g.screenshot(path='/tmp/stats.png', full_page=True)
    with g.expect_download() as d: g.click('#bf')
    t = Path(d.value.path()).read_text(); n = len(json.loads(t[4:])['log']); g.evaluate("localStorage.clear()"); g.evaluate("sessionStorage.t = 1"); g.reload(); g.wait_for_timeout(300)
    ok('ล้างแล้วว่าง', g.locator('#log button').count() == 0)
    g.fill('#rt', 'MKB1{"log":[{"id":"x","lv":0,"me":0,"res":1,"mv":[1,2]}],"stat":{"0":["<b>",1]}}'); ok('ข้อมูลเพี้ยนถูกตัดทิ้ง', '0 เกม' in g.locator('#bn').inner_text()); g.fill('#rt', 'abc'); ok('ข้อมูลผิดกู้คืนไม่ได้', g.locator('#rg').is_disabled())
    g.set_input_files('#ri', d.value.path()); g.wait_for_timeout(300); g.click('#rg'); g.wait_for_timeout(200); ok('กู้คืนครบ', g.locator('#log button').count() == 2 * n, g.locator('#bn').inner_text())
    # โหลด Fairy ไม่ได้
    c2 = b.new_context(viewport={'width': 844, 'height': 390}, service_workers='block'); g = c2.new_page(); g.route('**/fairy-engine.js*', lambda r: r.abort()); g.goto('http://127.0.0.1:8767/'); start('3'); g.wait_for_function("/สำรอง/.test(document.querySelector('#stat').textContent)")
    g.click('nav a[href="#options"]'); g.select_option('#tc', '10'); start(); mv('a3', 'a4'); g.wait_for_timeout(60); mine(); ok('บอทสำรองเดินได้', g.locator('#mv button').count() == 2); ok('นาฬิกาบนมือถือแนวนอน', g.locator('#clk2').is_visible(), g.locator('#clk2').inner_text()); g.screenshot(path='/tmp/land.png')
    for w, h in [(360, 640), (390, 844), (820, 1100), (1280, 760)]:
        g.set_viewport_size({'width': w, 'height': h})
        for t in ('play', 'home', 'stats', 'rules', 'options'):
            g.evaluate(f"location.hash = '#{t}'"); g.wait_for_timeout(80)
            if g.evaluate('document.documentElement.scrollWidth') > w: ok(f'ล้นจอ {w} {t}', False)
    g.click('nav a[href="#play"]'); g.set_viewport_size({'width': 390, 'height': 700}); g.click('#new'); g.wait_for_timeout(150); ok('หน้าแรกมีปุ่มเล่นต่อ', g.locator('#res').is_visible(), g.locator('#cont').inner_text().replace('\n', ' ')); g.screenshot(path='/tmp/dlg.png', full_page=True); g.click('#res'); ok('เล่นต่อได้เกมเดิม', g.locator('#mv button').count() == 2); start('6', '1'); mine(); ok('เล่นฝ่ายดำ', g.locator('#mv button').count() == 1); g.set_viewport_size({'width': 1280, 'height': 760}); g.screenshot(path='/tmp/deskp.png'); g.click('#new'); g.wait_for_timeout(200); g.screenshot(path='/tmp/desk.png')
print('ไม่ผ่าน:', bad or 'ไม่มี'); raise SystemExit(1 if bad else 0)
