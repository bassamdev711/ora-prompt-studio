from playwright.sync_api import sync_playwright
import json,statistics,os,time
rev=os.environ.get('BRANCH_URL','http://127.0.0.1:3214');base=os.environ.get('BASELINE_URL','http://127.0.0.1:3213')
flags=['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox','--enable-precise-memory-info']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=flags)
 results=[]
 for tag,origin,routes in [('baseline',base,['/','/studio']),('phase1',rev,['/','/studio','/engineering'])]:
  for route in routes:
   c=b.new_context(viewport={'width':1440,'height':900},service_workers='block')
   page=c.new_page();errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
   start=time.perf_counter();page.goto(origin+route,wait_until='networkidle')
   if route=='/engineering':page.locator('[data-render-mode="webgl"]').wait_for(timeout=20000)
   elapsed=(time.perf_counter()-start)*1000
   d=page.evaluate(r"""()=>{const js=performance.getEntriesByType('resource').filter(r=>r.name.includes('/_next/static/')&&/\.js(?:\?|$)/.test(r.name)); const nav=performance.getEntriesByType('navigation')[0]; return {jsCount:js.length,encodedJSBytes:js.reduce((n,r)=>n+r.encodedBodySize,0),transferJSBytes:js.reduce((n,r)=>n+r.transferSize,0),scripts:js.map(r=>new URL(r.name).pathname),domContentLoadedMs:Math.round(nav.domContentLoadedEventEnd),heapBytes:performance.memory?.usedJSHeapSize??null}}""")
   d.update(tag=tag,route=route,networkIdleMs=round(elapsed),pageErrors=errs)
   results.append(d);print(json.dumps(d),flush=True);c.close()
 # Camera interaction measurements sampled in a software-rendered local browser, not device FPS.
 c=b.new_context(viewport={'width':1440,'height':900},service_workers='block');page=c.new_page();page.goto(rev+'/engineering',wait_until='networkidle');page.locator('[data-render-mode="webgl"]').wait_for();page.wait_for_timeout(200)
 frame=page.locator('[data-render-mode] [role=group]').bounding_box()
 page.evaluate("""()=>{window.__sample=[];window.__run=true;let prev=performance.now();const tick=(t)=>{window.__sample.push(t-prev);prev=t;if(window.__run)requestAnimationFrame(tick)};requestAnimationFrame(tick)}""")
 x=frame['x']+frame['width']/2;y=frame['y']+frame['height']/2
 st=time.perf_counter();page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+80,y+40,steps=36);page.mouse.up()
 wall=round((time.perf_counter()-st)*1000);page.wait_for_timeout(200);times=page.evaluate("()=>{window.__run=false;return window.__sample.filter(x=>x>=0)}")
 vals=sorted(times);print('INTERACTION',json.dumps({'sampleCount':len(vals),'medianRafIntervalMs':round(statistics.median(vals),2),'p95RafIntervalMs':round(vals[min(len(vals)-1,int(.95*len(vals)))],2),'scriptedDragWallMs':wall}),flush=True)
 # Cycle route via client-side nav; heap measures JS only, not VRAM. 
 heaps=[]
 for i in range(10):
  page.locator('header nav a[href="/"]').click();page.locator('[data-testid=engineering-workspace]').wait_for(state='detached')
  page.locator('header nav a[href="/engineering"]').click();page.locator('[data-render-mode="webgl"]').wait_for(timeout=20000)
  if i in (0,4,9):heaps.append([i+1,page.evaluate('performance.memory?.usedJSHeapSize??null')])
 print('HEAP CYCLES',json.dumps(heaps),flush=True)
 c.close();b.close()
