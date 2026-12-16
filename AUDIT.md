# Hatty's Universe — Code Audit & Improvement Plan
Date: 11 December 2026
Scope: `index.html`, `css/styles.css`, `js/*.js`, `sw.js`, `server.js`, assets, PWA, links.

## Beyond the Horizon, 16 December 2026

54 automated tests passed. In the standalone Edge preview, drove to Cardano's cave, studied the relic, recorded both passages, checked a repeat seal, then recovered both entries and a captioned photo on reload. Used seeded cargo and credits to sell Amberite and buy the Survey lens at Mirra. Checked the Kora storefront, merchant, photo removal and rover layout at an emulated width of 390 px. No public deployment or physical-device testing.

## A Universe That Breathes, 16 December 2026

50 tests passed, including sky progression, world isolation and shuttle schedules. In the standalone Edge preview, checked the Mirra to Cardano night transition, weather controls, dawn and dusk, rain, snow, dust, a seeded 16-resident base and a 390 px emulated viewport with reduced motion. Instrumented the ambient Web Audio loop to verify stop and restart on effects mute, scene change and deck close. Sound quality, physical phones and public hosting were not assessed.

## The Living Universe, 16 December 2026

47 tests passed, including passenger reload, reward and shift boundary checks. Headless Edge verified Nova, the Cantus to Mirra passenger story and credit award, both Zenith exhibits and the 390 px emulated Kora layout. Two separate browser profiles on the local WebSocket relay both reported the same two pilots and Starburst status at Zenith. Public hosting and physical phones remain untested.

## Galactic civilizations, 16 December 2026

Verified first contact, housing expansion, shipment recovery and settlement, and a signal blackout decision in the standalone Edge preview using local test saves and a simulated incident deadline. Checked a 390 px emulated viewport. Automated coverage includes legacy visit codes, duplicate settlement prevention, missing destinations and retained diplomacy achievements. No live deployment or cross-device sync tested.

## Planetary bases, 16 December 2026

The standalone Edge preview was used to gather a Cardano sample, build and rename a habitat, change the design and visit a read-only copy. Additional test cargo funded the other buildings. A saved harvester timestamp simulated time away for the transfer check. Tested regular gathering after leaving the base and inspected the desktop and emulated phone layouts. Unit coverage includes migration, separate bases, material costs, storage caps and visit codes. Physical devices and a public deployment remain untested.

## Expanded landing sites and Phase 4.7, 16 December 2026

The catalog now contains 57 bodies including one star. All 56 other bodies have lesson records, terrain profiles and field collections. The original mystery and achievements keep their original criteria. New service worker cache version 6.8 ships atlas, ecology and market modules.

Standalone Edge tests initialized all landing destinations, reached sample quizzes on planets and a moon, and exercised resource collection, cave study, sales, buying and equipping Aurora, and reload persistence. Desktop and an emulated 390 × 844 layout were inspected. Automated tests cover catalog coverage, lesson state, migration, repeat sales and purchases, harvest resets and upgrades. Physical-device, public multiplayer and production deployment checks remain pending.

## Living planets, 15 December 2026

Phase 4.6 adds roaming herds, weather and changing light on the research worlds, plus private cave chambers. Verified the standalone Edge preview through all three caves, studying each relic, returning outside, advancing to storms, night and dawn, and scanning the original Cardano beacon. Inspected the Frost Grotto layout at an emulated 390 × 844. Automated checks cover climate transitions, distinct habitats, saved relics and the Deep explorer badge. Public multiplayer and physical phone verification remain pending.

## Planetary exploration, 15 December 2026

The three research sites now have terrain, landing sequences, custom ship models, ruin beacons and a nine-item field collection. Verified the standalone preview with keyboard movement, pointer turning, all nine pickups, the Cardano research prompt, landing skip and return to orbit. Checked the 390 × 844 layout through browser emulation. Added automated checks for site coverage, sample validation, saved progress and badge deduplication. Physical device and cross-device relay checks remain pending.

