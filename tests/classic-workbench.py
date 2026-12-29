from playwright.sync_api import sync_playwright
import os
origin=os.environ.get('BASE_URL','http://127.0.0.1:3211')
flags=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-zygote']
def same(a,b):return all(abs(a[k]-b[k])<2 for k in ('x','y','width','height'))
def inside(r,w,h):return r and r['width']>0 and r['height']>0 and r['x']>=-1 and r['y']>=-1 and r['x']+r['width']<=w+1 and r['y']+r['height']<=h+1
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=flags)
 for w,h in ((320,568),(390,844),(768,1024),(844,390),(1024,768),(1440,1000)):
  for lang in ('ar','en'):
   ctx=b.new_context(viewport={'width':w,'height':h},has_touch=w<=960,permissions=['clipboard-read','clipboard-write'])
   p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
   p.goto(origin+'/studio',wait_until='networkidle')
   if lang=='en':p.locator('.lang-btn').click();p.locator('html[lang=en]').wait_for(state='attached')
   live=p.locator('[data-testid=classic-live]');rect=live.bounding_box();assert inside(rect,w,h)
   old=live.locator('img').get_attribute('src')
   p.locator('.category-selector').get_by_role('button',name='ديكور' if lang=='ar' else 'Interior',exact=True).click()
   assert live.locator('img').get_attribute('src')!=old
   assert same(rect,live.bounding_box()),(w,h,lang,'preview moved')
   p.locator('#subject').fill('A modern interior')
   assert 'A modern interior' in p.locator('[data-testid=classic-live-output]').inner_text()
   p.get_by_role('button',name='Midjourney',exact=True).click()
   p.locator('[data-testid=classic-tab-details]').click()
   p.locator('#studio-group').select_option('angle')
   first=p.locator('.option-card').first
   name=first.inner_text().strip();first.click()
   assert name==p.locator('[data-testid=classic-reference]').inner_text().strip()
   p.locator('#studio-group').select_option('ratio')
   p.locator('.option-card').filter(has_text='9:16').click()
   assert '--ar 9:16' in p.locator('#output').input_value()
   assert same(rect,live.bounding_box()),(w,h,lang,'preview relocated')
   p.locator('.classic-dock .primary').click()
   assert '--ar 9:16' in p.evaluate('navigator.clipboard.readText()')
   if w<=960:p.locator('[data-testid=classic-tab-prompt]').click()
   p.locator('#output').fill('Edited example')
   assert 'Edited example' in p.locator('[data-testid=classic-live-output]').inner_text()
   p.locator('.classic-dock .primary').click();assert p.evaluate('navigator.clipboard.readText()')=='Edited example'
   assert same(rect,live.bounding_box())
   size=p.evaluate('({w:innerWidth,h:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,y:scrollY})')
   assert size['sw']<=w+1 and size['sh']<=h+1 and size['y']==0,size
   assert inside(p.locator('.classic-dock .primary').bounding_box(),w,h)
   if w==390 and lang=='ar':
    p.screenshot(path='ora-release-studio-prompt.png')
    p.locator('[data-testid=classic-tab-details]').click();p.locator('#studio-group').select_option('angle');p.screenshot(path='ora-release-studio-options.png')
    p.locator('[data-testid=classic-tab-subject]').click();p.screenshot(path='ora-release-studio-subject.png')
   if w==1440 and lang=='en':p.locator('[data-testid=classic-tab-details]').click();p.locator('#studio-group').select_option('angle');p.screenshot(path='ora-release-studio-desktop.png')
   assert not errors,errors
   print('PASS classic stable live reference + output, editable copy, no page scroll',w,h,lang,flush=True);ctx.close()
 b.close()
