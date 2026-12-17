// Hatty's Universe Progressive Web App Service Worker
const CACHE_NAME = 'hattys-universe-v8.23';
const ESSENTIAL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './css/deck.css',
  './css/mission-control.css',
  './js/mission-control.js',
  './js/deck.js',
  './js/fleet-room.js',
  './js/fleet.js',
  './js/aurora.js',
  './js/district.js',
  './js/course.js',
  './js/circuit.js',
  './js/cinematic.js',
  './js/broadcast.js',
  './js/radio.js',
  './js/sky-events.js',
  './js/cockpit.js',
  './js/nexus.js',
  './js/nexus-concourse.js',
  './js/hangar.js',
  './js/orbital-vistas.js',
  './js/website-beacons.js',
  './js/hidden-signals.js',
  './js/biomes.js',
  './css/website-beacons.css',
  './js/field-guide.js',
  './js/surface.js',
  './js/settlement.js',
  './js/council.js',
  './js/voyage.js',
  './js/promenade.js',
  './js/weather.js',
  './js/exploration.js',
  './js/vaults.js',
  './js/bazaar.js',
  './js/rover.js',
  './js/trail.js',
  './js/journal.js',
  './js/daylight.js',
  './js/soundscape.js',
  './js/transit.js',
  './js/colonies.js',
  './js/outpost.js',
  './js/living.js',
  './js/atlas.js',
  './js/market.js',
  './js/ecology.js',
  './js/guide.js',
  './js/copilot.js',
  './js/photo.js',
  './js/spacecraft.js',
  './js/expedition.js',
  './js/cosmos.js',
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
];

const OPTIONAL_TEXTURES = [
  './img/chatgpt.jpg',
  './img/claude.jpg',
  './img/freebuff.jpg',
  './img/freemilk.jpg',
  './img/gemini.jpg',
  './img/deepseek.jpg',
  './img/grok.jpg',
  './img/perplexity.jpg',
  './img/copilot.jpg',
  './img/mistral.jpg',
  './img/cursor.jpg',
  './img/ethereum.jpg',
  './img/solana.jpg',
  './img/near.jpg',
  './img/binance.jpg',
  './img/hatty-github.jpg',
  './img/huggingface.jpg',
  './img/midjourney.jpg',
  './img/runway.jpg',
  './img/elevenlabs.jpg',
  './img/notebooklm.jpg',
  './img/nvidia.jpg',
  './img/replit.jpg',
  './img/lovable.jpg',
  './img/ollama.jpg',
  './img/stability.jpg',
  './img/canva.jpg',
  './img/codex.jpg',
  './img/claude-code.jpg',
  './img/kimi.jpg',
  './img/qwen.jpg',
  './img/firefly.jpg',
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

const NETWORK_TIMEOUT = 3500;
function networkRequest(request, signal) {
  return fetch(request, { signal });
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // One failed essential asset must not replace a working earlier release.
    await cache.addAll(ESSENTIAL_ASSETS.map(path => new Request(new URL(path, self.registration.scope), {cache:'reload'})));
    // Artwork is optional. Its failure must never prevent a usable shell.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    let next = 0;
    await Promise.all(Array.from({length:6}, async () => {
      while (next < OPTIONAL_TEXTURES.length && !controller.signal.aborted) {
        const url = new URL(OPTIONAL_TEXTURES[next++], self.registration.scope);
        try {
          const response = await networkRequest(new Request(url, {cache:'reload'}), controller.signal);
          if (response.ok) await cache.put(url, response);
        } catch {}
      }
    })).finally(() => clearTimeout(timer));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('hattys-universe-v') && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope) || req.headers.has('range')) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NETWORK_TIMEOUT);
  const network = networkRequest(req, controller.signal);
  event.waitUntil(network.then(async response => {
    if (response.status !== 200 || response.type !== 'basic' || new URL(req.url).search) return;
    const copy = response.clone();
    const cache = await caches.open(CACHE_NAME);
    await cache.put(req, copy);
  }).catch(() => {}));
  event.respondWith((async () => {
    let response;
    try {
      response = await network;
      if (response.status < 500) return response;
    } catch {} finally { clearTimeout(timer); }
    try {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(req);
      if (cached) return cached;
      if (req.mode === 'navigate') {
        const shell = await cache.match('./index.html');
        if (shell) return shell;
      }
    } catch {}
    return response || Response.error();
  })());
});
