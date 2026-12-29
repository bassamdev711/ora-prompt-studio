"""Responsive workbench regression; run against a production build with Playwright."""
from playwright.sync_api import sync_playwright
import os, json, hashlib
origin=os.environ.get('BASE_URL','http://127.0.0.1:3211')
flags=['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']
def camera(p): return json.loads(p.locator('[data-testid=scene-json]').text_content())['camera']
def bound(p): return p.locator('[data-render-mode] [role=group]').bounding_box()
def frame(p): return p.locator('[data-render-mode] [role=group]')
def canvas_hash(p):
 p.wait_for_timeout(600)
 return hashlib.sha256(p.locator('[data-render-mode] canvas').screenshot()).hexdigest()
def viewport(p):
 return p.evaluate("""()=>({w:innerWidth,h:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,y:scrollY})""")
def inside(b,w,h): return b and b['width']>0 and b['height']>0 and b['x']>=-1 and b['y']>=-1 and b['x']+b['width']<=w+1 and b['y']+b['height']<=h+1
def same(a,b): return all(abs(a[k]-b[k])<2 for k in ('x','y','width','height'))
def test_ratio(p,ratio):
 b=bound(p);a,bn=map(int,ratio.split(':'));assert abs(b['width']/b['height']-a/bn)<.025,(b,ratio)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=flags)
 for w,h in ((320,568),(390,844),(430,932),(768,1024),(844,390),(1024,768),(1280,720),(1440,1000)):
  for locale in ('ar','en'):
   ctx=b.new_context(viewport={'width':w,'height':h},has_touch=w<=1060,permissions=['clipboard-read','clipboard-write'])
   p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
   p.goto(origin+'/engineering',wait_until='networkidle')
   p.locator('[data-render-mode="webgl"]').wait_for(timeout=25000)
   if locale=='en':p.locator('.lang-btn').click();p.locator('html[lang=en]').wait_for(state='attached')
   small=w<=1060
   if small:p.locator('[data-testid=tab-scene]').click()
   initial=bound(p);assert inside(initial,w,h),(w,h,locale,initial)
   assert inside(p.locator('[data-testid=copy-prompt]').bounding_box(),w,h)
   old=canvas_hash(p)
   p.get_by_role('button',name='ديكور' if locale=='ar' else 'Interior',exact=True).click()
   assert json.loads(p.locator('[data-testid=scene-json]').text_content())['subject']['kind']=='interior'
   for attempt in range(4):
    if canvas_hash(p)!=old:break
   else:
    p.screenshot(path='ora-ux-failed.png');raise AssertionError((w,h,locale,'subject selection did not visibly change viewport',initial))
   assert same(initial,bound(p)),(w,h,locale,'preview moved when subject changed')
   text=p.locator('[data-testid=camera-subject]').input_value()
   assert ('أثاث' in text if locale=='ar' else 'interior' in text),text
   p.locator('[data-testid=camera-subject]').fill('Custom description')
   p.get_by_role('button',name='شخص' if locale=='ar' else 'Person',exact=True).click()
   assert p.locator('[data-testid=camera-subject]').input_value()=='Custom description'
   # Inspect scene controls without moving the document or the stage.
   p.locator('[data-testid=scene-panel]').evaluate('(e)=>{e.scrollTop=e.scrollHeight}')
   assert same(initial,bound(p)) and viewport(p)['y']==0
   if small:
    p.locator('[data-testid=tab-camera]').click()
   assert p.locator('[data-testid=camera-panel]').is_visible()
   p.locator('[data-testid=jump-lens]').click()
   assert p.locator('#camera-lens h2').evaluate('(e)=>e===document.activeElement')
   p.locator('[data-testid=focal-85]').click();assert camera(p)['focalLengthMm']==85
   assert same(initial,bound(p)),(w,h,locale,'viewport moved on camera scroll')
   for ratio in ['9:16','16:9','3:2']:
    p.locator('[data-testid=aspect-'+ratio.replace(':','-')+']').click()
    p.wait_for_timeout(120);test_ratio(p,ratio);assert inside(bound(p),w,h)
   if small and h>w:
    p.locator('[data-testid=drawer-toggle]').click()
    assert p.locator('[data-testid=engineering-workspace]').get_attribute('data-drawer')=='expanded'
    assert inside(bound(p),w,h)
    p.locator('[data-testid=drawer-toggle]').click()
   p.locator('[data-testid=focus-view]').click()
   assert p.locator('[data-testid=engineering-workspace]').get_attribute('data-focus')=='true'
   assert inside(bound(p),w,h)
   assert not p.locator('[data-testid=camera-panel]').is_visible()
   p.keyboard.press('Escape');assert p.locator('[data-testid=camera-panel]').is_visible()
   p.locator('[data-testid=tab-prompt]' if small else '[data-testid=desktop-tab-prompt]').click()
   p.locator('[data-testid=scene-engine]').select_option('midjourney')
   assert '--ar 3:2' in p.locator('[data-testid=camera-prompt]').input_value()
   p.locator('[data-testid=copy-prompt]').click()
   assert '--ar 3:2' in p.evaluate('navigator.clipboard.readText()')
   assert inside(bound(p),w,h)
   info=viewport(p);assert info['sw']<=info['w']+1 and info['sh']<=info['h']+1 and info['y']==0,info
   if (w,h)==(390,844) and locale=='ar':
    p.screenshot(path='ora-ux-mobile-prompt.png')
    p.locator('[data-testid=tab-scene]').click();p.locator('[data-testid=scene-panel]').evaluate('(e)=>e.scrollTop=0')
    p.get_by_role('button',name='ديكور',exact=True).click()
    p.get_by_role('button',name='استخدم مثالًا',exact=True).click()
    p.screenshot(path='ora-ux-mobile-scene.png')
    p.locator('[data-testid=tab-camera]').click();p.locator('[data-testid=camera-panel]').evaluate('(e)=>e.scrollTop=0')
    p.screenshot(path='ora-ux-mobile-camera.png')
   if (w,h)==(1440,1000) and locale=='en':
    p.locator('[data-testid=desktop-tab-camera]').click();p.locator('[data-testid=camera-panel]').evaluate('(e)=>e.scrollTop=0');p.locator('[data-testid=scene-panel]').evaluate('(e)=>e.scrollTop=0')
    p.screenshot(path='ora-ux-desktop.png')
   assert not errors,errors
   print('PASS',w,h,locale,'preview stable, actual interior geometry, custom description, tabs, ratios, focus, copy, no document scroll',flush=True)
   ctx.close()
 b.close()
