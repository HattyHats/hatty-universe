// Opt-In 3D Multiplayer Space Battle Engine, Lasers, Health Bars, Scoreboard & AI Practice Drones

import * as THREE from "three";
import { AudioEngine } from "./audio.js";

const FORWARD_Z = new THREE.Vector3(0, 0, 1);
const DRONE_NAMES = ["Drone-Alpha", "Drone-Beta", "Drone-Gamma"];

export class CombatManager {
  constructor({
    scene,
    camera,
    getLocalId,
    getLocalCallsign,
    getOtherPlayers,
    sendCombatEvent,
    publishPresence,
    onWarpToPosition,
    onBattleToggled,
    showToast
  }) {
    this.scene = scene;
    this.camera = camera;
    this.getLocalId = getLocalId;
    this.getLocalCallsign = getLocalCallsign;
    this.getOtherPlayers = getOtherPlayers;
    this.sendCombatEvent = sendCombatEvent;
    this.publishPresence = publishPresence;
    this.onWarpToPosition = onWarpToPosition;
    this.onBattleToggled = onBattleToggled || (() => {});
    this.showToast = showToast || (() => {});

    this.enabled = false;
    this.hp = 100;
    this.maxHp = 100;
    this.kills = 0;
    this.deaths = 0;
    this.respawnUntil = 0;
    this.spawnShieldUntil = 0;
    this.fireCooldown = 0;
    this.firingHeld = false;
    this.dronesEnabled = false;
    this.lockedTarget = null;
    this.lastKillerName = "";

    this.bolts = [];
    this.particles = [];
    this.drones = [];
    this.droneRespawnTimers = [];
    this.recentIds = new Set();

    // Shared GPU resources
    this._boltGeo = new THREE.CylinderGeometry(0.18, 0.18, 5.2, 6);
    this._boltGeo.rotateX(Math.PI / 2);
    this._localBoltMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    this._enemyBoltMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    this._droneBoltMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    this._sparkGeo = new THREE.SphereGeometry(0.36, 6, 6);

    // Scratch vectors
    this._v1 = new THREE.Vector3();
    this._v2 = new THREE.Vector3();
    this._v3 = new THREE.Vector3();
    this._v4 = new THREE.Vector3();
    this._fwd = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._up = new THREE.Vector3();

    // DOM elements
    this.battleBtn = document.getElementById("battle-btn");
    this.hudEl = document.getElementById("combat-hud");
    this.hpFillEl = document.getElementById("combat-hp-fill");
    this.hpTextEl = document.getElementById("combat-hp-text");
    this.kdTextEl = document.getElementById("combat-kd-text");
    this.fightersCountEl = document.getElementById("combat-fighters-count");
    this.dronesBtn = document.getElementById("combat-drones-btn");
    this.reticleEl = document.getElementById("combat-reticle");
    this.reticleLabelEl = document.getElementById("combat-reticle-label");
    this.vignetteEl = document.getElementById("damage-vignette");
    this.killfeedEl = document.getElementById("combat-killfeed");
    this.respawnOverlayEl = document.getElementById("respawn-overlay");
    this.respawnReasonEl = document.getElementById("respawn-reason");
    this.respawnTimerEl = document.getElementById("respawn-countdown");
    this.respawnBoardEl = document.getElementById("respawn-scoreboard-body");
    this.scoreboardModal = document.getElementById("combat-scoreboard");
    this.scoreboardBody = document.getElementById("combat-scoreboard-body");

    this._hitmarkerTimer = null;
    this._vignetteTimer = null;
    this._uiRefreshAccum = 0;
    this._syncUI();
  }

  isRespawning() {
    return this.respawnUntil > 0 && Date.now() < this.respawnUntil;
  }

  isSpawnShielded() {
    return this.spawnShieldUntil > 0 && Date.now() < this.spawnShieldUntil;
  }

  getState() {
    return {
      combat: this.enabled,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      kills: this.kills,
      deaths: this.deaths
    };
  }

  getDrones() {
    return this.drones;
  }

