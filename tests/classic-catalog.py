from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json
data=json.loads((Path(__file__).resolve().parents[1]/'data/library.json').read_text())
origin=os.environ.get('BASE_URL','http://127.0.0.1:3211')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-zygote'])
 p=b.new_page(viewport={'width':1440,'height':900})
 p.goto(origin+'/studio',wait_until='networkidle');p.locator('.lang-btn').click();p.locator('html[lang=en]').wait_for(state='attached')
 covered=set()
 for cat in data['categories']:
  p.locator('[data-testid=classic-tab-subject]').click()
  p.locator('.category-selector').get_by_role('button',name=cat['labelEn'],exact=True).click()
  if cat['id']=='commercial':p.locator('.checkline input').check()
  p.locator('[data-testid=classic-tab-details]').click()
  expected_groups=[g for g in data['groups'] if any(cat['id'] in o['categories'] for o in g['options'])]
  assert p.locator('#studio-group option').count()==len(expected_groups)
  for g in expected_groups:
   p.locator('#studio-group').select_option(g['id'])
   options=[o for o in g['options'] if cat['id'] in o['categories']]
   labels=p.locator('.option-card>span').all_inner_texts()
   assert labels==[o['labelEn'] for o in options],(cat['id'],g['id'],labels)
   covered.update((g['id'],o['id']) for o in options)
  print('PASS all group options visible for',cat['id'],flush=True)
 assert len(covered)==sum(len(g['options']) for g in data['groups']),len(covered)
 print('PASS',len(covered),'distinct catalog choices available',flush=True)
 b.close()
