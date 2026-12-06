# Beam + Click button check. Run: python3 dev/test/beams.py   (screenshots in /home/claude/shots/)
import json, os, sys
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL='file://'+os.path.abspath(os.path.join(HERE,'..','..','index.html'))
SH='/home/claude/shots/'; os.makedirs(SH,exist_ok=True)
errs=[]; res=[]
def ok(n,c,i=''): res.append(('PASS' if c else 'FAIL')+' '+n+' '+str(i))
SONG=int(os.environ.get('SONG','5'))
with sync_playwright() as p:
    b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    for TAG,(w,h) in (('land',(1180,820)),('port',(820,1180))):
        ctx=b.new_context(viewport={'width':w,'height':h}, has_touch=True); pg=ctx.new_page()
        pg.on('console', lambda m: errs.append((TAG,m.type,m.text)) if m.type in('error','warning') else None)
        pg.on('pageerror', lambda e: errs.append((TAG,'pageerror',str(e))))
        pg.goto(URL); pg.wait_for_timeout(500)
        ok(TAG+' click default on', pg.evaluate("Store.d.click===true"))
        pg.evaluate("Play.open(%d,{world:3,mode:'time',demo:true})"%SONG); pg.wait_for_timeout(900)
        pg.evaluate("Rhythm.stopAll()")
        nb=pg.evaluate("document.querySelectorAll('#pRStaff .nbeam').length"); ok(TAG+' beams drawn',nb>0,nb)
        ok(TAG+' beamed eighths have fewer flags', pg.evaluate("document.querySelectorAll('#pRStaff .nt .flag').length")<pg.evaluate("document.querySelectorAll('#pRStaff .nt').length"))
        for pgi in (0,1,2):
            if pgi < pg.evaluate("Rhythm.rs.pages.length"):
                pg.evaluate("Rhythm.rs.goPage(%d,true)"%pgi); pg.wait_for_timeout(250)
                pg.screenshot(path=SH+'beams_%s%s.png'%(TAG,'' if pgi==0 else pgi))
        # click chip
        pg.evaluate("Play.open(%d,{world:3,mode:'time'})"%SONG); pg.wait_for_timeout(600)
        before=pg.evaluate("Store.d.click"); pg.click('#clkChip'); after=pg.evaluate("Store.d.click")
        ok(TAG+' Click button toggles', before!=after, '%s->%s %s'%(before,after,pg.inner_text('#clkChip')))
        pg.screenshot(path=SH+'beams_%s_clickoff.png'%TAG)
        pg.click('#clkChip'); ok(TAG+' toggles back', pg.evaluate("Store.d.click")==before)
        pg.screenshot(path=SH+'beams_%s_click.png'%TAG)
        pg.evaluate("Rhythm.stopAll()"); ctx.close()
    b.close()
print('\n'.join(res)); print('CONSOLE', json.dumps(errs,indent=1)[:3000]); sys.exit(1 if any(r.startswith('FAIL') for r in res) or errs else 0)
