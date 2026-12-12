// Real-Time Multiplayer Presence, Spaceships, Callsigns & Galaxy Comms
// Supports optional self-hosted WebSocket relay (?relay=wss://...) with automatic MQTT fallback

import * as THREE from "three";
import { AudioEngine } from "./audio.js";

const CALLSIGN_ADJ = [
  "Star", "Cyber", "Cosmic", "Neon", "Solar", "Quantum", "Hyper", "Vortex",
  "Astro", "Nova", "Shadow", "Apex", "Phantom", "Galactic", "Iron", "Titan",
  "Zero", "Echo", "Omega", "Falcon"
];
const CALLSIGN_NOUN = [
  "Pilot", "Voyager", "Ranger", "Scout", "Captain", "Explorer", "Seeker",
  "Navigator", "Wing", "Knight", "Hunter", "Ghost", "Ace", "Spectre", "Rider", "Nomad"
];

const CHAT_HISTORY_KEY = "hattys_chat_history_v1";
const RELAY_STORAGE_KEY = "hattys_relay_url";

export function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function generateRandomCallsign() {
  const adj = CALLSIGN_ADJ[Math.floor(Math.random() * CALLSIGN_ADJ.length)];
  const noun = CALLSIGN_NOUN[Math.floor(Math.random() * CALLSIGN_NOUN.length)];
  const num = Math.floor(Math.random() * 90 + 10);
  return `${adj}-${noun}-${num}`;
}

export class MultiplayerManager {
  constructor({ scene, camera, onResetMovement, getCombatState, onCombatEvent }) {
    this.scene = scene;
    this.camera = camera;
    this.onResetMovement = onResetMovement || (() => {});
    this.getCombatState = getCombatState || (() => ({ combat: false, hp: 100, maxHp: 100, kills: 0, deaths: 0 }));
    this.onCombatEvent = onCombatEvent || (() => {});

    this.localPlayerId = "p_" + Math.random().toString(36).substring(2, 9);
    this.localCallsign = this._loadInitialCallsign();
    this.otherPlayers = new Map();
    this.recentChatIds = new Set();
    this.chatHistory = this._loadChatHistory();

    this.mqttClient = null;
    this.wsRelay = null;
    this.transportMode = "Solo Mode";
    this.lastBroadcast = 0;
    this.lastChatSentAt = 0;

    this.onlineBadgeEl = document.getElementById("online-explorers-badge");
    this.syncCallsignUI();
    this._renderStoredHistory();
    this._bindChatInputs();
  }

  _loadInitialCallsign() {
    try {
      const saved = localStorage.getItem("hattys_pilot_name");
      if (saved && saved.trim().length > 0) return saved.trim().slice(0, 20);
    } catch {}
    const gen = generateRandomCallsign();
    try {
      localStorage.setItem("hattys_pilot_name", gen);
    } catch {}
    return gen;
  }

  _loadChatHistory() {
    try {
      const raw = sessionStorage.getItem(CHAT_HISTORY_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.slice(-40) : [];
    } catch {
      return [];
    }
  }

  _saveChatHistory() {
    try {
      sessionStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(this.chatHistory.slice(-40)));
    } catch {}
  }

  _renderStoredHistory() {
    if (!this.chatHistory.length) return;
    this.chatHistory.forEach((msg) => {
      if (msg.mid) this.recentChatIds.add(msg.mid);
      this.appendChatMessage(msg, msg.id === this.localPlayerId, false, true);
    });
  }

