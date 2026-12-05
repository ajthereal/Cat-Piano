import sys, json, time
from playwright.sync_api import sync_playwright
TAG=sys.argv[1]; W,H=(1180,820) if TAG=='land' else (820,1180)
URL='file:///home/claude/caty-piano/index.html'; SH='/home/claude/caty-piano/shots/'
errs=[]; results=[]
def ok(n,c,info=''): results.append(('PASS' if c else 'FAIL')+' '+TAG+' '+n+' '+str(info)); print(results[-1], flush=True)
AUTO="""window.__auto=function(mode,opts){opts=opts||{};var fed={},late=mode==='late'?0.5:0,evs0=Rhythm.evs;
function step(){ if(!Rhythm.lv||Rhythm.finished||Rhythm.evs!==evs0){return;} var t=__rhythmClock();
 if(Rhythm.state==='play') Rhythm.evs.forEach(function(e,idx){ if(fed[e.i])return; if(t>=e.beat+late){ fed[e.i]=1; if(mode==='skip'&&idx%3===1)return;
   var arg=e.tap?60:(e.notes.length===1?e.notes[0]:e.notes); if(opts.delayMs){setTimeout(function(){__feedNote(arg,opts.src)},opts.delayMs)}else __feedNote(arg,opts.src); } });
 requestAnimationFrame(step);} requestAnimationFrame(step);}"""
def wait_state(pg, st, timeout=20000):
    pg.wait_for_function("Rhythm.state==='%s'"%st, timeout=timeout)
def run_level(pg, lv, mode, speed='running', shots=False, opts=None, prefix=''):
    pg.evaluate("Store.d.speed={};Store.d.speed[%d]='%s'"%(lv,speed))
    pg.evaluate("Play.open(%d,{world:2,mode:'time'})"%lv)
    wait_state(pg,'count',8000)
    n=pg.evaluate("document.querySelectorAll('#pBeats .bn').length")
    ts=pg.evaluate("Rhythm.ts")
    ok('L%d %s beat counter has %d numbers'%(lv,mode,ts), n==ts, n)
    pg.wait_for_timeout(350)
    if shots: pg.screenshot(path=SH+'w2_%s_L%d_countin.png'%(TAG,lv))
    cnum=pg.inner_text('#pCNum'); vis=pg.evaluate("document.querySelector('#pCount').classList.contains('show')")
    ok('L%d %s count-in shows number'%(lv,mode), vis and cnum in '1234', cnum)
    pg.evaluate("(function(){"+AUTO+"})()"); pg.evaluate("__auto(%s,%s)"%(json.dumps(mode),json.dumps(opts or {})))
    clocks=[]; got={}; moved=False; t_end=time.time()+260; seen_hold=False; seen_rest=False
    while time.time()<t_end:
        st=pg.evaluate("({s:Rhythm.state,c:__rhythmClock(),f:Rhythm.finished})")
        clocks.append(st['c'])
        if st['f']: break
        c=st['c']
        if shots and mode=='perfect':
            if lv==5 and st['s']=='play' and 2.2<c<2.6 and 'hold' not in got:
                got['hold']=1; pg.screenshot(path=SH+'w2_%s_L5_hold.png'%TAG)
                say=pg.inner_text('#pSay'); ok('L5 hold say text', 'Hold it' in say, say)
                fw=pg.evaluate("+document.querySelector('.hbar .hfill').getAttribute('width')"); ok('L5 hold bar filling', fw>5, fw)
            if lv==5 and st['s']=='play' and 18.3<c<18.8 and 'rest' not in got:
                got['rest']=1; pg.screenshot(path=SH+'w2_%s_L5_rest.png'%TAG)
                say=pg.inner_text('#pSay'); ok('L5 rest cat say', 'Cat nap' in say, say)
                ok('L5 rest cat on staff', pg.evaluate("document.querySelectorAll('.rest .napcat').length")>=2)
            if lv==8 and st['s']=='play' and 12.3<c<12.8 and 'mid' not in got:
                got['mid']=1; pg.screenshot(path=SH+'w2_%s_L8_play.png'%TAG)
            if lv==2 and st['s']=='play' and 10.4<c<10.9 and 'mid' not in got:
                got['mid']=1; pg.screenshot(path=SH+'w2_%s_L2_play.png'%TAG)
        if shots and mode=='late' and st['s']=='play' and 9.2<c<9.5 and 'late' not in got:
            got['late']=1; pg.screenshot(path=SH+'w2_%s_L%d_late.png'%(TAG,lv))
        if shots and mode=='skip' and st['s']=='play' and 9.2<c<9.5 and 'skip' not in got:
            got['skip']=1; pg.screenshot(path=SH+'w2_%s_L%d_skip.png'%(TAG,lv))
        if st['s']=='move' and not moved:
            moved=True; time.sleep(0.5)
            c1=pg.evaluate("__rhythmClock()"); time.sleep(0.7); c2=pg.evaluate("__rhythmClock()")
            ok('L%d %s move overlay open, playhead paused'%(lv,mode), pg.evaluate("document.querySelector('#ovMove').classList.contains('show')") and abs(c1-c2)<1e-6, (c1,c2))
            if shots: pg.screenshot(path=SH+'w2_%s_L%d_move.png'%(TAG,lv))
            pg.click('#mvReady'); time.sleep(0.4)
            ok('L%d %s fresh count-in after move'%(lv,mode), pg.evaluate("Rhythm.state")=='count' and pg.evaluate("document.querySelector('#pCount').classList.contains('show')"))
            if shots: pg.screenshot(path=SH+'w2_%s_L%d_move_countin.png'%(TAG,lv))
        time.sleep(0.12)
    pg.wait_for_timeout(1700)
    fin=pg.evaluate("Rhythm.finished"); shown=pg.evaluate("document.querySelector('#ovEnd').classList.contains('show')")
    ok('L%d %s results shown'%(lv,mode), fin and shown)
    res=pg.evaluate("({c:Rhythm.counts,s:Rhythm.stats(),st:Store.d.stars2[%d]||0})"%lv)
    drops=sum(1 for i in range(len(clocks)-1) if clocks[i+1]<clocks[i]-1e-9)
    mono=drops<=(1 if moved else 0)
    ok('L%d %s playhead kept going (clock monotonic)'%(lv,mode), mono)
    if shots: pg.screenshot(path=SH+'w2_%s_L%d_results_%s.png'%(TAG,lv,mode))
    print('   ',lv,mode,json.dumps(res), flush=True)
    pg.evaluate("Celeb.hide()")
    return res
