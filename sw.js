/* ADIA Courses — service worker : appli 100 % hors-ligne une fois installée.
   Seuls les appels à l'API Anthropic (scan photo, ingrédients) passent par le réseau. */
'use strict';

const CACHE = 'adia-courses-v1.6.0';
const COQUILLE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(COQUILLE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(cles => Promise.all(cles.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);

  /* L'API Anthropic ne doit jamais être mise en cache */
  if(url.origin !== self.location.origin) return;
  if(e.request.method !== 'GET') return;

  /* Réseau d'abord pour la page (pour récupérer les mises à jour),
     cache en secours (hors-ligne) ; cache d'abord pour le reste. */
  if(e.request.mode === 'navigate'){
    e.respondWith(
      fetch(e.request)
        .then(r => {
          const copie = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, copie));
          return r;
        })
        .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request).then(rep => {
      const copie = rep.clone();
      caches.open(CACHE).then(c => c.put(e.request, copie));
      return rep;
    }))
  );
});
