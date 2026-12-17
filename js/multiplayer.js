import { makeShip, design, disposeShip } from "./spacecraft.js";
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
const LOOPBACK = new Set(["localhost","127.0.0.1","[::1]"]);
export function normalizeRelayAddress(value,pageProtocol=window.location.protocol) {
  try {
    const url=new URL(String(value??"").trim());
    if(url.username||url.password||url.hash||url.search||!url.hostname)return null;
    if(url.protocol!=="wss:"&&!(url.protocol==="ws:"&&pageProtocol!=="https:"&&LOOPBACK.has(url.hostname)))return null;
    return url.href;
  } catch { return null; }
}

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
    this.chatScope = "solo";
    this.recentChatIds = new Set();
    this.chatHistory = this._loadChatHistory();

    this.mqttClient = null;
    this.wsRelay = null;
    this.transportMode = "Solo Mode";
    this.lastBroadcast = 0;
    this.lastChatSentAt = 0;

    this.onlineBadgeEl = document.getElementById("online-explorers-badge");
    this.updateOnlineBadge();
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
      const raw = sessionStorage.getItem(CHAT_HISTORY_KEY+":"+this.chatScope);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.slice(-40) : [];
    } catch {
      return [];
    }
  }

  _saveChatHistory() {
    try {
      sessionStorage.setItem(CHAT_HISTORY_KEY+":"+this.chatScope, JSON.stringify(this.chatHistory.slice(-40)));
    } catch {}
  }

  _switchChatScope(scope) {
    if(this.chatScope===scope)return;
    this.chatScope=scope;
    this.recentChatIds.clear();
    this.chatHistory=this._loadChatHistory();
    document.querySelectorAll("#chat-messages .chat-msg-row").forEach(row=>row.remove());
    document.getElementById("chat-unread-dot")?.classList.add("hidden");
    this._renderStoredHistory();
  }
  
  _renderStoredHistory() {
    if (!this.chatHistory.length) return;
    this.chatHistory.forEach((msg) => {
      if (msg.mid) this.recentChatIds.add(msg.mid);
      this.appendChatMessage(msg, msg.id === this.localPlayerId, false, true);
    });
  }

  _bindChatInputs() {
    const modal = document.getElementById("name-modal");
    modal?.addEventListener("close", () => {
      if (modal.open) return;
      this.nameReturnFocus?.focus({ preventScroll: true });
      this.nameReturnFocus = null;
    });
    const modalInput = document.getElementById("modal-name-input");
    if (modalInput) {
      modalInput.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter" && !e.isComposing && !e.repeat) {
          e.preventDefault();
          this.savePilotNameFromModal();
        }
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
        if (e.key === "Escape") window.toggleChat();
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
    if (!clean || /^system$/i.test(clean) || clean === this.localCallsign) return;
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

  openNameModal(trigger = document.activeElement) {
    const modal = document.getElementById("name-modal");
    const input = document.getElementById("modal-name-input");
    if (!modal || modal.open) return;
    this.onResetMovement();
    AudioEngine.click();
    this.nameReturnFocus = trigger;
    if (input) input.value = this.localCallsign;
    modal.showModal();
    input?.focus({ preventScroll: true });
  }

  closeNameModal() {
    const modal = document.getElementById("name-modal");
    if (!modal?.open) return;
    AudioEngine.click();
    modal.close();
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
    const busy=this.transportMode==="Solo Mode"&&this.connectionPending===true;
    const shared=this.transportMode==="Private Relay";
    const online=this.transportMode!=="Solo Mode";
    if (this.onlineBadgeEl) this.onlineBadgeEl.textContent=online
      ? `🟢 ${count} Explorer${count>1?"s":""} Online`
      : busy?"🟡 Connecting…":"🟡 Solo Mode";
    const status=document.getElementById("chat-status");
    if(status)status.textContent=online
      ?shared?"Shared relay · Everyone on this relay can read chat.":"Public galaxy chat · Everyone on this comlink can read messages."
      :busy?"Connecting · Wait before sending a message.":this.customRelayUrl?"Shared relay unavailable · Chat isn’t sending.":"Offline · Messages stay in this tab.";
    const settings=document.getElementById("settings-comms-status");
    if(settings)settings.textContent=online
      ?(shared?"Connected to shared relay":"Public comlink")+` · ${count} explorer${count>1?"s":""} online`
      :busy?(this.customRelayUrl?"Connecting to shared relay…":"Connecting to public comlink…"):this.customRelayUrl?"Shared relay unavailable · Retrying when online.":"Solo Mode · No network connection.";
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
    if (mesh?.userData.combatRing) mesh.userData.combatRing.visible = Boolean(combat);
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

  _createShipMesh(name, combat = false, hp = 100, maxHp = 100, config) {
    const shipGroup = new THREE.Group();
    const hull = makeShip(config);
    shipGroup.add(hull);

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
      hull,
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
      msgBox.querySelector(".chat-msg-row").remove();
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
    if (this.connectionPending || (this.customRelayUrl && this.transportMode === "Solo Mode")) {
      // Keep the draft visible rather than pretending an offline send was delivered.
      const status=document.getElementById("chat-status");
      if(status)status.textContent="Not sent · Your draft is still here. Reconnect and try again.";
      return;
    }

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

  _handleIncomingChat(data, isHistory = false) {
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
    this.appendChatMessage(data, isMine, true, isHistory);

    const chatPanel = document.getElementById("chat-panel");
    if (!isHistory && !isMine && chatPanel && chatPanel.classList.contains("hidden")) {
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
    const qw = Number.isFinite(Number(data.qw)) ? Number(data.qw) : 1;
    const combat = Boolean(data.combat);
    const maxHp = Math.max(1, Number(data.maxHp) || 100);
    const hp = Number.isFinite(Number(data.hp)) ? Math.max(0, Math.min(maxHp, Number(data.hp))) : maxHp;
    const kills = Math.max(0, parseInt(data.kills, 10) || 0);
    const deaths = Math.max(0, parseInt(data.deaths, 10) || 0);

    const config = design(data.ship);
    const safeName = String(data.name || "").trim().slice(0, 20);
    const styleKey = JSON.stringify(config);
    let player = this.otherPlayers.get(data.id);
    if (!player) {
      const mesh = this._createShipMesh(safeName || "Explorer", combat, hp, maxHp, config);
      mesh.position.set(x, y, z);
      player = {
        id: data.id,
        mesh,
        styleKey,
        targetPos: new THREE.Vector3(x, y, z),
        targetQuat: new THREE.Quaternion(qx, qy, qz, qw).normalize(),
        lastSeen: Date.now(),
        name: safeName || "Explorer",
        combat,
        hp,
        maxHp,
        kills,
        deaths
      };
      mesh.visible = !(combat && hp <= 0);
      this.otherPlayers.set(data.id, player);
      this.updateOnlineBadge();
    } else {
      if (styleKey !== player.styleKey) {
        disposeShip(player.mesh.userData.hull);
        player.mesh.userData.hull = makeShip(config);
        player.mesh.add(player.mesh.userData.hull);
        player.styleKey = styleKey;
      }
      const newName = safeName || player.name;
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
      player.targetQuat.set(qx, qy, qz, qw).normalize();
      player.lastSeen = Date.now();
    }
    const room=data.nexus;
    player.nexus=room&&typeof room.zone==="string"&&Number.isFinite(room.x)&&Number.isFinite(room.z)
      ? {zone:room.zone,x:room.x,z:room.z,best:Number.isSafeInteger(room.best)&&room.best>0?room.best:0} : null;
  }

  _buildPresencePayload() {
    const cs = this.getCombatState ? this.getCombatState() : { combat: false, hp: 100, maxHp: 100, kills: 0, deaths: 0 };
    return JSON.stringify({
      type: "presence",
      ship: this.shipDesign,
      nexus: this.nexus || null,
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
    this._bindRelaySettings();
    window.addEventListener("online", () => {
      if (!this.wsRelay && !this.mqttClient) this.initConnection();
    });
    this.initConnection();
  }

  _bindRelaySettings() {
    const form=document.getElementById("settings-relay-form");
    const input=document.getElementById("settings-relay-url");
    const feedback=document.getElementById("settings-relay-feedback");
    if(!form||!input||!feedback)return;
    form.hidden=false;
    const save=url=>{
      try{
        if(url)localStorage.setItem(RELAY_STORAGE_KEY,url);
        else localStorage.removeItem(RELAY_STORAGE_KEY);
      }catch{}
      const page=new URL(location.href);
      page.searchParams.delete("relay");
      history.replaceState(history.state,"",page);
      this.selectedRelay=url;
      this.invalidRelay=false;
      this._resetConnection();
      this.initConnection();
    };
    form.addEventListener("submit",e=>{
      e.preventDefault();
      const relay=normalizeRelayAddress(input.value);
      if(!relay){
        feedback.textContent="Use a wss:// address without a password, query string or fragment. A local preview can use ws://localhost.";
        input.focus();
        return;
      }
      feedback.textContent="";
      save(relay);
    });
    document.getElementById("settings-public-comms")?.addEventListener("click",()=>{
      feedback.textContent="Switched to the public comlink. Remote fleet codes require a shared relay.";
      save(null);
    });
  }

  _resetConnection() {
    const ws=this.wsRelay,mqtt=this.mqttClient;
    clearTimeout(this.relayRetry);
    clearTimeout(this.publicRetry);
    this.wsRelay=null;this.mqttClient=null;
    try{ws?.close();}catch{}
    try{mqtt?.end(true);}catch{}
    this.fleetReady=false;
    this.onFleet?.({disconnected:true});
    this.times=null;this.onTimes?.(null);
    for(const player of this.otherPlayers.values())this._disposeShipMesh(player.mesh);
    this.otherPlayers.clear();
    this.transportMode="Solo Mode";
    this.connectionPending=false;
  }

  initConnection() {
    if(this.wsRelay||this.mqttClient)return;
    if(this.selectedRelay===undefined){
      const params=new URLSearchParams(window.location.search);
      const supplied=params.get("relay");
      let stored;
      try{
        if(supplied==="")localStorage.removeItem(RELAY_STORAGE_KEY);
        else stored=localStorage.getItem(RELAY_STORAGE_KEY);
      }catch{}
      this.selectedRelay=normalizeRelayAddress(supplied??stored);
      if(supplied&&this.selectedRelay){
        try{localStorage.setItem(RELAY_STORAGE_KEY,this.selectedRelay);}catch{}
      }
      // A malformed explicit or saved private relay never falls through to public chat.
      this.invalidRelay=Boolean((supplied??stored)&&!this.selectedRelay);
      if(this.invalidRelay){
        const feedback=document.getElementById("settings-relay-feedback");
        if(feedback)feedback.textContent="Relay address couldn’t be used. Enter a secure relay or choose Use public comlink.";
      }
    }
    this.customRelayUrl=this.selectedRelay||null;
    const input=document.getElementById("settings-relay-url");
    if(input)input.value=this.customRelayUrl||"";
    if(this.invalidRelay&&!this.customRelayUrl){this.updateOnlineBadge();return;}
    if(navigator.onLine===false){this.updateOnlineBadge();return;}
    this.connectionPending=true;
    this.updateOnlineBadge();
    if(this.customRelayUrl)this._connectCustomRelay(this.customRelayUrl);
    else this._connectMQTT();
  }

  _connectCustomRelay(url) {
    this.customRelayUrl = url;
    try {
      const ws = new WebSocket(url);
      this.wsRelay = ws;
      const timeout=setTimeout(()=>{if(this.wsRelay===ws&&ws.readyState===WebSocket.CONNECTING)ws.close();},7000);
      ws.addEventListener("open", () => {
        clearTimeout(timeout);
        if(this.wsRelay!==ws)return;
        this._switchChatScope(url);
        this.connectionPending=false;
        ws.send(JSON.stringify({type:"fleet",action:"hello",sent:Date.now()}));
        ws.send(JSON.stringify({type:"standings"}));
        this.transportMode = "Private Relay";
        this.updateOnlineBadge();
        this._publishPresenceNow();
      });
      ws.addEventListener("message", (ev) => {
        if(this.wsRelay!==ws)return;
        try {
          const data = JSON.parse(ev.data);
          if(data.type==="fleet"){
            if(this.wsRelay!==ws)return;
            if(data.ready){
              this.fleetReady=true;
              this.fleetOffset=data.stamp-(Date.now()+data.sent)/2;
            }
            this.onFleet?.(data);
          }else if(data.type==="standings"&&Array.isArray(data.times)){
            this.times=data.times.slice(0,10);
            this.onTimes?.(this.times);
          } else if (data.type === "history" && Array.isArray(data.messages)) {
            data.messages.forEach((m) => this._handleIncomingChat(m, true));
          } else if (data.type === "chat") {
            this._handleIncomingChat(data);
          } else if (data.type === "presence") {
            this._handleIncomingPresence(data);
          } else if (data.type === "combat") {
            this._handleIncomingCombat(data);
          }
        } catch {}
      });
      ws.addEventListener("close", () => {
        clearTimeout(timeout);
        if (this.wsRelay !== ws) return;
        this.wsRelay=null;
        this._resetConnection();
        this.updateOnlineBadge();
        // A chosen relay never falls back to a public room.
        this.relayRetry=setTimeout(()=>{
          if(this.selectedRelay===url&&navigator.onLine!==false&&!this.wsRelay&&!this.mqttClient)this.initConnection();
        },5000);
      });
    } catch {
      this.connectionPending=false;
      this.transportMode = "Solo Mode";
      this.updateOnlineBadge();
    }
  }

  _connectMQTT() {
    if (this.mqttClient) return;
    if (typeof window.mqtt === "undefined") {
      this.connectionPending=false;
      this.transportMode="Solo Mode";
      this.updateOnlineBadge();
      return;
    }

    const brokerUrls=["wss://broker.emqx.io:8084/mqtt","wss://broker.hivemq.com:8884/mqtt"];
    let attempt=0;
    const connect=()=>{
      if(this.selectedRelay||navigator.onLine===false)return;
      if(attempt>=brokerUrls.length*2){
        this.connectionPending=false;
        this.transportMode="Solo Mode";
        this.updateOnlineBadge();
        this.publicRetry=setTimeout(()=>{if(!this.selectedRelay&&!this.mqttClient)this.initConnection();},30000);
        return;
      }
      const broker=brokerUrls[attempt++%brokerUrls.length];
      this.connectionPending=true;
      this.updateOnlineBadge();
      let client;
      let timeout;
      const failed=()=>{
        clearTimeout(timeout);
        if(this.mqttClient!==client)return;
        this.mqttClient=null;
        try{client.end(true);}catch{}
        for(const pilot of this.otherPlayers.values())this._disposeShipMesh(pilot.mesh);
        this.otherPlayers.clear();
        this.connectionPending=false;
        this.transportMode="Solo Mode";
        this.updateOnlineBadge();
        this.publicRetry=setTimeout(connect,850);
      };
      try{
        client=window.mqtt.connect(broker,{clientId:this.localPlayerId,clean:true,connectTimeout:4500,reconnectPeriod:0});
        this.mqttClient=client;
        timeout=setTimeout(failed,6500);
        client.on("connect",()=>{
          if(this.mqttClient!==client)return;
          client.subscribe(["hattys-universe/v1/presence","hattys-universe/v1/chat","hattys-universe/v1/combat"],{qos:0},(error,grants)=>{
            if(this.mqttClient!==client)return;
            if(error||!Array.isArray(grants)||grants.length!==3||grants.some(grant=>grant.qos>2)){failed();return;}
            clearTimeout(timeout);
            attempt=0;
            this._switchChatScope("public:"+broker);
            this.connectionPending=false;
            this.transportMode="Galaxy MQTT";
            this.updateOnlineBadge();
            this._publishPresenceNow();
          });
        });
        client.on("message",(topic,message)=>{
          if(this.mqttClient!==client||this.transportMode!=="Galaxy MQTT")return;
          try{
            const data=JSON.parse(message.toString());
            if(topic==="hattys-universe/v1/chat")this._handleIncomingChat(data);
            else if(topic==="hattys-universe/v1/presence")this._handleIncomingPresence(data);
            else if(topic==="hattys-universe/v1/combat")this._handleIncomingCombat(data);
          }catch{}
        });
        client.on("close",failed);
        client.on("error",failed);
      }catch{
        this.mqttClient=null;
        this.publicRetry=setTimeout(connect,850);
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
