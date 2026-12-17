/**
 * Optional Standalone WebSocket Multiplayer & Chat Relay Server for Hatty's Universe
 *
 * Usage (requires Node 22.12+ or Bun):
 *   npm init -y
 *   npm install ws
 *   node server.js
 *
 * Client connects automatically when loaded with ?relay=wss://your-relay-host
 * Features: Live 3D ship presence broadcast, rolling 50-message chat history,
 * basic payload size limits, and per-client chat rate limiting.
 */

const { WebSocketServer } = require("ws");

const PORT = process.env.PORT || 8080;
const MAX_PAYLOAD_BYTES = 2048;
const MAX_HISTORY = 50;
const CHAT_COOLDOWN_MS = 600;

const wss = new WebSocketServer({ port: Number(PORT), ...(process.env.RELAY_HOST ? { host: process.env.RELAY_HOST } : {}), maxPayload: MAX_PAYLOAD_BYTES });
const clients = new Set();
let fleets;
function fleetMessage(peer,data){
  if(!fleets){
    const {fleetService}=require("./js/fleet-room.js");
    fleets=fleetService((client,payload)=>{
      if(client.readyState===1)client.send(JSON.stringify(payload));
    });
  }
  fleets.handle(peer,data);
}
const chatHistory = [];
const fs = require("node:fs");
const scorePath = process.env.ORBIT_SCORES || "orbit-times.json";
const validTime = t => Number.isInteger(t?.ms) && t.ms >= 16000 && t.ms <= 60000 &&
  typeof t.name === "string" && t.name.length > 0 && t.name.length <= 20;
let times = [];
try {
  const saved=JSON.parse(fs.readFileSync(scorePath,"utf8"));
  times=saved.filter(validTime).sort((a,b)=>a.ms-b.ms).slice(0,10);
} catch (err) {
  if(err.code!=="ENOENT")console.warn?.("Race times unavailable",err.message);
}
function sendBoard(ws){
  if(ws.readyState===1)ws.send(JSON.stringify({type:"standings",times}));
}

wss.on("listening",()=>console.log(`🌌 Hatty's Universe Multiplayer Relay active on port ${wss.address().port}`));
wss.on("error",err=>{
  console.error("Relay unavailable:",err.message);
  process.exitCode=1;
});

wss.on("connection", (ws) => {
  ws._lastChatAt = 0;
  ws._alive = true;
  ws._rateStart = Date.now();
  ws._rateCount = 0;
  if (typeof ws.on === "function") ws.on("pong", () => { ws._alive = true; });
  clients.add(ws);
  console.log(`🛰️ Explorer connected. Total online: ${clients.size}`);

  if (chatHistory.length > 0 && ws.readyState === 1) {
    ws.send(JSON.stringify({ type: "history", messages: chatHistory }));
  }

  ws.on("message", (rawMessage) => {
    const str = rawMessage.toString("utf8");
    if (str.length > MAX_PAYLOAD_BYTES) return;

    let parsed;
    try {
      parsed = JSON.parse(str);
    } catch {
      return;
    }

    if (!parsed || typeof parsed !== "object") return;
    const activityTime=Date.now();
    if(activityTime-ws._rateStart>1000){ws._rateStart=activityTime;ws._rateCount=0;}
    if(++ws._rateCount>45)return;
    if(parsed.type==="fleet"){fleetMessage(ws,parsed);return;}
    if(parsed.type==="presence")fleets?.presence(ws,parsed);
    if(parsed.type==="standings"){
      sendBoard(ws);return;
    }
    if(parsed.type==="lap"){
      const now=Date.now();
      if(now-(ws._lastLap||0)<15000 || !validTime(parsed))return;
      const name=parsed.name.trim();
      if(!name)return;
      ws._lastLap=now;
      const same=t=>t.name.toLowerCase()===name.toLowerCase();
      if(times.some(t=>same(t)&&t.ms<=parsed.ms)){sendBoard(ws);return;}
      const next=[...times.filter(t=>!same(t)),{name,ms:parsed.ms}].sort((a,b)=>a.ms-b.ms).slice(0,10);
      if(JSON.stringify(next)!==JSON.stringify(times)){
        times=next;
        try{
          fs.writeFileSync(scorePath+".tmp",JSON.stringify(times));
          fs.renameSync(scorePath+".tmp",scorePath);
        }catch(err){console.warn?.("Could not save race times",err.message);}
      }
      clients.forEach(sendBoard);return;
    }
    if (parsed.type === "chat") {
      const now = Date.now();
      if (now - ws._lastChatAt < CHAT_COOLDOWN_MS) return;
      ws._lastChatAt = now;

      const rawName = String(parsed.name || "Explorer").trim().slice(0, 20);
      const safeName = !rawName || /^system$/i.test(rawName) ? "Explorer" : rawName;
      const cleanMsg = {
        type: "chat",
        mid: String(parsed.mid || `${now}-${Math.random().toString(36).slice(2, 7)}`).slice(0, 64),
        id: String(parsed.id || "anon").slice(0, 32),
        name: safeName,
        text: String(parsed.text || "").trim().slice(0, 240),
        time: String(parsed.time || "").slice(0, 16)
      };
      if (!cleanMsg.text) return;

      chatHistory.push(cleanMsg);
      if (chatHistory.length > MAX_HISTORY) chatHistory.shift();

      const out = JSON.stringify(cleanMsg);
      for (const client of clients) {
        if (client !== ws && client.readyState === 1) {
          client.send(out);
        }
      }
      return;
    }

    if (parsed.type === "presence" || parsed.type === "combat") {
      for (const client of clients) {
        if (client !== ws && client.readyState === 1) {
          client.send(str);
        }
      }
    }
  });

  ws.on("close", () => {
    fleets?.leave(ws);
    clients.delete(ws);
    console.log(`Explorer departed. Total online: ${clients.size}`);
  });

  ws.on("error", (err) => {
    console.error("WebSocket client error:", err.message);
  });
});

if (typeof setInterval === "function") {
  const hb = setInterval(() => {
    for (const ws of clients) {
      if (ws._alive === false) {
        try { ws.terminate?.(); } catch {}
        clients.delete(ws);
        fleets?.leave(ws);
        continue;
      }
      ws._alive = false;
      try { ws.ping?.(); } catch {}
    }
  }, 30000);
  hb.unref?.();
}
