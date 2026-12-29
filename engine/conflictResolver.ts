import type {PromptInput} from '@/types/prompt';
export function conflicts(input:PromptInput):string[]{
 const {light,mood,background}=input.selections;
 const issues:string[]=[];
 if(light==='low-light'&&mood==='bright')issues.push('low-bright');
 if(light==='golden'&&mood==='cool')issues.push('warm-cool');
 if(background==='black'&&mood==='bright')issues.push('black-bright');
 if(background==='white'&&mood==='dark')issues.push('white-dark');
 return issues;
}
