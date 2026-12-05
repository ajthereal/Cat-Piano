from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture=/home/claude/caty-piano/test/hcb.wav%noloop','--autoplay-policy=no-user-gesture-required'])
    ctx=b.new_context(viewport={'width':1180,'height':820}, permissions=['microphone']); pg=ctx.new_page()
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto('file:///home/claude/caty-piano/index.html'); pg.wait_for_timeout(500)
    pg.click('#homeEars'); pg.wait_for_timeout(800)
    print('chip:',pg.inner_text('#s-home .micchip'))
    pg.evaluate("Play.open(2)"); 
    log=[]
    for i in range(22):
        pg.wait_for_timeout(1000)
        log.append((i,pg.evaluate("Play.idx"),pg.evaluate("Play.wrong"),pg.evaluate("Mic.live?Mic.live.midi:null")))
    print(log); print('final idx',pg.evaluate("Play.idx"),'wrong',pg.evaluate("Play.wrong"))
    pg.screenshot(path='/home/claude/caty-piano/shots/land_mic_live.png')
    print(errs)
    b.close()
