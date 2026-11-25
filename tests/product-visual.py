"""Run with browser_exec: rendered product image first, 3D on request."""
import time,json
from pathlib import Path
cdp('Emulation.setDeviceMetricsOverride',width=390,height=844,deviceScaleFactor=1,mobile=False)
goto_url(f'http://localhost:3000/products/atman?visualqa={time.time_ns()}')
wait_for_load()
time.sleep(2)
r=js("({pass:!!document.querySelector('.product-visual img') && !document.querySelector('canvas') && !!document.querySelector('.product-visual button'),poster:!!document.querySelector('.product-visual img'),canvas:!!document.querySelector('canvas')})")
print('render-first',r)
assert r['pass'],r
js("document.querySelector('.product-visual button').click()")
time.sleep(4)
r=js("({pass:!!document.querySelector('.product-visual canvas') && !!document.querySelector('.product-visual-close'),canvas:!!document.querySelector('.product-visual canvas')})")
print('3d-on-request',r)
assert r['pass'],r
js("document.querySelector('.product-visual-close').click()")
time.sleep(.5)
r=js("({pass:!document.querySelector('canvas') && document.activeElement?.textContent.includes('3D') && !!document.querySelector('.product-visual img')})")
print('return-to-render',r)
assert r['pass'],r
Path('C:/Atman/dogfood-output/notes-redesign/product-visual.json').write_text(json.dumps(r,indent=2))
