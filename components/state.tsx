'use client';
import {createContext,useContext,useEffect,useSyncExternalStore,useCallback,type ReactNode} from 'react';
import type {Locale,PromptInput,SavedPrompt,Category,Engine,Selection} from '@/types/prompt';
import {categories,engines,groups,groupOptions} from '@/engine/catalog';
export const initialInput:PromptInput={category:'commercial',subject:'',engine:'chatgpt',selections:{},customBackground:'',fashion:false};
type Store={version:1;locale:Locale;input:PromptInput;favorites:SavedPrompt[];edit:string|null};
const preset:Store={version:1,locale:'ar',input:initialInput,favorites:[],edit:null};
const key='oraprompt:state:v1';
const Context=createContext<{data:Store;patch:(p:Partial<Store>)=>void;changeCategory:(c:Category)=>void;hydrated:boolean}|null>(null);
function cleanInput(x:unknown):PromptInput{
 if(!x||typeof x!=='object')return initialInput;
 const a=x as Partial<PromptInput>;
 const category=categories.some(c=>c.id===a.category)?a.category!:'commercial';
 const engine=engines.some(e=>e.id===a.engine)?a.engine as Engine:'chatgpt';
 const fashion=Boolean(a.fashion);
 const selections:Selection={};
 for(const g of groups){const v=a.selections?.[g.id],allowed=groupOptions(g.id,category,fashion).map(o=>o.id);
 if(g.type==='multiple'&&Array.isArray(v))selections[g.id]=v.filter(x=>allowed.includes(x));
 else if(typeof v==='string'&&allowed.includes(v))selections[g.id]=v;}
 return {category,engine,subject:typeof a.subject==='string'?a.subject.slice(0,1500):'',customBackground:typeof a.customBackground==='string'?a.customBackground.slice(0,300):'',fashion,selections};
}
function load():Store{
 try{const a=JSON.parse(localStorage.getItem(key)||'null');if(!a||a.version!==1)return preset;
 return {version:1,locale:a.locale==='en'?'en':'ar',input:cleanInput(a.input),edit:typeof a.edit==='string'?a.edit.slice(0,12000):null,
 favorites:Array.isArray(a.favorites)?a.favorites.filter((f:SavedPrompt)=>f&&typeof f.id==='string'&&typeof f.text==='string'&&typeof f.name==='string'&&typeof f.createdAt==='string').slice(0,100).map((f:SavedPrompt)=>({...f,input:cleanInput(f.input),text:f.text.slice(0,12000),name:f.name.slice(0,100)})):[]};}catch{return preset;}
}
const listeners=new Set<()=>void>();
let current:Store|undefined;
const snapshot=()=>current??(current=load());
const serverSnapshot=()=>preset;
const subscribe=(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener);}};
function setState(updater:(old:Store)=>Store){current=updater(snapshot());try{localStorage.setItem(key,JSON.stringify(current));}catch{};for(const listener of listeners)listener();}
const subscribeHydration=()=>()=>{};
export function StoreProvider({children}:{children:ReactNode}){
 const hydrated=useSyncExternalStore(subscribeHydration,()=>true,()=>false);
 const data=useSyncExternalStore(subscribe,snapshot,serverSnapshot);
 useEffect(()=>{document.documentElement.lang=data.locale;document.documentElement.dir=data.locale==='ar'?'rtl':'ltr';},[data.locale]);
 const patch=useCallback((p:Partial<Store>)=>setState(d=>({...d,...p})),[]);
 const changeCategory=useCallback((category:Category)=>setState(d=>({...d,input:{...d.input,category,selections:{},customBackground:'',fashion:false},edit:null})),[]);
 return <Context.Provider value={{data,patch,changeCategory,hydrated}}>{children}</Context.Provider>;
}
export function useStudio(){const ctx=useContext(Context);if(!ctx)throw new Error('Missing StoreProvider');return ctx;}
