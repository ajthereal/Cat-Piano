import json, time
from playwright.sync_api import sync_playwright
URL='file:///home/claude/caty-piano/index.html'
errs=[]; res=[]
def ok(n,c,i=''): res.append(('PASS' if c else 'FAIL')+' '+n+' '+str(i)); print(res[-1],flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    pg=b.new_context(viewport={'width':1180,'height':820},has_touch=True).new_page()
    pg.on('console', lambda m: errs.append((m.type,m.text)) if m.type in('error','warning') else None)
    pg.on('pageerror', lambda e: errs.append(('pageerror',str(e))))
    pg.goto(URL); pg.wait_for_timeout(500)
    # ---- timing windows, deterministic (feed exact onset timestamps) ----
    pg.evaluate("Store.d.speed={2:'sleepy'}; Play.open(2,{world:2,mode:'time'})")
    pg.wait_for_function("Rhythm.state==='count'")
    pg.evaluate("Rhythm.state='play'; Rhythm.startMs=performance.now()+1e7")
    cases=[(0,0.0,'perfect'),(2,0.17,'perfect'),(4,-0.17,'perfect'),(6,0.19,'good'),(8,-0.19,'good'),(10,0.34,'good'),(12,-0.34,'good'),(14,0.36,'late'),(16,-0.36,'early'),(18,0.7,'late'),(20,-0.7,'early')]
    for ev,d,exp in cases:
        k=pg.evaluate("(function(){var e=Rhythm.evs[%d];Rhythm.notes([e.notes[0]],'test',Rhythm.startMs+(e.beat+%f)*Rhythm.beatMs);return e.res&&e.res.k})()"%(ev,d))
        ok('window beat%+.2f -> %s'%(d,exp), k==exp, k)
    # wrong pitch: ghost, no judgement, nothing stops
    cnt=pg.evaluate("JSON.stringify(Rhythm.counts)")
    pg.evaluate("Rhythm.notes([72],'test',Rhythm.startMs+23*Rhythm.beatMs)")
    ok('wrong pitch shows ghost, no judgement, nothing stops', pg.evaluate("document.querySelectorAll('.ghost').length")>=1 and pg.evaluate("Rhythm.wrong")==1 and pg.evaluate("JSON.stringify(Rhythm.counts)")==cnt and pg.evaluate("Rhythm.state")=='play')
    # mic latency compensation: 90 ms late mic onset counts as on time
    r=pg.evaluate("(function(){var e=Rhythm.evs[24];Rhythm.notes([e.notes[0]],'mic',Rhythm.startMs+e.beat*Rhythm.beatMs+90,0.99);return e.res.k})()")
    ok('mic onset 90ms late -> perfect (delay 90)', r=='perfect', r)
    pg.evaluate("Store.d.lat=0")
    r=pg.evaluate("(function(){var e=Rhythm.evs[26];Rhythm.notes([e.notes[0]],'mic',Rhythm.startMs+e.beat*Rhythm.beatMs+250,0.99);return e.res.k})()")
    ok('delay 0: 250ms late mic onset -> good (0.30 beat at 50bpm)', r=='good', r); pg.evaluate("Store.d.lat=90")
    # click filter: unpitched blip next to a tick is ignored
    pg.evaluate("Store.d.click=true; Rhythm.ticks=[performance.now()]")
    r=pg.evaluate("(function(){var e=Rhythm.evs[27];Rhythm.notes([e.notes[0]],'mic',performance.now()+10,0.5);return e.res})()")
    ok('click-sound filter ignores blip within 60ms of a tick', r is None, r)
    pg.evaluate("Store.d.click=false")
    # ---- speed chip, restart, back, demo ----
    pg.evaluate("Store.d.speed={}; Play.open(3,{world:2,mode:'time'})"); pg.wait_for_function("Rhythm.state==='count'")
    pg.click('#spdChip'); pg.wait_for_timeout(300)
    ok('speed chip cycles sleepy->walking and restarts', pg.evaluate("Store.d.speed[3]")=='walking' and pg.evaluate("Rhythm.bpm")==66 and pg.evaluate("Rhythm.state")=='ready', pg.evaluate("Rhythm.bpm"))
    pg.click('#pRestart'); pg.wait_for_timeout(300)
    ok('restart works', pg.evaluate("Rhythm.state")=='ready')
    pg.click('#pListen'); pg.wait_for_function("Rhythm.demo && Rhythm.state==='play'",timeout=9000)
    ok('listen-first demo plays', pg.evaluate("document.querySelector('#pListen').innerText.indexOf('Stop')>=0"))
    pg.wait_for_timeout(5000); 
    ok('demo marks notes as played', pg.evaluate("document.querySelectorAll('.rn.done').length")>=2)
    pg.click('#pListen'); pg.wait_for_timeout(400)
    ok('stop demo -> real run ready', pg.evaluate("!Rhythm.demo && Rhythm.state")=='ready' or pg.evaluate("Rhythm.state")=='ready')
    pg.click('#s-play [data-act=map]'); pg.wait_for_timeout(600)
    ok('leaving stops the engine', pg.evaluate("Rhythm.state")=='idle' and not pg.evaluate("document.querySelector('#ovMove').classList.contains('show')"))
    # world 1 still works after world 2
    pg.evaluate("Play.open(2)"); pg.wait_for_timeout(500)
    ok('world 1 level opens in learn mode', pg.evaluate("Play.mode")=='learn' and not pg.evaluate("document.querySelector('#s-play').classList.contains('rhy')") and pg.evaluate("Play.steps.length")>0)
    pg.evaluate("__feedNote(64)"); pg.wait_for_timeout(300)
    ok('world 1 note accepted', pg.evaluate("Play.idx")==1)
    # L1 demo path from picker
    pg.evaluate("nav('map')"); pg.wait_for_timeout(300); pg.click('.wtab[data-w="2"]'); pg.click('.stop[data-lv="1"]'); pg.wait_for_timeout(300)
    ok('level 1 picker says Listen first', 'Listen first' in pg.inner_text('#ovPick'))
    # per-level speed memory survives reload
    pg.evaluate("Store.d.speed[7]='running'; Store.save()"); pg.reload(); pg.wait_for_timeout(500)
    ok('speed remembered after reload', pg.evaluate("Store.d.speed[7]")=='running' and pg.evaluate("Store.d.world")==2)
    # localStorage failure -> message, no crash
    b2=b.new_context(viewport={'width':1180,'height':820}); p2=b2.new_page(); p2.add_init_script("Object.defineProperty(window,'localStorage',{get:function(){throw new Error('blocked')}})")
    e2=[]; p2.on('pageerror',lambda e:e2.append(str(e))); p2.goto(URL); p2.wait_for_timeout(400); p2.evaluate("Play.open(2,{world:2,mode:'time'})"); p2.wait_for_timeout(1500)
    ok('works with localStorage blocked', not e2 and p2.evaluate("Rhythm.state")in('ready','count'), e2)
    f=[r for r in res if r.startswith('FAIL')]; print('RESULT PASS',len(res)-len(f),'FAIL',len(f)); print('CONSOLE',errs)
    b.close()
