// Hatty's Universe Progressive Web App Service Worker
const CACHE_NAME = 'hattys-universe-v3.1';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/planets-data.js',
  './js/audio.js',
  './js/passport.js',
  './js/radar.js',
  './js/multiplayer.js',
  './js/combat.js',
  './js/labs.js',
  './js/universe.js',
  './vendor/three/build/three.module.js',
  './vendor/three/examples/jsm/postprocessing/EffectComposer.js',
  './vendor/three/examples/jsm/postprocessing/RenderPass.js',
  './vendor/three/examples/jsm/postprocessing/UnrealBloomPass.js',
  './vendor/three/examples/jsm/postprocessing/Pass.js',
  './vendor/three/examples/jsm/postprocessing/ShaderPass.js',
  './vendor/three/examples/jsm/postprocessing/MaskPass.js',
  './vendor/three/examples/jsm/shaders/CopyShader.js',
  './vendor/three/examples/jsm/shaders/LuminosityHighPassShader.js',
  './vendor/mqtt.min.js',
  './vendor/nipplejs.min.js',
  './vendor/es-module-shims.js',
  './vendor/fonts/orbitron-latin.woff2',
  './vendor/fonts/share-tech-mono-latin.woff2',
  './logo.png',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './favicon.png',
  './img/ai_hub.webp',
  './img/learn-with-hatty.webp',
  './img/cardano-ada.webp',
  './img/privacy-gadgets.webp',
  './img/cardano-planet.webp',
  './img/voi-planet.webp',
  './img/decentraland.webp',
  './img/hattys-news.webp',
  './img/hattys_gif_maker.webp',
  './img/openfucus.webp',
  './img/audius.webp',
  './img/publishox.webp',
  './img/slice-app.webp',
  './img/the-arena.webp',
  './img/chainers.webp',
  './img/cointiply.webp',
  './img/cryptonaut.webp',
  './img/rollercoin.webp',
  './img/immutable.webp',
  './img/faucet-crypto.webp',
  './img/vie-faucet.webp',
  './img/suno.webp',
  './img/x-hatty.webp',
  './img/focus.webp',
  './img/faucet-pay.webp',
  './img/voi-maze.webp',
  './img/case-board.webp',
  './img/bestplay.webp',
  './img/voi_shooter.webp',
  './img/pixels.webp',
  './img/stellar_assault.webp',
  './img/trippy.webp',
  './img/threat_sphere.webp',
  './img/infinitebaffle.webp',
  './img/wavyl_music.webp',
  './img/satsman.webp',
  './img/sapphire_crypto.webp',
  './img/zbd.webp',
  './img/zkdid.webp',
  './img/hosky.webp',
  './img/autonomi.webp',
  './img/affizy.webp',
  './img/token_tokens.webp',
  './img/hattyhats.webp',
  './img/iagon.webp',
  './img/palm_economy.webp',
  './img/voi_fountain.webp',
  './img/quick_pad.webp',
  './img/local_cast.webp',
  './img/brave_browser.webp',
  './img/ghost_protocol.webp',
  './img/strike_finance.webp',
  './img/sentient.webp',
  './img/asi_alliance.webp',
  './img/gensyn.webp',
  './img/nosana.webp',
  './img/neural_mesh.webp',
  './img/uprock.webp'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(CORE_ASSETS).catch((err) => {
        console.warn('Precache incomplete:', err);
      });
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Only handle same-origin static assets; let external ads and MQTT pass through directly
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((networkResp) => {
        if (networkResp && networkResp.status === 200 && networkResp.type === 'basic') {
          const respClone = networkResp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, respClone)).catch(() => {});
        }
        return networkResp;
      })
      .catch(() => {
        return caches.match(req).then((cachedResp) => {
          if (cachedResp) return cachedResp;
          if (req.mode === 'navigate') {
            return caches.match('./index.html');
          }
        });
      })
  );
});
