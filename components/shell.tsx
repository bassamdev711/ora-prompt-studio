'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect} from 'react';
import {useStudio} from './state';
export function Shell({children}:{children:React.ReactNode}){
 const {data:{locale},patch}=useStudio(),ar=locale==='ar',path=usePathname();
 useEffect(()=>{if('serviceWorker' in navigator&&process.env.NODE_ENV==='production')navigator.serviceWorker.register('/sw.js').catch(()=>{});},[]);
 const nav=[['/',ar?'الرئيسية':'Home'],['/studio',ar?'الاستوديو':'Studio'],['/favorites',ar?'المفضلة':'Favorites'],['/about',ar?'عن الأداة':'About']];
 return <div className="site" dir={ar?'rtl':'ltr'}><header className="header"><Link className="brand" href="/"><span className="mark"><i/><b>O</b></span><span>Ora<span className="brand-accent">Prompt</span><small> by ORASOFT</small></span></Link><nav aria-label={ar?'التنقل الرئيسي':'Main navigation'}>{nav.map(([href,label])=><Link key={href} href={href} aria-current={path===href?'page':undefined}>{label}</Link>)}</nav><button className="lang-btn" onClick={()=>patch({locale:ar?'en':'ar'})} aria-label={ar?'تغيير اللغة إلى الإنجليزية':'Switch to Arabic'}>{ar?'EN':'عربي'}</button></header><main>{children}</main><footer><span>OraPrompt · ORASOFT</span><span>{ar?'أداة محلية، لا تحفظ بياناتك على خادم.':'Local-first. Your data stays on your device.'}</span><Link href="/about">{ar?'الخصوصية والقيود':'Privacy & limits'}</Link></footer></div>;
}
