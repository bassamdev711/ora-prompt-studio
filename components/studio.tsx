'use client';
import Image from 'next/image';
import {useRouter} from 'next/navigation';
import {useState} from 'react';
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
 const [notice,setNotice]=useState('');const [open,setOpen]=useState<Set<string>>(new Set(['angle','light','background','style','ratio','constraints']));
 const result=buildPrompt(input),output=edit??result.text;
 const activeCount=Object.values(input.selections).reduce((n,v)=>n+(Array.isArray(v)?v.length:1),0);
 const update=(p:Partial<PromptInput>)=>patch({input:{...input,...p},edit:null});
 const toggle=(id:string,value:string,multiple:boolean)=>{
  const current=input.selections[id];const next:Selection={...input.selections};
  if(multiple){const old=Array.isArray(current)?current:[];const list=old.includes(value)?old.filter(v=>v!==value):[...old,value];if(list.length)next[id]=list;else delete next[id];}
  else if(current===value)delete next[id];else next[id]=value;
  update({selections:next});
 };
 const reset=()=>{patch({input:{...initialInput,category:input.category,engine:input.engine},edit:null});setNotice(ar?'تمت إعادة الضبط':'Reset complete');};
 const save=()=>{
  if(!output.trim()||result.errors.length)return;
  const f={id:crypto.randomUUID?.()??Date.now().toString(),input:structuredClone(input),text:output,createdAt:new Date().toISOString(),name:input.subject.trim().slice(0,80)};
  if(data.favorites.length>=100){setNotice(ar?'المفضلة ممتلئة (100). احذف عنصرًا أولاً.':'Favorites are full (100). Delete one first.');return;}
  patch({favorites:[f,...data.favorites]});setNotice(ar?'حُفظ في المفضلة':'Saved to favorites');
 };
 const copy=async()=>{try{await copyText(output);setNotice(ar?'تم نسخ البرومبت':'Prompt copied');}catch{setNotice(ar?'تعذر النسخ. حدد النص وانسخه يدويًا.':'Copy failed. Select and copy manually.');}};
 return <div className="wrap studio-page"><section className="page-title"><div className="eyebrow">{ar?'مساحة العمل':'WORKSPACE'}</div><h1>{ar?'استوديو البرومبت':'Prompt studio'}</h1><p>{ar?'اكتب موضوعك، اختر التفاصيل بصريًا، وانسخ النص النهائي.':'Describe a subject, choose visual details, and copy your finished prompt.'}</p></section>
 <div className="studio-layout"><div className="studio-controls">
 <section className="panel"><div className="step"><span>01</span><h2>{ar?'موضوع الصورة':'Image subject'}</h2></div>
 <div className="category-selector" aria-label={ar?'نوع الصورة':'Image category'}>{categories.map(c=><button key={c.id} className={input.category===c.id?'active':''} aria-pressed={input.category===c.id} onClick={()=>{if(c.id!==input.category)changeCategory(c.id as Category);}}>{getLabel(c,locale)}</button>)}</div>
 <label className="field-label" htmlFor="subject">{ar?'ماذا تريد أن يظهر؟':'What should appear?'}</label><textarea id="subject" value={input.subject} maxLength={1500} onChange={e=>update({subject:e.target.value})} placeholder={ar?'مثال: زجاجة عطر أصلية على طاولة خشبية…':'Example: an original perfume bottle on a wooden table…'} rows={4}/><small className="counter">{input.subject.length}/1500</small>
 {input.category==='commercial'&&<label className="checkline"><input type="checkbox" checked={input.fashion} onChange={e=>{const selections={...input.selections};if(!e.target.checked)delete selections.pose;update({fashion:e.target.checked,selections})}}/>{ar?'عرض ملابس على نموذج':'Clothing display on a model'}</label>}
 <div className="presets"><span>{ar?'قوالب جاهزة':'Quick presets'}</span>{presets.filter(p=>p.category===input.category).map(p=><button className="chip" key={p.id} onClick={()=>{update({selections:Object.fromEntries(Object.entries(p.selections).filter(([,v])=>v!==undefined)) as Selection,customBackground:''});}}>{getLabel(p,locale)}</button>)}</div>
 </section><section className="panel"><div className="step"><span>02</span><h2>{ar?'اختر المحرك':'Choose a model'}</h2></div><div className="engine-buttons">{engines.map(e=><button key={e.id} className={input.engine===e.id?'active':''} aria-pressed={input.engine===e.id} onClick={()=>update({engine:e.id as Engine})}>{e.name}</button>)}</div><small className="muted">{ar?'لا يتصل الموقع بهذه الخدمات. إنه يكيّف نص البرومبت فقط.':'OraPrompt does not connect to these services. It only adapts prompt text.'}</small></section>
 <section className="panel"><div className="step"><span>03</span><h2>{ar?'التفاصيل البصرية':'Visual details'}</h2></div><p className="muted">{ar?'اضغط البطاقة للاختيار، واضغطها مجددًا للإلغاء. تغيير القسم يعيد خياراته.':'Tap a card to select it, tap again to deselect. Changing category resets its choices.'}</p>
 {groups.map(g=>{const opts=groupOptions(g.id,input.category,input.fashion);if(!opts.length)return null;const isOpen=open.has(g.id),current=input.selections[g.id];return <div className="option-group" key={g.id}><button className="group-toggle" aria-expanded={isOpen} onClick={()=>setOpen(v=>{const n=new Set(v);if(n.has(g.id))n.delete(g.id);else n.add(g.id);return n})}><span>{getLabel(g,locale)}</span><small>{typeof current==='string'?getLabel(opts.find(o=>o.id===current)??{labelAr:'',labelEn:''},locale):Array.isArray(current)?current.length:''}</small><b>{isOpen?'−':'+'}</b></button>{isOpen&&<div className="option-grid">{opts.map(o=>{const selected=Array.isArray(current)?current.includes(o.id):current===o.id;return <button key={o.id} type="button" className={'option-card '+(selected?'selected':'')} aria-pressed={selected} title={getLabel(o,locale)} onClick={()=>toggle(g.id,o.id,g.type==='multiple')}><Image src={o.image} alt="" width={240} height={150} unoptimized/><span>{getLabel(o,locale)}</span>{selected&&<i aria-hidden>✓</i>}</button>})}</div>}{g.id==='background'&&current==='custom'&&<label className="custom-label">{ar?'صف الخلفية':'Describe background'}<input maxLength={300} value={input.customBackground} onChange={e=>update({customBackground:e.target.value})}/></label>}</div>})}
 </section></div><aside className="result-panel panel"><div className="step"><span>04</span><h2>{ar?'البرومبت النهائي':'Your prompt'}</h2></div><div className="result-meta"><span className="status-pill">{input.engine.toUpperCase()}</span><span>{activeCount} {ar?'اختيار':'choices'}</span></div><label className="field-label" htmlFor="output">{ar?'النص قابل للتعديل':'Editable prompt'}</label><textarea id="output" className="output-box" dir="auto" maxLength={12000} value={output} rows={12} onChange={e=>patch({edit:e.target.value})} placeholder={ar?'سيظهر البرومبت هنا عند كتابة الموضوع…':'Your prompt will appear here after entering a subject…'}/>{edit!==null&&<button className="link-button" onClick={()=>patch({edit:null})}>{ar?'استعادة النص المركّب':'Restore generated text'}</button>}
 {result.errors.filter(e=>e!=='subject-required'||activeCount>0).map(e=><p key={e} className="warning" role="status">{feedback[e]?.[ar?0:1]}</p>)}{result.warnings.map(w=><p key={w} className="warning" role="status">{feedback[w]?.[ar?0:1]}</p>)}
 <button className="primary full" disabled={!output.trim()||!!result.errors.length} onClick={copy}>{ar?'نسخ البرومبت':'Copy prompt'} <span>⧉</span></button><div className="result-actions"><button className="secondary" onClick={save} disabled={!output.trim()||!!result.errors.length}>{ar?'★ حفظ':'★ Save'}</button><button className="secondary" onClick={reset}>{ar?'إعادة ضبط':'Reset'}</button><button className="secondary" onClick={()=>router.push('/favorites')}>{ar?'المفضلة':'Favorites'}</button></div><p className="notice" aria-live="polite">{notice}</p><div className="disclaimer"><strong>{ar?'تنبيه':'Important'}</strong><p>{ar?'هذه أداة لتركيب النص فقط، وليست مولّد صور. أرفق صورتك المرجعية في المحرك الخارجي عند طلب مطابقة الألوان أو الشكل. لا يمكن ضمان تطابق النتائج.':'This tool only composes text, not images. Provide your reference in the external generator for color or shape fidelity. Matching results cannot be guaranteed.'}</p><small>{ar?'النص المركّب بالإنجليزية مع إبقاء موضوعك بلغته الأصلية. لا تتم ترجمة الموضوع آليًا.':'Generated instructions are English; your subject remains in the language you entered. No automatic translation.'}</small></div></aside></div></div>
}
