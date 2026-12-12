/**
 * Optional Standalone WebSocket Multiplayer & Chat Relay Server for Hatty's Universe
 *
 * Usage:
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

const wss = new WebSocketServer({ port: PORT, maxPayload: MAX_PAYLOAD_BYTES });
const clients = new Set();
const chatHistory = [];

console.log(`🌌 Hatty's Universe Multiplayer Relay active on port ${PORT}`);

wss.on("connection", (ws) => {
  ws._lastChatAt = 0;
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

    if (parsed.type === "chat") {
      const now = Date.now();
      if (now - ws._lastChatAt < CHAT_COOLDOWN_MS) return;
      ws._lastChatAt = now;

      const cleanMsg = {
        type: "chat",
        mid: String(parsed.mid || `${now}-${Math.random().toString(36).slice(2, 7)}`).slice(0, 64),
        id: String(parsed.id || "anon").slice(0, 32),
        name: String(parsed.name || "Explorer").slice(0, 20),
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
    clients.delete(ws);
    console.log(`Explorer departed. Total online: ${clients.size}`);
  });

  ws.on("error", (err) => {
    console.error("WebSocket client error:", err.message);
  });
});