  _bindChatInputs() {
    const modalInput = document.getElementById("modal-name-input");
    if (modalInput) {
      modalInput.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter") this.savePilotNameFromModal();
      });
      modalInput.addEventListener("keyup", (e) => e.stopPropagation());
    }

    const splashInput = document.getElementById("splash-pilot-input");
    if (splashInput) {
      splashInput.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter") {
          const btn = document.getElementById("splash-enter");
          if (btn && !btn.disabled && typeof window.enterUniverse === "function") {
            window.enterUniverse();
          }
        }
      });
      splashInput.addEventListener("keyup", (e) => e.stopPropagation());
    }

    const chatInput = document.getElementById("chat-input");
    if (chatInput) {
      chatInput.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter") this.sendChatMessage(e);
      });
      chatInput.addEventListener("keyup", (e) => e.stopPropagation());
      chatInput.addEventListener("focus", () => this.onResetMovement());
    }
  }

  syncCallsignUI() {
    const chatTag = document.getElementById("chat-my-callsign");
    if (chatTag) chatTag.textContent = this.localCallsign;
    const instTag = document.getElementById("inst-my-callsign");
    if (instTag) instTag.textContent = this.localCallsign;
    const setTag = document.getElementById("settings-callsign");
    if (setTag) setTag.textContent = this.localCallsign;
    const splashInput = document.getElementById("splash-pilot-input");
    if (splashInput) splashInput.value = this.localCallsign;
  }

  setLocalCallsign(newName) {
    if (!newName) return;
    const clean = String(newName).trim().slice(0, 20);
    if (!clean) return;
    this.localCallsign = clean;
    try {
      localStorage.setItem("hattys_pilot_name", clean);
    } catch {}
    this.syncCallsignUI();
    this._publishPresenceNow();

    this.appendChatMessage(
      {
        name: "SYSTEM",
        text: `🚀 Pilot Callsign updated to: ${clean}`,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      },
      false,
      false,
      true
    );
  }

  randomizePilotName() {
    AudioEngine.click();
    const newName = generateRandomCallsign();
    const splashInput = document.getElementById("splash-pilot-input");
    if (splashInput) splashInput.value = newName;
    const modalInput = document.getElementById("modal-name-input");
    if (modalInput) modalInput.value = newName;
    return newName;
  }

  openNameModal() {
    this.onResetMovement();
    AudioEngine.click();
    const modal = document.getElementById("name-modal");
    const input = document.getElementById("modal-name-input");
    if (modal) modal.classList.remove("hidden");
    if (input) {
      input.value = this.localCallsign;
      setTimeout(() => input.focus(), 60);
    }
  }

  closeNameModal() {
    AudioEngine.click();
    const modal = document.getElementById("name-modal");
    if (modal) modal.classList.add("hidden");
  }

  savePilotNameFromModal() {
    const input = document.getElementById("modal-name-input");
    if (!input) return;
    const val = input.value.trim();
    if (val) {
      this.setLocalCallsign(val);
      AudioEngine.ping();
    }
    this.closeNameModal();
  }

  updateOnlineBadge() {
    const count = this.otherPlayers.size + 1;
    if (this.onlineBadgeEl) {
      if (this.transportMode === "Solo Mode") {
        this.onlineBadgeEl.textContent = "🟡 Solo Mode";
      } else {
        this.onlineBadgeEl.textContent = `🟢 ${count} Explorer${count > 1 ? "s" : ""} Online`;
      }
    }
    const statusEl = document.getElementById("settings-comms-status");
    if (statusEl) {
      statusEl.textContent = `${this.transportMode} (${count} online)`;
    }
  }

  _drawShipBadge(canvas, name, combat = false, hp = 100, maxHp = 100) {
    const nCtx = canvas.getContext("2d");
    nCtx.clearRect(0, 0, canvas.width, canvas.height);

    const border = combat ? "rgba(244, 63, 94, 0.92)" : "rgba(56, 189, 248, 0.85)";
    const bg = combat ? "rgba(35, 8, 20, 0.88)" : "rgba(15, 23, 42, 0.85)";
    const boxH = combat ? 68 : 44;
    const boxY = combat ? 10 : 22;

    nCtx.fillStyle = bg;
    nCtx.strokeStyle = border;
    nCtx.lineWidth = 2;
    if (typeof nCtx.roundRect === "function") {
      nCtx.beginPath();
      nCtx.roundRect(10, boxY, 236, boxH, 10);
      nCtx.fill();
      nCtx.stroke();
    } else {
      nCtx.fillRect(10, boxY, 236, boxH);
      nCtx.strokeRect(10, boxY, 236, boxH);
    }

    nCtx.font = "bold 17px 'Share Tech Mono', monospace";
    nCtx.fillStyle = combat ? "#fda4af" : "#38bdf8";
    nCtx.textAlign = "center";
    nCtx.textBaseline = "middle";
    const prefix = combat ? "⚔️ " : "🛸 ";
    nCtx.fillText(prefix + (name || "Explorer").slice(0, 17), 128, combat ? 30 : 44);

    if (combat) {
      const pct = Math.max(0, Math.min(1, maxHp > 0 ? hp / maxHp : 0));
      const barX = 24;
      const barY = 48;
      const barW = 208;
      const barH = 14;
      nCtx.fillStyle = "rgba(2, 6, 23, 0.9)";
      nCtx.fillRect(barX, barY, barW, barH);

      nCtx.fillStyle = pct > 0.6 ? "#22c55e" : (pct > 0.3 ? "#eab308" : "#ef4444");
      nCtx.fillRect(barX + 1, barY + 1, Math.round((barW - 2) * pct), barH - 2);

      nCtx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      nCtx.lineWidth = 1;
      nCtx.strokeRect(barX, barY, barW, barH);

      nCtx.font = "bold 10px 'Share Tech Mono', monospace";
      nCtx.fillStyle = "#ffffff";
      nCtx.fillText(`${Math.max(0, Math.round(hp))} / ${Math.round(maxHp)} HP`, 128, barY + barH / 2 + 0.5);
    }
  }

  _updateShipBadge(mesh, newName, combat = false, hp = 100, maxHp = 100) {
    if (mesh && mesh.userData && mesh.userData.badgeCanvas && mesh.userData.badgeTex) {
      this._drawShipBadge(mesh.userData.badgeCanvas, newName, combat, hp, maxHp);
      mesh.userData.badgeTex.needsUpdate = true;
    }
    if (mesh && mesh.userData && mesh.userData.wingMat) {
      const targetHex = combat ? 0xf43f5e : 0x38bdf8;
      mesh.userData.wingMat.color.setHex(targetHex);
      mesh.userData.wingMat.emissive.setHex(targetHex);
      mesh.userData.wingMat.emissiveIntensity = combat ? 0.65 : 0.25;
      if (mesh.userData.engineMat) {
        mesh.userData.engineMat.color.setHex(combat ? 0xfb7185 : 0x38bdf8);
      }
      if (mesh.userData.combatRing) {
        mesh.userData.combatRing.visible = Boolean(combat);
      }
    }
  }

  _disposeShipMesh(mesh) {
    if (!mesh) return;
    this.scene.remove(mesh);
    mesh.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach((mat) => mat.dispose());
      }
    });
    if (mesh.userData && mesh.userData.badgeTex) {
      mesh.userData.badgeTex.dispose();
    }
  }

  _createShipMesh(name, combat = false, hp = 100, maxHp = 100) {
    const hexColor = combat ? 0xf43f5e : 0x38bdf8;
    const shipGroup = new THREE.Group();

    const bodyGeo = new THREE.ConeGeometry(0.7, 3.2, 5);
    bodyGeo.rotateX(Math.PI / 2);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.8 });
    shipGroup.add(new THREE.Mesh(bodyGeo, bodyMat));

    const wingGeo = new THREE.BoxGeometry(3.6, 0.08, 1.4);
    wingGeo.translate(0, 0, 0.4);
    const wingMat = new THREE.MeshStandardMaterial({
      color: hexColor,
      roughness: 0.4,
      metalness: 0.7,
      emissive: new THREE.Color(hexColor),
      emissiveIntensity: combat ? 0.65 : 0.25
    });
    shipGroup.add(new THREE.Mesh(wingGeo, wingMat));

    const canopyGeo = new THREE.SphereGeometry(0.35, 16, 16);
    canopyGeo.scale(1, 0.6, 1.8);
    const canopy = new THREE.Mesh(canopyGeo, new THREE.MeshBasicMaterial({ color: 0x67e8f9 }));
    canopy.position.set(0, 0.3, -0.4);
    shipGroup.add(canopy);

    const engineMat = new THREE.MeshBasicMaterial({ color: combat ? 0xfb7185 : 0x38bdf8, transparent: true, opacity: 0.85 });
    const engine = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 12), engineMat);
    engine.position.set(0, 0, 1.6);
    shipGroup.add(engine);

    // Subtle crimson aura ring visible only while pilot has Battle Mode ON
    const ringGeo = new THREE.RingGeometry(2.3, 2.65, 28);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    });
    const combatRing = new THREE.Mesh(ringGeo, ringMat);
    combatRing.visible = Boolean(combat);
    shipGroup.add(combatRing);

    const nameCanvas = document.createElement("canvas");
    nameCanvas.width = 256;
    nameCanvas.height = 88;
    this._drawShipBadge(nameCanvas, name, combat, hp, maxHp);

    const nameTex = new THREE.CanvasTexture(nameCanvas);
    const nameSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: nameTex, transparent: true, depthWrite: false })
    );
    nameSprite.position.set(0, 2.5, 0);
    nameSprite.scale.set(7.6, 2.6, 1);
    shipGroup.add(nameSprite);

    shipGroup.userData = {
      badgeCanvas: nameCanvas,
      badgeTex: nameTex,
      wingMat,
      engineMat,
      combatRing
    };
    this.scene.add(shipGroup);
    return shipGroup;
  }

  appendChatMessage(data, isMine = false, persist = true, silent = false) {
    const msgBox = document.getElementById("chat-messages");
    if (!msgBox) return;

    const row = document.createElement("div");
    row.className = "chat-msg-row" + (isMine ? " my-msg" : "");

    const meta = document.createElement("div");
    meta.className = "chat-msg-meta";

    const sender = document.createElement("span");
    sender.className = "chat-msg-sender";
    const cleanName = String(data.name || (isMine ? this.localCallsign : "Explorer")).slice(0, 24);
    sender.textContent = isMine ? `🛸 You (${cleanName})` : (cleanName === "SYSTEM" ? "⚙️ SYSTEM" : `🚀 ${cleanName}`);

    const timeEl = document.createElement("span");
    timeEl.className = "chat-msg-time";
    timeEl.textContent = data.time || new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    meta.appendChild(sender);
    meta.appendChild(timeEl);

    const textEl = document.createElement("div");
    textEl.className = "chat-msg-text";
    textEl.textContent = String(data.text || "").slice(0, 240);

    row.appendChild(meta);
    row.appendChild(textEl);
    msgBox.appendChild(row);

    while (msgBox.children.length > 100) {
      msgBox.removeChild(msgBox.firstChild);
    }
    msgBox.scrollTop = msgBox.scrollHeight;

    if (persist && cleanName !== "SYSTEM") {
      this.chatHistory.push({
        mid: data.mid,
        id: data.id,
        name: cleanName,
        text: textEl.textContent,
        time: timeEl.textContent
      });
      this._saveChatHistory();
    }

    if (!isMine && !silent) {
      AudioEngine.click();
    }
  }

  sendChatMessage(e) {
    if (e && e.preventDefault) e.preventDefault();
    const input = document.getElementById("chat-input");
    if (!input) return;
    const rawText = input.value.trim();
    if (!rawText) return;

    const now = Date.now();
    if (now - this.lastChatSentAt < 750) return; // Anti-spam cooldown
    this.lastChatSentAt = now;

    const mid = `${this.localPlayerId}-${now}-${Math.random().toString(36).substring(2, 7)}`;
    const payload = {
      type: "chat",
      mid,
      id: this.localPlayerId,
      name: this.localCallsign || "Explorer",
      text: rawText.slice(0, 240),
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    this.recentChatIds.add(mid);
    this.appendChatMessage(payload, true, true, true);
    input.value = "";

    const serialized = JSON.stringify(payload);
    if (this.wsRelay && this.wsRelay.readyState === WebSocket.OPEN) {
      this.wsRelay.send(serialized);
    } else if (this.mqttClient && this.mqttClient.connected) {
      this.mqttClient.publish("hattys-universe/v1/chat", serialized, { qos: 0 });
    }
  }

  _handleIncomingChat(data) {
    if (!data || !data.text) return;
    if (data.mid && this.recentChatIds.has(data.mid)) return;
    if (data.mid) {
      this.recentChatIds.add(data.mid);
      if (this.recentChatIds.size > 240) {
        const first = this.recentChatIds.values().next().value;
        this.recentChatIds.delete(first);
      }
    }
    const isMine = data.id === this.localPlayerId;
    this.appendChatMessage(data, isMine, true, false);

    const chatPanel = document.getElementById("chat-panel");
    if (!isMine && chatPanel && chatPanel.classList.contains("hidden")) {
      const dot = document.getElementById("chat-unread-dot");
      if (dot) dot.classList.remove("hidden");
    }
  }

  _handleIncomingPresence(data) {
    if (!data || !data.id || data.id === this.localPlayerId) return;
    const x = Number(data.x) || 0;
    const y = Number(data.y) || 0;
    const z = Number(data.z) || 0;
    const qx = Number(data.qx) || 0;
    const qy = Number(data.qy) || 0;
    const qz = Number(data.qz) || 0;
    const qw = Number(data.qw) || 1;
    const combat = Boolean(data.combat);
    const maxHp = Math.max(1, Number(data.maxHp) || 100);
    const hp = Number.isFinite(Number(data.hp)) ? Math.max(0, Math.min(maxHp, Number(data.hp))) : maxHp;
    const kills = Math.max(0, parseInt(data.kills, 10) || 0);
    const deaths = Math.max(0, parseInt(data.deaths, 10) || 0);

    let player = this.otherPlayers.get(data.id);
    if (!player) {
      const mesh = this._createShipMesh(data.name || "Explorer", combat, hp, maxHp);
      mesh.position.set(x, y, z);
      player = {
        id: data.id,
        mesh,
        targetPos: new THREE.Vector3(x, y, z),
        targetQuat: new THREE.Quaternion(qx, qy, qz, qw),
        lastSeen: Date.now(),
        name: data.name || "Explorer",
        combat,
        hp,
        maxHp,
        kills,
        deaths
      };
      this.otherPlayers.set(data.id, player);
      this.updateOnlineBadge();
    } else {
      const newName = data.name || player.name;
      const badgeChanged =
        newName !== player.name ||
        combat !== player.combat ||
        Math.round(hp) !== Math.round(player.hp) ||
        Math.round(maxHp) !== Math.round(player.maxHp);

      player.name = newName;
      player.combat = combat;
      player.hp = hp;
      player.maxHp = maxHp;
      player.kills = kills;
      player.deaths = deaths;
      player.mesh.visible = !(combat && hp <= 0);

      if (badgeChanged) {
        this._updateShipBadge(player.mesh, newName, combat, hp, maxHp);
      }
      player.targetPos.set(x, y, z);
      player.targetQuat.set(qx, qy, qz, qw);
      player.lastSeen = Date.now();
    }
  }

  _buildPresencePayload() {
    const cs = this.getCombatState ? this.getCombatState() : { combat: false, hp: 100, maxHp: 100, kills: 0, deaths: 0 };
    return JSON.stringify({
      type: "presence",
      id: this.localPlayerId,
      name: this.localCallsign,
      x: Math.round(this.camera.position.x * 10) / 10,
      y: Math.round(this.camera.position.y * 10) / 10,
      z: Math.round(this.camera.position.z * 10) / 10,
      qx: Math.round(this.camera.quaternion.x * 1000) / 1000,
      qy: Math.round(this.camera.quaternion.y * 1000) / 1000,
      qz: Math.round(this.camera.quaternion.z * 1000) / 1000,
      qw: Math.round(this.camera.quaternion.w * 1000) / 1000,
      combat: Boolean(cs.combat),
      hp: Math.round(cs.hp ?? 100),
      maxHp: Math.round(cs.maxHp ?? 100),
      kills: Math.round(cs.kills ?? 0),
      deaths: Math.round(cs.deaths ?? 0)
    });
  }

  _publishPresenceNow() {
    if (!window.hasEnteredUniverse) return;
    const payload = this._buildPresencePayload();
    if (this.wsRelay && this.wsRelay.readyState === WebSocket.OPEN) {
      this.wsRelay.send(payload);
    } else if (this.mqttClient && this.mqttClient.connected) {
      this.mqttClient.publish("hattys-universe/v1/presence", payload, { qos: 0 });
    }
  }

  sendCombatEvent(eventData) {
    if (!eventData) return;
    const payload = JSON.stringify({
      type: "combat",
      ...eventData,
      senderId: this.localPlayerId,
      senderName: this.localCallsign || "Explorer"
    });
    if (this.wsRelay && this.wsRelay.readyState === WebSocket.OPEN) {
      this.wsRelay.send(payload);
    } else if (this.mqttClient && this.mqttClient.connected) {
      this.mqttClient.publish("hattys-universe/v1/combat", payload, { qos: 0 });
    }
  }

  _handleIncomingCombat(data) {
    if (!data || data.senderId === this.localPlayerId) return;
    if (this.onCombatEvent) this.onCombatEvent(data);
  }

  init() {
    const params = new URLSearchParams(window.location.search);
    const paramRelay = params.get("relay");
    let customRelay = paramRelay;
    try {
      if (paramRelay) {
        localStorage.setItem(RELAY_STORAGE_KEY, paramRelay);
      } else {
        customRelay = localStorage.getItem(RELAY_STORAGE_KEY);
      }
    } catch {}

    if (customRelay && /^wss?:\/\//i.test(customRelay)) {
      this._connectCustomRelay(customRelay);
    } else {
      this._connectMQTT();
    }
  }

  _connectCustomRelay(url) {
    try {
      const ws = new WebSocket(url);
      this.wsRelay = ws;
      ws.addEventListener("open", () => {
        this.transportMode = "Private Relay";
        this.updateOnlineBadge();
      });
      ws.addEventListener("message", (ev) => {
        try {
          const data = JSON.parse(ev.data);
          if (data.type === "history" && Array.isArray(data.messages)) {
            data.messages.forEach((m) => this._handleIncomingChat(m));
          } else if (data.type === "chat") {
            this._handleIncomingChat(data);
          } else if (data.type === "presence") {
            this._handleIncomingPresence(data);
          } else if (data.type === "combat") {
            this._handleIncomingCombat(data);
          }
        } catch {}
      });
      ws.addEventListener("error", () => {
        this.wsRelay = null;
        this._connectMQTT();
      });
      ws.addEventListener("close", () => {
        if (this.wsRelay === ws) {
          this.wsRelay = null;
          this._connectMQTT();
        }
      });
    } catch {
      this._connectMQTT();
    }
  }

  _connectMQTT() {
    if (this.mqttClient) return;
    if (typeof window.mqtt === "undefined") {
      this.transportMode = "Solo Mode";
      this.updateOnlineBadge();
      return;
    }

    const brokerUrls = [
      "wss://broker.emqx.io:8084/mqtt",
      "wss://broker.hivemq.com:8884/mqtt"
    ];
    let brokerIdx = 0;
    let attempts = 0;
    const maxAttempts = brokerUrls.length * 2;

    const connect = () => {
      if (attempts >= maxAttempts) {
        this.transportMode = "Solo Mode";
        this.updateOnlineBadge();
        return;
      }
      attempts += 1;
      let connectedOnce = false;
      try {
        const client = window.mqtt.connect(brokerUrls[brokerIdx], {
          clientId: this.localPlayerId,
          clean: true,
          connectTimeout: 4000,
          reconnectPeriod: 5000
        });
        this.mqttClient = client;

        client.on("connect", () => {
          connectedOnce = true;
          attempts = 0;
          this.transportMode = "Galaxy MQTT";
          client.subscribe("hattys-universe/v1/presence", { qos: 0 });
          client.subscribe("hattys-universe/v1/chat", { qos: 0 });
          client.subscribe("hattys-universe/v1/combat", { qos: 0 });
          this.updateOnlineBadge();
        });

        client.on("message", (topic, message) => {
          try {
            const data = JSON.parse(message.toString());
            if (topic === "hattys-universe/v1/chat") {
              this._handleIncomingChat(data);
            } else if (topic === "hattys-universe/v1/presence") {
              this._handleIncomingPresence(data);
            } else if (topic === "hattys-universe/v1/combat") {
              this._handleIncomingCombat(data);
            }
          } catch {}
        });

        client.on("error", () => {
          if (!connectedOnce && this.mqttClient === client) {
            try { client.end(true); } catch {}
            this.mqttClient = null;
            brokerIdx = (brokerIdx + 1) % brokerUrls.length;
            connect();
          }
        });
      } catch {
        this.mqttClient = null;
        this.transportMode = "Solo Mode";
        this.updateOnlineBadge();
      }
    };

    connect();
  }

  tick() {
    const now = Date.now();
    if (window.hasEnteredUniverse && now - this.lastBroadcast > 200) {
      const connected =
        (this.wsRelay && this.wsRelay.readyState === WebSocket.OPEN) ||
        (this.mqttClient && this.mqttClient.connected);
      if (connected) {
        this.lastBroadcast = now;
        this._publishPresenceNow();
      }
    }

    this.otherPlayers.forEach((player, id) => {
      if (now - player.lastSeen > 5000) {
        this._disposeShipMesh(player.mesh);
        this.otherPlayers.delete(id);
        this.updateOnlineBadge();
      } else {
        player.mesh.position.lerp(player.targetPos, 0.2);
        player.mesh.quaternion.slerp(player.targetQuat, 0.2);
      }
    });
  }
}
