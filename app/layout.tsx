import type {Metadata,Viewport} from 'next';
import {StoreProvider} from '@/components/state';
import {Shell} from '@/components/shell';
import './globals.css';
export const metadata:Metadata={title:{default:'OraPrompt | أورا برومبت',template:'%s | OraPrompt'},description:'Visual prompt engineering studio for creators and merchants. مهندس برومبتات مرئي مجاني.',manifest:'/manifest.webmanifest',icons:{icon:[{url:'/favicon.ico',sizes:'16x16 32x32',type:'image/x-icon'},{url:'/icon.svg',type:'image/svg+xml'}],apple:'/icon-192.png'},metadataBase:new URL('https://ora-prompt-studio.vercel.app'),openGraph:{title:'OraPrompt | Engineer Your Imagination.',description:'Visual prompt engineering by ORASOFT.',images:[{url:'/og.png',width:1200,height:630,alt:'OraPrompt by ORASOFT — Engineer Your Imagination.'}]},twitter:{card:'summary_large_image',title:'OraPrompt | Engineer Your Imagination.',description:'Visual prompt engineering by ORASOFT.',images:['/og.png']}};
export const viewport:Viewport={themeColor:'#080808',width:'device-width',initialScale:1};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ar" dir="rtl" suppressHydrationWarning><body><StoreProvider><Shell>{children}</Shell></StoreProvider></body></html>;}
