import re, os
HERE=os.path.dirname(os.path.abspath(__file__))
S=os.path.join(HERE,'src')+os.sep
OUT=os.path.join(HERE,'..','index.html')
r=lambda n:open(S+n).read()
js=''.join(r(n)+'\n' for n in ['detector.js','cats.js','music.js','repertoire.js','replevels.js','audio.js','staff.js','app1.js','app2.js','rhythm.js','app3.js'])
js=js.replace("if (typeof module !== 'undefined') module.exports = Det;","")
paws='<svg class="pawbg" aria-hidden="true"><defs><pattern id="pp" width="150" height="150" patternUnits="userSpaceOnUse"><g fill="#f7e2cb" transform="translate(30 34) rotate(-20)"><ellipse cy="6" rx="9" ry="7.5"/><circle cx="-10" cy="-4" r="3.8"/><circle cx="-3.5" cy="-10" r="3.8"/><circle cx="3.5" cy="-10" r="3.8"/><circle cx="10" cy="-4" r="3.8"/></g><g fill="#f7e2cb" transform="translate(108 106) rotate(18) scale(.8)"><ellipse cy="6" rx="9" ry="7.5"/><circle cx="-10" cy="-4" r="3.8"/><circle cx="-3.5" cy="-10" r="3.8"/><circle cx="3.5" cy="-10" r="3.8"/><circle cx="10" cy="-4" r="3.8"/></g></pattern></defs><rect width="100%" height="100%" fill="url(#pp)"/></svg>'
html='''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default"><meta name="apple-mobile-web-app-title" content="Caty Piano">
<meta name="theme-color" content="#fff7ec"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png"><link rel="icon" type="image/png" href="icons/icon-192.png"><link rel="manifest" href="manifest.webmanifest"><title>Caty Piano</title>
<style>'''+r('style.css')+r('style2.css')+'''</style></head><body>'''+paws+'''
<div id="app"></div><div class="ov" id="ovMove"></div><div class="ov" id="ovSet"></div><div class="ov" id="ovEnd"></div><div class="ov" id="ovPick"></div><div class="toast" id="toast"></div>
<script>
'use strict';
'''+js+'''
</script></body></html>'''
open(OUT,'w').write(html)
print(len(html))
