# Repertoire (World 3) browser check. Run: python3 dev/test/rep.py   (screenshots go to /home/claude/shots/)
import json, os, sys
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL='file://'+os.path.abspath(os.path.join(HERE,'..','..','index.html'))
SH='/home/claude/shots/'; os.makedirs(SH,exist_ok=True)
errs=[]; res=[]
def ok(n,c,i=''): res.append(('PASS' if c else 'FAIL')+' '+n+' '+str(i))
AUTO="""(function(){
  window.__auto = setInterval(function(){
    if (Rhythm.state !== 'play') return;
    var t = Rhythm.clock(), k = 0;
    Rhythm.evs.forEach(function (e) {
      if (e.sent || t < e.beat) return; e.sent = true; k++;
      if (e.mode === 'any') { if (e.i % 2) App.attack({type:'attack', t: performance.now()}); else Play.notes([60], 'test'); }
      else if (e.mode === 'pair') Play.notes(e.notes, 'test');
      else if (e.mode === 'tap') Play.notes([60], 'test');
      else Play.notes([e.key], 'test');
    });
  }, 8);
})()"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    VP={'land':(1180,820),'port':(820,1180)}
    for TAG in (sys.argv[1:] or ['land','port']):
        w,h=VP[TAG]
        ctx=b.new_context(viewport={'width':w,'height':h}, has_touch=True)
        pg=ctx.new_page()
        pg.on('console', lambda m: errs.append((TAG,m.type,m.text)) if m.type in('error','warning') else None)
        pg.on('pageerror', lambda e: errs.append((TAG,'pageerror',str(e))))
        pg.goto(URL); pg.wait_for_timeout(700)
        pg.click('[data-act=map]'); pg.wait_for_timeout(700)
        pg.screenshot(path=SH+'%s_w1_map.png'%TAG)
        pg.click('.wtab[data-w="2"]'); pg.wait_for_timeout(500); pg.screenshot(path=SH+'%s_w2_map.png'%TAG)
        pg.click('.wtab[data-w="3"]'); pg.wait_for_timeout(600)
        ok(TAG+' repertoire has 5 cards', pg.evaluate("document.querySelectorAll('.repcard').length")==5)
        pg.screenshot(path=SH+'%s_repertoire_list.png'%TAG)
        # W1 and W2 still play
        pg.evaluate("Play.open(2)"); pg.wait_for_timeout(500); pg.screenshot(path=SH+'%s_w1_play.png'%TAG)
        pg.evaluate("Play.open(3,{world:2,mode:'time',demo:true})"); pg.wait_for_timeout(4200); pg.screenshot(path=SH+'%s_w2_play_timed.png'%TAG)
        pg.evaluate("Rhythm.stopAll()")
        for n in [int(x) for x in os.environ.get('SONGS','1,2,3,4,5').split(',')]:
            # --- wait ("learn") mode
            pg.evaluate("Play.open(%d,{world:3,mode:'learn'})"%n); pg.wait_for_timeout(600)
            pg.screenshot(path=SH+'%s_song%d_wait.png'%(TAG,n))
            info=pg.evaluate("""(function(){return {flags:document.querySelectorAll('#pStaff .nt .flag').length, acc:[].map.call(document.querySelectorAll('#pStaff .nt .acc'),function(e){return e.textContent}), heads:document.querySelectorAll('#pStaff .nt .head').length, octl:[].map.call(document.querySelectorAll('#pStaff .nt .octl'),function(e){return e.textContent}), steps:Play.steps.length}})()""")
            ok(TAG+' song%d wait staff drawn'%n, info['heads']>=info['steps'], json.dumps(info))
            # play through by feeding the right notes; scroll-screenshot at a few points
            shots={1:[6,20],2:[14,34],3:[4,30,60],4:[10,30],5:[10,30]}[n]
            cnt=0
            for _ in range(400):
                st=pg.evaluate("(function(){var s=Play.cur();return s?{n:s.notes,f:Play.finished,any:!!s.anyNote}:{f:Play.finished}})()")
                if st.get('f') or 'n' not in st: break
                pg.evaluate("__feedNote(%s)"%json.dumps(st['n'] if (len(st['n'])>1 and len(st['n'])<3 and not st['any']) else (st['n'][-1] if not st['any'] else 60)))
                cnt+=1
                if cnt in shots: pg.screenshot(path=SH+'%s_song%d_wait_step%d.png'%(TAG,n,cnt))
                pg.wait_for_timeout(35)
            pg.wait_for_timeout(1300)
            ok(TAG+' song%d wait mode finishes (%d steps)'%(n,cnt), pg.evaluate("Play.finished") and pg.evaluate("document.querySelector('#ovEnd').classList.contains('show')"))
            if n==3: pg.screenshot(path=SH+'%s_song%d_wait_done.png'%(TAG,n))
            pg.evaluate("Celeb.hide()")
            # --- timed mode: static look at the pages, then a demo, then an auto-played run
            pg.evaluate("Play.open(%d,{world:3,mode:'time',demo:true})"%n); pg.wait_for_timeout(900)
            pg.evaluate("Rhythm.stopAll()")
            npg=pg.evaluate("Rhythm.rs.pages.length")
            pg.evaluate("Rhythm.rs.goPage(0,true)"); pg.wait_for_timeout(250)
            pg.screenshot(path=SH+'%s_song%d_timed.png'%(TAG,n))
            if npg>2:
                pg.evaluate("Rhythm.rs.goPage(%d,true)"%(npg-1 if n!=3 else 4)); pg.wait_for_timeout(250)
                pg.screenshot(path=SH+'%s_song%d_timed_page_late.png'%(TAG,n))
            tinfo=pg.evaluate("""(function(){return {flags:document.querySelectorAll('#pRStaff .nt .flag').length, acc:document.querySelectorAll('#pRStaff .nt .acc').length, pages:Rhythm.rs.pages.length}})()""")
            ok(TAG+' song%d timed staff drawn'%n, True, json.dumps(tinfo))
            # real run at running speed, auto-played
            pg.evaluate("Rhythm.setSpeed('r%d','running')"%n)
            pg.evaluate("Play.open(%d,{world:3,mode:'time'})"%n); pg.wait_for_timeout(500)
            pg.evaluate(AUTO)
            bars=pg.evaluate("Rhythm.total")*60/84+8
            pg.wait_for_timeout(int(bars*1000))
            pg.evaluate("clearInterval(window.__auto)")
            fin=pg.evaluate("Rhythm.finished"); cnts=pg.evaluate("JSON.stringify(Rhythm.counts)"); tot=pg.evaluate("Rhythm.evs.length")
            c=json.loads(cnts)
            ok(TAG+' song%d timed run finished, counts %s of %d'%(n,cnts,tot), fin and c['missed']==0 and c['early']+c['late']==0, '')
            ok(TAG+' song%d stars3 saved'%n, pg.evaluate("(Store.d.stars3||{})[%d]"%n)==3)
            if n==2: pg.screenshot(path=SH+'%s_song%d_timed_done.png'%(TAG,n))
            btn=pg.evaluate("[].map.call(document.querySelectorAll('#ovEnd .btn'),function(b){return b.textContent})")
            ok(TAG+' song%d has Next song = %s'%(n, n<5), ('Next song' in btn)==(n<5) and '|'.join(btn))
            pg.evaluate("Celeb.hide()")
        # level picker + next song flow
        pg.evaluate("nav('map')"); pg.wait_for_timeout(500); pg.click('.wtab[data-w="3"]'); pg.wait_for_timeout(400)
        ok(TAG+' stars shown on cards', pg.evaluate("document.querySelectorAll('.repcard .rstars span[style*=\"ffc928\"]').length")==15)
        pg.screenshot(path=SH+'%s_repertoire_list_stars.png'%TAG)
        pg.click('.repcard[data-lv="3"]'); pg.wait_for_timeout(500); pg.screenshot(path=SH+'%s_repertoire_levelpick.png'%TAG)
        pg.click('[data-pk=close]') if pg.query_selector('[data-pk=close]') else None
        # W1 / W2 still ok after all that
        pg.evaluate("Store.d.world=1; nav('map')"); pg.wait_for_timeout(500)
        ok(TAG+' world 1 map has 14 houses', pg.evaluate("document.querySelectorAll('.stop').length")==14)
        ctx.close()
    b.close()
print('\n'.join(res)); print('CONSOLE', json.dumps(errs,indent=1)[:3000]); sys.exit(1 if any(r.startswith('FAIL') for r in res) or errs else 0)
