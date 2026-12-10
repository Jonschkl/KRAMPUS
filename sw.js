/* Service worker: speichert das Spiel für schnelles Laden und Offline-Spielen (nur wenn die Seite selbst gehostet wird). */
const CACHE='krampuslauf-v2';
const FILES=['./','./index.html','./game.js','./krampus-model.js','./krampus-lod.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-180.png',
 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
 ...['bell0','bell1','bell2','bell3','bell4','bell5','bell6','bell7','rute_miss','rute_hit','growl0','growl1','growl2','scream0','scream1','scream2','yelp0','yelp1','laugh0','laugh1','cry0','cry1','horn'].map(n=>'./snd/'+n+'.mp3'),
 ...['music','crowd','engine','torch','bengal'].map(n=>'./snd/'+n+'.wav')];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));});