  toggleBattleMode(forceState) {
    const next = typeof forceState === "boolean" ? forceState : !this.enabled;
    if (next === this.enabled) return this.enabled;

    this.enabled = next;
    this.firingHeld = false;
    this.lockedTarget = null;
    document.body.classList.toggle("battle-mode", this.enabled);

    if (this.enabled) {
      this.hp = this.maxHp;
      this.respawnUntil = 0;
      this.spawnShieldUntil = Date.now() + 2000;
      AudioEngine.ping();
      this.showToast(
        "⚔️ Battle Mode Active!",
        "Press F or Click space to fire lasers (🔥 FIRE on touch). Only pilots with Battle ON can fight!",
        4200
      );
    } else {
      this.respawnUntil = 0;
      this.spawnShieldUntil = 0;
      this.setDronesEnabled(false, true);
      this.closeScoreboard(true);
      if (this.respawnOverlayEl) this.respawnOverlayEl.classList.add("hidden");
      AudioEngine.click();
      this.showToast(
        "🛡️ Peaceful Explorer Mode",
        "Battle Mode OFF — you are invincible and can fly around watching other pilots battle.",
        3200
      );
    }

    this.onBattleToggled(this.enabled);
    this._syncUI();
    if (this.publishPresence) this.publishPresence();
    return this.enabled;
  }

  setDronesEnabled(enable, silent = false) {
    const next = Boolean(enable);
    if (next && !this.enabled) {
      this.toggleBattleMode(true);
    }
    this.dronesEnabled = next;
    this.droneRespawnTimers = [];

    if (!next) {
      this._clearAllDrones();
    } else if (this.drones.length === 0) {
      for (let i = 0; i < DRONE_NAMES.length; i++) {
        this._spawnDrone(i);
      }
      if (!silent) {
        AudioEngine.ping();
        this.showToast(
          "🤖 AI Combat Drones Deployed",
          "3 hostile practice drones are now orbiting nearby. Aim with the reticle & fire!",
          3500
        );
      }
    }
    this._syncUI();
    this.renderScoreboard();
  }

  toggleDrones() {
    AudioEngine.click();
    this.setDronesEnabled(!this.dronesEnabled);
  }

  toggleScoreboard() {
    if (!this.scoreboardModal) return;
    AudioEngine.click();
    const opening = this.scoreboardModal.classList.contains("hidden");
    this.scoreboardModal.classList.toggle("hidden", !opening);
    if (opening) {
      if (typeof window.exitUniverseMouseLook === "function") window.exitUniverseMouseLook();
      this.renderScoreboard();
    }
  }

  closeScoreboard(silent = false) {
    if (!this.scoreboardModal) return;
    if (!this.scoreboardModal.classList.contains("hidden")) {
      this.scoreboardModal.classList.add("hidden");
      if (!silent) AudioEngine.click();
    }
  }

  isScoreboardOpen() {
    return Boolean(this.scoreboardModal && !this.scoreboardModal.classList.contains("hidden"));
  }

  warpToNearestFighter() {
    AudioEngine.click();
    let bestPos = null;
    let bestDist = Infinity;
    let bestLabel = "";

    const others = this.getOtherPlayers ? this.getOtherPlayers() : null;
    if (others) {
      others.forEach((p) => {
        if (p.combat && p.hp > 0) {
          const d = this.camera.position.distanceTo(p.mesh.position);
          if (d < bestDist) {
            bestDist = d;
            bestPos = p.mesh.position.clone();
            bestLabel = p.name;
          }
        }
      });
    }

    if (!bestPos) {
      for (const dr of this.drones) {
        if (dr.hp > 0) {
          const d = this.camera.position.distanceTo(dr.mesh.position);
          if (d < bestDist) {
            bestDist = d;
            bestPos = dr.mesh.position.clone();
            bestLabel = dr.name;
          }
        }
      }
    }

    if (bestPos && this.onWarpToPosition) {
      this.onWarpToPosition(bestPos, bestLabel);
    } else {
      this.showToast(
        "No Active Fighters Nearby",
        'No other pilots have Battle Mode ON yet — click "🤖 Drones" to spawn AI practice targets!',
        3800
      );
    }
  }

  setFiringHeld(held) {
    this.firingHeld = Boolean(held);
    if (this.firingHeld) this.fire();
  }

