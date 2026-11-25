"""Run via Hermes browser_exec helpers; checks the editorial notes layout."""
import json
import time
import shutil
from pathlib import Path

out=Path('C:/Atman/dogfood-output/notes-redesign')
out.mkdir(parents=True,exist_ok=True)
results=[]
for w,h in [(1440,900),(768,1024),(390,844),(375,667),(320,568),(844,390)]:
    cdp('Emulation.setDeviceMetricsOverride',width=w,height=h,deviceScaleFactor=1,mobile=False)
    goto_url(f'http://localhost:3000/?notesqa={time.time_ns()}#notes-flower')
    wait_for_load()
    time.sleep(2)
    result=js("""(() => {
      const section=document.querySelector('#notes-flower');
      const card=section?.querySelector('.note-card');
      const art=section?.querySelector('.note-art');
      const copy=section?.querySelector('.story-copy');
      const a=art?.getBoundingClientRect(),c=(innerWidth<768 ? section?.querySelector('.note-heading') : copy)?.getBoundingClientRect();
      const horizontal=document.querySelector('.notes-horizontal')!==null;
      const distance=a&&c ? (c.left>=a.right ? c.left-a.right : c.top-a.bottom) : null;
      const compact = innerWidth<768 || (a.left>=innerWidth*.4 && distance<=28);
      const backdrop=getComputedStyle(document.querySelector('.notes-journey')).backgroundColor;
      return {pass:!!card && card.contains(art) && card.contains(copy) && !horizontal && !section.inert && distance>=15 && distance<=28 && compact && backdrop==='rgba(0, 0, 0, 0)' && document.documentElement.scrollWidth<=innerWidth,
        grouped:!!card,horizontal,distance,art:a?.toJSON(),copy:c?.toJSON()};
    })()""")
    results.append({'viewport':[w,h],**result})
    (out/'layout-results.json').write_text(json.dumps(results,indent=2))
    shutil.copyfile(capture_screenshot(),out/f'notes-{w}x{h}.png')
    print(w,h,result)
    assert result['pass'],result
print('NOTES LAYOUT PASS',len(results))
