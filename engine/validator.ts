import {categories,engines,groups,groupOptions} from './catalog';
import type {PromptInput} from '@/types/prompt';
export type ValidationCode='subject-required'|'subject-too-long'|'invalid-category'|'invalid-engine'|'invalid-selection'|'custom-background-required'|'custom-background-too-long';
export function validate(input:PromptInput):ValidationCode[]{
 const errors:ValidationCode[]=[];
 if(!input.subject.trim())errors.push('subject-required');
 if(input.subject.trim().length>1500)errors.push('subject-too-long');
 if(!categories.some(c=>c.id===input.category))errors.push('invalid-category');
 if(!engines.some(e=>e.id===input.engine))errors.push('invalid-engine');
 for(const [id,value] of Object.entries(input.selections)){
  const group=groups.find(g=>g.id===id);
  const vals=Array.isArray(value)?value:[value];
  if(!group || (group.type==='single'&&Array.isArray(value)) || (group.type==='multiple'&&!Array.isArray(value)) || vals.some(v=>!groupOptions(id,input.category,input.fashion).some(o=>o.id===v))) errors.push('invalid-selection');
 }
 if(input.selections.background==='custom'&&!input.customBackground.trim())errors.push('custom-background-required');
 if(input.customBackground.trim().length>300)errors.push('custom-background-too-long');
 return [...new Set(errors)];
}
