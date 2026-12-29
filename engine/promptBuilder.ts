import {groups,groupOptions} from './catalog';
import {validate} from './validator';
import {conflicts} from './conflictResolver';
import {adapters} from './adapters';
import type {PromptInput} from '@/types/prompt';
export function buildPrompt(input:PromptInput){
 const errors=validate(input),warnings=conflicts(input);
 if(errors.length)return {text:'',errors,warnings};
 const descriptions:string[]=[],restrictions:string[]=[];
 for(const g of groups){
  if(g.id==='ratio')continue;
  const value=input.selections[g.id];
  const values=Array.isArray(value)?value:typeof value==='string'?[value]:[];
  for(const opt of groupOptions(g.id,input.category,input.fashion)){
   if(!values.includes(opt.id))continue;
   const text=opt.id==='custom'?input.customBackground.trim():opt.prompt;
   if(text)(g.id==='constraints'?restrictions:descriptions).push(text);
  }
 }
 const ratio=typeof input.selections.ratio==='string'?input.selections.ratio:'';
 return {text:adapters[input.engine]({subject:input.subject.trim().replace(/\s+/g,' '),descriptions,restrictions,ratio}),errors,warnings};
}
