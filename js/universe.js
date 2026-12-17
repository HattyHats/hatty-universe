// Core 3D Universe Engine, HUD, Directory, Tour, Labels, Settings & Controls
import { photoMode } from "./photo.js";
import { sectorSkylines, websiteWorldVistas } from "./orbital-vistas.js";
import { HATTY_NETWORK_ROUTE } from "./website-beacons.js";
import { cinematic } from "./cinematic.js";
import { flightDeck } from "./deck.js";
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

import { SECTORS, PLANETS_DATA, MOONS_DATA } from "./planets-data.js";
import { AudioEngine, MUSIC_TRACKS } from "./audio.js";
import { CosmicPassport } from "./passport.js";
import { GalaxyRadar } from "./radar.js";
import { MultiplayerManager, escapeHtml } from "./multiplayer.js";
import { InteractiveLabs } from "./labs.js";
import { CombatManager } from "./combat.js";

const container = document.getElementById("universe-container");
const tooltip = document.getElementById("hover-tooltip");
const boostEl = document.getElementById("boost-indicator");
const labelsLayer = document.getElementById("planet-labels-layer");
const waypointEl = document.getElementById("target-waypoint");

// ── Preferences (Quality, Labels, Orbit Lines) ──
const isSmallMobile = window.matchMedia("(max-width: 650px)").matches;
const isCoarseTouch = window.matchMedia("(hover: none) and (pointer: coarse)").matches;

function readPref(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v !== null ? v : fallback;
  } catch {
    return fallback;
  }
}
function savePref(key, val) {
  try {
    localStorage.setItem(key, String(val));
  } catch {}
}

let graphicsMode = readPref("hattys_quality_v1", isSmallMobile ? "fast" : "ultra");
let show3DLabels = readPref("hattys_labels_v1", isSmallMobile ? "false" : "true") === "true";
let showOrbitLines = readPref("hattys_orbits_v1", "true") === "true";
let mouseLookMode = readPref("hattys_mouselook_v1", isCoarseTouch ? "drag" : "freelook"); // "freelook" (FPS mouse-look) | "drag"
let speedMultiplier = 1.0;

// ── Toast Helper (reused for PWA, Discoveries, Speed) ──
let toastTimer = null;
export function showToast(title, message, duration = 4500) {
  const toast = document.getElementById("pwa-toast");
  if (!toast) return;
  toast.replaceChildren();
  const heading = document.createElement("strong");
  heading.textContent = title;
  const body = document.createTextNode(message);
  toast.append(heading, body);
  toast.classList.add("visible");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), duration);
}
window.showUniverseToast = showToast;

// ── Three.js Scene, Camera, Renderer, Post-Processing ──
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x02030a);

const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 2400);
camera.position.set(0, 0, 800);

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
} catch (err) {
  if (window.__hattysShowBootError) {
    window.__hattysShowBootError("3D is not available in this browser. Enable WebGL or try another browser.");
  }
  throw err;
}
renderer.setSize(innerWidth, innerHeight);
container.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0x131932, 1.25));
const mainLight = new THREE.PointLight(0xfff5e6, 2.5, 0, 1.5);
scene.add(mainLight);
const fillLight = new THREE.DirectionalLight(0xd4e2ff, 1.2);
fillLight.position.set(0, 0, 200);
scene.add(fillLight);

const renderScene = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 1.45, 0.4, 0.85);
bloomPass.threshold = 0.72;
bloomPass.strength = 0.65;
bloomPass.radius = 0.78;
const composer = new EffectComposer(renderer);
composer.addPass(renderScene);
composer.addPass(bloomPass);

function applyGraphicsMode(mode) {
  const modes = { fast: [1,0], balanced: [1,.4], ultra: [1.5,.65], cinematic: [2,.82] };
  graphicsMode = Object.hasOwn(modes,mode)?mode:"ultra";
  savePref("hattys_quality_v1", graphicsMode);
  const [limit,brightness] = modes[graphicsMode];
  const pr = Math.min(devicePixelRatio,limit,Math.sqrt(6200000/(innerWidth*innerHeight)));
  renderer.setPixelRatio(pr);
  renderer.setSize(innerWidth, innerHeight);
  composer.setPixelRatio(graphicsMode==="fast"?.5:pr);
  composer.setSize(innerWidth, innerHeight);
  bloomPass.strength=brightness;
  for(const btn of document.querySelectorAll("[data-quality]")) {
    const on=btn.dataset.quality===graphicsMode;
    btn.classList.toggle("active",on);
    btn.setAttribute("aria-pressed",String(on));
  }
}
applyGraphicsMode(graphicsMode);

// ── Multi-Layered Starfield + Volumetric Deep-Space Nebulae ──
let starField1, starField2;
(function buildStarsAndNebulae() {
  const geo1 = new THREE.BufferGeometry();
  const pos1 = new Float32Array(2500 * 3);
  for (let i = 0; i < 7500; i++) pos1[i] = (Math.random() - 0.5) * 3000;
  geo1.setAttribute("position", new THREE.BufferAttribute(pos1, 3));
  starField1 = new THREE.Points(
    geo1,
    new THREE.PointsMaterial({ color: 0xa0c4ff, size: 0.85, sizeAttenuation: true, transparent: true, opacity: 0.65 })
  );
  scene.add(starField1);

  const geo2 = new THREE.BufferGeometry();
  const pos2 = new Float32Array(850 * 3);
  for (let i = 0; i < 2550; i++) pos2[i] = (Math.random() - 0.5) * 1600;
  geo2.setAttribute("position", new THREE.BufferAttribute(pos2, 3));
  starField2 = new THREE.Points(
    geo2,
    new THREE.PointsMaterial({ color: 0xffffff, size: 1.5, sizeAttenuation: true, transparent: true, opacity: 0.9 })
  );
  scene.add(starField2);

})();
const renderSectorSky = sectorSkylines(scene);

// ── Prioritized Texture Loader (Fast Splash Unlock) ──
const coreManager = new THREE.LoadingManager();
const enterBtn = document.getElementById("splash-enter");

function setReady() {
  if (!enterBtn) return;
  if (enterBtn.dataset.bootFallback) {
    delete enterBtn.dataset.bootFallback;
    enterBtn.onclick = window.enterUniverse;
    document.getElementById("boot-error")?.remove();
  }
  enterBtn.textContent = "Free flight";
  enterBtn.disabled = false;
  const demo=document.getElementById("preview-rover");
  if(demo)demo.disabled=false;
  enterBtn.style.cursor = "pointer";
}

coreManager.onProgress = (_url, loaded, total) => {
  if (enterBtn && enterBtn.disabled) {
    enterBtn.textContent = `Loading... ${Math.round((loaded / total) * 100)}%`;
  }
};
coreManager.onLoad = setReady;
coreManager.onError = (url) => {
  console.warn("Error loading texture:", url);
  setReady();
};

const coreTextureLoader = new THREE.TextureLoader(coreManager);
const bgTextureLoader = new THREE.TextureLoader();
setTimeout(() => {
  if (enterBtn && enterBtn.disabled) setReady();
}, 2400);

// ── Shared Planet Glow Sprite ──
const glowCanvas = document.createElement("canvas");
glowCanvas.width = 256;
glowCanvas.height = 256;
const gCtx = glowCanvas.getContext("2d");
const gGrad = gCtx.createRadialGradient(128, 128, 0, 128, 128, 128);
gGrad.addColorStop(0, "rgba(255,255,255,0.6)");
gGrad.addColorStop(0.35, "rgba(255,255,255,0.22)");
gGrad.addColorStop(0.7, "rgba(255,255,255,0.035)");
gGrad.addColorStop(1, "rgba(255,255,255,0)");
gCtx.fillStyle = gGrad;
gCtx.fillRect(0, 0, 256, 256);
const sharedGlowTex = new THREE.CanvasTexture(glowCanvas);