  fire() {
    if (!this.enabled || this.isRespawning() || this.fireCooldown > 0) return false;
    this.fireCooldown = 0.19;

    this._fwd.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
    this._right.set(1, 0, 0).applyQuaternion(this.camera.quaternion).normalize();
    this._up.set(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();

    // Soft aim convergence toward locked combat target so 3D dogfighting feels responsive
    const aimDir = this._fwd.clone();
    if (this.lockedTarget && this.lockedTarget.pos) {
      const toTarget = this._v1.subVectors(this.lockedTarget.pos, this.camera.position).normalize();
      if (toTarget.dot(this._fwd) > 0.985) {
        aimDir.copy(toTarget);
      }
    }

    const leftOrigin = this.camera.position
      .clone()
      .addScaledVector(this._right, -1.3)
      .addScaledVector(this._up, -0.75)
      .addScaledVector(this._fwd, 2.2);
    const rightOrigin = this.camera.position
      .clone()
      .addScaledVector(this._right, 1.3)
      .addScaledVector(this._up, -0.75)
      .addScaledVector(this._fwd, 2.2);

    this._spawnBolt(leftOrigin, aimDir, "local", this.getLocalId(), this.getLocalCallsign());
    this._spawnBolt(rightOrigin, aimDir, "local", this.getLocalId(), this.getLocalCallsign());
    AudioEngine.laser();

    const eid = `${this.getLocalId()}-f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    if (this.sendCombatEvent) {
      this.sendCombatEvent({
        action: "fire",
        eid,
        x: Math.round(this.camera.position.x * 10) / 10,
        y: Math.round(this.camera.position.y * 10) / 10,
        z: Math.round(this.camera.position.z * 10) / 10,
        dx: Math.round(aimDir.x * 1000) / 1000,
        dy: Math.round(aimDir.y * 1000) / 1000,
        dz: Math.round(aimDir.z * 1000) / 1000
      });
    }
    return true;
  }

  _spawnBolt(origin, dir, kind, ownerId, ownerName) {
    const mat =
      kind === "local"
        ? this._localBoltMat
        : (kind === "drone" ? this._droneBoltMat : this._enemyBoltMat);
    const mesh = new THREE.Mesh(this._boltGeo, mat);
    mesh.position.copy(origin);
    const normDir = dir.clone().normalize();
    mesh.quaternion.setFromUnitVectors(FORWARD_Z, normDir);
    this.scene.add(mesh);

    const speed = kind === "drone" ? 175 : 430;
    this.bolts.push({
      mesh,
      vel: normDir.multiplyScalar(speed),
      ttl: kind === "drone" ? 2.4 : 1.45,
      kind,
      ownerId,
      ownerName
    });
  }

  _spawnExplosion(pos, hexColor = 0xf43f5e, count = 22) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xfef08a : hexColor,
        transparent: true,
        opacity: 1
      });
      const m = new THREE.Mesh(this._sparkGeo, mat);
      m.position.copy(pos);
      const speed = 20 + Math.random() * 68;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const vel = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.sin(phi) * Math.sin(theta) * speed,
        Math.cos(phi) * speed
      );
      this.scene.add(m);
      this.particles.push({ mesh: m, mat, vel, life: 0.45 + Math.random() * 0.45, maxLife: 0.9 });
    }
  }

  _flashHitmarker() {
    if (!this.reticleEl) return;
    this.reticleEl.classList.add("hit");
    if (this._hitmarkerTimer) clearTimeout(this._hitmarkerTimer);
    this._hitmarkerTimer = setTimeout(() => {
      if (this.reticleEl) this.reticleEl.classList.remove("hit");
    }, 150);
  }

  _flashDamageVignette() {
    if (!this.vignetteEl) return;
    this.vignetteEl.classList.add("active");
    if (this._vignetteTimer) clearTimeout(this._vignetteTimer);
    this._vignetteTimer = setTimeout(() => {
      if (this.vignetteEl) this.vignetteEl.classList.remove("active");
    }, 240);
  }

  _pushKillFeed(text, isHighlight = false) {
    if (!this.killfeedEl) return;
    const item = document.createElement("div");
    item.className = "killfeed-item" + (isHighlight ? " highlight" : "");
    item.textContent = text;
    this.killfeedEl.appendChild(item);
    while (this.killfeedEl.children.length > 5) {
      this.killfeedEl.removeChild(this.killfeedEl.firstChild);
    }
    setTimeout(() => {
      item.classList.add("fading");
      setTimeout(() => {
        if (item.parentNode) item.parentNode.removeChild(item);
      }, 350);
    }, 5200);
  }

  _dedupeId(id) {
    if (!id) return false;
    if (this.recentIds.has(id)) return true;
    this.recentIds.add(id);
    if (this.recentIds.size > 260) {
      const first = this.recentIds.values().next().value;
      this.recentIds.delete(first);
    }
    return false;
  }

  handleNetworkEvent(data) {
    if (!data || !data.action) return;

    if (data.action === "fire") {
      if (this._dedupeId(data.eid)) return;
      const origin = new THREE.Vector3(Number(data.x) || 0, Number(data.y) || 0, Number(data.z) || 0);
      const dir = new THREE.Vector3(Number(data.dx) || 0, Number(data.dy) || 0, Number(data.dz) || -1);
      if (dir.lengthSq() < 0.001) return;
      dir.normalize();
      // Spawn visible laser tracer for EVERYONE (fighters and peaceful spectators!)
      this._spawnBolt(origin, dir, "remote", data.senderId, data.senderName);
      if (this.camera.position.distanceTo(origin) < 175) {
        AudioEngine.laser();
      }
      return;
    }

    if (data.action === "hit") {
      if (this._dedupeId(data.hid)) return;
      if (data.targetId !== this.getLocalId()) return;
      // STRICT OPT-IN SAFETY: peaceful explorers & spawn-shielded pilots cannot be damaged
      if (!this.enabled || this.isRespawning() || this.isSpawnShielded()) return;
      const dmg = Math.max(5, Math.min(35, Number(data.dmg) || 20));
      this._applyLocalDamage(dmg, data.senderId, data.senderName || "Enemy Pilot");
      return;
    }

    if (data.action === "destroy") {
      if (this._dedupeId(data.did)) return;
      const pos = new THREE.Vector3(Number(data.x) || 0, Number(data.y) || 0, Number(data.z) || 0);
      this._spawnExplosion(pos, 0xf43f5e, 26);
      if (this.camera.position.distanceTo(pos) < 300) {
        AudioEngine.explosion();
      }

      const killerName = String(data.killerName || "Pilot").slice(0, 20);
      const victimName = String(data.victimName || "Pilot").slice(0, 20);
      const isMyKill = data.killerId === this.getLocalId();

      if (isMyKill) {
        this.kills += 1;
        AudioEngine.kill();
        this._syncUI();
        if (this.publishPresence) this.publishPresence();
      }

      this._pushKillFeed(`⚔️ ${killerName} eliminated ${victimName}`, isMyKill);
      this.renderScoreboard();
    }
  }

  _applyLocalDamage(dmg, attackerId, attackerName) {
    if (!this.enabled || this.isRespawning() || this.isSpawnShielded()) return;
    this.hp = Math.max(0, this.hp - dmg);
    this._flashDamageVignette();
    AudioEngine.damage();

    if (this.hp <= 0) {
      this._handleLocalDestroyed(attackerId, attackerName);
    } else {
      this._syncUI();
      if (this.publishPresence) this.publishPresence();
    }
  }

  _handleLocalDestroyed(killerId, killerName) {
    this.hp = 0;
    this.deaths += 1;
    this.respawnUntil = Date.now() + 3000;
    this.firingHeld = false;
    this.lastKillerName = killerName || "Unknown Pilot";

    this._spawnExplosion(this.camera.position, 0x38bdf8, 28);
    AudioEngine.explosion();

    const myName = this.getLocalCallsign ? this.getLocalCallsign() : "Explorer";
    this._pushKillFeed(`💥 ${this.lastKillerName} eliminated ${myName}`, true);

    if (this.sendCombatEvent) {
      const did = `${this.getLocalId()}-d-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      this.sendCombatEvent({
        action: "destroy",
        did,
        victimId: this.getLocalId(),
        victimName: myName,
        killerId: killerId || "ai",
        killerName: this.lastKillerName,
        x: Math.round(this.camera.position.x * 10) / 10,
        y: Math.round(this.camera.position.y * 10) / 10,
        z: Math.round(this.camera.position.z * 10) / 10
      });
    }

    if (this.publishPresence) this.publishPresence();
    this._syncUI();
    this.renderScoreboard();

    if (this.respawnReasonEl) {
      this.respawnReasonEl.textContent = `Eliminated by ${this.lastKillerName}`;
    }
    if (this.respawnOverlayEl) {
      this.respawnOverlayEl.classList.remove("hidden");
    }
    if (typeof window.exitUniverseMouseLook === "function") {
      window.exitUniverseMouseLook();
    }
  }

