import sys, json
from playwright.sync_api import sync_playwright
URL='file:///home/claude/caty-piano/index.html'
SH='/home/claude/caty-piano/shots/'
errs=[]; results=[]
def ok(n,c,info=''): results.append(('PASS' if c else 'FAIL')+' '+n+' '+str(info)); 
def play_through(pg, lv):
    pg.evaluate("Play.open(%d)"%lv)
    pg.wait_for_timeout(500)
    n=0; shot_move=False
    for _ in range(80):
        st=pg.evaluate("(function(){var s=Play.cur(); return s?{t:s.type,n:s.notes||null,f:Play.finished,mo:Play.moveOpen}:null})()")
        if not st or st['f']: break
        if st['mo']:
            if lv==11 and not shot_move: pg.screenshot(path=SH+'%s_move.png'%TAG); shot_move=True
            pg.evaluate("__feedNote(%d)"%pg.evaluate("Play.steps[Play.idx+1].notes[0]")); pg.wait_for_timeout(300); continue
        if st['t']=='move': pg.wait_for_timeout(300); continue
        pg.evaluate("__feedNote(%s)"%json.dumps(st['n'] if len(st['n'])>1 else st['n'][0]))
        n+=1
        if n==5 and lv==2: pg.screenshot(path=SH+'%s_song.png'%TAG)
        if n==4 and lv==8: pg.screenshot(path=SH+'%s_together.png'%TAG)
        pg.wait_for_timeout(120)
    pg.wait_for_timeout(1500)
    return n
with sync_playwright() as p:
    b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    for TAG,(w,h) in [('land',(1180,820)),('port',(820,1180))]:
        ctx=b.new_context(viewport={'width':w,'height':h}, has_touch=True)
        pg=ctx.new_page()
        pg.on('console', lambda m: errs.append((TAG,m.type,m.text)) if m.type in('error','warning') else None)
        pg.on('pageerror', lambda e: errs.append((TAG,'pageerror',str(e))))
        pg.goto(URL); pg.wait_for_timeout(900)
        pg.screenshot(path=SH+'%s_home.png'%TAG)
        # mic failure message
        pg.click('#homeEars'); pg.wait_for_timeout(600)
        ok(TAG+' mic error message shown', 'No microphone' in pg.inner_text('#s-home .micchip') or 'blocked' in pg.inner_text('#s-home .micchip') or 'denied' in pg.inner_text('#s-home .micchip'), pg.inner_text('#s-home .micchip'))
        pg.screenshot(path=SH+'%s_home_mic.png'%TAG)
        pg.click('[data-act=map]'); pg.wait_for_timeout(900); pg.screenshot(path=SH+'%s_map.png'%TAG)
        for lv in [1,2,3,4,5,6,7,8,9,10,11,12,13,14]:
            n=play_through(pg,lv)
            fin=pg.evaluate("Play.finished"); vis=pg.evaluate("document.querySelector('#ovEnd').classList.contains('show')")
            ok(TAG+' level %d complete (%d notes)'%(lv,n), fin and vis)
            if lv in(2,8) : pg.screenshot(path=SH+'%s_celebration_%d.png'%(TAG,lv))
            pg.evaluate("Celeb.hide()")
        ok(TAG+' stars saved', pg.evaluate("Object.keys(Store.d.stars).length")==14, pg.evaluate("JSON.stringify(Store.d.stars)"))
        # wrong note + ghost
        pg.evaluate("Play.open(2)"); pg.wait_for_timeout(500); pg.evaluate("__feedNote(72)"); pg.wait_for_timeout(300)
        ok(TAG+' wrong note ghost/count', pg.evaluate("Play.wrong")==1 and pg.evaluate("document.querySelectorAll('.ghost').length")>=1)
        pg.screenshot(path=SH+'%s_wrong.png'%TAG)
        # lvl 8 hint
        pg.evaluate("Play.open(8)"); pg.wait_for_timeout(500); pg.evaluate("__feedNote(64)"); pg.wait_for_timeout(300)
        ok(TAG+' dyad hint on single note', 'Both hands' in pg.inner_text('#pSay') and pg.evaluate("Play.idx")==0, pg.inner_text('#pSay'))
        pg.screenshot(path=SH+'%s_dyadhint.png'%TAG)
        # listen first
        pg.evaluate("Play.open(2)"); pg.wait_for_timeout(300); pg.click('#pListen'); pg.wait_for_timeout(1500); pg.screenshot(path=SH+'%s_listen.png'%TAG)
        ok(TAG+' listening flag', pg.evaluate("Play.listening"))
        pg.click('#pListen'); pg.wait_for_timeout(300)
        # feed
        pg.evaluate("nav('feed')"); pg.wait_for_timeout(600); pg.screenshot(path=SH+'%s_feed_setup.png'%TAG)
        pg.click('#fStart'); pg.wait_for_timeout(1700); pg.screenshot(path=SH+'%s_feed.png'%TAG)
        for i in range(10):
            pg.wait_for_function("Feed.waiting", timeout=8000)
            pg.evaluate("__feedNote(Feed.target.midi)")
            pg.wait_for_timeout(600)
            if i==0: pg.screenshot(path=SH+'%s_feed_fed.png'%TAG)
        pg.wait_for_timeout(800)
        ok(TAG+' feed round done', pg.evaluate("document.querySelector('#ovEnd').classList.contains('show')") , pg.evaluate("Feed.n"))
        pg.screenshot(path=SH+'%s_feed_end.png'%TAG); pg.evaluate("Celeb.hide()")
        # choir
        pg.evaluate("nav('choir')"); pg.wait_for_timeout(500)
        for m in [43,50,57,62,66,72,74]: pg.evaluate("__feedNote(%d)"%m); pg.wait_for_timeout(180)
        pg.wait_for_timeout(600); pg.screenshot(path=SH+'%s_choir.png'%TAG)
        ok(TAG+' choir singers', pg.evaluate("document.querySelectorAll('.singer').length")>=5)
        pg.evaluate("nav('coll')"); pg.wait_for_timeout(700); pg.screenshot(path=SH+'%s_collection.png'%TAG)
        pg.evaluate("Store.d.cats=['caty','mochi','biscuit']; nav('coll')"); pg.wait_for_timeout(600); pg.screenshot(path=SH+'%s_collection_partial.png'%TAG)
        pg.evaluate("nav('home')"); pg.wait_for_timeout(400)
        pg.click('[data-act=settings]'); pg.wait_for_timeout(600); pg.screenshot(path=SH+'%s_settings.png'%TAG)
        pg.click('.tog[data-tog=names]'); pg.click('#setDone'); pg.wait_for_timeout(200)
        ok(TAG+' names pref', pg.evaluate("Store.d.names")==True)
        pg.evaluate("Play.open(2)"); pg.wait_for_timeout(600); pg.screenshot(path=SH+'%s_names.png'%TAG)
        pg.evaluate("Store.d.names=false")
        ctx.close()
    b.close()
print('\n'.join(results)); print('CONSOLE', json.dumps(errs,indent=1)[:2500])
