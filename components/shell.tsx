'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {Bookmark, Camera, House, Info, Languages, PanelsTopLeft} from 'lucide-react';
import {useEffect} from 'react';
import {useStudio} from './state';
export function Brand(){return <span className="brand"><span className="mark" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="1" width="46" height="46" rx="5" stroke="currentColor"/><circle cx="24" cy="24" r="12.7" stroke="currentColor" strokeWidth="3"/><path d="M15 14l18 21" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"/><circle cx="34" cy="14" r="2" fill="currentColor"/></svg></span><span>Ora<span className="brand-accent">Prompt</span><small>BY ORASOFT</small></span></span>}
export function Shell({children}:{children:React.ReactNode}){
 const {data:{locale},patch}=useStudio(),ar=locale==='ar',path=usePathname();
 useEffect(()=>{if('serviceWorker' in navigator&&process.env.NODE_ENV==='production')navigator.serviceWorker.register('/sw.js').catch(()=>{});},[]);
 const nav=[{href:'/',label:ar?'الرئيسية':'Home',Icon:House},{href:'/studio',label:ar?'الاستوديو':'Studio',Icon:PanelsTopLeft},{href:'/engineering',label:ar?'الكاميرا':'Camera Lab',Icon:Camera},{href:'/favorites',label:ar?'المفضلة':'Favorites',Icon:Bookmark},{href:'/about',label:ar?'عن الأداة':'About',Icon:Info}];
 return <div className={path==='/engineering'||path==='/studio'?'site ora-site engineering-site':'site ora-site'} dir={ar?'rtl':'ltr'}><header className="header"><Link href="/" aria-label="OraPrompt by ORASOFT"><Brand/></Link><nav aria-label={ar?'التنقل الرئيسي':'Main navigation'}>{nav.map(({href,label,Icon})=><Link key={href} href={href} prefetch={href==='/engineering'?false:undefined} aria-current={path===href?'page':undefined}><Icon aria-hidden="true"/>{label}</Link>)}</nav><button className="lang-btn" onClick={()=>patch({locale:ar?'en':'ar'})} aria-label={ar?'تغيير اللغة إلى الإنجليزية':'Switch to Arabic'}><Languages aria-hidden="true"/>{ar?'EN':'عربي'}</button></header><main>{children}</main><footer><span className="footer-brand">OraPrompt / BY ORASOFT</span><span>{ar?'هندس خيالك. · أداة محلية، بلا حسابات.':'Engineer Your Imagination. · Local-first, no accounts.'}</span><Link href="/about">{ar?'الخصوصية والقيود':'Privacy & limits'}</Link></footer></div>;
}