## Living civilizations, 15 December 2026

Phase 4.4 adds animated station residents, a salvage and first-contact story with two endings, rotating merchant deliveries and two badges. Browser tests in standalone Edge covered both choices, delivery and the Nexus layout at desktop and 390 × 844. Automated checks cover story order, persistence, older saves, daily delivery credit and guide routing. Public cross-device multiplayer verification remains pending.

## Starfall Expedition, 15 December 2026

Phase 4.3 adds six-seat fleets, formation arrivals, paired survey scans, shared sky events and a personal Starfall achievement. The optional relay and local browser tabs use the same survey rules. The relay stores fleets in memory. Restart it after updating the relay code.

Two browser clients on a local relay completed all three surveys and confirmed captain transfer. Checked the Fleet layout at 390 × 844 and tested separate standalone tabs in Edge. Automated coverage includes room isolation, seat limits, range, stale presence, late participation, event timing and badge progress. Testing did not include a public deployment or separate physical devices.

## Galactic Radio update, 15 December 2026

Cache v6.3 adds broadcast.js, radio.js and sky-events.js. Deploy the complete site together. All 19 tests passed. Headless Edge checks covered the four events, performance and cinematic rendering, radio controls, reduced-motion scheduling, settings reload and a phone-sized radio layout. Music and speech reported playing in the browser. Audible output and physical mobile hardware remain unverified. The schedule and broadcasts are local to each pilot.

## Port Aurora update, 15 December 2026

Cache v6.2 includes cockpit.js and aurora.js. Ship the full site together. Sixteen tests pass. The rescue route and badge reload were checked in Edge on desktop and in portrait touch emulation. Physical devices and public hosting remain unverified.

## Orbit update, 15 December 2026

Cache v6.0 adds course.js, circuit.js and copilot.js. Deploy the matching server.js for shared standings. Preserve the relay results file across server updates. The HTML preview runs in solo mode.

- Checked the redesigned intro, hangar, cockpit display, race UI and local guide in headless Edge. Checked portrait layout in emulation. Verified race timing and controls at multiple simulation rates, ranking persistence in tests and an actual local WebSocket submission.
- The test browser lacked an installed AI model. The live Bitcoin service was unavailable in the test environment. Mock data and offline behavior were checked. Hosted relay operation, real mobile hardware and live AI output are unverified.

## Nexus update, 15 December 2026

Cache v5.1 includes cinematic.js, guide.js, nexus.js and photo.js. Deploy the updated site files together. The standalone preview and local launcher stay outside the deployed site.

- Edge desktop checks covered the introduction, camera, events, three lessons, signal puzzle, Echo ending, observatory, reload, PNG generation and six-gate race. Two clients on the local relay confirmed mutual presence and Star Relay activation.
- Edge touch emulation checked the Nexus layout at 390 by 844 pixels. Physical devices, public relay performance, browser voice availability and live deployment are unverified.
- The guide uses catalog matching. The leaderboard shows local times supplied by connected peers. There is no account sync, global ranking or external market feed.

## Flight deck update, 15 December 2026

Cache v4.2 adds four application modules and the flight deck stylesheet. Keep these files together with index.html and sw.js when deploying. The Windows launcher and preview.cjs are for local use.

- Seven tests pass, including calendar rollover, duplicate visits, bonus discoveries, lab badges, offline assets and relay behavior.
- Edge desktop and touch emulation exercised map selection, both wormholes, the slingshot, 3D hangar, ship view, local progress and offline reload. The browser reported no installability errors. Physical devices and the native installation dialog remain unverified.
- Two Edge clients in one local browser connected to the WebSocket relay. Both appeared on the battle scoreboard. A private chat message arrived. This test does not cover remote gameplay or the public broker.
- The external page reader retrieved 35 of 53 destination or base pages. The remaining 18 were inaccessible to the reader. These results do not prove referral tracking, other redirects or ad delivery.

