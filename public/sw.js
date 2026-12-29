/* OraPrompt: cache only public same-origin pages and static assets. */
const CACHE='oraprompt-v1.0.0';
const PAGES=['/','/studio','/favorites','/about'];
const DIAGRAMS=["/references/angle-eye.svg", "/references/angle-front.svg", "/references/angle-low.svg", "/references/angle-rear.svg", "/references/angle-side.svg", "/references/angle-three-quarter.svg", "/references/angle-tilted.svg", "/references/angle-top.svg", "/references/background-beige.svg", "/references/background-black.svg", "/references/background-custom.svg", "/references/background-gradient.svg", "/references/background-gray.svg", "/references/background-home.svg", "/references/background-nature.svg", "/references/background-store.svg", "/references/background-street.svg", "/references/background-studio-bg.svg", "/references/background-white.svg", "/references/character.svg", "/references/cinematic.svg", "/references/commercial.svg", "/references/constraints-colors.svg", "/references/constraints-elements.svg", "/references/constraints-identity.svg", "/references/constraints-shape.svg", "/references/decor.svg", "/references/light-back.svg", "/references/light-dramatic.svg", "/references/light-golden.svg", "/references/light-low-light.svg", "/references/light-natural.svg", "/references/light-side-light.svg", "/references/light-soft.svg", "/references/light-studio.svg", "/references/mood-bright.svg", "/references/mood-cool.svg", "/references/mood-dark.svg", "/references/mood-gentle.svg", "/references/mood-lux.svg", "/references/mood-nature-mood.svg", "/references/mood-neutral.svg", "/references/mood-warm.svg", "/references/pose-front-pose.svg", "/references/pose-motion.svg", "/references/pose-relaxed.svg", "/references/pose-side-pose.svg", "/references/pose-sitting.svg", "/references/pose-standing.svg", "/references/pose-turn.svg", "/references/pose-walking.svg", "/references/quality-detail.svg", "/references/quality-high.svg", "/references/quality-professional.svg", "/references/quality-standard.svg", "/references/ratio-16x9.svg", "/references/ratio-1x1.svg", "/references/ratio-3x4.svg", "/references/ratio-4x5.svg", "/references/ratio-9x16.svg", "/references/style-3d.svg", "/references/style-classic.svg", "/references/style-commercial-style.svg", "/references/style-documentary.svg", "/references/style-editorial.svg", "/references/style-film.svg", "/references/style-luxury.svg", "/references/style-minimal.svg", "/references/style-modern.svg", "/references/style-real.svg"];
const FONTS=["/fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2", "/fonts/ibm-plex-sans-arabic-arabic-500-normal.woff2", "/fonts/ibm-plex-sans-arabic-arabic-600-normal.woff2", "/fonts/ibm-plex-sans-arabic-arabic-700-normal.woff2", "/fonts/ibm-plex-sans-arabic-latin-400-normal.woff2", "/fonts/ibm-plex-sans-arabic-latin-500-normal.woff2", "/fonts/ibm-plex-sans-arabic-latin-600-normal.woff2", "/fonts/ibm-plex-sans-arabic-latin-700-normal.woff2", "/fonts/jetbrains-mono-latin-wght-normal.woff2", "/fonts/space-grotesk-latin-wght-normal.woff2"];
const ICONS=['/manifest.webmanifest','/icon.svg','/icon-192.png','/icon-512.png','/favicon.ico','/og.png'];
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await Promise.allSettled([...PAGES,...ICONS,...DIAGRAMS,...FONTS].map(path=>cache.add(path)));
  const refs=new Set();
  for(const path of PAGES){
   const res=await cache.match(path);if(!res)continue;
   const html=await res.text();
   for(const m of html.matchAll(/(?:src|href)="([^"]+)"/g)){
    const u=new URL(m[1],self.location.origin);
    if(u.origin===self.location.origin&&(u.pathname.startsWith('/_next/static/')||u.pathname.startsWith('/references/')))refs.add(u.pathname);
   }
  }
  await Promise.allSettled([...refs].map(path=>cache.add(path)));
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('oraprompt-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==self.location.origin)return;
 const asset=u.pathname.startsWith('/_next/static/')||u.pathname.startsWith('/references/')||FONTS.includes(u.pathname)||ICONS.includes(u.pathname);
 const page=PAGES.includes(u.pathname);
 if(!asset&&!page)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  if(asset){const hit=await cache.match(req);if(hit)return hit;}
  try{
   const res=await fetch(req);
   if(res.ok&&res.type==='basic')await cache.put(req,res.clone());
   return res;
  }catch(error){
   const saved=await cache.match(req);if(saved)return saved;
   if(req.mode==='navigate'){const html=await cache.match(u.pathname);if(html)return html;}
   throw error;
  }
 })());
});
