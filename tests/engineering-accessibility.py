from playwright.sync_api import sync_playwright
import json,os
origin=os.environ.get('BASE_URL','http://127.0.0.1:3211')
axe_path=os.environ['AXE_CORE_PATH']
issues=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
 for w,h in ((390,844),(1440,900)):
  for lang in ('ar','en'):
   c=b.new_context(viewport={'width':w,'height':h},has_touch=w<800);p=c.new_page()
   p.goto(origin+'/engineering',wait_until='networkidle');p.locator('[data-render-mode="webgl"]').wait_for(timeout=30000)
   if lang=='en':p.locator('.lang-btn').click();p.locator('html[lang=en]').wait_for()
   if w==390 and lang=='ar':
    canvas=p.locator('[data-render-mode] canvas');p.get_by_role('button',name='ديكور',exact=True).tap()
    assert p.locator('[data-testid=scene-json]').text_content().find('"interior"')>=0
    d=p.locator('[data-testid=drawer-toggle]');r=d.bounding_box();p.mouse.move(r['x']+r['width']/2,r['y']+r['height']/2);p.mouse.down();p.mouse.move(r['x']+r['width']/2,r['y']-40,steps=6);p.mouse.up()
    assert p.locator('[data-testid=engineering-workspace]').get_attribute('data-drawer')=='expanded'
    d.tap();assert p.locator('[data-testid=engineering-workspace]').get_attribute('data-drawer')=='balanced'
    print('PASS touch subject selection and pointer-drag drawer',flush=True)
   p.add_script_tag(path=axe_path)
   for tab in (['scene','camera','prompt'] if w<800 else ['camera','prompt']):
    p.locator(f'[data-testid={"tab" if w<800 else "desktop-tab"}-{tab}]').click()
    results=p.evaluate("""async()=>{const r=await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))}""")
    print(w,lang,tab,json.dumps(results),flush=True)
    if results:issues.append((w,lang,tab,results))
   c.close()
 b.close()
 assert not issues,issues