## Earlier 15 December 2026 verification

The sections below this update describe the earlier audit. The current local build uses cache v3.3.

- Edge desktop, isolated profile, external hosts disabled. Enter worked with the ad script unavailable. Tested the directory, 58 cards across nine sector filters, Unexplored, Favorites, Cardano search, Holodeck cycling, keyboard targeting, radar warp, sector tour, tour inspection, settings, callsign editing and local chat. Both music tracks advanced. Each of the four labs opened. Battle showed three practice drones. An isolated combat simulation restored 100 HP and a spawn shield after a destruction.
- Emulated touch at 390 × 844. Joystick drag, Boost and Fire held successfully. Checked the splash at 844 × 390. With the local web server stopped, the app reloaded from the service worker with 58 labels, saved graphics mode and passport progress.
- Run `node --test tests/audit.test.mjs` with Node 22.12+ for data, markup, passport, cache lifecycle and simulated relay checks. All five passed. Browser tests were separate.
- Private relay disconnects now keep the client in solo mode while retrying. Use `?relay=` to clear the saved relay and resume public chat. An unavailable relay was tested locally. Local ad preview is available with `?adpreview=1`.
- Still unverified in this pass are live broker or private multiplayer sessions, external destination availability, ad delivery, native install prompts, clipboard success, physical devices, cross-browser rendering and audio quality. Music files are outside the offline precache.

## Progress log

- 11 Dec 2026: Added the InfiniteBaffle Privacy world with the supplied owl logo. Set its description to "Privacy is Key." Removed the broken Hatty Tools world; Quick-Pad and Local-Cast now orbit Learn With Hatty. Sprint 1 items completed and verified in the browser (clipboard success path not confirmed in automation; the failure state works). HTML now passes `html-validate` with 0 errors.
- 11 Dec 2026: Fixed the directory card nesting: the card is no longer a button, and each card has an Inspect button for keyboard and screen-reader users. Mouse clicks on the card still open the Holodeck. Sprint 2 completed: 89 unused files (41.45 MB) archived, 58 textures converted to WebP at 512 px or less (13.58 MB to 1.91 MB), Three.js/addons/MQTT/nipple.js/fonts self-hosted, service worker v2.8 precaches 88 assets, and an offline load was verified with the server stopped. DPR cap is 1.5 and labels update at 30 Hz.
- 11 Dec 2026: Added dialog roles, initial focus, a Tab trap, and focus return to the Directory and Holodeck. Added license files under `vendor/licenses/`.
- 11 Dec 2026: Final keyboard and phone pass. Fixed Escape in the Directory search field, Shift+Tab from the dialog shell, and Tab after clicking non-focusable dialog text. Verified on a desktop keyboard and an iPhone 13 Chromium touch profile: focus moves in, Tab wraps, Escape closes and restores focus. Joystick, Boost, and Fire touch controls respond; joystick, Boost, radar, and Tour do not overlap.
- 11 Dec 2026: WebKit iPhone pass. Safari does not focus buttons on tap, so focus return now falls back to the Worlds button. Tab is handled explicitly while a dialog is open, so Safari cannot skip buttons or leave the dialog. Verified in WebKit: Search Escape, Tab and Shift+Tab wrap, focus return, joystick pointer drag, Boost and Fire touch holds. WebKit cache is `v3.1`.

---

## 1. What was tested

