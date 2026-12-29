import type {Engine} from '@/types/prompt';
type Parts={subject:string; descriptions:string[]; restrictions:string[]; ratio:string};
const sentence=(p:Parts)=>[p.subject,...p.descriptions].filter(Boolean).join(', ');
const constraint=(p:Parts)=>p.restrictions.join(' ');
const ratio=(p:Parts)=>p.ratio?` Composition aspect ratio: ${p.ratio}.`:'';
export const adapters:Record<Engine,(p:Parts)=>string>={
 chatgpt:p=>`Create an image of ${sentence(p)}.${ratio(p)} ${constraint(p)}`.trim(),
 gemini:p=>`Create a visually coherent image featuring ${sentence(p)}.${ratio(p)} ${constraint(p)}`.trim(),
 grok:p=>`Generate an image: ${sentence(p)}.${ratio(p)} ${constraint(p)}`.trim(),
 midjourney:p=>[sentence(p),constraint(p)].filter(Boolean).join(', ')+(p.ratio?` --ar ${p.ratio}`:''),
 flux:p=>` ${sentence(p)}. ${constraint(p)}${ratio(p)}`.trim()
};
