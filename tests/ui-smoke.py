"""Execute via browser_exec with its standard helpers in scope."""
import json
import time
import shutil
from pathlib import Path
out = Path('C:/Atman/dogfood-output/ui-fixes')
out.mkdir(parents=True, exist_ok=True)
results = []


def load(w, h, route='/'):
    cdp('Emulation.setDeviceMetricsOverride',width=w,height=h,deviceScaleFactor=1,mobile=False)
    route, mark, fragment = route.partition('#')
    goto_url('http://localhost:3000'+route+'?qa='+str(time.time_ns())+(mark+fragment if mark else ''))
    wait_for_load()
    time.sleep(2)


def record(name, expression):
    result=js(expression)
    errors=js('window.__qaErrors || []')
    print(name,json.dumps(result),'errors',errors)
    results.append({'name':name,**result,'errors':errors})
    (out/'smoke-results.json').write_text(json.dumps(results,indent=2))
    shutil.copyfile(capture_screenshot(),out/(name+'.png'))
    assert result['pass'] and not errors,(name,result,errors)


for w,h in [(1440,900),(768,1024),(390,844)]:
    load(w,h,'/#notes-flower')
    record(f'notes-middle-{w}',"""(() => { const panel=document.querySelector('#notes-flower'),r=panel.querySelector('.note-heading').getBoundingClientRect();
    const header=document.querySelector('.site-header').getBoundingClientRect();
    return {pass:!panel.inert && !!panel.querySelector('.note-card') && r.top>=header.bottom+8 && r.right<=innerWidth && !document.querySelector('.notes-horizontal'),copy:r.toJSON(),layout:document.querySelector('.notes-journey').className}; })()""")
    # Real keyboard activation of native notes anchors.
    js("document.querySelector('#notes-flower .note-navigation a[href=\"#notes-wood\"]').focus()")
    cdp('Input.dispatchKeyEvent',type='keyDown',key='Enter',code='Enter',windowsVirtualKeyCode=13)
    cdp('Input.dispatchKeyEvent',type='keyUp',key='Enter',code='Enter',windowsVirtualKeyCode=13)
    time.sleep(2)
    record(f'notes-keyboard-{w}',"""({pass:location.hash==='#notes-wood' && !document.querySelector('#notes-wood').inert,hash:location.hash})""")

for w,h in [(375,667),(390,844),(320,568)]:
    load(w,h,'/#detail')
    js("window.scrollBy(0,document.querySelector('.story-detail-copy .text-link').getBoundingClientRect().top-innerHeight/2)")
    time.sleep(1)
    record(f'detail-cta-{w}',"""(() => {let r=document.querySelector('.story-detail-copy .text-link').getBoundingClientRect();return {pass:r.top>140 && r.bottom<innerHeight-60,cta:r.toJSON()}})()""")

load(844,390,'/#notes-flower')
record('landscape-middle',"""(() => {const c=document.querySelector('#notes-flower .story-copy').getBoundingClientRect();return {pass:c.top>=145 && !document.querySelector('#notes-flower').inert,copy:c.toJSON()}})()""")

load(390,844)
cdp('Emulation.setEmulatedMedia',features=[{'name':'prefers-reduced-motion','value':'reduce'}])
time.sleep(1)
record('reduced-motion-mobile',"""(() => { const f=document.querySelector('.story-fallback').getBoundingClientRect();return {pass:!document.querySelector('canvas') && !document.querySelector('.story-progress') && document.querySelector('.story-ui button').disabled && ![...document.querySelectorAll('.story-note')].some(p=>p.inert) && f.right<=innerWidth && f.bottom<=innerHeight,bounds:f.toJSON()}})()""")
cdp('Emulation.setEmulatedMedia',features=[{'name':'prefers-reduced-motion','value':'no-preference'}])
load(1440,900)
js("document.querySelector('.story-ui button').click()")
time.sleep(.5)
record('static-desktop',"""(() => {const r=document.querySelector('.story-fallback').getBoundingClientRect();return {pass:r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight && !document.querySelector('canvas'),bounds:r.toJSON()}})()""")

load(320,568)
record('hero-320',"""({pass:document.documentElement.scrollWidth<=innerWidth,width:document.documentElement.scrollWidth})""")
for route in ['/products/atman','/products/senja','/products/hening','/products/audit-tidak-ada']:
    load(1440,900,route)
    record(route.rsplit('/',1)[-1],"""({pass:document.querySelector('h1')!==null && document.documentElement.scrollWidth<=innerWidth,title:document.querySelector('h1')?.textContent})""")
    if route.endswith('/atman'):
        js("document.querySelector('[role=tab]').focus()")
        cdp('Input.dispatchKeyEvent',type='keyDown',key='ArrowRight',code='ArrowRight',windowsVirtualKeyCode=39)
        cdp('Input.dispatchKeyEvent',type='keyUp',key='ArrowRight',code='ArrowRight',windowsVirtualKeyCode=39)
        time.sleep(.3)
        record('product-tabs-keyboard',"""({pass:document.querySelector('[role=tab][aria-selected=true]')?.textContent.includes('Middle'),selected:document.querySelector('[role=tab][aria-selected=true]')?.textContent})""")
print('SMOKE COMPLETE',len(results))