| Check | Result |
|---|---|
| Syntax check: all 8 JS modules, `server.js`, `sw.js` | Pass |
| Asset reference check (58 textures + icons/audio) | 68 refs, 0 missing |
| Local HTTP run (77 requests) | 0 local 404s |
| Splash load + Enter Universe | Pass when called directly; one automated button click did not fire (recheck) |
| 3D scene, 58 labels, radar, warp overlay | Rendered; radar drew; no runtime errors |
| Galaxy Directory | 58 cards, 13 tabs, search, empty state, favorites persist |
| Tour + Holodeck | Start/pause/inspect/next/favorite/end pass |
| All 4 labs | Stellar Assault, Trippy, Neural-Mesh, AI Hub mount and run |
| Settings | Quality, labels, orbits toggles persist |
| Music | Play/pause works; volume UI present |
| Battle + 3 AI drones | HUD, shields, damage, drone AI fire work |
| Chat | Local message renders and persists in session |
| Service worker | Registers, activates, creates `hattys-universe-v2.3` cache |
| MQTT | Connects to public broker (`Galaxy MQTT`) |
| Relay server | History, 600 ms chat cooldown, no self-echo, 2 KB payload limit pass |
| External links (53) | 1 truly broken, 2 bot-walled (403), 1 rate-limited (429) |
| HTML validation (`html-validate`) | 80 errors, mostly style + 4 real categories |
| Icons | favicon 64, touch icon 180, PWA icons 192/512 (all correct sizes) |
| Bundle weight | `img/` 47.2 MB; 13.6 MB used by worlds; 33.6 MB unused |

### Confirmed broken / risky links
- **404**: `https://earn-with-hatty-tools.netlify.app/` — Hatty Tools world (real broken link).
- 403 bot wall: `faucetcrypto.com`, `viefaucet.com` (Cloudflare). Likely fine in a real browser.
- 429 bot wall: `hosky.io` (Vercel checkpoint). Likely fine in a real browser.

### Not verified (needs real device / second client)
- Touch joystick, boost, fire on a real phone.
- Chat and combat between two real browsers (MQTT and private relay).
- Full death → respawn flow (needs sustained damage).
- PWA install prompt and true offline reload.
- Audio SFX audibility (synthesized sounds).
- Safari and Firefox rendering.
- Splash Enter click issue above.
- Landscape-phone splash clipping (CSS math says likely; not device-tested).

---

## 2. Confirmed bugs

### P1 — fix first

1. **Hatty Tools link is dead (404).**
   `js/planets-data.js` → `hatty-tools.url`. Confirm the current URL or remove the world.

2. **App can hang on "Loading Assets..." forever.**
   If WebGL fails or a CDN module (three.js) fails, `js/universe.js` never runs, so the 2.4 s fallback timer never starts and the Enter button stays disabled. Add an inline boot timeout, a WebGL check, and a plain error message.
   Related: there is no `<noscript>` fallback.

3. **Invalid empty image source.**
   `index.html` line ~403: `<img id="holo-img" ... src="">`. Empty `src` is invalid and can cause a spurious request/broken icon. Remove `src` until a planet is opened.

4. **The Hatty Sun looks gray and is called a "PLANET".**
   `universe.js` creates the sun with `MeshBasicMaterial({ color: 0x666666 })`, which darkens its texture. The Holodeck badge only checks `isMoon`, so the sun shows "🪐 PLANET". Use a white base, stronger glow, and a "STAR" badge.

5. **Offline/PWA is not actually offline.**
   `sw.js` ignores cross-origin requests, and three.js + fonts load from CDNs. With no network the app shell loads but modules fail, so the universe never boots. Self-host the libraries (or cache them) and test a real offline reload.

6. **Memory leaks on multiplayer cleanup.**
   When a remote ship leaves (`multiplayer.tick`) only the badge texture is disposed; ship geometries/materials are not. Drones (`_disposeDrone`) also skip geometry/material disposal. Long sessions and repeated drone toggles leak GPU memory.

7. **Chat state is misleading.**
   - The panel always says "Connected to Galaxy Comm-Link... active across all explorers" even in Solo Mode.
   - A message sent while disconnected looks delivered.
   - Server history replay calls `AudioEngine.click()` for every old message (up to 50 clicks on join).
   Add a connection banner, delivery state, and replay history silently.

