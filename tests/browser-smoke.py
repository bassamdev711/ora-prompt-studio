from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-zygote'])
 origin=os.environ.get('BASE_URL','http://127.0.0.1:3000')
 c=b.new_context(viewport={'width':390,'height':844},has_touch=True,permissions=['clipboard-read','clipboard-write']);page=c.new_page()
 errors=[];console_errors=[];offline=[False];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:console_errors.append(m.text) if m.type=='error' and not offline[0] else None)
 page.goto(origin,wait_until='networkidle');assert page.title().startswith('OraPrompt');assert page.locator('html').get_attribute('dir')=='rtl';assert page.locator('.cat-card').count()==4
 assert page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--primary').trim().toLowerCase()")=='#00ff41'
 page.evaluate('document.fonts.ready');assert page.evaluate("document.fonts.check('600 22px IBM Plex Sans Arabic','هندس خيالك')")
 page.locator('.cat-card').first.click();page.locator('#subject').wait_for();assert not page.locator('.full').is_enabled()
 page.locator('#subject').fill('Perfume bottle <b>safe text</b>');page.locator('[data-testid=classic-tab-details]').tap();page.locator('.option-card').filter(has_text='أمامية').first.tap();assert 'front view' in page.locator('#output').input_value()
 assert 'safe text' in page.locator('#output').input_value();assert not page.locator('#output b').count()
 assert page.locator('.active-list button').count()==1;page.locator('.active-list button').first.click();assert page.locator('.active-list button').count()==0;assert 'front view' not in page.locator('#output').input_value()
 page.locator('.option-card').filter(has_text='أمامية').first.click();assert page.locator('.mobile-actionbar .primary').is_enabled();page.locator('.mobile-actionbar .primary').tap();page.locator('.mobile-actionbar .copy-feedback').wait_for(state='visible')
 page.locator('[data-testid=classic-tab-subject]').click();page.get_by_role('button',name='Midjourney',exact=True).click();page.locator('[data-testid=classic-tab-details]').click();page.locator('[data-testid=studio-group]').select_option('ratio');page.locator('.option-card').filter(has_text='9:16').click();assert '--ar 9:16' in page.locator('#output').input_value()
 page.locator('[data-testid=classic-tab-prompt]').click();page.locator('#output').fill('Edited prompt for test');page.locator('.full').click();assert page.evaluate('navigator.clipboard.readText()')=='Edited prompt for test';page.get_by_role('button',name='حفظ',exact=True).click()
 page.locator('.lang-btn').click();assert page.locator('html').get_attribute('dir')=='ltr';assert page.locator('#subject').input_value().startswith('Perfume');page.evaluate('document.fonts.ready');assert page.evaluate("document.fonts.check('600 22px Space Grotesk','Engineer') && document.fonts.check('400 14px JetBrains Mono','prompt')")
 page.reload(wait_until='networkidle');assert page.locator('html').get_attribute('dir')=='ltr';assert page.locator('#output').input_value()=='Edited prompt for test'
 page.locator('nav a[href="/favorites"]').click();page.locator('.favorite').first.wait_for();assert page.locator('.favorite').count()==1;page.get_by_role('textbox',name='Search saved prompts').fill('zzzznotfound');assert page.locator('.favorite').count()==0;page.get_by_role('textbox',name='Search saved prompts').fill('Perfume');assert page.locator('.favorite').count()==1;page.get_by_role('button',name='Open & edit',exact=True).click();assert page.locator('#output').input_value()=='Edited prompt for test'
 page.locator('[data-testid=classic-tab-prompt]').click();page.locator('#prompt-result').get_by_role('button',name='Reset',exact=True).click();page.locator('[data-testid=classic-tab-subject]').click();assert page.locator('#subject').input_value()=='';assert not page.locator('.full').is_enabled()
 for name in ('Cinematic','Character','Interior','Commercial'):
  page.locator('.category-selector').get_by_role('button',name=name,exact=True).click()
  assert page.locator('.category-selector .active').inner_text()==name
  if name=='Character':assert page.locator('#studio-group option[value=pose]').count()==1
  else:assert page.locator('#studio-group option[value=pose]').count()==0
 page.locator('#subject').fill('product')
 page.locator('[data-testid=classic-tab-details]').click();page.locator('#studio-group').select_option('light')
 page.get_by_role('button',name='Golden hour',exact=True).click()
 page.locator('#studio-group').select_option('mood')
 page.get_by_role('button',name='Cool',exact=True).click()
 assert page.locator('.warning').filter(has_text='Golden lighting').count()==1
 page.locator('nav a[href="/about"]').click();page.locator('.about-grid').wait_for()
 page.locator('nav a[href="/"]').click();page.locator('.cat-card').first.wait_for()
 page.evaluate('navigator.serviceWorker.ready');page.wait_for_function('navigator.serviceWorker.controller !== null')
 assert page.evaluate("(async()=>{const c=await caches.open('oraprompt-v1.0.0-workbench-v1');return (await c.keys()).filter(r=>r.url.includes('/fonts/')&&r.url.endsWith('.woff2')).length===10})()")
 page.locator('nav a[href="/studio"]').click();page.locator('#subject').wait_for()
 page.wait_for_timeout(500)
 offline[0]=True;c.set_offline(True);page.reload(wait_until='domcontentloaded');page.locator('#subject').fill('Offline prompt');assert 'Offline prompt' in page.locator('#output').input_value()
 print('PASS mobile Arabic/English, categories, validation, editing, clipboard, favorites, persistence, warning, offline',flush=True)
 c.set_offline(False);offline[0]=False;page.close();c.close()
 assert not console_errors,console_errors
 for w in (320,390,768,1024,1440):
  c=b.new_context(viewport={'width':w,'height':900});page=c.new_page();route_errors=[];page.on('pageerror',lambda e:route_errors.append(str(e)));page.on('console',lambda m:route_errors.append(m.text) if m.type=='error' else None);
  for locale in ('ar','en'):
   page.goto(origin,wait_until='networkidle')
   if page.locator('html').get_attribute('lang')!=locale:page.locator('.lang-btn').click()
   for route in ('/','/studio','/favorites','/about'):
    page.goto(origin+route,wait_until='domcontentloaded');page.locator(f'html[lang="{locale}"]').wait_for(state='attached');page.wait_for_timeout(100)
    widths=page.evaluate('({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})')
    assert widths['scroll']<=widths['client']+1,(w,route,widths)
    if route=='/studio':assert page.locator('.mobile-actionbar').is_visible()
    assert page.locator('header nav a').count()==5
    for old in ('/','/studio','/favorites','/about'):assert page.locator('header nav a[href="'+old+'"]').count()==1
    if w<=620:
     logo=page.locator('.header>a').bounding_box();lang=page.locator('.lang-btn').bounding_box();assert abs((logo['y']+logo['height']/2)-(lang['y']+lang['height']/2))<=1,(w,logo,lang)
  if w==390:page.goto(origin+'/studio',wait_until='networkidle');page.screenshot(path='ora-mobile.png',full_page=False)
  if w==1440:page.goto(origin,wait_until='networkidle');page.screenshot(path='ora-desktop.png',full_page=False)
  assert not route_errors,route_errors
  page.close();c.close()
 print('PASS 40 viewport/route/language combinations',flush=True)
 c=b.new_context();page=c.new_page();page.goto(origin,wait_until='domcontentloaded');page.evaluate("localStorage.setItem('oraprompt:state:v1','{invalid json')");page.reload(wait_until='networkidle');assert page.locator('.cat-card').count()==4
 page.evaluate("localStorage.setItem('oraprompt:state:v1',JSON.stringify({version:1,locale:'en',input:{category:'commercial',subject:'a',engine:'chatgpt',selections:{}},favorites:[{id:'a',name:'bad',text:'bad'}]}))")
 page.goto(origin+'/favorites',wait_until='networkidle');assert page.locator('.favorite').count()==0
 print('PASS corrupted storage recovery',flush=True)
 assert not errors,errors
 b.close()