  _completeRespawn() {
    this.respawnUntil = 0;
    this.hp = this.maxHp;
    this.spawnShieldUntil = Date.now() + 2500;

    // Place ship at a clear nearby orbit so you jump right back into the action
    const angle = Math.random() * Math.PI * 2;
    const dist = 65 + Math.random() * 45;
    this.camera.position.set(
      Math.cos(angle) * dist,
      (Math.random() - 0.5) * 32,
      Math.sin(angle) * dist
    );

    if (this.respawnOverlayEl) this.respawnOverlayEl.classList.add("hidden");
    AudioEngine.discover();
    this._syncUI();
    if (this.publishPresence) this.publishPresence();
    this.renderScoreboard();
  }

  // ── AI Practice Drones (Optional solo targets inside Battle Mode) ──
  _drawDroneBadge(canvas, name, hp, maxHp) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(42, 18, 6, 0.9)";
    ctx.strokeStyle = "rgba(249, 115, 22, 0.92)";
    ctx.lineWidth = 2;
    if (typeof ctx.roundRect === "function") {
      ctx.beginPath();
      ctx.roundRect(10, 10, 236, 68, 10);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillRect(10, 10, 236, 68);
      ctx.strokeRect(10, 10, 236, 68);
    }
    ctx.font = "bold 17px 'Share Tech Mono', monospace";
    ctx.fillStyle = "#fdba74";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`🤖 ${name}`, 128, 30);

    const pct = Math.max(0, Math.min(1, hp / maxHp));
    ctx.fillStyle = "rgba(2, 6, 23, 0.92)";
    ctx.fillRect(24, 48, 208, 14);
    ctx.fillStyle = pct > 0.5 ? "#f97316" : "#ef4444";
    ctx.fillRect(25, 49, Math.round(206 * pct), 12);
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(24, 48, 208, 14);
    ctx.font = "bold 10px 'Share Tech Mono', monospace";
    ctx.fillStyle = "#fff";
    ctx.fillText(`${Math.max(0, Math.round(hp))} / ${maxHp} HP`, 128, 55.5);
  }

  _spawnDrone(slotIdx) {
    const name = DRONE_NAMES[slotIdx % DRONE_NAMES.length];
    const group = new THREE.Group();

    const hullGeo = new THREE.OctahedronGeometry(1.4, 0);
    hullGeo.scale(1.2, 0.65, 1.7);
    const hullMat = new THREE.MeshStandardMaterial({
      color: 0x7c2d12,
      roughness: 0.3,
      metalness: 0.75,
      emissive: 0xf97316,
      emissiveIntensity: 0.35
    });
    group.add(new THREE.Mesh(hullGeo, hullMat));

    const wingGeo = new THREE.BoxGeometry(4.4, 0.12, 1.1);
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.55,
      roughness: 0.35,
      metalness: 0.6
    });
    group.add(new THREE.Mesh(wingGeo, wingMat));

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    core.position.set(0, 0, -1.2);
    group.add(core);

    const badgeCanvas = document.createElement("canvas");
    badgeCanvas.width = 256;
    badgeCanvas.height = 88;
    this._drawDroneBadge(badgeCanvas, name, 60, 60);
    const badgeTex = new THREE.CanvasTexture(badgeCanvas);
    const badgeSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: badgeTex, transparent: true, depthWrite: false })
    );
    badgeSprite.position.set(0, 2.7, 0);
    badgeSprite.scale.set(7.6, 2.6, 1);
    group.add(badgeSprite);

    const angle = (slotIdx / DRONE_NAMES.length) * Math.PI * 2 + Math.random() * 0.6;
    const radius = 58 + slotIdx * 16;
    group.position.set(
      this.camera.position.x + Math.cos(angle) * radius,
      this.camera.position.y + (slotIdx - 1) * 14,
      this.camera.position.z + Math.sin(angle) * radius
    );

    this.scene.add(group);
    this.drones.push({
      id: `ai_drone_${slotIdx}_${Date.now()}`,
      slotIdx,
      name,
      mesh: group,
      badgeCanvas,
      badgeTex,
      hp: 60,
      maxHp: 60,
      orbitAngle: angle,
      orbitSpeed: (slotIdx % 2 === 0 ? 1 : -1) * (0.45 + Math.random() * 0.25),
      orbitRadius: radius,
      yPhase: Math.random() * Math.PI * 2,
      fireCd: 1.8 + Math.random() * 1.4
    });
  }

  _disposeDrone(drone) {
    this.scene.remove(drone.mesh);
    drone.mesh.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach((mat) => mat.dispose());
      }
    });
    if (drone.badgeTex) drone.badgeTex.dispose();
  }

  _clearAllDrones() {
    this.drones.forEach((d) => this._disposeDrone(d));
    this.drones = [];
  }

  _updateTargetLock() {
    if (!this.enabled || this.isRespawning()) {
      this.lockedTarget = null;
      if (this.reticleEl) this.reticleEl.classList.remove("locked");
      if (this.reticleLabelEl) this.reticleLabelEl.textContent = "";
      return;
    }

    this._fwd.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
    let best = null;
    let bestDot = 0.978; // ~12 deg lock indicator

    const testCandidate = (id, name, pos, hp, maxHp) => {
      const dist = this.camera.position.distanceTo(pos);
      if (dist < 4 || dist > 360) return;
      const to = this._v1.subVectors(pos, this.camera.position).normalize();
      const dot = to.dot(this._fwd);
      if (dot > bestDot) {
        bestDot = dot;
        best = { id, name, pos: pos.clone(), hp, maxHp, dist: Math.round(dist) };
      }
    };

    const others = this.getOtherPlayers ? this.getOtherPlayers() : null;
    if (others) {
      others.forEach((p) => {
        if (p.combat && p.hp > 0) {
          testCandidate(p.id, p.name, p.mesh.position, p.hp, p.maxHp);
        }
      });
    }
    for (const dr of this.drones) {
      if (dr.hp > 0) {
        testCandidate(dr.id, dr.name, dr.mesh.position, dr.hp, dr.maxHp);
      }
    }

    this.lockedTarget = best;
    if (this.reticleEl) this.reticleEl.classList.toggle("locked", Boolean(best));
    if (this.reticleLabelEl) {
      this.reticleLabelEl.textContent = best
        ? `⚔️ ${best.name} • ${Math.round(best.hp)} HP • ${best.dist}m`
        : (this.isSpawnShielded() ? "🛡️ SPAWN SHIELD" : "");
    }
  }

  _buildScoreboardRows() {
    const rows = [];
    const myName = this.getLocalCallsign ? this.getLocalCallsign() : "Explorer";
    if (this.enabled) {
      rows.push({
        name: `${myName} (You)`,
        kills: this.kills,
        deaths: this.deaths,
        hp: Math.round(this.hp),
        maxHp: this.maxHp,
        isMine: true,
        isDrone: false
      });
    }

    const others = this.getOtherPlayers ? this.getOtherPlayers() : null;
    if (others) {
      others.forEach((p) => {
        if (p.combat) {
          rows.push({
            name: p.name || "Explorer",
            kills: p.kills || 0,
            deaths: p.deaths || 0,
            hp: Math.round(p.hp ?? 100),
            maxHp: Math.round(p.maxHp ?? 100),
            isMine: false,
            isDrone: false
          });
        }
      });
    }

    if (this.dronesEnabled && this.drones.length) {
      rows.push({
        name: `🤖 AI Practice Drones (${this.drones.length} active)`,
        kills: 0,
        deaths: 0,
        hp: null,
        maxHp: null,
        isMine: false,
        isDrone: true
      });
    }

    rows.sort((a, b) => {
      if (a.isDrone !== b.isDrone) return a.isDrone ? 1 : -1;
      if (b.kills !== a.kills) return b.kills - a.kills;
      return a.deaths - b.deaths;
    });
    return rows;
  }

  _populateTable(tbody, rows) {
    if (!tbody) return;
    tbody.replaceChildren();
    if (!rows.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 4;
      td.style.cssText = "text-align:center;color:#94a3b8;padding:12px;";
      td.textContent = "No active fighters right now. Toggle ⚔️ Battle ON to join!";
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    rows.forEach((r, idx) => {
      const tr = document.createElement("tr");
      if (r.isMine) tr.className = "sb-mine";

      const tdPilot = document.createElement("td");
      tdPilot.textContent = r.isDrone ? r.name : `${idx === 0 ? "👑 " : ""}${r.name}`;

      const tdK = document.createElement("td");
      tdK.textContent = r.isDrone ? "—" : String(r.kills);

      const tdD = document.createElement("td");
      tdD.textContent = r.isDrone ? "—" : String(r.deaths);

      const tdHp = document.createElement("td");
      if (r.isDrone) {
        tdHp.textContent = "AI Target";
        tdHp.style.color = "#fdba74";
      } else {
        tdHp.textContent = r.hp > 0 ? `${r.hp}%` : "Respawning";
        tdHp.style.color = r.hp > 60 ? "#4ade80" : (r.hp > 30 ? "#facc15" : "#f87171");
      }

      tr.append(tdPilot, tdK, tdD, tdHp);
      tbody.appendChild(tr);
    });
  }

  renderScoreboard() {
    const rows = this._buildScoreboardRows();
    this._populateTable(this.scoreboardBody, rows);
    this._populateTable(this.respawnBoardEl, rows);
  }

  _syncUI() {
    if (this.battleBtn) {
      this.battleBtn.classList.toggle("battle-active", this.enabled);
      this.battleBtn.setAttribute(
        "title",
        this.enabled
          ? "Battle Mode ON (Click to return to Peaceful Explorer Mode)"
          : "Toggle Opt-In Multiplayer Space Battle Mode"
      );
    }
    if (this.hudEl) {
      this.hudEl.classList.toggle("hidden", !this.enabled);
    }
    if (this.reticleEl) {
      this.reticleEl.classList.toggle("hidden", !this.enabled || this.isRespawning());
    }

    const pct = Math.max(0, Math.min(100, Math.round((this.hp / this.maxHp) * 100)));
    if (this.hpFillEl) {
      this.hpFillEl.style.width = `${pct}%`;
      this.hpFillEl.style.background =
        pct > 60
          ? "linear-gradient(90deg, #22c55e, #4ade80)"
          : (pct > 30
              ? "linear-gradient(90deg, #eab308, #facc15)"
              : "linear-gradient(90deg, #dc2626, #f43f5e)");
    }
    if (this.hpTextEl) {
      this.hpTextEl.textContent = this.isSpawnShielded()
        ? `🛡️ ${pct}%`
        : `${Math.round(this.hp)}/${this.maxHp} HP`;
    }
    if (this.kdTextEl) {
      this.kdTextEl.textContent = `⚔️ ${this.kills}K / ${this.deaths}D`;
    }
    if (this.dronesBtn) {
      this.dronesBtn.classList.toggle("active", this.dronesEnabled);
      this.dronesBtn.textContent = this.dronesEnabled ? "🤖 Drones: ON" : "🤖 Drones";
    }
    if (this.fightersCountEl) {
      let count = this.enabled ? 1 : 0;
      const others = this.getOtherPlayers ? this.getOtherPlayers() : null;
      if (others) {
        others.forEach((p) => { if (p.combat) count += 1; });
      }
      this.fightersCountEl.textContent = `${count} Pilot${count === 1 ? "" : "s"}${this.drones.length ? ` + ${this.drones.length} AI` : ""}`;
    }
  }

  tick(dt) {
    const now = Date.now();
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.spawnShieldUntil > 0 && now >= this.spawnShieldUntil) {
      this.spawnShieldUntil = 0;
      this._syncUI();
    }

    if (this.enabled && this.respawnUntil > 0) {
      const rem = (this.respawnUntil - now) / 1000;
      if (this.respawnTimerEl) {
        this.respawnTimerEl.textContent = `Respawning with full shields in ${Math.max(1, Math.ceil(rem))}...`;
      }
      if (rem <= 0) {
        this._completeRespawn();
      }
    }

    if (this.enabled && this.firingHeld && !this.isRespawning() && this.fireCooldown <= 0) {
      this.fire();
    }

    // Respawn pending AI Practice Drones
    if (this.enabled && this.dronesEnabled && this.droneRespawnTimers.length) {
      for (let i = this.droneRespawnTimers.length - 1; i >= 0; i--) {
        if (now >= this.droneRespawnTimers[i].at) {
          const slot = this.droneRespawnTimers[i].slot;
          this.droneRespawnTimers.splice(i, 1);
          this._spawnDrone(slot);
          this._syncUI();
        }
      }
    }

    // Update AI Practice Drones
    for (let i = 0; i < this.drones.length; i++) {
      const dr = this.drones[i];
      dr.orbitAngle += dr.orbitSpeed * dt;
      dr.yPhase += dt * 1.4;

      const desiredX = this.camera.position.x + Math.cos(dr.orbitAngle) * dr.orbitRadius;
      const desiredY = this.camera.position.y + Math.sin(dr.yPhase) * 20;
      const desiredZ = this.camera.position.z + Math.sin(dr.orbitAngle) * dr.orbitRadius;
      this._v2.set(desiredX, desiredY, desiredZ);
      dr.mesh.position.lerp(this._v2, Math.min(1, dt * 1.6));
      dr.mesh.lookAt(this.camera.position);

      if (this.enabled && !this.isRespawning()) {
        dr.fireCd -= dt;
        if (dr.fireCd <= 0) {
          dr.fireCd = 2.1 + Math.random() * 1.3;
          const dist = dr.mesh.position.distanceTo(this.camera.position);
          if (dist < 220) {
            // Slight random spread so player can dodge smoothly
            const dir = this._v3
              .subVectors(this.camera.position, dr.mesh.position)
              .normalize();
            dir.x += (Math.random() - 0.5) * 0.09;
            dir.y += (Math.random() - 0.5) * 0.09;
            dir.z += (Math.random() - 0.5) * 0.09;
            this._spawnBolt(dr.mesh.position.clone(), dir.normalize(), "drone", dr.id, dr.name);
          }
        }
      }
    }

    // Advance & collide 3D laser bolts
    const others = this.getOtherPlayers ? this.getOtherPlayers() : null;
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.mesh.position.addScaledVector(b.vel, dt);
      b.ttl -= dt;

      let remove = b.ttl <= 0;

      if (!remove && b.kind === "local" && this.enabled) {
        // 1. Check collision ONLY against active human fighters (p.combat === true)
        if (others) {
          for (const [, p] of others) {
            if (!p.combat || p.hp <= 0) continue;
            if (b.mesh.position.distanceTo(p.mesh.position) < 6.8) {
              remove = true;
              this._spawnExplosion(b.mesh.position, 0x38bdf8, 8);
              AudioEngine.hit();
              this._flashHitmarker();
              const hid = `${this.getLocalId()}-h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
              if (this.sendCombatEvent) {
                this.sendCombatEvent({
                  action: "hit",
                  hid,
                  targetId: p.id,
                  dmg: 20
                });
              }
              break;
            }
          }
        }

        // 2. Check collision against AI Practice Drones
        if (!remove) {
          for (let dIdx = this.drones.length - 1; dIdx >= 0; dIdx--) {
            const dr = this.drones[dIdx];
            if (b.mesh.position.distanceTo(dr.mesh.position) < 6.2) {
              remove = true;
              dr.hp -= 20;
              this._spawnExplosion(b.mesh.position, 0xf97316, 8);
              AudioEngine.hit();
              this._flashHitmarker();
              if (dr.hp <= 0) {
                this._spawnExplosion(dr.mesh.position, 0xf97316, 26);
                AudioEngine.explosion();
                AudioEngine.kill();
                this.kills += 1;
                const myName = this.getLocalCallsign ? this.getLocalCallsign() : "Explorer";
                this._pushKillFeed(`⚔️ ${myName} destroyed 🤖 ${dr.name}`, true);
                const slot = dr.slotIdx;
                this._disposeDrone(dr);
                this.drones.splice(dIdx, 1);
                if (this.dronesEnabled) {
                  this.droneRespawnTimers.push({ slot, at: Date.now() + 3800 });
                }
                this._syncUI();
                if (this.publishPresence) this.publishPresence();
                this.renderScoreboard();
              } else {
                this._drawDroneBadge(dr.badgeCanvas, dr.name, dr.hp, dr.maxHp);
                dr.badgeTex.needsUpdate = true;
              }
              break;
            }
          }
        }
      } else if (!remove && b.kind === "drone" && this.enabled && !this.isRespawning()) {
        // AI Drone bolt hitting local player
        if (b.mesh.position.distanceTo(this.camera.position) < 4.5) {
          remove = true;
          this._applyLocalDamage(12, b.ownerId, b.ownerName);
        }
      }

      if (remove) {
        this.scene.remove(b.mesh);
        this.bolts.splice(i, 1);
      }
    }

    // Update explosion sparks
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.mesh.position.addScaledVector(pt.vel, dt);
      pt.life -= dt;
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        pt.mat.dispose();
        this.particles.splice(i, 1);
      } else {
        pt.mat.opacity = Math.max(0, pt.life / pt.maxLife);
      }
    }

    this._updateTargetLock();
    if (this.enabled) {
      this._uiRefreshAccum += dt;
      if (this._uiRefreshAccum >= 0.45) {
        this._uiRefreshAccum = 0;
        this._syncUI();
        if (this.isScoreboardOpen() || this.isRespawning()) {
          this.renderScoreboard();
        }
      }
    }
  }
}