8. **Relay server has no heartbeat.**
   `server.js` never pings clients. Dead sockets stay in `clients`, so the online count is wrong and sends may queue. Add ws ping/pong and terminate unresponsive sockets.

9. **Ad script errors on every load.**
   Browser console shows `403` from `cdn.apitiny.net/api/gsc` and "TinyAdz script exit as WebSite Ad Module config is missing". The Affizy ad itself loads. Remove or fix the apitiny/TinyAdz script.

10. **`mqtt` is loaded unpinned.**
    `https://unpkg.com/mqtt/dist/mqtt.min.js` resolves to whatever version is latest; it silently moved to 5.17.0. Pin the version and add integrity if possible.

### P2 — correctness / quality

11. **HTML validation issues with real impact**
    - 20+ buttons without `type="button"` (risk of accidental submits if markup changes; add them).
    - `<th>` elements lack `scope="col"` (screen reader table navigation).
    - Many inline `style="..."` blocks (blocks a strict CSP).
    - Void elements use `/>` (`<br/>`, `<input/>`, `<img/>`) — style only.

12. **Directory cards do nothing when clicked.**
    Cards look clickable but only the Warp/Visit/Lab buttons work. Clicking the card (or pressing Enter/Space on a focused card) should open the Holodeck.

13. **Holodeck "Copy Link" reports success on failure.**
    If `navigator.clipboard` fails (HTTP, permissions), the button still shows "✓ Copied!". Add a fallback and only show success after the promise resolves.

14. **Short-screen splash can clip.**
    `#splash` is `overflow: hidden` and centered; the content is roughly 400–430 px tall. At landscape-phone heights (~390 px) the install button and possibly Enter are clipped. Add compact styles under `max-height: 500px` or allow vertical scroll.

15. **`100vh` on mobile.**
    `#universe-container` and panel max-heights use `100vh`, which sits under iOS browser bars. Use `100dvh` with a `100vh` fallback.