with sync_playwright() as p:
    b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    ctx=b.new_context(viewport={'width':W,'height':H}, has_touch=True); pg=ctx.new_page()
    pg.on('console', lambda m: errs.append((m.type,m.text)) if m.type in('error','warning') else None)
    pg.on('pageerror', lambda e: errs.append(('pageerror',str(e))))
    pg.goto(URL); pg.wait_for_timeout(700)
    ok('World 2 levels loaded', pg.evaluate("LEVELS2.length")==12)
    pg.click('[data-act=map]'); pg.wait_for_timeout(700)
    pg.click('.wtab[data-w="2"]'); pg.wait_for_timeout(900); pg.screenshot(path=SH+'w2_%s_map.png'%TAG)
    ok('world remembered', pg.evaluate("Store.d.world")==2)
    ok('12 stops on map', pg.evaluate("document.querySelectorAll('.stone').length")==12)
    pg.click('.stop[data-lv="2"]'); pg.wait_for_timeout(500); pg.screenshot(path=SH+'w2_%s_pick.png'%TAG)
    ok('picker has two buttons + 3 speeds', pg.evaluate("document.querySelectorAll('#ovPick [data-pk]').length")==3 and pg.evaluate("document.querySelectorAll('#ovPick .spdbtn').length")==3)
    pg.click('.spdbtn[data-sp=walking]'); ok('speed remembered per level', pg.evaluate("Store.d.speed[2]")=='walking')
    pg.click('[data-pk=close]')
    # learn mode (wait mode) quick check on level 4
    pg.evaluate("Play.open(4,{world:2,mode:'learn'})"); pg.wait_for_timeout(500)
    pg.screenshot(path=SH+'w2_%s_learn.png'%TAG)
    n=0
    for _ in range(60):
        st=pg.evaluate("(function(){var s=Play.cur(); return s?{n:s.notes||null,f:Play.finished,mo:Play.moveOpen,t:s.type}:null})()")
        if not st or st['f']: break
        pg.evaluate("__feedNote(%s)"%json.dumps(st['n'] if len(st['n'])>1 else st['n'][0])); n+=1; pg.wait_for_timeout(110)
    pg.wait_for_timeout(1200)
    ok('learn mode L4 completes (%d notes)'%n, pg.evaluate("Play.finished") and pg.evaluate("document.querySelector('#ovEnd').classList.contains('show')"))
    pg.evaluate("Celeb.hide()")
    LV=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else [2,5,8,11]
    for lv in LV:
        r=run_level(pg,lv,'perfect',shots=True)
        ok('L%d perfect: 3 stars'%lv, r['s']['stars']==3, r['s'])
        ok('L%d perfect: ~100%% on time'%lv, r['s']['pct']>=95, r['s']['pct'])
        r=run_level(pg,lv,'late',shots=True)
        ok('L%d late: late marks + fewer stars'%lv, r['c']['late']>0 and r['s']['stars']<3, r['c'])
        r=run_level(pg,lv,'skip',shots=True)
        ok('L%d skip: missed marks, results shown'%lv, r['c']['missed']>0 and r['s']['stars']<3, r['c'])
    ok('cat stickers unlocked', pg.evaluate("Store.d.cats.length")>=1+len(LV), pg.evaluate("Store.d.cats.join(',')"))
    ok('stars2 saved', len(pg.evaluate("Object.keys(Store.d.stars2)"))==len(LV), pg.evaluate("JSON.stringify(Store.d.stars2)"))
    # latency compensation: mic-source notes arriving 90ms late still count as on time
    r=run_level(pg,2,'perfect',opts={'delayMs':90,'src':'mic'})
    ok('L2 mic latency 90ms compensated', r['s']['pct']>=95, r['s']['pct'])
    # auto-tune
    pg.evaluate("nav('home')"); pg.wait_for_timeout(300)
    pg.click('[data-act=settings]'); pg.wait_for_timeout(500); pg.screenshot(path=SH+'w2_%s_settings.png'%TAG)
    ok('settings has timing delay slider 0-250', pg.evaluate("(function(){var r=document.querySelector('#lat');return r&&r.min=='0'&&r.max=='250'&&r.value=='90'})()"))
    ok('click sound default off', pg.evaluate("Store.d.click")==False and not pg.evaluate("document.querySelector('.tog[data-tog=click]').classList.contains('on')"))
    pg.click('#tuneOpen'); pg.wait_for_timeout(400); pg.screenshot(path=SH+'w2_%s_autotune.png'%TAG)
    pg.click('#tuneGo'); pg.wait_for_timeout(1500)
    for i in range(8):
        pg.wait_for_function("document.querySelectorAll('#tuneRow .tb.on').length==1",timeout=3000)
        pg.wait_for_timeout(120); pg.evaluate("__feedNote(60,'mic')"); pg.wait_for_timeout(300)
        if i==3: pg.screenshot(path=SH+'w2_%s_autotune_run.png'%TAG)
    pg.wait_for_timeout(1500); pg.screenshot(path=SH+'w2_%s_autotune_done.png'%TAG)
    lat=pg.evaluate("Store.d.lat"); msg=pg.inner_text('#tuneMsg')
    ok('auto-tune set delay near 120ms', 90<=lat<=150, (lat,msg))
    pg.click('#tuneBack'); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('#lat').value=200; document.querySelector('#lat').dispatchEvent(new Event('input'))")
    ok('slider changes delay', pg.evaluate("Store.d.lat")==200)
    pg.click('#setDone')
    # collection
    pg.evaluate("nav('coll')"); pg.wait_for_timeout(600); pg.screenshot(path=SH+'w2_%s_collection.png'%TAG)
    ok('collection shows 26 cats', pg.evaluate("document.querySelectorAll('.stk').length")==26)
    # big concert celebration screenshot + boss level quick feed
    pg.evaluate("Store.d.speed[12]='running'; Play.open(12,{world:2,mode:'time'})"); wait_state(pg,'count',8000)
    pg.evaluate("Store.d.cats=CATS.concat(CATS2).map(function(c){return c.id})")
    pg.evaluate("(function(){"+AUTO+"})()"); pg.evaluate("__auto('perfect',{})")
    moved=False; t_end=time.time()+120
    while time.time()<t_end:
        st=pg.evaluate("({s:Rhythm.state,f:Rhythm.finished})")
        if st['f']: break
        if st['s']=='move' and not moved: moved=True; time.sleep(.5); pg.click('#mvReady')
        time.sleep(.15)
    pg.wait_for_timeout(2200); pg.screenshot(path=SH+'w2_%s_L12_finale.png'%TAG)
    ok('boss level finale shown', pg.evaluate("document.querySelector('#ovEnd').classList.contains('stagemode')") and pg.evaluate("Rhythm.stats().stars")==3, pg.evaluate("JSON.stringify(Rhythm.counts)"))
    ok('audience of cats', pg.evaluate("document.querySelectorAll('.aud').length")>=20)
    pg.evaluate("Celeb.hide()")
    # level 1 tap
    pg.evaluate("Store.d.speed[1]='running'; Play.open(1,{world:2,mode:'time'})"); wait_state(pg,'count',8000); pg.wait_for_timeout(300); pg.screenshot(path=SH+'w2_%s_L1_tap.png'%TAG)
    pg.evaluate("(function(){"+AUTO+"})()"); pg.evaluate("__auto('perfect',{})")
    t_end=time.time()+90
    while time.time()<t_end and not pg.evaluate("Rhythm.finished"): time.sleep(.3)
    pg.wait_for_timeout(1500)
    ok('L1 tap level 100%', pg.evaluate("Rhythm.stats().pct")>=95, pg.evaluate("JSON.stringify(Rhythm.counts)"))
    pg.screenshot(path=SH+'w2_%s_L1_results.png'%TAG)
    # world 1 map still there
    pg.evaluate("Celeb.hide()"); pg.evaluate("nav('map')"); pg.wait_for_timeout(500); pg.click('.wtab[data-w="1"]'); pg.wait_for_timeout(600); pg.screenshot(path=SH+'w2_%s_world1.png'%TAG)
    ok('world 1 map 14 stops', pg.evaluate("document.querySelectorAll('.stop:not(.stone)').length")==14)
    fails=[r for r in results if r.startswith('FAIL')]
    print('RESULT',TAG,'PASS',len(results)-len(fails),'FAIL',len(fails))
    print('CONSOLE', json.dumps(errs)[:1500])
    b.close()
