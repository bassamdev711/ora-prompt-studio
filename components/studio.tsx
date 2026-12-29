'use client';
import Image from 'next/image';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {useRef,useState} from 'react';
import {AlertTriangle, ArrowUpRight, Bookmark, Check, CircleCheck, Copy, FileText, Filter, Info, Layers3, RotateCcw, Sparkles, Terminal, X} from 'lucide-react';
import {categories,groups,getLabel,groupOptions,engines,presets} from '@/engine/catalog';
import {buildPrompt} from '@/engine/promptBuilder';
import {initialInput,useStudio} from './state';
import type {Category,Engine,PromptInput,Selection} from '@/types/prompt';
const feedback:Record<string,[string,string]>={
 'subject-required':['اكتب موضوع الصورة أولاً.','Describe your subject first.'],'subject-too-long':['الوصف أطول من 1500 حرف.','The subject is longer than 1500 characters.'],
 'custom-background-required':['صف الخلفية المخصصة.','Describe the custom background.'],'custom-background-too-long':['الخلفية أطول من 300 حرف.','Background description exceeds 300 characters.'],'invalid-selection':['توجد خيارات لا تناسب هذا القسم.','Some choices do not belong to this category.'],
 'low-bright':['إضاءة منخفضة مع أجواء مشرقة: قد تتعارض النتيجة.','Low-key lighting and a bright mood may conflict.'],
 'warm-cool':['الإضاءة الذهبية مع أجواء باردة قد تتعارض.','Golden lighting and a cool mood may conflict.'],
 'black-bright':['خلفية سوداء وأجواء مشرقة: تحقق من القصد.','A black background and bright mood may conflict.'],
 'white-dark':['خلفية بيضاء وأجواء داكنة: تحقق من القصد.','A white background and dark mood may conflict.'],
 'invalid-category':['قسم غير صالح.','Invalid category.'],'invalid-engine':['محرك غير صالح.','Invalid engine.']
};
export async function copyText(text:string){if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(text);return;}const t=document.createElement('textarea');t.value=text;t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();if(!ok)throw Error('Copy failed')}
export function Studio(){
 const {data,patch,changeCategory}=useStudio(),{input,locale,edit}=data,ar=locale==='ar',router=useRouter();
 const [notice,setNotice]=useState('');const [copied,setCopied]=useState(false);const [tab,setTab]=useState<'subject'|'details'|'prompt'>('subject'),[group,setGroup]=useState('angle'),[lastRef,setLastRef]=useState('');const controlRef=useRef<HTMLDivElement>(null);
 const result=buildPrompt(input),output=edit??result.text;
 const allowedGroups=groups.filter(g=>groupOptions(g.id,input.category,input.fashion).length>0);
 const activeGroup=allowedGroups.find(g=>g.id===group)??allowedGroups[0];
 const selectedOptions=allowedGroups.flatMap(g=>{const value=input.selections[g.id];return groupOptions(g.id,input.category,input.fashion).filter(o=>Array.isArray(value)?value.includes(o.id):value===o.id)});
 const category=categories.find(c=>c.id===input.category)??categories[0];
 const reference=selectedOptions.find(o=>o.id===lastRef)??selectedOptions.at(-1)??category;
 const switchTab=(next:'subject'|'details'|'prompt')=>{setTab(next);controlRef.current?.scrollTo({top:0,behavior:'auto'})};
 const switchGroup=(id:string)=>{setGroup(id);controlRef.current?.scrollTo({top:0,behavior:'auto'})};
 const activeCount=Object.values(input.selections).reduce((n,v)=>n+(Array.isArray(v)?v.length:1),0);
 const update=(p:Partial<PromptInput>)=>{setCopied(false);patch({input:{...input,...p},edit:null});};
 const toggle=(id:string,value:string,multiple:boolean)=>{
  const current=input.selections[id];const next:Selection={...input.selections};
  if(multiple){const old=Array.isArray(current)?current:[];const list=old.includes(value)?old.filter(v=>v!==value):[...old,value];if(list.length)next[id]=list;else delete next[id];}
  else if(current===value)delete next[id];else next[id]=value;
  setLastRef(value);update({selections:next});
 };
 const reset=()=>{setCopied(false);setLastRef('');patch({input:{...initialInput,category:input.category,engine:input.engine},edit:null});setNotice(ar?'تمت إعادة الضبط':'Reset complete');};
 const save=()=>{
  if(!output.trim()||result.errors.length)return;
  const f={id:crypto.randomUUID?.()??Date.now().toString(),input:structuredClone(input),text:output,createdAt:new Date().toISOString(),name:input.subject.trim().slice(0,80)};
  if(data.favorites.length>=100){setNotice(ar?'المفضلة ممتلئة (100). احذف عنصرًا أولاً.':'Favorites are full (100). Delete one first.');return;}
  patch({favorites:[f,...data.favorites]});setNotice(ar?'حُفظ في المفضلة':'Saved to favorites');
 };
 const copy=async()=>{try{await copyText(output);setCopied(true);setNotice(ar?'تم نسخ البرومبت':'Prompt copied');}catch{setNotice(ar?'تعذر النسخ. حدد النص وانسخه يدويًا.':'Copy failed. Select and copy manually.');}};
 return <div className="wrap studio-page" data-tab={tab} data-testid="classic-workspace">
 <div className="classic-topline"><h1><Layers3 aria-hidden="true"/>{ar?'استوديو البرومبت':'Prompt Studio'}</h1><span className="studio-version">LOCAL / V1</span><Link className="classic-link" href="/engineering" prefetch={false}>{ar?'مختبر الكاميرا':'Camera Lab'}<ArrowUpRight aria-hidden="true"/></Link></div>
 <div className="classic-layout">
  <section className="classic-live" data-testid="classic-live" aria-label={ar?'المرجع والناتج المباشر':'Live prompt and reference'}>
   <div className="classic-live-image"><Image src={reference.image} width={240} height={150} alt="" unoptimized/><span>{ar?'رسم مرجعي':'REFERENCE'}</span></div>
   <div className="classic-live-text"><div><span className="status-pill">{input.engine.toUpperCase()}</span><span>{activeCount} {ar?'اختيار':'choices'}</span></div><b data-testid="classic-reference">{getLabel(reference,locale)}</b><p data-testid="classic-live-output" dir="auto">{output|| (ar?'اكتب موضوع الصورة لعرض البرومبت هنا.':'Enter a subject to see the live prompt.')}</p></div>
  </section>
  <div className="classic-tabs" role="group" aria-label={ar?'أقسام مساحة العمل':'Workspace panels'}>
   <button data-testid="classic-tab-subject" type="button" aria-pressed={tab==='subject'} aria-controls="classic-subject" onClick={()=>switchTab('subject')}><FileText aria-hidden="true"/>{ar?'الموضوع':'Subject'}</button>
   <button data-testid="classic-tab-details" type="button" aria-pressed={tab==='details'} aria-controls="classic-details" onClick={()=>switchTab('details')}><Filter aria-hidden="true"/>{ar?'التفاصيل':'Details'}</button>
   <button data-testid="classic-tab-prompt" type="button" className="classic-prompt-tab" aria-pressed={tab==='prompt'} aria-controls="prompt-result" onClick={()=>switchTab('prompt')}><Terminal aria-hidden="true"/>{ar?'البرومبت':'Prompt'}</button>
  </div>
  <div className="classic-controls" ref={controlRef} data-testid="classic-controls">
   <div className="classic-subject" id="classic-subject"><section className="panel"><div className="step"><span>01</span><h2>{ar?'موضوع الصورة':'Image subject'}</h2><FileText aria-hidden="true"/></div>
 <div className="category-selector" aria-label={ar?'نوع الصورة':'Image category'}>{categories.map(c=><button key={c.id} className={input.category===c.id?'active':''} aria-pressed={input.category===c.id} onClick={()=>{if(c.id!==input.category){setCopied(false);setGroup("angle");setLastRef("");changeCategory(c.id as Category);}}}>{getLabel(c,locale)}</button>)}</div>
 <label className="field-label" htmlFor="subject">{ar?'ماذا تريد أن يظهر؟':'What should appear?'}</label><textarea id="subject" value={input.subject} maxLength={1500} onChange={e=>update({subject:e.target.value})} placeholder={ar?'مثال: زجاجة عطر أصلية على طاولة خشبية…':'Example: an original perfume bottle on a wooden table…'} rows={4}/><small className="counter">{input.subject.length}/1500</small>
 {input.category==='commercial'&&<label className="checkline"><input type="checkbox" checked={input.fashion} onChange={e=>{const selections={...input.selections};if(!e.target.checked)delete selections.pose;update({fashion:e.target.checked,selections})}}/>{ar?'عرض ملابس على نموذج':'Clothing display on a model'}</label>}
 <div className="presets"><span>{ar?'قوالب جاهزة':'Quick presets'}</span>{presets.filter(p=>p.category===input.category).map(p=><button className="chip" key={p.id} onClick={()=>{update({selections:Object.fromEntries(Object.entries(p.selections).filter(([,v])=>v!==undefined)) as Selection,customBackground:''});}}><Sparkles aria-hidden="true"/>{getLabel(p,locale)}</button>)}</div>
 </section><section className="panel"><div className="step"><span>02</span><h2>{ar?'اختر المحرك':'Choose a model'}</h2><Layers3 aria-hidden="true"/></div><div className="engine-buttons">{engines.map(e=><button key={e.id} className={input.engine===e.id?'active':''} aria-pressed={input.engine===e.id} onClick={()=>update({engine:e.id as Engine})}>{e.name}</button>)}</div><small className="muted">{ar?'لا يتصل الموقع بهذه الخدمات. إنه يكيّف نص البرومبت فقط.':'OraPrompt does not connect to these services. It only adapts prompt text.'}</small></section>

   <button className="secondary classic-next" onClick={()=>switchTab('details')}><Filter aria-hidden="true"/>{ar?'حدد التفاصيل البصرية':'Choose visual details'}<ArrowUpRight aria-hidden="true"/></button></div>
   <div className="classic-details" id="classic-details"><section className="panel"><div className="step"><span>03</span><h2>{ar?'التفاصيل البصرية':'Visual details'}</h2><Filter aria-hidden="true"/></div><p className="muted">{ar?'اضغط البطاقة للاختيار، واضغطها مجددًا للإلغاء. تغيير القسم يعيد خياراته.':'Tap a card to select it, tap again to deselect. Changing category resets its choices.'}</p>
 <div className="active-choices"><div className="active-head"><span>{ar?'الاختيارات النشطة':'Active choices'} ({activeCount})</span><button className="link-button" onClick={reset}><RotateCcw aria-hidden="true"/>{ar?'إعادة ضبط':'Reset'}</button></div>{activeCount? <div className="active-list">{groups.flatMap(g=>{const v=input.selections[g.id];const selected=Array.isArray(v)?v:typeof v==='string'?[v]:[];return groupOptions(g.id,input.category,input.fashion).filter(o=>selected.includes(o.id)).map(o=><button type="button" key={g.id+'-'+o.id} onClick={()=>toggle(g.id,o.id,g.type==='multiple')} aria-label={(ar?'حذف اختيار ':'Remove choice ')+getLabel(o,locale)}>{getLabel(g,locale)}: {getLabel(o,locale)}<X aria-hidden="true"/></button>)})}</div>:<p className="muted">{ar?'لم تحدد تفاصيل بعد. اختر بطاقة أدناه.':'No details selected yet. Choose a card below.'}</p>}</div>
 <div className="group-select"><label className="field-label" htmlFor="studio-group">{ar?'مجموعة الاختيارات':'Option group'}</label><select id="studio-group" data-testid="studio-group" value={activeGroup?.id??''} onChange={e=>switchGroup(e.target.value)}>{allowedGroups.map(g=><option value={g.id} key={g.id}>{getLabel(g,locale)}</option>)}</select></div>
 {activeGroup&&(()=>{const g=activeGroup,opts=groupOptions(g.id,input.category,input.fashion),current=input.selections[g.id];return <div className="option-group"><div className="group-title"><b>{getLabel(g,locale)}</b><small>{opts.length} {ar?'خيارات':'options'}</small></div><div className="option-grid">{opts.map(o=>{const selected=Array.isArray(current)?current.includes(o.id):current===o.id;return <button key={o.id} type="button" className={'option-card '+(selected?'selected':'')} aria-pressed={selected} title={getLabel(o,locale)} onClick={()=>toggle(g.id,o.id,g.type==='multiple')}><Image src={o.image} alt="" width={240} height={150} unoptimized/><span>{getLabel(o,locale)}</span>{selected&&<i aria-hidden="true"><Check/></i>}</button>})}</div>{g.id==='background'&&current==='custom'&&<label className="custom-label">{ar?'صف الخلفية':'Describe background'}<input maxLength={300} value={input.customBackground} onChange={e=>update({customBackground:e.target.value})}/></label>}</div>})()}
 <div className="group-pager"><button className="secondary" disabled={allowedGroups[0]?.id===activeGroup?.id} onClick={()=>switchGroup(allowedGroups[Math.max(0,allowedGroups.findIndex(g=>g.id===activeGroup?.id)-1)].id)}>{ar?'السابق':'Previous'}</button><span>{allowedGroups.findIndex(g=>g.id===activeGroup?.id)+1} / {allowedGroups.length}</span><button className="secondary" disabled={allowedGroups.at(-1)?.id===activeGroup?.id} onClick={()=>switchGroup(allowedGroups[Math.min(allowedGroups.length-1,allowedGroups.findIndex(g=>g.id===activeGroup?.id)+1)].id)}>{ar?'التالي':'Next'}</button></div>
 </section></div>
  </div>
  <aside className="result-panel panel" id="prompt-result" data-testid="classic-prompt-panel"><div className="step"><span>04</span><h2>{ar?'البرومبت النهائي':'Your prompt'}</h2><Terminal aria-hidden="true"/></div><div className="result-meta"><span className="status-pill">{input.engine.toUpperCase()}</span><span>{activeCount} {ar?'اختيار':'choices'}</span></div><div className="result-actions"><button className="secondary" onClick={save} disabled={!output.trim()||!!result.errors.length}><Bookmark aria-hidden="true"/>{ar?'حفظ':'Save'}</button><button className="secondary" onClick={reset}><RotateCcw aria-hidden="true"/>{ar?'إعادة ضبط':'Reset'}</button><button className="secondary" onClick={()=>router.push('/favorites')}><Bookmark aria-hidden="true"/>{ar?'المفضلة':'Favorites'}</button></div><label className="field-label" htmlFor="output">{ar?'النص قابل للتعديل':'Editable prompt'}</label><div className="editor-chrome" dir="ltr"><span><Terminal aria-hidden="true"/> prompt.txt</span><span>{output.length} CHARS</span></div><textarea id="output" className="output-box" dir="auto" maxLength={12000} value={output} rows={9} onChange={e=>{setCopied(false);patch({edit:e.target.value})}} placeholder={ar?'سيظهر البرومبت هنا عند كتابة الموضوع…':'Your prompt will appear here after entering a subject…'}/>{edit!==null&&<button className="link-button" onClick={()=>{setCopied(false);patch({edit:null})}}>{ar?'استعادة النص المركّب':'Restore generated text'}</button>}
 {result.errors.filter(e=>e!=='subject-required'||activeCount>0).map(e=><p key={e} className="warning" role="status"><AlertTriangle aria-hidden="true"/>{feedback[e]?.[ar?0:1]}</p>)}{result.warnings.map(w=><p key={w} className="warning" role="status"><AlertTriangle aria-hidden="true"/>{feedback[w]?.[ar?0:1]}</p>)}
 <div className="disclaimer"><strong><Info aria-hidden="true"/>{ar?'تنبيه':'Important'}</strong><p>{ar?'هذه أداة لتركيب النص فقط، وليست مولّد صور. أرفق صورتك المرجعية في المحرك الخارجي عند طلب مطابقة الألوان أو الشكل. لا يمكن ضمان تطابق النتائج.':'This tool only composes text, not images. Provide your reference in the external generator for color or shape fidelity. Matching results cannot be guaranteed.'}</p><small>{ar?'النص المركّب بالإنجليزية مع إبقاء موضوعك بلغته الأصلية. لا تتم ترجمة الموضوع آليًا.':'Generated instructions are English; your subject remains in the language you entered. No automatic translation.'}</small></div></aside>
 </div>
 <div className="mobile-actionbar classic-dock">
  <span role="status" aria-live="polite">{copied?<span className="copy-feedback">{ar?'تم النسخ':'Copied'}</span>:notice||<>{activeCount} {ar?'اختيار':'choices'}</>}</span>
  <button className="secondary classic-view-prompt" onClick={()=>{switchTab('prompt');document.getElementById('output')?.focus({preventScroll:true})}}><Terminal aria-hidden="true"/>{ar?'عرض النص':'Preview'}</button>
  <button className="primary full" disabled={!output.trim()||!!result.errors.length} onClick={copy}>{copied?<CircleCheck aria-hidden="true"/>:<Copy aria-hidden="true"/>}{ar?'نسخ البرومبت':'Copy prompt'}</button>
 </div>
 </div>
}
