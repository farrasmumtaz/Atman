"""Browser regression checks; execute with browser_exec helpers in scope.
Set CASE to fallback, progress, header, landscape, detail, or bottle before exec.
No additional browser dependency is required.
"""
import time
import json
from pathlib import Path


def viewport(width, height, path='/'):
    cdp('Emulation.setDeviceMetricsOverride', width=width, height=height,
        deviceScaleFactor=1, mobile=False)
    route, marker, fragment = path.partition('#')
    goto_url('http://localhost:3000' + route + '?qa=' + str(time.time_ns()) + (marker + fragment if marker else ''))
    wait_for_load()
    time.sleep(2)


def check(expression):
    result = js(expression)
    print(CASE, json.dumps(result))
    out = Path('C:/Atman/dogfood-output/ui-fixes')
    out.mkdir(parents=True, exist_ok=True)
    log = out / 'browser-results.json'
    entries = json.loads(log.read_text()) if log.exists() else []
    entries.append({'case': CASE, 'route': js('location.pathname'), **result})
    log.write_text(json.dumps(entries, indent=2))
    import shutil
    shutil.copyfile(capture_screenshot(), out / (CASE + '-' + js("location.pathname.replaceAll('/', '_')") + '.png'))
    assert result['pass'], result


if CASE == 'fallback':
    viewport(390, 844)
    js("document.querySelector('.story-ui button').click()")
    time.sleep(.5)
    check("""(() => { const r = document.querySelector('.story-fallback').getBoundingClientRect();
    return {pass:r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight,
    bounds:r.toJSON()}; })()""")
elif CASE == 'progress':
    viewport(390, 844)
    js("document.querySelector('.story-ui button').click()")
    time.sleep(.5)
    js('window.scrollTo(0,document.documentElement.scrollHeight)')
    time.sleep(.5)
    check("""(() => { const m=document.querySelector('.story-progress');
    return {pass:!m || Number(m.getAttribute('aria-valuenow'))>=99,
    value:m?.getAttribute('aria-valuenow')}; })()""")
elif CASE == 'header':
    viewport(320, 568, globals().get('ROUTE', '/'))
    check("""(() => { const b=document.querySelector('.brand-link').getBoundingClientRect();
    const n=document.querySelector('.site-header nav').getBoundingClientRect();
    const a=[...document.querySelectorAll('.site-header nav a')];
    return {pass:(n.top>=b.bottom+8 || n.left>=b.right+12) && a.every(a=>a.getBoundingClientRect().height<=46),
    brand:b.toJSON(),nav:n.toJSON(),heights:a.map(a=>a.getBoundingClientRect().height)}; })()""")
elif CASE == 'landscape':
    viewport(844, 390, '/#notes')
    time.sleep(1)
    check("""(() => { const c=document.querySelector('.story-note .story-copy').getBoundingClientRect();
    const h=document.querySelector('.site-header').getBoundingClientRect();
    const section=document.querySelector('.story-note').getBoundingClientRect();
    return {pass:c.top>=h.bottom+12 && c.bottom<=section.bottom-40,
    copy:c.toJSON(),header:h.toJSON(),section:section.toJSON()}; })()""")
elif CASE == 'detail':
    viewport(375, 667, '/#detail')
    check("""(() => { const c=document.querySelector('.story-detail-copy');
    const r=c.getBoundingClientRect(),s=c.closest('section').getBoundingClientRect();
    const pos=getComputedStyle(c).position;
    return {pass:pos==='relative' || pos==='static' || (r.bottom<=innerHeight-60 && r.top>=140),
    position:pos,copy:r.toJSON(),section:s.toJSON()}; })()""")
elif CASE == 'botanical':
    viewport(844, 390, '/#notes')
    check("""(() => { const a=document.querySelector('.story-note .note-art').getBoundingClientRect();
    const c=document.querySelector('.story-note .story-copy').getBoundingClientRect();
    return {pass:a.right<=c.left-12 || a.bottom<=c.top-12,art:a.toJSON(),copy:c.toJSON()}; })()""")
elif CASE == 'static-detail':
    viewport(375, 667, '/#detail')
    js("document.querySelector('.story-ui button').click()")
    time.sleep(.5)
    check("""(() => { const c=document.querySelector('.story-detail-copy');
    const offset=c.getBoundingClientRect().top-c.closest('section').getBoundingClientRect().top;
    return {pass:document.querySelector('.story-static')!==null && offset>=349,offset}; })()""")
elif CASE == 'bottle':
    viewport(375, 667, '/#notes')
    check("""(() => { const c=document.querySelector('.story-canvas').getBoundingClientRect();
    const h=document.querySelector('.site-header').getBoundingClientRect();
    const t=document.querySelector('.story-note .note-card').getBoundingClientRect();
    return {pass:c.top>=h.bottom+8 && c.bottom<=t.top-12,
    canvas:c.toJSON(),header:h.toJSON(),copy:t.toJSON()}; })()""")
else:
    raise ValueError(CASE)
