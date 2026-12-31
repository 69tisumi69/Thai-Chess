from playwright.sync_api import sync_playwright
from pathlib import Path
URL = (Path(__file__).parent.parent / 'index.html').as_uri()
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_context(viewport={'width':1024,'height':700}).new_page();g.on('pageerror',lambda e:print('ERR',e))
    g.goto(URL);g.wait_for_timeout(300);g.click('[data-l="1"]');g.click('#start')
    # ผู้เล่นสุ่มผ่าน UI จนจบเกม
    n=0
    while n<150:
        t=g.locator('#msg strong').inner_text()
        if g.evaluate("document.querySelector('#msg').className")=='end':break
        if 'บอท' in t: g.wait_for_timeout(60);continue
        ok=g.evaluate("""()=>{const c=[...document.querySelectorAll('#sq button')],k=(b)=>b.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:0}));
          const o=c.filter(b=>/ขาว/.test(b.ariaLabel)).sort(()=>Math.random()-.5);for(const b of o){k(b);const t=c.filter(x=>x.classList.contains('to'));if(t.length){k(t[Math.random()*t.length|0]);return 1}k(b)}return 0}""");n+=ok
    print(n,g.locator('#msg').inner_text().replace('\n',' | '),g.locator('#stat').inner_text());pass
    g.click('#new');g.click('[data-l="4"]');g.click('#start')
    import time
    def mv(a,z):
        q=g.locator('#board').bounding_box()
        for s in(a,z):g.mouse.click(q['x']+('abcdefgh'.index(s[0])+.5)*q['width']/8,q['y']+(8.5-int(s[1]))*q['height']/8)
    for a,z in [('a3','a4'),('h3','h4'),('b1','d2'),('d1','c2'),('g3','g4')]:
        t0=time.time();mv(a,z);g.wait_for_timeout(100);g.wait_for_function("document.querySelector('#msg strong').textContent.includes('คุณ')",timeout=20000);print('expert reply %.1fs'%(time.time()-t0),g.locator('#mv button').count())
    g.click('#give');g.click('#give');print(g.locator('#msg').inner_text().replace('\n',' | '))
    for n,w,h in[('tab',820,1100),('land',844,390),('desk',1280,760),('small',360,640)]:
        g.set_viewport_size({'width':w,'height':h});g.wait_for_timeout(300);print(n,g.evaluate('document.documentElement.scrollWidth'))
    b.close()
