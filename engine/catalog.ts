import library from '@/data/library.json';
import type {Category, Locale, Option} from '@/types/prompt';
export const categories=library.categories;
export const groups=library.groups;
export const engines=library.engines;
export const presets=library.presets;
export const getLabel=(item:{labelAr:string;labelEn:string}, locale:Locale)=>locale==='ar'?item.labelAr:item.labelEn;
export const groupOptions=(id:string,category:Category,fashion=false):Option[]=>{
 if (id==='pose' && category==='commercial' && !fashion) return [];
 return (groups.find(g=>g.id===id)?.options??[]).filter(o=>o.categories.includes(category));
};
