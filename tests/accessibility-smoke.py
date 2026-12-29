from playwright.sync_api import sync_playwright
import json,os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-zygote'])
 origin=os.environ.get('BASE_URL','http://127.0.0.1:3000'); axe=os.environ['AXE_CORE_PATH']
 issues=[]
 for w in (390,1440):
  ctx=b.new_context(viewport={'width':w,'height':900});page=ctx.new_page();errs=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
  for locale in ('ar','en'):
   page.goto(origin,wait_until='networkidle')
   if page.locator('html').get_attribute('lang')!=locale:page.locator('.lang-btn').click()
   for route in ('/','/studio','/favorites','/about'):
    page.goto(origin+route,wait_until='networkidle');page.locator(f'html[lang="{locale}"]').wait_for(state='attached')
    page.evaluate('document.fonts.ready')
    page.add_script_tag(path=axe)
    result=page.evaluate("async()=>await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})")
    bad=[{'id':v['id'],'nodes':[{'target':n['target'],'summary':n.get('failureSummary')} for n in v['nodes']]} for v in result['violations']]
    print(w,locale,route,'violations',len(bad),flush=True)
    if bad:issues.append([w,locale,route,bad])
    if route=='/studio':
     print('fonts loaded',page.evaluate("Array.from(document.fonts).filter(f=>f.status==='loaded').map(f=>f.family)"),flush=True)
     assert page.evaluate("getComputedStyle(document.querySelector('#output')).fontFamily.includes('JetBrains Mono')")
     page.locator('[data-testid=classic-tab-details]').click()
     for panel in (['details','prompt'] if w==390 else ['details']):
      if panel=='prompt':page.locator('[data-testid=classic-tab-prompt]').click()
      r=page.evaluate("async()=>await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})")
      extra=[{'id':v['id'],'nodes':[n['target'] for n in v['nodes']]} for v in r['violations']]
      print(w,locale,route,panel,'violations',len(extra),flush=True)
      if extra:issues.append([w,locale,route,panel,extra])
   if locale=='ar':page.goto(origin+'/studio',wait_until='networkidle');page.locator('#subject').fill('زجاجة عطر على سطح نظيف');page.locator('[data-testid=classic-tab-details]').click();page.locator('#studio-group').select_option('angle');page.locator('.option-card').filter(has_text='ثلاثة أرباع').first.click();page.locator('#studio-group').select_option('light');page.locator('.option-card').filter(has_text='استوديو').first.click();page.screenshot(path=f'ora-v1-studio-ar-{w}.png')
   else:page.goto(origin,wait_until='networkidle');page.screenshot(path=f'ora-v1-home-en-{w}.png')
  print('console errors:',errs,flush=True);assert not errs,errs
  ctx.close()
 print(json.dumps(issues,ensure_ascii=False,indent=2));assert not issues,issues
 b.close()
