/* Service worker: speichert das Spiel für schnelles Laden und Offline-Spielen (nur wenn die Seite selbst gehostet wird). */
const CACHE='krampuslauf-v18';
const FILES=['./','./index.html','./schnitz.html','./game.js','./musik.js','./highscore.js','./ui.css','./krampus-model.js','./krampus-lod.js','./krampus-riem.js','./rollen.js','./krampus-fell.js','./krampus-fell-lod.js','./img/fell-haar.png',...['vierhorn','vogel','gastein'].flatMap(m=>['./percht-p_'+m+'.js','./percht-p_'+m+'-lod.js','./img/maske-p_'+m+'.png']),'./traktor.js','./traktor-lod.js',...['v3e','alte','bergbock','schiache','schone','schreier'].flatMap(m=>['./maske-'+m+'.js','./maske-'+m+'-lod.js','./img/maske-'+m+'.png']),...['froschmaul_s','froschmaul_m','froschmaul_l','eisenschelle','gegoten_glocke','schafglocke','rolle','balken_kort'].flatMap(n=>['./img/'+n+'.png','./snd/g_'+n+'.mp3']),'./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-180.png',
 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
 ...['schellenRolle0','schellenRolle1','schellenRolle2','schellenRolle3','schellen0','schellen1','schellen2','schellen3','bell0','bell1','bell2','bell3','bell4','bell5','bell6','bell7','bell8','bell9','bell10','bell11','rute_miss','rute_hit','growl0','growl1','growl2','scream0','scream1','scream2','yelp0','yelp1','laugh0','laugh1','cry0','cry1','horn'].map(n=>'./snd/'+n+'.mp3'),
 ...['crowd','engine','torch','bengal'].map(n=>'./snd/'+n+'.wav')];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
/* Spielcode und Seite: zuerst Netz (damit Updates sofort ankommen), sonst Cache. Modelle, Geräusche, Bilder: zuerst Cache. */
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  /* Bestenliste und alles von fremden Servern (außer three.js) nie aus dem Cache */
  if(e.request.method!=='GET'||(u.origin!==self.location.origin&&u.hostname!=='cdnjs.cloudflare.com'))return;
  const fresh=e.request.mode==='navigate'||/\/(index\.html|schnitz\.html|game\.js|musik\.js|highscore\.js|ui\.css|sw\.js|manifest\.webmanifest)?$/.test(u.pathname)&&!/krampus-(model|lod)\.js$/.test(u.pathname);
  if(fresh){e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(ca=>ca.put(e.request,c));return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true})));}
  else e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));});
