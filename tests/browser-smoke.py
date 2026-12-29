from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-zygote'])
 origin=os.environ.get('BASE_URL','http://127.0.0.1:3000')
 c=b.new_context(viewport={'width':390,'height':844},permissions=['clipboard-read','clipboard-write']);page=c.new_page()
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(origin,wait_until='networkidle');assert page.title().startswith('OraPrompt');assert page.locator('html').get_attribute('dir')=='rtl';assert page.locator('.cat-card').count()==4
 page.locator('.cat-card').first.click();page.locator('#subject').wait_for();assert not page.locator('.full').is_enabled()
 page.locator('#subject').fill('Perfume bottle <b>safe text</b>');page.locator('.option-card').filter(has_text='أمامية').first.click();assert 'front view' in page.locator('#output').input_value()
 assert 'safe text' in page.locator('#output').input_value();assert not page.locator('#output b').count()
 page.get_by_role('button',name='Midjourney',exact=True).click();page.locator('.option-card').filter(has_text='9:16').click();assert '--ar 9:16' in page.locator('#output').input_value()
 page.locator('#output').fill('Edited prompt for test');page.locator('.full').click();assert page.evaluate('navigator.clipboard.readText()')=='Edited prompt for test';page.get_by_role('button',name='★ حفظ',exact=True).click()
 page.locator('.lang-btn').click();assert page.locator('html').get_attribute('dir')=='ltr';assert page.locator('#subject').input_value().startswith('Perfume')
 page.reload(wait_until='networkidle');assert page.locator('html').get_attribute('dir')=='ltr';assert page.locator('#output').input_value()=='Edited prompt for test'
 page.locator('nav a[href="/favorites"]').click();page.locator('.favorite').first.wait_for();assert page.locator('.favorite').count()==1;page.get_by_role('button',name='Open & edit',exact=True).click();assert page.locator('#output').input_value()=='Edited prompt for test'
 page.get_by_role('button',name='Reset',exact=True).click();assert page.locator('#subject').input_value()=='';assert not page.locator('.full').is_enabled()
 for name in ('Cinematic','Character','Interior','Commercial'):
  page.locator('.category-selector').get_by_role('button',name=name,exact=True).click()
  assert page.locator('.category-selector .active').inner_text()==name
  if name=='Character':assert page.locator('.group-toggle').filter(has_text='Pose').count()==1
  else:assert page.locator('.group-toggle').filter(has_text='Pose').count()==0
 page.locator('#subject').fill('product')
 page.get_by_role('button',name='Golden hour',exact=True).click()
 page.get_by_role('button',name='Mood',exact=False).click()
 page.get_by_role('button',name='Cool',exact=True).click()
 assert page.locator('.warning').filter(has_text='Golden lighting').count()==1
 page.locator('nav a[href="/about"]').click();page.locator('.about-grid').wait_for()
 page.locator('nav a[href="/"]').click();page.locator('.cat-card').first.wait_for()
 page.evaluate('navigator.serviceWorker.ready');page.wait_for_function('navigator.serviceWorker.controller !== null')
 page.locator('nav a[href="/studio"]').click();page.locator('#subject').wait_for()
 page.wait_for_timeout(500)
 c.set_offline(True);page.reload(wait_until='domcontentloaded');page.locator('#subject').fill('Offline prompt');assert 'Offline prompt' in page.locator('#output').input_value()
 print('PASS mobile Arabic/English, categories, validation, editing, clipboard, favorites, persistence, warning, offline',flush=True)
 c.set_offline(False);page.close();c.close()
 for w in (320,390,768,1440):
  c=b.new_context(viewport={'width':w,'height':900});page=c.new_page();
  for route in ('/','/studio','/favorites','/about'):
   page.goto(origin+route,wait_until='domcontentloaded');page.wait_for_timeout(150)
   widths=page.evaluate('({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})')
   assert widths['scroll']<=widths['client']+1,(w,route,widths)
  if w==390:page.goto(origin+'/studio',wait_until='networkidle');page.screenshot(path='ora-mobile.png',full_page=False)
  if w==1440:page.goto(origin,wait_until='networkidle');page.screenshot(path='ora-desktop.png',full_page=False)
  page.close();c.close()
 print('PASS 16 viewport/route combinations',flush=True)
 c=b.new_context();page=c.new_page();page.goto(origin,wait_until='domcontentloaded');page.evaluate("localStorage.setItem('oraprompt:state:v1','{invalid json')");page.reload(wait_until='networkidle');assert page.locator('.cat-card').count()==4
 page.evaluate("localStorage.setItem('oraprompt:state:v1',JSON.stringify({version:1,locale:'en',input:{category:'commercial',subject:'a',engine:'chatgpt',selections:{}},favorites:[{id:'a',name:'bad',text:'bad'}]}))")
 page.goto(origin+'/favorites',wait_until='networkidle');assert page.locator('.favorite').count()==0
 print('PASS corrupted storage recovery',flush=True)
 assert not errors,errors
 b.close()