function addGlow(mesh, radius, hexColor) {
  const mat = new THREE.SpriteMaterial({
    map: sharedGlowTex,
    color: new THREE.Color(hexColor),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const sp = new THREE.Sprite(mat);
  const s = radius * 3.2;
  sp.scale.set(s, s, 1);
  mesh.add(sp);
}

function addPlanetaryRing(planet, innerR, outerR, hexColor) {
  const ringGeo = new THREE.RingGeometry(innerR, outerR, 64);
  ringGeo.rotateX(Math.PI / 2.3);
  const ringMat = new THREE.MeshStandardMaterial({
    color: hexColor,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.65,
    roughness: 0.3,
    metalness: 0.2
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  planet.add(ringMesh);
  return ringMesh;
}

function applyCelestialTexture(mesh, mat, texUrl, isCore) {
  if (!texUrl) return;
  const loader = isCore ? coreTextureLoader : bgTextureLoader;
  loader.load(texUrl, (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    mat.map = tex;
    if (mat.emissiveMap !== undefined) {
      mat.emissiveMap = tex;
      mesh.userData.baseEI = 0.25;
      if (!mesh.userData.isHovered) mat.emissiveIntensity = 0.25;
    }
    mat.needsUpdate = true;
  });
}

// ── Build celestial bodies from planets-data.js ──
// Continuous noise in object space keeps the solar surface continuous at the poles.
function solarMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 surface;
      varying float facing;
      void main() {
        surface = normalize(position);
        vec4 pos = modelViewMatrix * vec4(position, 1.);
        facing = max(0., dot(normalMatrix * normal, normalize(-pos.xyz)));
        gl_Position = projectionMatrix * pos;
      }`,
    fragmentShader: `
      varying vec3 surface;
      varying float facing;
      float hash(vec3 p) {
        p = fract(p * .1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }
      float noise(vec3 p) {
        vec3 i = floor(p), u = fract(p);
        u = u*u*(3.-2.*u);
        vec3 x = vec3(1.,0.,0.), y = x.yxz, z = x.yzx;
        return mix(mix(mix(hash(i), hash(i+x), u.x), mix(hash(i+y), hash(i+x+y), u.x), u.y),
                   mix(mix(hash(i+z), hash(i+x+z), u.x), mix(hash(i+y+z), hash(i+x+y+z), u.x), u.y), u.z);
      }
      void main() {
        vec3 p = normalize(surface) * 7.;
        float heat = noise(p) * .5 + noise(p * 3.2) * .32 + noise(p * 10.) * .18;
        vec3 solar = mix(vec3(.65,.045,.012), vec3(1.,.73,.2), smoothstep(.24,.74,heat));
        solar += vec3(.65,.57,.28) * pow(1.-facing, 2.);
        gl_FragColor = vec4(solar,1.);
        #include <colorspace_fragment>
      }`
  });
}

const planets = [];
const moons = [];
const orbitTracks = [];
const planetById = new Map();
const sphereSegs = isSmallMobile ? 32 : 44;

PLANETS_DATA.forEach((cfg) => {
  const mat = cfg.isSun
    ? solarMaterial()
    : new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.3,
        metalness: 0.05,
        emissive: new THREE.Color(cfg.emissive),
        emissiveIntensity: 0.2
      });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(cfg.radius, sphereSegs, sphereSegs), mat);
  mesh.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
  mesh.userData = {
    id: cfg.id,
    label: cfg.label,
    url: cfg.url,
    radius: cfg.radius,
    texUrl: cfg.texUrl,
    desc: cfg.desc,
    category: cfg.category,
    sectorKey: cfg.sector,
    isSun: Boolean(cfg.isSun),
    isMoon: false,
    labId: cfg.labId || null,
    labLabel: cfg.labLabel || null
  };

  const distFromCore = Math.hypot(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
  if (!cfg.isSun) applyCelestialTexture(mesh, mat, cfg.texUrl, distFromCore < 240);
  scene.add(mesh);

  if (cfg.isSun) {
    addGlow(mesh, cfg.radius * 1.45, 0xe0591b);
    const aura = new THREE.Mesh(
      new THREE.SphereGeometry(cfg.radius * 1.035, 32, 32),
      new THREE.MeshBasicMaterial({
        color: 0xff8800,
        transparent: true,
        opacity: 0.25,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false
      })
    );
    mesh.add(aura);
  } else {
    addGlow(mesh, cfg.radius, cfg.emissive);
  }

  if (cfg.ring) {
    addPlanetaryRing(mesh, cfg.ring.innerR, cfg.ring.outerR, cfg.ring.color);
  }

  planets.push(mesh);
  planetById.set(cfg.id, mesh);
});

MOONS_DATA.forEach((cfg) => {
  const parentPlanet = planetById.get(cfg.parentId);
  if (!parentPlanet) return;
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.3,
    metalness: 0.05,
    emissive: new THREE.Color(cfg.emissive),
    emissiveIntensity: 0.2
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(cfg.radius, 32, 32), mat);

  const pivot = new THREE.Object3D();
  pivot.position.copy(parentPlanet.position);
  pivot.rotation.y=cfg.phase??0;
  scene.add(pivot);

  mesh.position.set(cfg.orbitRadius, 0, 0);
  mesh.userData = {
    id: cfg.id,
    label: cfg.label,
    url: cfg.url,
    radius: cfg.radius,
    texUrl: cfg.texUrl,
    desc: cfg.desc,
    category: cfg.category,
    sectorKey: cfg.sector,
    isMoon: true,
    pivot,
    orbitSpeed: cfg.orbitSpeed,
    parent: parentPlanet,
    labId: cfg.labId || null,
    labLabel: cfg.labLabel || null
  };

  applyCelestialTexture(mesh, mat, cfg.texUrl, false);
  pivot.add(mesh);

  const trackPts = [];
  for (let i = 0; i <= 64; i++) {
    const theta = (i / 64) * Math.PI * 2;
    trackPts.push(new THREE.Vector3(Math.cos(theta) * cfg.orbitRadius, 0, Math.sin(theta) * cfg.orbitRadius));
  }
  const orbitTrack = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(trackPts),
    new THREE.LineBasicMaterial({ color: cfg.emissive, transparent: true, opacity: 0.22, depthWrite: false })
  );
  orbitTrack.visible = showOrbitLines;
  pivot.add(orbitTrack);
  orbitTracks.push(orbitTrack);

  addGlow(mesh, cfg.radius, cfg.emissive);
  planets.push(mesh);
  moons.push(mesh);
  planetById.set(cfg.id, mesh);
});

const renderWebsiteOrbits = websiteWorldVistas(planetById);

// ── Cosmic Passport & Interactive Labs ──
const passport = new CosmicPassport(planetById.keys(), ({operation,persisted}) => {
  updatePassportUI();
  if (directoryModal && directoryModal.classList.contains("open")) renderDirectory();
  if (currentHoloPlanet) syncHoloMeta();
  if (!persisted && (operation === "favorite" || operation === "score")) {
    showToast("Couldn’t save to this device", "This change is kept for this visit only.");
  }
});

document.getElementById("splash-stats").textContent = `${planets.length} worlds · ${Object.keys(SECTORS).length} sectors · ${planets.filter(p => p.userData.labId).length} labs`;

const labs = new InteractiveLabs({
  passport,
  getPlanets: () => planets,
  onDiscoverWorld: (planet) => discoverWorld(planet),
  onWarpToPlanet: (planet) => {
    engageTarget(planet);
    triggerWarp(planet);
  }
});

function discoverWorld(planet) {
  if (!planet || !planet.userData || !planet.userData.id) return;
  deck.visit(planet.userData);
  const newlyFound = passport.markDiscovered(planet.userData.id);
  if (newlyFound) {
    AudioEngine.discover();
    const rank = passport.getRank();
    const saved = passport.getSaveStatus().persisted;
    showToast(
      `✨ World Discovered (${passport.getCount()}/${planets.length})`,
      `${planet.userData.label} added to your Cosmic Passport${saved ? "" : " for this visit only (couldn’t save to this device)"} • Rank: ${rank.icon} ${rank.title}`,
      3800
    );
  }
}

function updatePassportUI() {
  const count = passport.getCount();
  const pct = passport.getPercent();
  const rank = passport.getRank();

  document.getElementById("directory-fill").style.width = pct + "%";
  const dirPill = document.getElementById("directory-passport-pill");
  if (dirPill) dirPill.textContent = `${rank.icon} ${rank.title} • ${count}/${planets.length} (${pct}%)`;

  const setRank = document.getElementById("settings-passport-text");
  if (setRank) setRank.textContent = `${rank.icon} ${rank.title} — ${count}/${planets.length} (${pct}%)`;

  const setBar = document.getElementById("settings-passport-bar");
  if (setBar) setBar.style.width = `${pct}%`;

  const favCountEl = document.getElementById("settings-fav-count");
  if (favCountEl) {
    const fc = passport.getFavoriteCount();
    favCountEl.textContent = `⭐ ${fc} Favorite${fc === 1 ? "" : "s"}`;
  }
}

// ── Targeting Laser ──
const laserMat = new THREE.LineBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0 });
const laserGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
const laserLine = new THREE.Line(laserGeo, laserMat);
scene.add(laserLine);
let activeTarget = null;

function engageTarget(planet) {
  activeTarget = planet;
  laserMat.opacity = 0.85;
  discoverWorld(planet);
}

// ── Asteroid Belt & Shooting Stars ──
const astGeo = new THREE.DodecahedronGeometry(1.5, 0);
const astMat = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.8, metalness: 0.1 });
const asteroidCount = isSmallMobile ? 220 : 400;
const asteroids = new THREE.InstancedMesh(astGeo, astMat, asteroidCount);
const dummyObj = new THREE.Object3D();
for (let i = 0; i < asteroidCount; i++) {
  const angle = Math.random() * Math.PI * 2;
  const r = 250 + Math.random() * 300;
  const y = (Math.random() - 0.5) * 80;
  dummyObj.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
  dummyObj.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
  const sc = 0.5 + Math.random() * 2;
  dummyObj.scale.set(sc, sc, sc);
  dummyObj.updateMatrix();
  asteroids.setMatrixAt(i, dummyObj.matrix);
}
scene.add(asteroids);

const starGeo = new THREE.CylinderGeometry(0.1, 0.1, 40, 4);
starGeo.rotateX(Math.PI / 2);
const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 });
const shootingStars = [];
for (let i = 0; i < 5; i++) {
  const mesh = new THREE.Mesh(starGeo, starMat);
  mesh.position.set((Math.random() - 0.5) * 1000, (Math.random() - 0.5) * 500, (Math.random() - 0.5) * 1000);
  mesh.userData = {
    dir: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
    speed: 400 + Math.random() * 300
  };
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), mesh.userData.dir);
  scene.add(mesh);
  shootingStars.push(mesh);
}

// ── Pooled 3D Planet Labels Layer ──
const labelNodes = planets.map((p) => {
  const el = document.createElement("div");
  el.className = "planet-3d-label";
  const nameSpan = document.createElement("span");
  nameSpan.textContent = p.userData.label;
  const distSpan = document.createElement("span");
  distSpan.className = "lbl-dist";
  el.append(nameSpan, distSpan);
  if (labelsLayer) labelsLayer.appendChild(el);
  return { position: new THREE.Vector3(), planet: p, el, distSpan };
});

const _projVec = new THREE.Vector3();
const _worldPos = new THREE.Vector3();

function update3DLabelsAndWaypoint() {
  const hideOverlay =
    !window.hasEnteredUniverse ||
    (holodeckModal && holodeckModal.classList.contains("open")) ||
    (directoryModal && directoryModal.classList.contains("open")) ||
    labs.isOpen();

  if (hideOverlay) {
    for (let i = 0; i < labelNodes.length; i++) labelNodes[i].el.style.display = "none";
    if (waypointEl) waypointEl.style.display = "none";
    return;
  }

  const w = window.innerWidth;
  const h = window.innerHeight;
  // Reserve the target first, then prioritize nearby worlds without layout reads.
  const occupied = [];
  const cockpitActive=document.body.classList.contains("in-cockpit");
  for (const item of labelNodes) {
    item.planet.getWorldPosition(item.position);
    item.distance = camera.position.distanceTo(item.position);
  }
  labelNodes.sort((a, b) => Number(b.planet === activeTarget) - Number(a.planet === activeTarget) || a.distance - b.distance);
  for (const item of labelNodes) {
    const p = item.planet;
    const isTarget = p === activeTarget;

    if (!show3DLabels && !isTarget) {
      item.el.style.display = "none";
      continue;
    }

    _worldPos.copy(item.position);
    const dist = item.distance;
    const maxDist = isTarget ? 1800 : (p.userData.isMoon ? 95 : 420);

    if (dist > maxDist || dist < p.userData.radius * 1.4) {
      item.el.style.display = "none";
      continue;
    }

    _projVec.copy(_worldPos);
    _projVec.y += p.userData.radius * 1.15;
    _projVec.project(camera);

    // Keep labels inside the windshield, off the physical controls and canopy frame.
    if (cockpitActive && (_projVec.y < -.25 || _projVec.y > .64 || Math.abs(_projVec.x) > .65)) {
      item.el.style.display = "none";
      continue;
    }
    if (_projVec.z > 1 || _projVec.x < -1.05 || _projVec.x > 1.05 || _projVec.y < -1.05 || _projVec.y > 1.05) {
      item.el.style.display = "none";
      continue;
    }

    const sx = (_projVec.x * 0.5 + 0.5) * w;
    const sy = (-_projVec.y * 0.5 + 0.5) * h;

    const half = 35 + p.userData.label.length * 3.4;
    if (!isTarget && (sy < 100 || sy > h - 30 || sx < half || sx > w - half ||
        occupied.some(box => Math.abs(sy - box.y) < 22 && Math.abs(sx - box.x) < half + box.half))) {
      item.el.style.display = "none";
      continue;
    }
    occupied.push({ x: sx, y: sy, half });
    item.distSpan.textContent = `${Math.round(dist)} ly`;
    item.el.classList.toggle("is-target", isTarget);
    item.el.style.display = "block";
    item.el.style.opacity = isTarget ? "1" : String(Math.max(0.56, Math.min(0.95, 1.2 - dist / maxDist)));
    item.el.style.transform = `translate3d(${Math.round(sx)}px, ${Math.round(sy)}px, 0) translate(-50%, -100%)`;
  }

  // Off-screen waypoint chevron for locked activeTarget
  if (waypointEl && activeTarget) {
    activeTarget.getWorldPosition(_worldPos);
    const dist = Math.round(camera.position.distanceTo(_worldPos));
    _projVec.copy(_worldPos).project(camera);

    const behind = _projVec.z > 1;
    const offScreen = behind || Math.abs(_projVec.x) > 0.96 || Math.abs(_projVec.y) > 0.94;

    if (offScreen && dist > (activeTarget.userData.radius || 10) * 2.5) {
      let nx = behind ? -_projVec.x : _projVec.x;
      let ny = behind ? -_projVec.y : _projVec.y;
      const mag = Math.hypot(nx, ny) || 1;
      nx /= mag;
      ny /= mag;

      const arrow = Math.abs(nx) > Math.abs(ny) ? (nx > 0 ? "▶" : "◀") : (ny > 0 ? "▲" : "▼");
      waypointEl.textContent = `${arrow} ${activeTarget.userData.label} • ${dist} ly`;
      waypointEl.style.display = "block";
      const padX = Math.max(84, (waypointEl.offsetWidth || 160) * 0.5 + 10);
      const padY = 74;
      const cx = Math.max(padX, Math.min(w - padX, w * 0.5 + nx * (w * 0.45)));
      const cy = Math.max(padY, Math.min(h - padY, h * 0.5 - ny * (h * 0.42)));
      waypointEl.style.transform = `translate3d(${Math.round(cx)}px, ${Math.round(cy)}px, 0) translate(-50%, -50%)`;
    } else {
      waypointEl.style.display = "none";
    }
  } else if (waypointEl) {
    waypointEl.style.display = "none";
  }
}

// ── Hyperdrive Warp Jump System ──
const warpStarCount = 500;
const warpStarsGeo = new THREE.BufferGeometry();
const warpStarPos = new Float32Array(warpStarCount * 6);
for (let i = 0; i < warpStarCount; i++) {
  const x = (Math.random() - 0.5) * 80;
  const y = (Math.random() - 0.5) * 80;
  const z = -Math.random() * 100;
  warpStarPos[i * 6] = x;
  warpStarPos[i * 6 + 1] = y;
  warpStarPos[i * 6 + 2] = z;
  warpStarPos[i * 6 + 3] = x;
  warpStarPos[i * 6 + 4] = y;
  warpStarPos[i * 6 + 5] = z - 14;
}
warpStarsGeo.setAttribute("position", new THREE.BufferAttribute(warpStarPos, 3));
const warpStarsMat = new THREE.LineBasicMaterial({
  color: 0x93c5fd,
  transparent: true,
  opacity: 0,
  blending: THREE.AdditiveBlending
});
camera.add(new THREE.LineSegments(warpStarsGeo, warpStarsMat));
scene.add(camera);

let isWarping = false;
let warpProgress = 0;
const warpStartPos = new THREE.Vector3();
let warpTargetPlanet = null;
let warpCallback = null;
const warpOverlay = document.getElementById("warp-overlay");

function triggerWarp(targetPlanet, callback) {
  if (!targetPlanet) return;
  window.isEnteringUniverse = false;
  window.hasEnteredUniverse = true;
  clearHover();
  if (tourActive) stopTourMusicAndUI();
  AudioEngine.warp();
  warpTargetPlanet = targetPlanet;
  warpStartPos.copy(camera.position);
  isWarping = true;
  warpProgress = 0;
  warpCallback = callback || null;
  if (planetById.has(targetPlanet.userData.id)) {
    discoverWorld(targetPlanet);
  }
  if (warpOverlay) {
    warpOverlay.classList.add("active");
    setTimeout(() => warpOverlay.classList.remove("active"), 320);
  }
}

// ── Engine Thruster Trails ──
const thrusterCount = 80;
const thrusterGeo = new THREE.BufferGeometry();
const thrusterPositions = new Float32Array(thrusterCount * 3);
const thrusterVel = new Float32Array(thrusterCount * 3);
const thrusterLife = new Float32Array(thrusterCount);
for (let i = 0; i < thrusterCount; i++) {
  thrusterPositions[i * 3] = 99999;
  thrusterPositions[i * 3 + 1] = 99999;
  thrusterPositions[i * 3 + 2] = 99999;
}
thrusterGeo.setAttribute("position", new THREE.BufferAttribute(thrusterPositions, 3));
const thrusterPoints = new THREE.Points(
  thrusterGeo,
  new THREE.PointsMaterial({ color: 0x38bdf8, size: 2.5, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
);
scene.add(thrusterPoints);

let nextThrusterIdx = 0;
function updateThrusters(dt) {
  const posAttr = thrusterGeo.attributes.position;
  if (isBoosting()) {
    for (let k = 0; k < 3; k++) {
      const idx = nextThrusterIdx;
      nextThrusterIdx = (nextThrusterIdx + 1) % thrusterCount;
      const backDir = new THREE.Vector3((Math.random() - 0.5) * 0.8, -0.6, 2.5).applyQuaternion(camera.quaternion);
      const spawnPos = camera.position.clone().add(backDir);
      posAttr.setXYZ(idx, spawnPos.x, spawnPos.y, spawnPos.z);
      thrusterLife[idx] = 1.0;
      const drift = backDir.clone().normalize().multiplyScalar(16);
      thrusterVel[idx * 3] = drift.x;
      thrusterVel[idx * 3 + 1] = drift.y;
      thrusterVel[idx * 3 + 2] = drift.z;
    }
  }
  for (let i = 0; i < thrusterCount; i++) {
    if (thrusterLife[i] > 0) {
      thrusterLife[i] -= dt * 0.85;
      if (thrusterLife[i] <= 0) {
        thrusterLife[i] = 0;
        posAttr.setXYZ(i, 99999, 99999, 99999);
      } else {
        posAttr.setXYZ(
          i,
          posAttr.getX(i) + thrusterVel[i * 3] * dt,
          posAttr.getY(i) + thrusterVel[i * 3 + 1] * dt,
          posAttr.getZ(i) + thrusterVel[i * 3 + 2] * dt
        );
      }
    }
  }
  posAttr.needsUpdate = true;
}

// ── Targeting UI & Sector Navigator ──
const searchInput = document.getElementById("target-search");
const searchDrop = document.getElementById("target-dropdown");
const sectorSelect = document.getElementById("sector-select");
const sectorBanner = document.getElementById("sector-toast-banner");

if (sectorSelect && sectorSelect.options[0]) {
  sectorSelect.options[0].textContent = `🌌 All Sectors (${planets.length})`;
}

let sectorBannerTimer = null;
function flashSectorBanner(text) {
  if (!sectorBanner || tourActive) return;
  sectorBanner.textContent = `🚀 ${text}`;
  sectorBanner.style.opacity = "1";
  if (sectorBannerTimer) clearTimeout(sectorBannerTimer);
  sectorBannerTimer = setTimeout(() => {
    if (sectorBanner) sectorBanner.style.opacity = "0";
  }, 3000);
}

function getLiveSectorCenter(secKey) {
  const list = planets.filter((p) => p.userData && !p.userData.isMoon && p.userData.sectorKey === secKey);
  if (!list.length) {
    const fp = SECTORS[secKey] ? SECTORS[secKey].focalPoint : [0, 0, 0];
    return new THREE.Vector3(fp[0], fp[1], fp[2]);
  }
  const center = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  list.forEach((p) => {
    p.getWorldPosition(tmp);
    center.add(tmp);
  });
  return center.divideScalar(list.length);
}

function onSectorSelect(secKey) {
  if (sectorSelect) sectorSelect.blur();
  resetMovementControls();
  AudioEngine.click();
  if (secKey && secKey !== "ALL" && SECTORS[secKey]) {
    const sec = SECTORS[secKey];
    const targetDummy = new THREE.Object3D();
    targetDummy.position.copy(getLiveSectorCenter(secKey));
    targetDummy.userData = { label: sec.name, radius: 34 };
    triggerWarp(targetDummy);
    flashSectorBanner(sec.name);
  } else if (secKey === "ALL") {
    const sun = planetById.get("hatty-sun");
    if (sun) {
      triggerWarp(sun);
      flashSectorBanner("Galaxy Overview");
    }
  }
  searchInput.value = "";
  searchDrop.style.display = "none";
}
window.onSectorSelect = onSectorSelect;

function updateDropdown() {
  if (!searchInput || !searchDrop) return;
  const q = searchInput.value.trim().toLowerCase();
  const activeSector = sectorSelect ? sectorSelect.value : "ALL";
  searchDrop.replaceChildren();

  const matches = planets.filter((p) => {
    const u = p.userData;
    if (!u || !u.label) return false;
    if (activeSector !== "ALL" && u.sectorKey !== activeSector) return false;
    if (!q) return true;
    return (
      u.label.toLowerCase().includes(q) ||
      (u.category && u.category.toLowerCase().includes(q)) ||
      (u.desc && u.desc.toLowerCase().includes(q))
    );
  });

  if (!matches.length) {
    searchDrop.style.display = "none";
    return;
  }

  // Sort favorites first within each sector
  const grouped = {};
  matches.forEach((p) => {
    const sec = p.userData.sectorKey || "CREATOR";
    if (!grouped[sec]) grouped[sec] = [];
    grouped[sec].push(p);
  });

  Object.keys(grouped).forEach((secKey) => {
    const secInfo = SECTORS[secKey] || { name: secKey, icon: "🪐" };
    const head = document.createElement("div");
    head.className = "target-sector-heading";
    head.textContent = `${secInfo.icon} ${secInfo.name.toUpperCase()}`;
    searchDrop.appendChild(head);

    grouped[secKey].sort((a, b) => Number(passport.isFavorite(b.userData.id)) - Number(passport.isFavorite(a.userData.id)));

    grouped[secKey].forEach((p) => {
      const u = p.userData;
      const d = document.createElement("button");
      d.type = "button";
      d.className = "target-item";

      const nameSpan = document.createElement("span");
      nameSpan.className = "target-item-name";
      const favPrefix = passport.isFavorite(u.id) ? "⭐ " : "";
      const seenMark = passport.hasDiscovered(u.id) ? " ✓" : "";
      nameSpan.textContent = `${favPrefix}${u.label}${u.isMoon ? " 🛰️" : ""}${seenMark}`;

      const badgeSpan = document.createElement("span");
      badgeSpan.className = "target-badge";
      badgeSpan.textContent = u.category || "Celestial";

      d.append(nameSpan, badgeSpan);
      d.addEventListener("click", (e) => {
        e.stopPropagation();
        AudioEngine.click();
        searchInput.value = u.label;
        searchDrop.style.display = "none";
        searchInput.blur();
        engageTarget(p);
        triggerWarp(p);
      });
      searchDrop.appendChild(d);
    });
  });

  searchDrop.style.display = "block";
}

if (searchInput) {
  searchInput.addEventListener("input", updateDropdown);
  const navigateTargets = (e) => {
    const items = [...searchDrop.querySelectorAll(".target-item")];
    if (e.key === "Escape") {
      e.stopPropagation();
      searchInput.focus();
      searchDrop.style.display = "none";
      searchInput.blur();
    } else if (e.key === "Enter" && searchDrop.style.display === "block") {
      e.preventDefault();
      e.stopPropagation();
      (e.target === searchInput ? items[0] : e.target.closest(".target-item"))?.click();
    } else if (items.length && ["ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      const next = items.indexOf(e.target) + (e.key === "ArrowDown" ? 1 : -1);
      (items[next] || searchInput).focus();
    }
  };
  searchInput.addEventListener("keydown", navigateTargets);
  searchDrop.addEventListener("keydown", navigateTargets);
  searchDrop.parentElement.addEventListener("focusout", (e) => {
    if (e.relatedTarget && e.relatedTarget !== searchInput && !searchDrop.contains(e.relatedTarget)) searchDrop.style.display = "none";
  });
  searchInput.addEventListener("focus", () => {
    resetMovementControls();
    updateDropdown();
  });
}
document.addEventListener("click", (e) => {
  if (searchDrop && e.target !== searchInput && !searchDrop.contains(e.target) && e.target !== sectorSelect) {
    searchDrop.style.display = "none";
  }
  const settingsPanel = document.getElementById("settings-panel");
  const settingsBtn = document.getElementById("settings-btn");
  if (
    settingsPanel &&
    !settingsPanel.classList.contains("hidden") &&
    !settingsPanel.contains(e.target) &&
    (!settingsBtn || !settingsBtn.contains(e.target))
  ) {
    settingsPanel.classList.add("hidden");
    if (settingsBtn) settingsBtn.classList.remove("active");
  }
});

// ── Visual Galaxy Directory Drawer ──
const directoryModal = document.getElementById("directory-modal");
const directorySearch = document.getElementById("directory-search");
const directoryShell = document.querySelector(".directory-shell");
const directoryTabs = document.getElementById("directory-tabs");
let directoryReturnFocus = null;

function focusableIn(modal) {
  if (!modal) return [];
  return [...modal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
    .filter((el) => el.getClientRects().length > 0);
}

function trapModalTab(modal, event) {
  if (event.key !== "Tab") return;
  const items = focusableIn(modal);
  if (!items.length) {
    event.preventDefault();
    return;
  }
  event.preventDefault();
  const current = items.indexOf(document.activeElement);
  if (current === -1) {
    (event.shiftKey ? items[items.length - 1] : items[0]).focus();
    return;
  }
  const next = (current + (event.shiftKey ? -1 : 1) + items.length) % items.length;
  items[next].focus();
}

function canRestoreFocus(element) {
  return !!element && element !== document.body && element !== document.documentElement && element.isConnected && element.getClientRects().length > 0;
}
const directoryGrid = document.getElementById("directory-grid");
let activeDirectoryFilter = "ALL";

function buildDirectoryTabs() {
  if (!directoryTabs) return;
  directoryTabs.replaceChildren();
  const defs = [
    { key: "ALL", label: `🌌 All (${planets.length})` },
    { key: "FAV", label: "⭐ Favorites" },
    { key: "LABS_PLAY", label: "🕹️ Playable Labs" },
    { key: "NEW", label: "◇ Unexplored" },
    { key: "EXPLORED", label: "✓ Explored" },
    ...Object.values(SECTORS).map((s) => ({ key: s.key, label: `${s.icon} ${s.shortName}` }))
  ];
  defs.forEach((t) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dir-tab" + (activeDirectoryFilter === t.key ? " active" : "");
    btn.textContent = t.label;
    btn.dataset.filter = t.key;
    btn.setAttribute("aria-pressed", String(t.key === activeDirectoryFilter));
    btn.addEventListener("click", () => {
      AudioEngine.click();
      activeDirectoryFilter = t.key;
      directoryTabs.querySelectorAll(".dir-tab").forEach((el) => {
        el.classList.toggle("active", el === btn);
        el.setAttribute("aria-pressed", String(el === btn));
      });
      directoryGrid.scrollTop = 0;
      renderDirectory();
    });
    directoryTabs.appendChild(btn);
  });
}

function renderDirectory() {
  if (!directoryGrid) return;
  const q = (directorySearch ? directorySearch.value : "").trim().toLowerCase();
  directoryGrid.replaceChildren();

  const filtered = planets.filter((p) => {
    const u = p.userData;
    if (activeDirectoryFilter === "FAV" && !passport.isFavorite(u.id)) return false;
    if (activeDirectoryFilter === "LABS_PLAY" && !u.labId) return false;
    if (activeDirectoryFilter === "EXPLORED" && !passport.hasDiscovered(u.id)) return false;
    if (activeDirectoryFilter === "NEW" && passport.hasDiscovered(u.id)) return false;
    if (!["ALL", "FAV", "LABS_PLAY", "EXPLORED", "NEW"].includes(activeDirectoryFilter) && u.sectorKey !== activeDirectoryFilter) {
      return false;
    }
    if (!q) return true;
    return (
      u.label.toLowerCase().includes(q) ||
      (u.category && u.category.toLowerCase().includes(q)) ||
      (u.desc && u.desc.toLowerCase().includes(q))
    );
  });

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.style.cssText = "grid-column:1/-1;text-align:center;color:#94a3b8;padding:36px 12px;font-size:13px;";
    empty.textContent = "No worlds match this filter yet. Try another sector or clear your search.";
    directoryGrid.appendChild(empty);
    return;
  }

  filtered.forEach((p) => {
    const u = p.userData;
    const sec = SECTORS[u.sectorKey] || { icon: "🪐", shortName: u.sectorKey };
    const card = document.createElement("div");
    card.className = "dir-card";
    card.style.setProperty("--sector", sec.color || "#38bdf8");
    const openCard = () => {
      AudioEngine.click();
      closeDirectory();
      window.openHolodeck(p);
    };
    card.addEventListener("click", (e) => {
      if (e.target.closest("button")) return;
      openCard();
    });

    const head = document.createElement("div");
    head.className = "dir-card-head";

    const img = document.createElement("img");
    img.className = "dir-card-img";
    img.src = u.texUrl || "logo.png";
    img.alt = u.label;
    img.loading = "lazy";

    const meta = document.createElement("div");
    meta.className = "dir-card-meta";
    const nameEl = document.createElement("div");
    nameEl.className = "dir-card-name";
    nameEl.textContent = u.label + (passport.hasDiscovered(u.id) ? " ✓" : "");
    const subEl = document.createElement("div");
    subEl.className = "dir-card-sub";
    subEl.textContent = `${sec.icon} ${u.category}${u.isMoon ? " • Moon" : ""}`;
    meta.append(nameEl, subEl);

    const favBtn = document.createElement("button");
    favBtn.type = "button";
    favBtn.className = "dir-fav-btn" + (passport.isFavorite(u.id) ? " is-fav" : "");
    favBtn.textContent = passport.isFavorite(u.id) ? "★" : "☆";
    favBtn.title = "Toggle Favorite";
    favBtn.setAttribute("aria-pressed", String(passport.isFavorite(u.id)));
    favBtn.setAttribute("aria-label", `Toggle favorite for ${u.label}`);
    favBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      AudioEngine.click();
      const index = [...directoryGrid.children].indexOf(card);
      passport.toggleFavorite(u.id);
      const buttons = directoryGrid.querySelectorAll(".dir-fav-btn");
      (buttons[Math.min(index, buttons.length - 1)] || directorySearch).focus();
    });

    head.append(img, meta, favBtn);

    const descEl = document.createElement("div");
    descEl.className = "dir-card-desc";
    descEl.textContent = u.desc;

    const actions = document.createElement("div");
    actions.className = "dir-card-actions";

    const inspectBtn = document.createElement("button");
    inspectBtn.type = "button";
    inspectBtn.className = "dir-action-btn";
    inspectBtn.textContent = "🔍 Inspect";
    inspectBtn.setAttribute("aria-label", `Inspect ${u.label}`);
    inspectBtn.addEventListener("click", openCard);
    actions.appendChild(inspectBtn);

    const warpBtn = document.createElement("button");
    warpBtn.type = "button";
    warpBtn.className = "dir-action-btn";
    warpBtn.textContent = "🚀 Warp";
    warpBtn.setAttribute("aria-label", `Warp to ${u.label}`);
    warpBtn.addEventListener("click", () => {
      closeDirectory();
      engageTarget(p);
      triggerWarp(p);
    });
    actions.appendChild(warpBtn);

    if (u.labId) {
      const labBtn = document.createElement("button");
      labBtn.type = "button";
      labBtn.className = "dir-action-btn primary";
      labBtn.textContent = u.labLabel || "🕹️ Launch Lab";
      labBtn.setAttribute("aria-label", `Open ${u.label} lab`);
      labBtn.addEventListener("click", () => {
        closeDirectory();
        discoverWorld(p);
        labs.open(u.labId);
      });
      actions.appendChild(labBtn);
    } else if (u.url) {
      const visitBtn = document.createElement("button");
      visitBtn.type = "button";
      visitBtn.className = "dir-action-btn primary";
      visitBtn.textContent = "🌐 Visit";
      visitBtn.setAttribute("aria-label", `Visit ${u.label} website`);
      visitBtn.addEventListener("click", () => {
        AudioEngine.click();
        discoverWorld(p);
        window.open(u.url, "_blank", "noopener,noreferrer");
      });
      actions.appendChild(visitBtn);
    }

    card.append(head, descEl, actions);
    directoryGrid.appendChild(card);
  });
}

function openDirectory(filterKey) {
  directoryReturnFocus = document.activeElement;
  exitMouseLook();
  resetMovementControls();
  clearHover();
  AudioEngine.click();
  if (filterKey) {
    activeDirectoryFilter = filterKey;
    if (directorySearch) directorySearch.value = "";
  }
  buildDirectoryTabs();
  renderDirectory();
  updatePassportUI();
  if (directoryModal) {
    directoryModal.classList.add("open");
    requestAnimationFrame(() => {
      if (window.matchMedia("(pointer: fine)").matches) {
        directorySearch?.focus();
      } else {
        directoryShell?.focus();
      }
    });
  }
}
function closeDirectory() {
  if (!directoryModal || !directoryModal.classList.contains("open")) return;
  directoryModal.classList.remove("open");
  const target = directoryReturnFocus;
  directoryReturnFocus = null;
  if (canRestoreFocus(target)) {
    target.focus();
  } else {
    document.getElementById("directory-btn")?.focus();
  }
}
window.toggleDirectory = function () {
  if (directoryModal && directoryModal.classList.contains("open")) {
    AudioEngine.click();
    closeDirectory();
  } else {
    openDirectory();
  }
};
window.closeDirectory = function () {
  AudioEngine.click();
  closeDirectory();
};

if (directorySearch) {
  directorySearch.addEventListener("input", () => {
    directoryGrid.scrollTop = 0;
    renderDirectory();
  });
  directorySearch.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeDirectory();
      return;
    }
    if (e.key !== "Tab") e.stopPropagation();
  });
  directorySearch.addEventListener("keyup", (e) => {
    if (e.key !== "Escape") e.stopPropagation();
  });
}

// ── Left HUD Dropdown Toggles + Settings Panel ──
function toggleInstructions() {
  AudioEngine.click();
  const instPanel = document.getElementById("instructions-panel");
  const instBtn = document.getElementById("instructions-btn");
  const chatPanel = document.getElementById("chat-panel");
  const chatBtn = document.getElementById("chat-btn");
  if (!instPanel || !instBtn) return;

  const opening = instPanel.classList.contains("hidden");
  instPanel.classList.toggle("hidden", !opening);
  instBtn.classList.toggle("active", opening);
  if (opening && chatPanel && !chatPanel.classList.contains("hidden")) {
    chatPanel.classList.add("hidden");
    if (chatBtn) chatBtn.classList.remove("active");
  }
}
window.toggleInstructions = toggleInstructions;

function toggleChat() {
  AudioEngine.click();
  const chatPanel = document.getElementById("chat-panel");
  const chatBtn = document.getElementById("chat-btn");
  const instPanel = document.getElementById("instructions-panel");
  const instBtn = document.getElementById("instructions-btn");
  if (!chatPanel || !chatBtn) return;

  const opening = chatPanel.classList.contains("hidden");
  chatPanel.classList.toggle("hidden", !opening);
  chatBtn.classList.toggle("active", opening);

  if (opening) {
    const dot = document.getElementById("chat-unread-dot");
    if (dot) dot.classList.add("hidden");
    if (instPanel && !instPanel.classList.contains("hidden")) {
      instPanel.classList.add("hidden");
      if (instBtn) instBtn.classList.remove("active");
    }
    const msgBox = document.getElementById("chat-messages");
    if (msgBox) msgBox.scrollTop = msgBox.scrollHeight;
    setTimeout(() => {
      const input = document.getElementById("chat-input");
      if (input && !isCoarseTouch) input.focus();
    }, 90);
  }
}
window.toggleChat = toggleChat;

window.toggleSettings = function (e) {
  if (e && e.stopPropagation) e.stopPropagation();
  AudioEngine.click();
  const panel = document.getElementById("settings-panel");
  const btn = document.getElementById("settings-btn");
  if (!panel) return;
  const opening = panel.classList.contains("hidden");
  panel.classList.toggle("hidden", !opening);
  if (btn) btn.classList.toggle("active", opening);
  if (opening) {
    updatePassportUI();
    AudioEngine.updateUI();
  }
};

// Wire Settings controls
(function wireSettingsUI() {
  const trackSel = document.getElementById("settings-track-select");
  if (trackSel) {
    trackSel.replaceChildren();
    MUSIC_TRACKS.forEach((tr) => {
      const opt = document.createElement("option");
      opt.value = tr.id;
      opt.textContent = `🎵 ${tr.label}`;
      trackSel.appendChild(opt);
    });
    trackSel.value = AudioEngine.trackId;
    trackSel.addEventListener("change", () => AudioEngine.setTrack(trackSel.value, true));
  }

  const volSlider = document.getElementById("settings-volume");
  if (volSlider) {
    volSlider.addEventListener("input", () => AudioEngine.setVolume(Number(volSlider.value) / 100));
  }

  const labelsBtn = document.getElementById("settings-labels-toggle");
  const syncLabelBtn = () => {
    if (!labelsBtn) return;
    labelsBtn.textContent = show3DLabels ? "🏷️ 3D Labels: ON" : "🏷️ 3D Labels: OFF";
    labelsBtn.classList.toggle("active", show3DLabels);
  };
  syncLabelBtn();
  if (labelsBtn) {
    labelsBtn.addEventListener("click", () => {
      AudioEngine.click();
      show3DLabels = !show3DLabels;
      savePref("hattys_labels_v1", show3DLabels);
      syncLabelBtn();
    });
  }

  const orbitsBtn = document.getElementById("settings-orbits-toggle");
  const syncOrbitsBtn = () => {
    if (!orbitsBtn) return;
    orbitsBtn.textContent = showOrbitLines ? "🪐 Orbits: ON" : "🪐 Orbits: OFF";
    orbitsBtn.classList.toggle("active", showOrbitLines);
  };
  syncOrbitsBtn();
  if (orbitsBtn) {
    orbitsBtn.addEventListener("click", () => {
      AudioEngine.click();
      showOrbitLines = !showOrbitLines;
      savePref("hattys_orbits_v1", showOrbitLines);
      orbitTracks.forEach((line) => { line.visible = showOrbitLines; });
      syncOrbitsBtn();
    });
  }

  for(const btn of document.querySelectorAll("[data-quality]")) btn.onclick=()=>{
    AudioEngine.click();applyGraphicsMode(btn.dataset.quality);
  };

  const mouseLookBtn = document.getElementById("settings-mouselook-toggle");
  const syncMouseLookBtn = () => {
    if (!mouseLookBtn) return;
    const isFree = mouseLookMode === "freelook";
    mouseLookBtn.textContent = isFree ? "🖱️ Mouse: Free-Look (FPS)" : "🖱️ Mouse: Click & Drag";
    mouseLookBtn.classList.toggle("active", isFree);
    mouseLookBtn.setAttribute("aria-pressed", String(isFree));
  };
  syncMouseLookBtn();
  if (mouseLookBtn) {
    mouseLookBtn.addEventListener("click", () => {
      AudioEngine.click();
      mouseLookMode = mouseLookMode === "freelook" ? "drag" : "freelook";
      savePref("hattys_mouselook_v1", mouseLookMode);
      if (mouseLookMode === "drag") exitMouseLook();
      syncMouseLookBtn();
      if (mouseLookMode === "freelook") showMouseLookHint("Close Settings, then click empty space for Free-Look. Esc releases the cursor.");
    });
  }

  const resetBtn = document.getElementById("settings-reset-passport");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      AudioEngine.click();
      if (!window.confirm("Clear all discoveries? Your favorites and high score will stay.")) return;
      const saved = passport.resetProgress();
      showToast("Passport Reset", saved
        ? "Your discovered worlds log has been cleared."
        : "Cleared for this visit only. Previous discoveries may return when you reload.", 4000);
    });
  }
})();

// ── Holographic Holodeck Modal (Prev/Next Cycling + Favorites + Playable Labs) ──
const holodeckModal = document.getElementById("holodeck-modal");
let holoReturnFocus = null;

// Own the Tab order while a dialog is open. Safari may skip buttons on Tab.
document.addEventListener("keydown", (event) => {
  if (event.key !== "Tab") return;
  const openModal = document.querySelector("#name-modal[open], #combat-scoreboard:not(.hidden)")
    || [labs.modal, holodeckModal, directoryModal].find((modal) => modal?.classList.contains("open"));
  if (openModal) trapModalTab(openModal, event);
}, true);
const holoImg = document.getElementById("holo-img");
const holoTitle = document.getElementById("holo-title");
const holoTypeBadge = document.getElementById("holo-type-badge");
const holoCatBadge = document.getElementById("holo-cat-badge");
const holoDistBadge = document.getElementById("holo-dist-badge");
const holoDesc = document.getElementById("holo-desc");
const holoLaunchBtn = document.getElementById("holo-launch-btn");
const holoCopyBtn = document.getElementById("holo-copy-btn");
const holoFavBtn = document.getElementById("holo-fav-btn");
const holoIndexLabel = document.getElementById("holo-index-label");

let currentHoloPlanet = null;

function getSectorPeers(planet) {
  const secKey = planet.userData.sectorKey;
  const peers = planets.filter((p) => p.userData.sectorKey === secKey);
  return peers.length > 1 ? peers : planets;
}

function syncHoloMeta() {
  if (!currentHoloPlanet) return;
  const u = currentHoloPlanet.userData;
  if (holoFavBtn) {
    const fav = passport.isFavorite(u.id);
    holoFavBtn.setAttribute("aria-pressed", String(fav));
    holoFavBtn.textContent = fav ? "★" : "☆";
    holoFavBtn.classList.toggle("is-fav", fav);
  }
  if (holoDistBadge) {
    currentHoloPlanet.getWorldPosition(_worldPos);
    const dist = Math.round(camera.position.distanceTo(_worldPos));
    holoDistBadge.textContent = `${dist} ly${passport.hasDiscovered(u.id) ? " • ✓ Explored" : ""}`;
  }
}

window.openHolodeck = function (planet) {
  if (!planet) return;
  if (!currentHoloPlanet) holoReturnFocus = document.activeElement;
  exitMouseLook();
  resetMovementControls();
  tooltip.style.opacity = "0";
  currentHoloPlanet = planet;
  discoverWorld(planet);

  const u = planet.userData;
  holoTitle.textContent = u.label || "Celestial World";
  holoImg.src = u.texUrl || "img/hattyhats.webp";
  holoTypeBadge.textContent = u.isSun ? "☀️ STAR" : (u.isMoon ? "🛰️ MOON" : "🪐 PLANET");
  const secInfo = SECTORS[u.sectorKey];
  holoCatBadge.textContent = `${secInfo ? secInfo.icon + " " : ""}${(u.category || "ECOSYSTEM").toUpperCase()}`;
  holoDesc.textContent = u.desc || "Explore this world in Hatty's Universe.";

  if (u.labId) {
    holoLaunchBtn.style.display = "flex";
    holoLaunchBtn.textContent = u.labLabel || "🕹️ Launch Lab";
    holoCopyBtn.style.display = "none";
  } else if (u.url) {
    holoLaunchBtn.style.display = "flex";
    holoLaunchBtn.textContent = "🌐 Visit World";
    holoCopyBtn.style.display = "flex";
    holoCopyBtn.textContent = "📋 Copy Link";
  } else {
    holoLaunchBtn.style.display = "none";
    holoCopyBtn.style.display = "none";
  }

  const peers = getSectorPeers(planet);
  const idx = peers.indexOf(planet);
  if (holoIndexLabel) {
    holoIndexLabel.textContent = `${secInfo ? secInfo.shortName : "Galaxy"} • ${idx + 1} / ${peers.length}`;
  }

  syncHoloMeta();
  holodeckModal.classList.add("open");
  requestAnimationFrame(() => holodeckModal.querySelector(".holo-close")?.focus());
  AudioEngine.ping();
};

window.closeHolodeck = function () {
  holodeckModal.classList.remove("open");
  currentHoloPlanet = null;
  const target = holoReturnFocus;
  holoReturnFocus = null;
  if (canRestoreFocus(target)) {
    target.focus();
  } else {
    document.getElementById("directory-btn")?.focus();
  }
  AudioEngine.click();
};

window.cycleHolodeck = function (delta) {
  if (!currentHoloPlanet) return;
  const peers = getSectorPeers(currentHoloPlanet);
  const idx = peers.indexOf(currentHoloPlanet);
  const next = peers[(idx + delta + peers.length) % peers.length];
  window.openHolodeck(next);
};

window.toggleHolodeckFavorite = function () {
  if (!currentHoloPlanet) return;
  AudioEngine.click();
  passport.toggleFavorite(currentHoloPlanet.userData.id);
};

window.warpToCurrentHolodeck = function () {
  if (!currentHoloPlanet) return;
  const p = currentHoloPlanet;
  window.closeHolodeck();
  engageTarget(p);
  triggerWarp(p);
};

window.launchCurrentHolodeck = function () {
  if (!currentHoloPlanet) return;
  const u = currentHoloPlanet.userData;
  if (u.labId) {
    window.closeHolodeck();
    labs.open(u.labId);
  } else if (u.url) {
    AudioEngine.click();
    window.open(u.url, "_blank", "noopener,noreferrer");
  }
};

window.copyCurrentHolodeckLink = async function () {
  if (!currentHoloPlanet || !currentHoloPlanet.userData.url) return;
  const url = currentHoloPlanet.userData.url;
  let copied = false;

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(url);
      copied = true;
    }
  } catch {}

  if (!copied) {
    try {
      const helper = document.createElement("textarea");
      helper.value = url;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();
      copied = document.execCommand("copy");
      helper.remove();
    } catch {}
  }

  AudioEngine.click();
  if (holoCopyBtn) holoCopyBtn.textContent = copied ? "✓ Copied!" : "❌ Copy failed";
  setTimeout(() => {
    if (holoCopyBtn) holoCopyBtn.textContent = "📋 Copy Link";
  }, 2000);
};

window.closeLab = function () {
  labs.close();
};

// ── Controls (WASD, Arrows, Space/E Ascend, C/Q Descend, Wheel Speed, Joystick + Mobile Boost) ──
const keys = {};
let shiftDown = false;
let mobileBoostDown = false;
function isBoosting() {
  return shiftDown || mobileBoostDown;
}

function resetMovementControls() {
  Object.keys(keys).forEach((k) => { keys[k] = false; });
  shiftDown = false;
  mobileBoostDown = false;
  mDown = false;
  if (typeof combat !== "undefined" && combat) combat.setFiringHeld(false);
  AudioEngine.stopThruster();
  if (boostEl) boostEl.classList.remove("active");
  const mBtn = document.getElementById("mobile-boost-btn");
  if (mBtn) mBtn.classList.remove("active");
  const fBtn = document.getElementById("mobile-fire-btn");
  if (fBtn) fBtn.classList.remove("active");
}

window.addEventListener("blur", resetMovementControls);

let speedIndicatorTimer = null;
function showSpeedBadge(text) {
  if (!boostEl) return;
  boostEl.textContent = text;
  boostEl.classList.add("active");
  if (speedIndicatorTimer) clearTimeout(speedIndicatorTimer);
  speedIndicatorTimer = setTimeout(() => {
    if (!isBoosting()) {
      boostEl.classList.remove("active");
      boostEl.textContent = "⚡ BOOST";
    }
  }, 1100);
}

window.addEventListener("keydown", (e) => {
  if (document.getElementById("deck").open || document.getElementById("hatty-tools-dialog").open || document.getElementById("name-modal")?.open) return;
  const typing = !!e.target?.closest?.("input[type='text'],input[type='search'],input:not([type]),textarea,select,[contenteditable]");
  if ((e.code==="KeyP"&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!typing) ||
      (e.key==="Escape"&&photos.active())) { photos.toggle();return; }
  if (e.key === "Escape") {
    if (labs.isOpen()) { labs.close(); return; }
    if (typeof combat !== "undefined" && combat && combat.isScoreboardOpen()) { combat.closeScoreboard(); return; }
    if (holodeckModal && holodeckModal.classList.contains("open")) { window.closeHolodeck(); return; }
    if (directoryModal && directoryModal.classList.contains("open")) { closeDirectory(); return; }
    const sp = document.getElementById("settings-panel");
    if (sp && !sp.classList.contains("hidden")) {
      sp.classList.add("hidden");
      const sBtn = document.getElementById("settings-btn");
      if (sBtn) sBtn.classList.remove("active");
      AudioEngine.click();
      return;
    }
    const inst = document.getElementById("instructions-panel");
    const chat = document.getElementById("chat-panel");
    if (inst && !inst.classList.contains("hidden")) toggleInstructions();
    if (chat && !chat.classList.contains("hidden")) toggleChat();
    return;
  }

  if (holodeckModal && holodeckModal.classList.contains("open")) {
    if (e.key === "ArrowRight") { window.cycleHolodeck(1); return; }
    if (e.key === "ArrowLeft") { window.cycleHolodeck(-1); return; }
  }

  if (!window.hasEnteredUniverse || anyModalOpen() || tourActive || e.target.closest?.("#targeting-system")) return;
  if (e.code === "Space" && document.activeElement?.tagName === "BUTTON") return;
  if (document.activeElement && ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;

  if (photos.active() && ["KeyV","KeyM","KeyG","KeyL"].includes(e.code))return;
  if(e.code==="KeyL"&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){deck.open("fleet");return;}
  if(e.code==="KeyG"&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){deck.open("radio");return;}
  if (e.code==="KeyV" && !e.repeat && !e.ctrlKey && !e.metaKey) { deck.cycle(); return; }
  if (e.code === "KeyM" && !e.repeat && !e.ctrlKey && !e.metaKey) { deck.open("map"); return; }
  keys[e.code] = true;
  if (e.code === "Space") e.preventDefault();
  if (e.code === "KeyF" && typeof combat !== "undefined" && combat && combat.enabled) {
    combat.setFiringHeld(true);
  }
  if ((e.key === "Shift" || e.code === "ShiftLeft" || e.code === "ShiftRight") && !shiftDown) {
    shiftDown = true;
    AudioEngine.startThruster();
    if (boostEl) {
      boostEl.textContent = "⚡ BOOST";
      boostEl.classList.add("active");
    }
  }
});

window.addEventListener("keyup", (e) => {
  keys[e.code] = false;
  if (e.code === "KeyF" && typeof combat !== "undefined" && combat) {
    combat.setFiringHeld(false);
  }
  if (e.key === "Shift" || e.code === "ShiftLeft" || e.code === "ShiftRight") {
    shiftDown = false;
    if (!mobileBoostDown) {
      AudioEngine.stopThruster();
      if (boostEl) boostEl.classList.remove("active");
    }
  }
});

// Mouse wheel adjusts cruise speed smoothly
renderer.domElement.addEventListener("wheel", (e) => {
  if (!window.hasEnteredUniverse || labs.isOpen()) return;
  e.preventDefault();
  speedMultiplier = Math.max(0.5, Math.min(2.5, speedMultiplier + (e.deltaY < 0 ? 0.15 : -0.15)));
  showSpeedBadge(`🚀 CRUISE ${speedMultiplier.toFixed(1)}×`);
}, { passive: false });

// Mobile Touch Joystick + Mobile Boost Hold Button
if (isCoarseTouch && typeof window.nipplejs !== "undefined") {
  const joystickManager = window.nipplejs.create({
    zone: document.getElementById("joystick-zone"),
    mode: "static",
    position: { left: "50%", top: "50%" },
    color: "rgba(160,120,255,0.8)"
  });
  joystickManager.on("move", (_evt, data) => {
    const angle = data.angle.degree;
    keys.KeyW = angle > 45 && angle < 135;
    keys.KeyS = angle > 225 && angle < 315;
    keys.KeyA = angle > 135 && angle < 225;
    keys.KeyD = angle > 315 || angle < 45;
  });
  joystickManager.on("end", () => {
    keys.KeyW = keys.KeyS = keys.KeyA = keys.KeyD = false;
  });
}

const mobileBoostBtn = document.getElementById("mobile-boost-btn");
if (mobileBoostBtn) {
  const startMobileBoost = (e) => {
    e.preventDefault();
    mobileBoostDown = true;
    mobileBoostBtn.classList.add("active");
    AudioEngine.startThruster();
    if (boostEl) {
      boostEl.textContent = "⚡ BOOST";
      boostEl.classList.add("active");
    }
  };
  const endMobileBoost = () => {
    mobileBoostDown = false;
    mobileBoostBtn.classList.remove("active");
    if (!shiftDown) {
      AudioEngine.stopThruster();
      if (boostEl) boostEl.classList.remove("active");
    }
  };
  mobileBoostBtn.addEventListener("touchstart", startMobileBoost, { passive: false });
  mobileBoostBtn.addEventListener("touchend", endMobileBoost);
  mobileBoostBtn.addEventListener("touchcancel", endMobileBoost);
  mobileBoostBtn.addEventListener("mousedown", startMobileBoost);
  window.addEventListener("mouseup", endMobileBoost);
}

let yaw = 0;
let pitch = 0;
const BASE_SPEED = 42;
const BOOST_MULTIPLIER = 3.5;
const lookSpeed = 0.0023;

// ── Desktop Free-Look Mouse Control (Pointer Lock FPS Mode + Click-Drag Fallback) ──
const mouseLookHintEl = document.getElementById("mouselook-hint");
let mouseLookHintTimer = null;

function isPointerLocked() {
  return document.pointerLockElement === renderer.domElement;
}

function anyModalOpen() {
  return Boolean(
    document.getElementById("deck").open ||
    document.getElementById("hatty-tools-dialog").open ||
    (holodeckModal && holodeckModal.classList.contains("open")) ||
    (directoryModal && directoryModal.classList.contains("open")) ||
    labs.isOpen() ||
    (typeof combat !== "undefined" && combat && (combat.isScoreboardOpen() || combat.isRespawning())) ||
    document.getElementById("name-modal")?.open
  );
}

function showMouseLookHint(text, duration = 3800) {
  if (!mouseLookHintEl || isCoarseTouch) return;
  mouseLookHintEl.textContent = text;
  mouseLookHintEl.classList.add("visible");
  if (mouseLookHintTimer) clearTimeout(mouseLookHintTimer);
  mouseLookHintTimer = setTimeout(() => {
    if (mouseLookHintEl) mouseLookHintEl.classList.remove("visible");
  }, duration);
}

function showMouseLookFallback() {
  showMouseLookHint("Mouse lock is unavailable here. Click and drag to look around.");
}
function requestMouseLook() {
  if (photos.active() || !window.hasEnteredUniverse || tourActive || isWarping) return;
  if (isCoarseTouch || mouseLookMode !== "freelook" || isPointerLocked() || anyModalOpen()) return;
  if (typeof renderer.domElement.requestPointerLock !== "function") return showMouseLookFallback();
  try {
    const maybePromise = renderer.domElement.requestPointerLock();
    if (maybePromise && typeof maybePromise.catch === "function") {
      maybePromise.catch(showMouseLookFallback);
    }
  } catch { showMouseLookFallback(); }
}
document.addEventListener("pointerlockerror",()=>{
  if(window.hasEnteredUniverse&&mouseLookMode==="freelook"&&!isCoarseTouch)showMouseLookFallback();
});

function exitMouseLook() {
  if (document.pointerLockElement && typeof document.exitPointerLock === "function") {
    try {
      document.exitPointerLock();
    } catch {}
  }
}

window.requestUniverseMouseLook = requestMouseLook;
window.exitUniverseMouseLook = exitMouseLook;

document.addEventListener("pointerlockchange", () => {
  const locked = isPointerLocked();
  document.body.classList.toggle("pointer-locked", locked);
  mDown = false;
  if (!locked && typeof combat !== "undefined" && combat) {
    combat.setFiringHeld(false);
  }
  if (locked) {
    const isBattle = typeof combat !== "undefined" && combat && combat.enabled;
    showMouseLookHint(
      isBattle
        ? "🖱️ Free-Look • Left-Click / F: Fire • Esc / Right-Click: Cursor"
        : "🖱️ Free-Look • Left-Click: Inspect • Esc / Right-Click: Cursor",
      4000
    );
  } else if (window.hasEnteredUniverse && mouseLookMode === "freelook" && !anyModalOpen()) {
    showMouseLookHint("🖱️ Cursor Free • Click space to resume Free-Look", 2500);
  }
});

let mDown = false, pmx = 0, pmy = 0, mdX = 0, mdY = 0;

renderer.domElement.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  if (isPointerLocked()) exitMouseLook();
});

renderer.domElement.addEventListener("mousedown", (e) => {
  if (isPointerLocked()) {
    if (e.button === 2) {
      e.preventDefault();
      exitMouseLook();
      return;
    }
    if (e.button === 0) {
      if (typeof combat !== "undefined" && combat && combat.enabled) {
        combat.setFiringHeld(true);
      } else {
        // Inspect planet directly under the center aim dot
        mouse.set(0, 0);
        const h = visiblePlanetHits();
        if (h.length) window.openHolodeck(h[0].object);
      }
    }
    return;
  }

  if (e.button === 0) {
    mDown = true;
    pmx = mdX = e.clientX;
    pmy = mdY = e.clientY;
  }
});

window.addEventListener("mouseup", (e) => {
  mDown = false;
  if (e.button === 0 && typeof combat !== "undefined" && combat && !keys.KeyF) {
    combat.setFiringHeld(false);
  }
});

window.addEventListener("mousemove", (e) => {
  if (isPointerLocked()) {
    const mx = e.movementX || 0;
    const my = e.movementY || 0;
    // Ignore spurious browser pointer-lock entry spikes
    if (Math.abs(mx) > 220 || Math.abs(my) > 220) return;
    yaw -= mx * lookSpeed;
    pitch -= my * lookSpeed;
    pitch = Math.max(-(Math.PI / 2 - 0.1), Math.min(Math.PI / 2 - 0.1, pitch));
    return;
  }
  if (!mDown) return;
  yaw -= (e.clientX - pmx) * lookSpeed;
  pitch -= (e.clientY - pmy) * lookSpeed;
  pitch = Math.max(-(Math.PI / 2 - 0.1), Math.min(Math.PI / 2 - 0.1, pitch));
  pmx = e.clientX;
  pmy = e.clientY;
});

const touches = {};
let tapX = 0, tapY = 0;
renderer.domElement.addEventListener("touchstart", (e) => {
  e.preventDefault();
  if (e.touches.length === 1) {
    tapX = e.touches[0].clientX;
    tapY = e.touches[0].clientY;
  }
  [...e.changedTouches].forEach((t) => { touches[t.identifier] = { x: t.clientX, y: t.clientY }; });
}, { passive: false });

renderer.domElement.addEventListener("touchmove", (e) => {
  e.preventDefault();
  const ids = Object.keys(touches);
  if (ids.length === 1) {
    const id = ids[0];
    const prev = touches[id];
    const cur = [...e.changedTouches].find((t) => String(t.identifier) === id);
    if (cur) {
      yaw -= (cur.clientX - prev.x) * lookSpeed;
      pitch -= (cur.clientY - prev.y) * lookSpeed;
      pitch = Math.max(-(Math.PI / 2 - 0.1), Math.min(Math.PI / 2 - 0.1, pitch));
      touches[id] = { x: cur.clientX, y: cur.clientY };
    }
  } else if (ids.length >= 2) {
    let dx = 0, dy = 0, n = 0;
    [...e.changedTouches].forEach((t) => {
      const p = touches[t.identifier];
      if (p) {
        dx += t.clientX - p.x;
        dy += t.clientY - p.y;
        n++;
        touches[t.identifier] = { x: t.clientX, y: t.clientY };
      }
    });
    if (n) {
      dx /= n;
      dy /= n;
      const s = new THREE.Vector3(-dx * 0.15, 0, 0).applyQuaternion(camera.quaternion);
      const f = new THREE.Vector3(0, 0, dy * 0.15).applyQuaternion(camera.quaternion);
      camera.position.add(s).add(f);
    }
  }
}, { passive: false });

renderer.domElement.addEventListener("touchend", (e) => {
  if (!photos.active() && e.changedTouches.length === 1) {
    const t = e.changedTouches[0];
    if (Math.hypot(t.clientX - tapX, t.clientY - tapY) < 12) {
      const r = renderer.domElement.getBoundingClientRect();
      mouse.set(((t.clientX - r.left) / r.width) * 2 - 1, -((t.clientY - r.top) / r.height) * 2 + 1);
      const h = visiblePlanetHits();
      if (h.length) window.openHolodeck(h[0].object);
    }
  }
  [...e.changedTouches].forEach((t) => delete touches[t.identifier]);
}, { passive: false });

renderer.domElement.addEventListener("touchcancel", (e) => {
  [...e.changedTouches].forEach((t) => delete touches[t.identifier]);
}, { passive: false });

const _camEuler = new THREE.Euler(0, 0, 0, "YXZ");
function updateRot() {
  _camEuler.set(pitch, yaw, 0, "YXZ");
  camera.quaternion.setFromEuler(_camEuler);
}
function syncYawPitchFromCamera() {
  _camEuler.setFromQuaternion(camera.quaternion, "YXZ");
  yaw = _camEuler.y;
  pitch = Math.max(-(Math.PI / 2 - 0.1), Math.min(Math.PI / 2 - 0.1, _camEuler.x));
}

function updatePos(dt) {
  if (!window.hasEnteredUniverse || anyModalOpen()) return;
  if (document.activeElement && ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
  const d = new THREE.Vector3();
  if (keys.KeyW || keys.ArrowUp) d.z -= 1;
  if (keys.KeyS || keys.ArrowDown) d.z += 1;
  if (keys.KeyA || keys.ArrowLeft) d.x -= 1;
  if (keys.KeyD || keys.ArrowRight) d.x += 1;
  if (keys.Space || keys.KeyE) d.y += 1;
  if (keys.KeyC || keys.KeyQ) d.y -= 1;
  if (d.lengthSq() > 0) {
    const speed = BASE_SPEED * speedMultiplier * (isBoosting() ? BOOST_MULTIPLIER : 1);
    camera.position.add(d.normalize().applyQuaternion(camera.quaternion).multiplyScalar(speed * dt));
  }
}

// ── Raycasting Hover & Click ──
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
function visiblePlanetHits(){
  raycaster.setFromCamera(mouse,camera);
  const hits=raycaster.intersectObjects(planets,false);
  return hits.length&&cinema.obscures(mouse)?[]:hits;
}
let hovered = null;
let lastEv = null;

function updateMouse(e) {
  const r = renderer.domElement.getBoundingClientRect();
  mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  lastEv = e;
}

function clearHover() {
  if (hovered) {
    hovered.userData.isHovered = false;
    if (hovered.material.emissiveIntensity !== undefined && hovered.userData.baseEI !== undefined) {
      hovered.material.emissiveIntensity = hovered.userData.baseEI;
    }
    hovered = null;
  }
  container.style.cursor = "default";
  tooltip.style.opacity = "0";
}

function doHover() {
  if (
    (holodeckModal && holodeckModal.classList.contains("open")) ||
    (directoryModal && directoryModal.classList.contains("open")) ||
    labs.isOpen()
  ) {
    clearHover();
    return;
  }
  const h = visiblePlanetHits();
  if (h.length) {
    const p = h[0].object;
    if (hovered !== p) {
      if (hovered) {
        hovered.userData.isHovered = false;
        if (hovered.material.emissiveIntensity !== undefined && hovered.userData.baseEI !== undefined) {
          hovered.material.emissiveIntensity = hovered.userData.baseEI;
        }
      }
      hovered = p;
      p.userData.isHovered = true;
      if (p.material.emissiveIntensity !== undefined) {
        if (p.userData.baseEI === undefined) p.userData.baseEI = p.material.emissiveIntensity;
        p.material.emissiveIntensity = p.userData.baseEI * 3.5;
      }
      container.style.cursor = "pointer";
      AudioEngine.ping();

      const u = p.userData;
      const secInfo = SECTORS[u.sectorKey];
      const badgeText = `${u.isSun ? "☀️ Star • " : (u.isMoon ? "🛰️ Moon • " : "🪐 Planet • ")}${secInfo ? secInfo.icon + " " : ""}${u.category || "Ecosystem"}`;
      const actionText = u.labId ? "Click to play 🕹️" : (u.url ? "Click to inspect ↗" : "Inspect World");

      tooltip.innerHTML = `
        <div class="tt-header">
          ${u.texUrl ? `<img src="${escapeHtml(u.texUrl)}" class="tt-img" alt="${escapeHtml(u.label)}">` : ""}
          <div class="tt-title-wrap">
            <div class="tt-title">${escapeHtml(u.label)}</div>
            <div class="tt-badge">${escapeHtml(badgeText)}</div>
          </div>
        </div>
        <div class="tt-desc">${escapeHtml(u.desc || "Explore this world in Hatty's Universe.")}</div>
        <div class="tt-footer">
          <span>${passport.hasDiscovered(u.id) ? "✓ Discovered" : (u.isMoon ? "Orbiting World" : "Celestial Body")}</span>
          <span class="tt-action">${actionText}</span>
        </div>
      `;
      tooltip.style.opacity = "1";
    }
    if (isPointerLocked()) {
      tooltip.style.left = Math.min(window.innerWidth - 268, Math.round(window.innerWidth * 0.5 + 24)) + "px";
      tooltip.style.top = Math.min(window.innerHeight - 175, Math.round(window.innerHeight * 0.5 + 18)) + "px";
    } else if (lastEv) {
      let tx = lastEv.clientX + 16;
      let ty = lastEv.clientY + 16;
      if (tx + 260 > window.innerWidth) tx = lastEv.clientX - 265;
      if (ty + 180 > window.innerHeight) ty = lastEv.clientY - 180;
      tooltip.style.left = Math.max(8, Math.min(tx, window.innerWidth - 260)) + "px";
      tooltip.style.top = Math.max(8, Math.min(ty, window.innerHeight - 165)) + "px";
    }
  } else {
    clearHover();
  }
}

renderer.domElement.addEventListener("mousemove", (e) => {
  if (isPointerLocked()) {
    if (typeof combat !== "undefined" && combat && combat.enabled) {
      clearHover();
    } else {
      mouse.set(0, 0);
      doHover();
    }
    return;
  }
  updateMouse(e);
  doHover();
});
renderer.domElement.addEventListener("mouseleave", clearHover);
renderer.domElement.addEventListener("click", (e) => {
  if(photos.active())return;
  // Locked clicks are handled immediately on mousedown for zero-latency firing/inspecting
  if (isPointerLocked()) return;
  if (Math.hypot(e.clientX - mdX, e.clientY - mdY) > 6) return;

  // In Battle Mode: clicking space or a locked fighter fires immediately & engages Free-Look
  if (typeof combat !== "undefined" && combat && combat.enabled) {
    if (combat.lockedTarget) {
      combat.fire();
      requestMouseLook();
      return;
    }
    updateMouse(e);
    const h = visiblePlanetHits();
    if (h.length && mouseLookMode === "drag") {
      window.openHolodeck(h[0].object);
    } else {
      combat.fire();
      requestMouseLook();
    }
    return;
  }

  // Explorer Mode (cursor unlocked): clicking a planet opens Holodeck; clicking open space engages Free-Look
  updateMouse(e);
  const h = visiblePlanetHits();
  if (h.length) {
    window.openHolodeck(h[0].object);
  } else {
    requestMouseLook();
  }
});

window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);

});

// ── Interactive Guided Tour (Prev / Pause / Next / Inspect / Sector Filter) ──
const tourBtn = document.getElementById("tour-btn");
const tourHud = document.getElementById("tour-hud");
const tourLabel = document.getElementById("tour-label");
const tourPauseBtn = document.getElementById("tour-pause-btn");
const tourScopeBtn = document.getElementById("tour-scope-btn");
const tourLandBtn = document.getElementById("tour-land-btn");
const hattyToolsDialog = document.getElementById("hatty-tools-dialog");
const hattyTourIds = [...hattyToolsDialog.querySelectorAll("[data-tour-world]")].map((item) => item.dataset.tourWorld);
hattyToolsDialog.addEventListener("focusin", resetMovementControls);

let tourStartedMusic = false;
let tourSurfaceStop = null;
let tourActive = false;
let tourPaused = false;
let tourPauseOnArrival = false;
let tourSectorOnly = false;
let tourMode = "galaxy";
let tourSectorKey = null;
let tourStops = [];
let tourIndex = 0;
let tourPhase = "travel";
let tourTimer = 0;
const ORBIT_DURATION = 3.5;
const TRAVEL_SPEED = 85;
const MISSION_TRAVEL_SPEED = 160;
const preTourPos = new THREE.Vector3();
let preTourYaw = 0, preTourPitch = 0;

function computeTourStops() {
  if (tourSectorOnly) {
    const key = tourSectorKey;
    if (key && SECTORS[key]) {
      const filtered = planets.filter((p) => p.userData.sectorKey === key);
      if (filtered.length) return filtered;
    }
  }
  return planets;
}

function updateTourLabel() {
  if (!tourLabel || !tourStops.length) return;
  const p = tourStops[tourIndex];
  tourLabel.textContent = `🌍 ${tourIndex + 1}/${tourStops.length} • ${p.userData.label}`;
  if (tourPauseBtn) {
    tourPauseBtn.textContent = tourPaused ? "▶" : "⏸";
    tourPauseBtn.setAttribute("aria-label", tourPaused ? "Resume flight" : "Pause flight");
  }
  if (tourLandBtn) {
    tourLandBtn.hidden = tourMode !== "mission";
    if (!tourLandBtn.hidden) tourLandBtn.setAttribute("aria-label", `Land and hunt on ${p.userData.label}`);
  }
  if (tourScopeBtn) {
    tourScopeBtn.hidden = tourMode !== "galaxy";
    const secVal = sectorSelect ? sectorSelect.value : "ALL";
    const activeSecKey = secVal !== "ALL" ? secVal : tourSectorKey;
    const secInfo = activeSecKey && SECTORS[activeSecKey];
    tourScopeBtn.textContent = tourSectorOnly && secInfo ? `${secInfo.icon} Sector` : "All";
  }
}

function stopTourMusicAndUI() {
  tourActive = false;
  tourPaused = false;
  tourPauseOnArrival = false;
  if (tourBtn) {
    tourBtn.textContent = "🚀 Take a Tour";
    tourBtn.classList.remove("touring");
  }
  if (tourHud) {
    tourHud.classList.remove("visible");
    tourHud.removeAttribute("aria-label");
    delete tourHud.dataset.tourMode;
  }
  if (tourScopeBtn) tourScopeBtn.hidden = false;
  if (tourLandBtn) tourLandBtn.hidden = true;
  if (tourStartedMusic) AudioEngine.pauseMusic();
  tourStartedMusic = false;
}

function startTour(mode = "galaxy") {
  if (tourActive) endTour();
  tourMode = mode;
  tourSurfaceStop = null;
  const customIds = mode === "hatty" ? hattyTourIds : mode === "mission" ? HATTY_NETWORK_ROUTE : null;
  const customStops = customIds?.map((id) => planetById.get(id)).filter(Boolean);
  if (customStops && !customStops.length) return;
  exitMouseLook();
  window.isEnteringUniverse = false;
  window.hasEnteredUniverse = true;
  if (typeof combat !== "undefined" && combat && combat.enabled) {
    combat.toggleBattleMode(false);
  }
  clearHover();
  resetMovementControls();
  isWarping = false;
  camera.fov = 75;
  camera.updateProjectionMatrix();
  warpStarsMat.opacity = 0;

  const secVal = sectorSelect ? sectorSelect.value : "ALL";
  tourSectorOnly = !customStops && secVal !== "ALL";
  tourSectorKey = tourSectorOnly ? secVal : null;
  tourStops = customStops ?? computeTourStops();
  tourActive = true;
  tourPaused = false;
  tourIndex = 0;
  tourPhase = "travel";
  tourTimer = 0;
  preTourPos.copy(camera.position);
  preTourYaw = yaw;
  preTourPitch = pitch;

  if (tourBtn) {
    tourBtn.textContent = "✕ End Tour";
    tourBtn.classList.add("touring");
  }
  if (tourHud) {
    tourHud.classList.add("visible");
    tourHud.dataset.tourMode = mode;
    tourHud.setAttribute("aria-label", mode === "mission" ? "Hatty website flight" : mode === "hatty" ? "Built by Hatty tour" : "Galaxy tour");
  }
  updateTourLabel();
  tourStartedMusic = !customStops && document.getElementById("bg-music").paused;
  if (tourStartedMusic) AudioEngine.playMusic();
}

function endTour() {
  stopTourMusicAndUI();
  camera.position.copy(preTourPos);
  yaw = preTourYaw;
  pitch = preTourPitch;
}

window.startHattyToolsTour = function () {
  if (document.body.classList.contains("universe-entered")) startTour("hatty");
};
window.startMissionFlight = () => startTour("mission");
window.resumeMissionFlight = () => {
  const world = planetById.get(window.hattyMission?.lastWorldId());
  if (world) triggerWarp(world);
  else window.hasEnteredUniverse = true;
};
window.toggleTour = function () {
  if (tourActive) endTour();
  else startTour();
};
window.tourStep = function (delta) {
  if (!tourActive || !tourStops.length) return;
  AudioEngine.click();
  tourIndex = (tourIndex + delta + tourStops.length) % tourStops.length;
  if (tourMode === "mission") {
    tourPaused = false;
    tourPauseOnArrival = true;
  }
  tourPhase = "travel";
  tourTimer = 0;
  updateTourLabel();
};
window.tourTogglePause = function () {
  if (!tourActive) return;
  AudioEngine.click();
  tourPaused = !tourPaused;
  if (!tourPaused && tourTimer >= ORBIT_DURATION) tourTimer = 0;
  updateTourLabel();
};
window.tourInspectCurrent = function () {
  if (!tourActive || !tourStops.length) return;
  tourPaused = true;
  updateTourLabel();
  window.openHolodeck(tourStops[tourIndex]);
};
window.tourToggleScope = function () {
  if (!tourActive || tourMode !== "galaxy") return;
  AudioEngine.click();
  const currentPlanet = tourStops[tourIndex];
  tourSectorOnly = !tourSectorOnly;
  if (tourSectorOnly) {
    const secVal = sectorSelect ? sectorSelect.value : "ALL";
    tourSectorKey = secVal !== "ALL"
      ? secVal
      : (currentPlanet && currentPlanet.userData ? currentPlanet.userData.sectorKey : "CREATOR");
  } else {
    tourSectorKey = null;
  }
  tourStops = computeTourStops();
  const keptIdx = currentPlanet ? tourStops.indexOf(currentPlanet) : -1;
  tourIndex = keptIdx >= 0 ? keptIdx : 0;
  tourPhase = "travel";
  tourTimer = 0;
  updateTourLabel();
};

// The landing viewer pauses the route at the current stop. Back to flight
// returns to this orbit, with Next available to keep the hunt optional.
tourLandBtn?.addEventListener("click", () => {
  if (!tourActive || tourMode !== "mission") return;
  const planet = tourStops[tourIndex];
  if (!planet) return;
  tourSurfaceStop = tourIndex;
  camera.position.copy(getTourTarget(planet));
  camera.lookAt(planet.getWorldPosition(new THREE.Vector3()));
  syncYawPitchFromCamera();
  discoverWorld(planet);
  window.hattyMission?.rememberWorld(planet.userData.id);
  deck.open("nexus", planet.userData.id);
});
document.getElementById("deck")?.addEventListener("close", () => {
  if (tourSurfaceStop === null || deck.active()) return;
  const stop = tourSurfaceStop;
  tourSurfaceStop = null;
  // A deliberate warp from the Flight Deck supersedes the route.
  if (isWarping) return;
  const origin = preTourPos.clone(), originYaw = preTourYaw, originPitch = preTourPitch;
  startTour("mission");
  preTourPos.copy(origin);
  preTourYaw = originYaw;
  preTourPitch = originPitch;
  tourIndex = stop;
  tourPhase = "orbit";
  tourPaused = true;
  // Planets and moons keep moving while the surface scene is open.
  const planet = tourStops[tourIndex];
  camera.position.copy(getTourTarget(planet));
  camera.lookAt(planet.getWorldPosition(new THREE.Vector3()));
  syncYawPitchFromCamera();
  updateTourLabel();
  tourLandBtn?.focus();
});

function getTourTarget(planet) {
  const wp = new THREE.Vector3();
  planet.getWorldPosition(wp);
  const offset = planet.userData.radius * 4.5;
  const angle = tourIndex * 1.1;
  const dir = new THREE.Vector3(Math.sin(angle), 0.25, Math.cos(angle)).normalize();
  return wp.add(dir.multiplyScalar(offset));
}

function tickTour(dt) {
  if (!tourActive || tourPaused || !tourStops.length || hattyToolsDialog.open) return;
  const planet = tourStops[tourIndex];
  const planetPos = new THREE.Vector3();
  planet.getWorldPosition(planetPos);

  if (tourPhase === "travel") {
    const target = getTourTarget(planet);
    const toTarget = new THREE.Vector3().subVectors(target, camera.position);
    const dist = toTarget.length();
    const quickMission = tourMode === "mission" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (quickMission || dist < planet.userData.radius * 1.5) {
      if (quickMission) camera.position.copy(target);
      camera.lookAt(planetPos);
      syncYawPitchFromCamera();
      tourPhase = "orbit";
      tourTimer = 0;
      if (tourPauseOnArrival) {
        tourPauseOnArrival = false;
        tourPaused = true;
      }
      discoverWorld(planet);
      window.hattyMission?.rememberWorld(planet.userData.id);
      updateTourLabel();
    } else {
      const speed = tourMode === "mission" ? MISSION_TRAVEL_SPEED : TRAVEL_SPEED;
      const step = Math.min(speed * dt, dist);
      camera.position.add(toTarget.normalize().multiplyScalar(step));
      camera.lookAt(planetPos);
      syncYawPitchFromCamera();
    }
  } else {
    const orbitRadius = planet.userData.radius * 4.5;
    const angle = tourIndex * 1.1 + tourTimer * 0.42;
    const dir = new THREE.Vector3(Math.sin(angle), 0.25, Math.cos(angle)).normalize();
    if (tourMode !== "mission" || !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      camera.position.copy(planetPos).add(dir.multiplyScalar(orbitRadius));
    }
    camera.lookAt(planetPos);
    syncYawPitchFromCamera();

    tourTimer += dt;
    if (tourTimer >= ORBIT_DURATION) {
      if (tourIndex === tourStops.length - 1) {
        if (tourMode === "mission") {
          tourPaused = true;
          updateTourLabel();
          showToast("Hatty flight complete", "Land on this world to hunt its beacon, or use Previous to revisit a stop.");
        } else {
          endTour();
        }
      } else {
        tourIndex++;
        tourPhase = "travel";
        tourTimer = 0;
        updateTourLabel();
      }
    }
  }
}

// ── Multiplayer, Opt-In Space Battle & Interactive Radar Initialization ──
let combat = null;

const multiplayer = new MultiplayerManager({
  scene,
  camera,
  onResetMovement: resetMovementControls,
  getCombatState: () => (combat ? combat.getState() : { combat: false, hp: 100, maxHp: 100, kills: 0, deaths: 0 }),
  onCombatEvent: (ev) => {
    if (combat) combat.handleNetworkEvent(ev);
  }
});

combat = new CombatManager({
  scene,
  camera,
  getLocalId: () => multiplayer.localPlayerId,
  getLocalCallsign: () => multiplayer.localCallsign,
  getOtherPlayers: () => multiplayer.otherPlayers,
  sendCombatEvent: (ev) => multiplayer.sendCombatEvent(ev),
  publishPresence: () => multiplayer._publishPresenceNow(),
  onWarpToPosition: (pos, label) => {
    const dummy = new THREE.Object3D();
    dummy.position.copy(pos);
    dummy.userData = { label: label || "Active Fighter", radius: 14 };
    triggerWarp(dummy);
    flashSectorBanner(`Warping to ${label || "Combat Zone"}`);
  },
  onBattleToggled: (isOn) => {
    if (isOn) {
      if (tourActive) stopTourMusicAndUI();
      clearHover();
      requestMouseLook();
    } else {
      exitMouseLook();
    }
  },
  showToast
});

multiplayer.init();

window.setLocalCallsign = (n) => multiplayer.setLocalCallsign(n);
window.randomizePilotName = () => multiplayer.randomizePilotName();
window.openNameModal = (trigger) => {
  exitMouseLook();
  multiplayer.openNameModal(trigger);
};
window.closeNameModal = () => multiplayer.closeNameModal();
window.savePilotNameFromModal = () => multiplayer.savePilotNameFromModal();
window.sendChatMessage = (e) => multiplayer.sendChatMessage(e);

window.toggleBattleMode = () => combat.toggleBattleMode();
window.toggleCombatDrones = () => {
  combat.toggleDrones();
  if (combat.enabled && combat.dronesEnabled) requestMouseLook();
};
window.toggleCombatScoreboard = () => combat.toggleScoreboard();
window.closeCombatScoreboard = () => combat.closeScoreboard();
window.warpToNearestFighter = () => {
  combat.warpToNearestFighter();
  if (combat.enabled) requestMouseLook();
};

// Wire Mobile 🔥 FIRE hold button
const mobileFireBtn = document.getElementById("mobile-fire-btn");
if (mobileFireBtn) {
  const startFire = (e) => {
    e.preventDefault();
    e.stopPropagation();
    mobileFireBtn.classList.add("active");
    combat.setFiringHeld(true);
  };
  const stopFire = () => {
    mobileFireBtn.classList.remove("active");
    combat.setFiringHeld(false);
  };
  mobileFireBtn.addEventListener("touchstart", startFire, { passive: false });
  mobileFireBtn.addEventListener("touchend", stopFire);
  mobileFireBtn.addEventListener("touchcancel", stopFire);
  mobileFireBtn.addEventListener("mousedown", startFire);
  window.addEventListener("mouseup", stopFire);
}

const radar = new GalaxyRadar({
  canvas: document.getElementById("radar-canvas"),
  labelEl: document.getElementById("radar-label"),
  planets,
  otherPlayers: multiplayer.otherPlayers,
  getDrones: () => combat.getDrones(),
  camera,
  getActiveTarget: () => activeTarget,
  onSelectPlanet: (planet) => {
    AudioEngine.click();
    engageTarget(planet);
    triggerWarp(planet);
  }
});

// Prevent HUD panels from propagating pointer drags to canvas
["instructions-panel", "chat-panel", "settings-panel", "combat-hud", "combat-scoreboard"].forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener("mousedown", (e) => e.stopPropagation());
    el.addEventListener("pointerdown", (e) => e.stopPropagation());
  }
});

// Expose Audio Controls
window.toggleMusic = () => AudioEngine.toggleMusic();
window.toggleSFX = () => AudioEngine.toggleMute();
AudioEngine.syncAudioElement();
updatePassportUI();

const deck = flightDeck({
  scene, camera, renderer, planets, passport, multiplayer, toast: showToast,
  prepare() {
    if(window.isEnteringUniverse){
      camera.position.copy(_entryTarget);
      window.isEnteringUniverse=false;
      window.hasEnteredUniverse=true;
    }
    exitMouseLook();
    resetMovementControls();
    clearHover();
    if (tourActive) stopTourMusicAndUI();
    if (combat.enabled) combat.toggleBattleMode(false);
  },
  warp(target, after) {
    activeTarget = null;
    if (target.userData.id) engageTarget(target);
    triggerWarp(target, after);
  },
  free: () => window.hasEnteredUniverse && !photos.active() && !tourActive && !isWarping && !anyModalOpen() && !combat.enabled
});
labs.onLaunch = id => deck.lab(id);
document.addEventListener("hatty:ai-directory",()=>labs.open("ai-hub"));

// ── Main Render Loop ──
const clock = new THREE.Clock();
let labelTickAccum = 0;
const upVector = new THREE.Vector3(0, 1, 0);
const _entryTarget = new THREE.Vector3(0, 14, 155);
const _laserStart = new THREE.Vector3();
const _warpApproach = new THREE.Vector3(0, 0.15, 1).normalize();
const _warpDest = new THREE.Vector3();

const photos=photoMode({camera,renderer,reset(){exitMouseLook();resetMovementControls();clearHover();},
  ready:()=>window.hasEnteredUniverse&&!anyModalOpen()&&!isWarping&&!combat.enabled&&!tourActive});
const cinema=cinematic({scene,camera,composer,deck,combat,toast:showToast,goToSun:()=>triggerWarp(deck.sun),
  reset(){exitMouseLook();resetMovementControls();isWarping=false;warpStarsMat.opacity=0;clearHover();},
  entry:_entryTarget,restore:syncYawPitchFromCamera,
  free:()=>window.hasEnteredUniverse&&!tourActive&&!isWarping&&!anyModalOpen()&&!combat.enabled});
const roverDemo=document.getElementById("preview-rover");
let startRover=false;
if(roverDemo)roverDemo.onclick=()=>{
  startRover=true;
  window.enterUniverse();
};
window.playFirstFlight=(mode)=>{
  if(startRover||mode==="rover"){
    startRover=false;
    window.isEnteringUniverse=true;
    deck.open("nexus","cardano",true);
    return true;
  }
  if(readPref("hatty.intro.v2","")==="seen"||matchMedia("(prefers-reduced-motion: reduce)").matches)return false;
  cinema.begin();return true;
};
for (const [id,action] of [["replay-film",()=>cinema.begin()],["meteors",()=>cinema.trigger("Meteor stream")],["solar-wave",()=>cinema.trigger("Solar tide")]]) document.getElementById(id).onclick=()=>{
  document.getElementById("deck").close();action();
};

function animate() {
  const dt = Math.min(clock.getDelta(), 0.1);

  if (!cinema.running() && camera.position.z > 320 && !window.isEnteringUniverse && !window.hasEnteredUniverse) {
    camera.position.z -= 48 * dt;
  }
  if (window.isEnteringUniverse) {
    camera.position.lerp(_entryTarget, 1 - Math.exp(-3.4 * dt));
    if (camera.position.distanceToSquared(_entryTarget) < 1) {
      window.isEnteringUniverse = false;
      window.hasEnteredUniverse = true;
    }
  }

  if (starField1) starField1.rotation.y += 0.005 * dt;
  if (starField2) starField2.rotation.y -= 0.008 * dt;

  planets.forEach((p, i) => {
    if (!p.userData.isMoon) {
      p.rotation.y += (0.18 + (i % 5) * 0.07) * dt;
      const speed = 0.02 + (i % 5) * 0.005;
      p.position.applyAxisAngle(upVector, speed * dt);
    }
  });

  moons.forEach((m) => {
    m.userData.pivot.position.copy(m.userData.parent.position);
    m.userData.pivot.rotation.y += m.userData.orbitSpeed * dt;
    m.rotation.y += 0.5 * dt;
  });

  if (activeTarget) {
    _laserStart.set(0, -2, 0).applyQuaternion(camera.quaternion).add(camera.position);
    activeTarget.getWorldPosition(_worldPos);
    laserGeo.setFromPoints([_laserStart, _worldPos]);
    laserGeo.attributes.position.needsUpdate = true;
    if (laserMat.opacity > 0) laserMat.opacity -= dt * 0.2;
  }

  asteroids.rotation.y += 0.01 * dt;
  shootingStars.forEach((s) => {
    s.position.addScaledVector(s.userData.dir, s.userData.speed * dt);
    if (s.position.length() > 1000) {
      s.position.set((Math.random() - 0.5) * 1000, (Math.random() - 0.5) * 500, (Math.random() - 0.5) * 1000);
    }
  });

  renderSectorSky(graphicsMode === "fast");
  renderWebsiteOrbits(dt,camera,graphicsMode === "fast");
  tickTour(dt);
  if (!cinema.running() && !tourActive && !isWarping) {
    updateRot();
    updatePos(dt);
  }

  if (isWarping && warpTargetPlanet) {
    warpProgress += dt * 1.25;
    const t = Math.min(1, warpProgress);
    const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    if (typeof warpTargetPlanet.getWorldPosition === "function") {
      warpTargetPlanet.getWorldPosition(_worldPos);
    } else if (warpTargetPlanet.position) {
      _worldPos.copy(warpTargetPlanet.position);
    }
    const radius = (warpTargetPlanet.userData && warpTargetPlanet.userData.radius) || 15;
    const slot=warpTargetPlanet.userData?.fleetSlot;
    if(slot)_warpDest.fromArray(slot).add(_worldPos);
    else _warpDest.copy(_worldPos).addScaledVector(_warpApproach, radius * 4.5);

    camera.position.lerpVectors(warpStartPos, _warpDest, ease);
    camera.lookAt(_worldPos);

    camera.fov = 75 + Math.sin(t * Math.PI) * 35;
    camera.updateProjectionMatrix();
    warpStarsMat.opacity = Math.min(1, Math.sin(t * Math.PI) * 1.5);

    if (t >= 1) {
      window.hattyMission?.rememberWorld(warpTargetPlanet.userData?.id);
      isWarping = false;
      camera.fov = 75;
      camera.updateProjectionMatrix();
      warpStarsMat.opacity = 0;
      syncYawPitchFromCamera();
      updateRot();
      if (warpCallback) {
        warpCallback();
        warpCallback = null;
      }
    }
  }

  updateThrusters(dt);
  combat.tick(dt);
  multiplayer.tick();
  radar.draw(dt);
  labelTickAccum += dt;
  if (labelTickAccum >= 1 / 30) {
    labelTickAccum = 0;
    update3DLabelsAndWaypoint();
  }

  cinema.tick(dt,graphicsMode,isBoosting(),isWarping?Math.sin(Math.PI*warpProgress):0,activeTarget,photos.active());
  if (deck.tick(dt, graphicsMode === "fast",isBoosting()||isWarping,photos.active())) {
    requestAnimationFrame(animate);
    return;
  }
  if (graphicsMode === "fast") {
    renderer.render(scene, camera);
  } else {
    composer.render();
  }
  cinema.renderCabin(renderer);
  photos.capture();
  requestAnimationFrame(animate);
}
animate();
window.__hattysModuleLoaded = true;
if (window.__hattysBootTimer) {
  clearTimeout(window.__hattysBootTimer);
  window.__hattysBootTimer = null;
}
