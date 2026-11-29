// Interactive Tactical Galaxy Radar (hover labels + click-to-warp + sector coloring)

import * as THREE from "three";
import { SECTORS } from "./planets-data.js";

export class GalaxyRadar {
  constructor({ canvas, labelEl, planets, otherPlayers, getDrones, camera, getActiveTarget, onSelectPlanet }) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext("2d") : null;
    this.labelEl = labelEl;
    this.planets = planets;
    this.otherPlayers = otherPlayers;
    this.getDrones = getDrones || (() => []);
    this.camera = camera;
    this.getActiveTarget = getActiveTarget;
    this.onSelectPlanet = onSelectPlanet;

    this.scale = 0.08;
    this.sweep = 0;
    this.hoveredPlanet = null;
    this.projected = []; // { planet, rx, ry }
    this._tmpVec = new THREE.Vector3();
    this._fwdVec = new THREE.Vector3();

    this._bindEvents();
  }

  _getCanvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
    const cy = ((e.clientY - rect.top) / rect.height) * this.canvas.height;
    return { cx, cy };
  }

  _findNearest(cx, cy, maxDist = 11) {
    let best = null;
    let bestDist = maxDist;
    for (let i = 0; i < this.projected.length; i++) {
      const item = this.projected[i];
      const d = Math.hypot(item.rx - cx, item.ry - cy);
      if (d < bestDist) {
        bestDist = d;
        best = item.planet;
      }
    }
    return best;
  }

  _bindEvents() {
    if (!this.canvas) return;
    this.canvas.addEventListener("mousemove", (e) => {
      const { cx, cy } = this._getCanvasCoords(e);
      const hit = this._findNearest(cx, cy, 10);
      this.hoveredPlanet = hit;
      this.canvas.style.cursor = hit ? "pointer" : "crosshair";
      if (this.labelEl) {
        this.labelEl.textContent = hit ? `🎯 ${hit.userData.label}` : "GALAXY RADAR";
      }
    });

    this.canvas.addEventListener("mouseleave", () => {
      this.hoveredPlanet = null;
      this.canvas.style.cursor = "crosshair";
      if (this.labelEl) this.labelEl.textContent = "GALAXY RADAR";
    });

    this.canvas.addEventListener("click", (e) => {
      e.stopPropagation();
      const rect = this.canvas.getBoundingClientRect();
      const { cx, cy } = this._getCanvasCoords(e);
      const hitRadius = rect.width > 0 ? Math.max(13, 18 * (this.canvas.width / rect.width)) : 13;
      const hit = this._findNearest(cx, cy, hitRadius);
      if (hit && this.onSelectPlanet) {
        this.onSelectPlanet(hit);
      }
    });
  }

  draw(dt) {
    const ctx = this.ctx;
    if (!ctx) return;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const half = W / 2;

    ctx.clearRect(0, 0, W, H);

    // Concentric range rings
    ctx.strokeStyle = "rgba(56, 189, 248, 0.24)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(half, half, half * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(half, half, half * 0.8, 0, Math.PI * 2);
    ctx.stroke();

    // Crosshairs
    ctx.beginPath();
    ctx.moveTo(half, 10);
    ctx.lineTo(half, H - 10);
    ctx.moveTo(10, half);
    ctx.lineTo(W - 10, half);
    ctx.stroke();

    // Sweeping scanner line
    this.sweep += dt * 2.1;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.42)";
    ctx.beginPath();
    ctx.moveTo(half, half);
    ctx.lineTo(half + Math.cos(this.sweep) * (half - 10), half + Math.sin(this.sweep) * (half - 10));
    ctx.stroke();

    // Project & draw planets colored by sector
    const activeTarget = this.getActiveTarget ? this.getActiveTarget() : null;
    this.projected.length = 0;

    for (let i = 0; i < this.planets.length; i++) {
      const p = this.planets[i];
      p.getWorldPosition(this._tmpVec);
      const rx = half + this._tmpVec.x * this.scale;
      const ry = half + this._tmpVec.z * this.scale;
      if (rx >= 6 && rx <= W - 6 && ry >= 6 && ry <= H - 6) {
        this.projected.push({ planet: p, rx, ry });
        const sec = SECTORS[p.userData.sectorKey];
        const fill = p.userData.isSun
          ? "#facc15"
          : (sec ? sec.color : "#c084fc");

        const isHovered = this.hoveredPlanet === p;
        const isLocked = activeTarget === p;

        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(rx, ry, p.userData.isSun ? 3.8 : (p.userData.isMoon ? 1.5 : (isHovered ? 3.6 : 2.4)), 0, Math.PI * 2);
        ctx.fill();

        if (isLocked || isHovered) {
          ctx.strokeStyle = isHovered ? "#ffffff" : "#38bdf8";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(rx, ry, isHovered ? 6.5 : 5.5 + Math.sin(this.sweep * 3) * 1.2, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    // Other online explorers (emerald) & active combat fighters (pulsing crimson)
    this.otherPlayers.forEach((player) => {
      const rx = half + player.mesh.position.x * this.scale;
      const ry = half + player.mesh.position.z * this.scale;
      if (rx >= 6 && rx <= W - 6 && ry >= 6 && ry <= H - 6) {
        if (player.combat && player.hp > 0) {
          ctx.fillStyle = "#f43f5e";
          ctx.beginPath();
          ctx.arc(rx, ry, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "rgba(251, 113, 133, 0.85)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(rx, ry, 6.2 + Math.sin(this.sweep * 4) * 1.4, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = "#4ade80";
          ctx.beginPath();
          ctx.arc(rx, ry, 3.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    // AI Practice Drones (amber diamonds)
    const drones = this.getDrones ? this.getDrones() : [];
    for (let i = 0; i < drones.length; i++) {
      const dr = drones[i];
      if (!dr || dr.hp <= 0) continue;
      const rx = half + dr.mesh.position.x * this.scale;
      const ry = half + dr.mesh.position.z * this.scale;
      if (rx >= 6 && rx <= W - 6 && ry >= 6 && ry <= H - 6) {
        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.moveTo(rx, ry - 4);
        ctx.lineTo(rx + 4, ry);
        ctx.lineTo(rx, ry + 4);
        ctx.lineTo(rx - 4, ry);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Local ship + heading cone
    const px = half + this.camera.position.x * this.scale;
    const py = half + this.camera.position.z * this.scale;
    if (px >= 6 && px <= W - 6 && py >= 6 && py <= H - 6) {
      this._fwdVec.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + this._fwdVec.x * 10, py + this._fwdVec.z * 10);
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