16. **History duplicate sound / unread dot on join** (see #7).

17. **Presence is sent at 10 Hz per pilot.**
    On a public broker this is 10 messages/s per visitor. 5 Hz is enough with the existing interpolation and halves broker load.

18. **Hardcoded world counts.**
    "58" appears in instructions, sector label, defaults, and README. If a world is added, copy goes stale. Derive counts from `PLANETS_DATA` at runtime and in docs.

19. **`splash-enter` click did not fire once in automated testing.**
    Calling `enterUniverse()` directly worked. Recheck manually. If real, look for an overlay intercepting the click (z-index/pointer-events) at that moment.

20. **Sun/planet labels are hard to read.**
    10 px labels on a busy starfield, with opacity as low as 0.32. Increase size/contrast or add a backing plate; consider hiding labels beyond a shorter distance.

---

## 3. Security, privacy, trust

1. **Public MQTT, no auth, predictable topics.**
   `hattys-universe/v1/{presence,chat,combat}` on `broker.emqx.io`/`broker.hivemq.com` can be read and written by anyone. Names can be spoofed; chat can be injected. This is inherent to the no-backend design. Options:
   - Default to the private relay and keep MQTT as a fallback, or
   - accept it and label chat as "public, unmoderated", or
   - move to an authenticated backend.
2. **Combat is client-trusted.**
   `presence` broadcasts every pilot's ID, so a modified client can send `hit`/`destroy` for any target. Opt-in reduces impact, but scores are not trustworthy. Validate on a relay, or clearly label combat as arcade/cosmetic.
3. **Relay hardening missing.**
   No origin allowlist, auth token, per-IP limit, max clients, heartbeat, TLS, or graceful shutdown. `server.js` is fine as a demo but not as a public service.
4. **No CSP or security headers.**
   Many inline scripts/handlers and third-party ad code prevent a strict CSP today. At minimum add `Referrer-Policy`, `X-Content-Type-Options`, `Permissions-Policy`, and a report-only CSP.
5. **Ad/privacy consent.**
   Affizy and apitiny load on first paint, before any consent UI. If EU/UK visitors matter, gate ad scripts behind consent.
6. **`focus.xyz/?password=...` is a shared password in public source.**
   Confirm this is intentional. If not, remove it.
7. **Relay URL persistence.**
   `?relay=` is saved in `localStorage` forever with no UI to forget it. Add a "reset relay" control or a documented key.
8. **Chat moderation.**
   No mute/report/profanity filter, no rate limit beyond 750 ms, no name collision handling. "SYSTEM" can be used as a callsign. Reserve it.

---

## 4. Performance plan

1. **Trim assets (biggest win).**
   - `img/` is 47.2 MB. Worlds use 13.6 MB; **33.6 MB is unused** (32 files, including 5.7 MB `ambient.mp3` is used, so audio excluded).
   - Delete unused images or move them to an `archive/` folder outside the deploy.
   - Convert the 58 world textures to WebP/AVIF, max 512×512, quality ~80. Target under 4 MB total.
   - Largest current texture: `img/uprock.jpg` at 1.12 MB.
2. **Self-host libraries** (three.js, mqtt, nipplejs, fonts). Removes 3 CDN round trips, enables real offline, avoids CDN outages.
3. **Service worker**: cache the self-hosted modules, fonts, and core images; bump `CACHE_NAME`; add a versioned cache strategy. Test offline reload.
4. **Presence throttle** 10 Hz → 5 Hz (see #17).
5. **3D labels**: update DOM transforms at ~30 Hz, not every frame; skip off-screen labels before projecting.
6. **Render loop**: pause or lower work when `document.hidden`; cap pixel ratio at 1.5 on high-DPI; keep fast mode for small screens.
7. **Dispose GPU resources** on ship/drone removal (see #6).
8. **Audio**: `preload="none"` on the 1.3 MB music file so it does not fetch until play; stream ambient only when selected.
9. **Ad script**: remove the failing apitiny script; keep one ad network.
10. **Add a performance budget and measure** with Lighthouse (mobile) before/after; none was measured in this audit.

---

## 5. UX and feature improvements

1. **First-run onboarding**: after Enter, a 3-step tip (fly, inspect, open Worlds) instead of relying on the Info panel.
2. **Directory**: clickable cards, result count, favorites empty state with a call to action, sort by name/sector, "surprise me" random world.
3. **Chat**: connection banner, retry button, delivered/failed state, mute user, timestamps, system join/leave events, unread count.
4. **Tour**: progress bar, keyboard shortcuts (Space pause, arrows), "skip to next sector", and a clear exit.
5. **Combat**: clearer opt-in warning, practice mode separate from PvP, damage numbers, hit sound toggle, scoreboard reset, respawn invulnerability timer.
6. **Worlds**: mark new/updated worlds; show "last visited"; add a "recently added" tab; add 2–3 new worlds to keep "constantly expanding" true.
7. **Search**: one global search (worlds + labs + directories), keyboard navigation, recent searches.
8. **Mobile**: larger tap targets, a dedicated "look" area, a compact bottom bar for Worlds/Chat/Battle, and safe-area insets (`env(safe-area-inset-*)`).
9. **Settings**: reset all data (passport + favorites + callsign + preferences) with confirmation; speed indicator persistence.
10. **Visuals**: brighter sun, stronger planet rim light, readable labels, subtle planet rotation axis variety (currently all spin on Y).
11. **Content**: fix the broken link, refresh descriptions, add real screenshots, add a "How this was built" page/section.
12. **Share**: deep links to a specific world (`?world=cardano`) so links open the Holodeck; currently only the homepage is shareable.

---

## 6. Accessibility (WCAG-oriented)

1. Add `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, and focus management to Directory, Holodeck, Lab, Name, Scoreboard, and Respawn.
2. Trap focus inside open modals and restore focus to the trigger on close.
3. Add `aria-label` to icon-only buttons (SFX, dice, close, lab controls).
4. Add `scope="col"` to scoreboard headers; add a caption or `aria-label` to tables.
5. Add visible `:focus-visible` styles; do not rely on browser defaults over dark custom buttons.
6. Respect `prefers-reduced-motion`: disable glitch, warp flash, pulses, and long fades.
7. Add a skip/quiet mode for the full-screen white warp flash (photosensitivity).
8. Label form fields (`splash-pilot-input`, `target-search`, `directory-search`) with `<label>` or `aria-label`.
9. Ensure touch targets are at least 44×44 CSS px (some mini buttons are ~24 px tall).
10. Recheck color contrast for 10 px text (`#94a3b8` on dark is likely fine; verify with a tool).

---

## 7. SEO / PWA / metadata

1. Add a real `<h1>` (visually hidden if needed) and a `<noscript>` summary with a static list of worlds.
2. Make the directory content crawlable: server-render or include a hidden static list. Today all world copy lives in JS.
3. Add `robots.txt` and `sitemap.xml`.
4. Use a 1200×630 social image for `og:image` / `twitter:image` instead of the square icon.
5. Add `og:image:width/height`, `twitter:description`, and JSON-LD (`WebSite` / `ItemList`).
6. Manifest: add `screenshots`, `shortcuts`, and consider `orientation: "any"` (already). Add safe-zone padding to maskable icons; the orbit ring touches the edge and may crop on Android.
7. Rename "Install Chrome App" to "Install App" (works on Edge/Android).
8. Set `start_url: "./?source=pwa"` so installs can be measured, if analytics are added.

---

## 8. Code quality / process

1. Add `package.json` with scripts: `dev`, `start` (static + relay), `lint`, `format`, `test`.
2. Add ESLint (browser + module globals) and Prettier; fix `no-undef`, unused vars, and `no-unused-vars`.
3. Add a Playwright smoke test: load, enter, open Worlds, search, launch each lab, toggle battle, send chat. One test file covers most regressions.
4. Add a link checker to CI (catches the Hatty Tools 404 automatically).
5. Add error monitoring (Sentry or a simple `window.onerror` beacon) to catch boot failures and WebGL errors.
6. Split `universe.js` (2,237 lines) into modules: scene setup, HUD, directory, tour, navigation. Same for `combat.js` (1,008) if it keeps growing.
7. Replace inline `onclick` handlers with `addEventListener` for CSP and testability.
8. Centralize DOM IDs/selectors and UI copy; remove hardcoded counts.
9. Add `loading="lazy"` and `decoding="async"` where images are in the DOM (directory images already lazy).
10. Update `README.md`: current controls (free-look, battle, labs), directory, PWA, relay setup, deployment, and the fact that the app is a module CDN app today.
11. Add a `LICENSE`/credits note for third-party assets and libraries.
12. Add a version string in the UI (`v2.4`) tied to `CACHE_NAME`.

---

## 9. Suggested order of work

### Sprint 1 — quick correctness (half day)
- [x] Fix/remove Hatty Tools link (world removed, moons re-parented)
- [x] Remove `src=""` on `#holo-img` (transparent placeholder)
- [x] Fix sun color + "STAR" badge
- [x] Add boot fallback + `<noscript>`
- [x] Add `type="button"`, `scope="col"`; remove inline styles (HTML validates 0 errors)
- [x] Directory card click + keyboard
- [x] Copy-link failure state (real clipboard success not confirmed)
- [x] Mobile `dvh` + short-splash styles (fits 844×390)

### Sprint 2 — performance & offline (1–2 days)
- [x] Remove unused assets (89 files, 41.45 MB moved to `_archive/`, gitignored)
- [x] Convert 58 textures to WebP ≤512 px (13.58 MB → 1.91 MB)
- [x] Self-host three/mqtt/nipplejs/fonts (also es-module-shims)
- [x] Cache modules/fonts/textures in SW; offline test passed with server stopped
- [x] Dispose ship/drone GPU resources (code path added; not exercised in browser)
- [x] Throttle presence/labels; DPR cap (presence 200 ms, labels 30 Hz, cap 1.5)
- [x] `preload="none"` on music
- [x] Remove failing ad script (apitiny removed; Affizy remains)

### Sprint 3 — realtime reliability (1–2 days)
- [ ] Relay `package.json`, heartbeat, origin/auth, limits, graceful shutdown
- [ ] Two-client chat + combat test (MQTT and relay)
- [ ] Chat connection banner, delivery state, silent history replay
- [ ] Chat mute/report, reserved SYSTEM name, callsign collision
- [ ] Combat validation or "arcade/cosmetic" labeling
- [ ] Relay URL reset control

### Sprint 4 — a11y, SEO, PWA (1–2 days)
- [x] Dialog roles + focus trap + focus restore (Directory and Holodeck)
- [ ] Icon-button labels, form labels, focus-visible
- [ ] Reduced motion + flash warning
- [ ] `<h1>`, `<noscript>` world list, robots/sitemap
- [ ] 1200×630 OG image, Twitter tags, JSON-LD
- [ ] Manifest screenshots/shortcuts, maskable padding
- [ ] Lighthouse mobile + desktop audit

### Sprint 5 — product polish (ongoing)
- [ ] Onboarding tips
- [ ] Global search + deep links
- [ ] Tour progress + shortcuts
- [ ] Directory enhancements (count, sort, random, new badge)
- [ ] Settings reset-all
- [ ] README refresh + CI tests

---

## 10. Evidence summary

### Current state (11 Dec 2026, after Sprint 2)

- Service worker `v2.8`; 88 precached assets; offline boot verified with the server stopped.
- HTML validation: 0 errors. JS and SW syntax pass.
- 58 unique WebP textures, all 512 px or less: 1.91 MB total. All 88 precache entries and 65 local asset references exist.
- 89 unused files (41.45 MB) moved to `_archive/`; no app or service-worker reference uses it.
- Directory and Holodeck: dialog roles, focus on open, Tab trap, Escape close, focus return verified.

### Original audit (before fixes)

- Syntax: `node --input-type=module --check` for all 8 modules; `node --check server.js sw.js` — all pass.
- Local run: Chromium at `http://127.0.0.1:8123/`; 77 requests, 0 local 404s; console only showed the ad 403 and TinyAdz warning.
- Directory: 58 cards / 13 tabs; search "suno" → 1 card; "zzzz" → empty state; favorite persisted to `localStorage`; Favorites tab → 1 card.
- Tour: HUD `visible`, label `1/58 • The AI Hub`; Inspect opened The AI Hub; Next → Autonomi; favorite toggled; tour ended cleanly.
- Labs: each opened with a canvas/panel; titles and controls matched; all closed cleanly.
- Settings: `hattys_quality_v1=fast`, `hattys_labels_v1=false`, `hattys_orbits_v1=false` written and restored.
- Music: `audio.paused=false` after toggle, button "⏸ Music"; paused again.
- Battle: body `battle-mode`, HUD visible, `1 Pilot + 3 AI`, HP dropped to 88/100 from drone fire; battle off hid HUD.
- Chat: message rendered, session history saved.
- SW: registration active, cache `hattys-universe-v2.3` created.
- MQTT: `Galaxy MQTT (1 online)`.
- Relay: history delivered to new clients, second chat within 600 ms dropped, no self-echo, 4 KB payload rejected with `Max payload size exceeded`.
- External links: 49/53 returned 200; Hatty Tools 404; faucetcrypto/viefaucet Cloudflare 403; hosky Vercel 429.
- Assets: all 68 referenced files exist; `img/` 47.2 MB; used 13.6 MB; unused 33.6 MB across 32 files.
- HTML: 80 validation errors; no structural errors; duplicate IDs 0; missing `getElementById` targets 0.
