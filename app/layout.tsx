import type {Metadata,Viewport} from 'next';
import {StoreProvider} from '@/components/state';
import {Shell} from '@/components/shell';
import './globals.css';
export const metadata:Metadata={title:{default:'OraPrompt | أورا برومبت',template:'%s | OraPrompt'},description:'Visual prompt engineering studio for creators and merchants. مهندس برومبتات مرئي مجاني.',manifest:'/manifest.webmanifest',icons:{icon:'/icon.svg'}};
export const viewport:Viewport={themeColor:'#101c2b',width:'device-width',initialScale:1};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ar" dir="rtl" suppressHydrationWarning><body><StoreProvider><Shell>{children}</Shell></StoreProvider></body></html>;}
