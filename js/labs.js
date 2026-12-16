// Built-In Interactive Playable Labs & Mini-Games inside Hatty's Universe
// 1) Stellar Assault (Playable Arcade Space Shooter)
// 2) Trippy (Interactive Psychedelic Optical Visualizer)
// 3) Neural-Mesh (Interactive Neural Topology & Synaptic Firing Sandbox)
// 4) The AI Hub (Interactive AI Cluster Launcher Deck)

import { AudioEngine } from "./audio.js";

export class InteractiveLabs {
  constructor({ passport, getPlanets, onWarpToPlanet, onDiscoverWorld }) {
    this.passport = passport;
    this.getPlanets = getPlanets;
    this.onWarpToPlanet = onWarpToPlanet;
    this.onDiscoverWorld = onDiscoverWorld || (() => {});

    this.modal = document.getElementById("lab-modal");
    this.titleEl = document.getElementById("lab-title");
    this.subtitleEl = document.getElementById("lab-subtitle");
    this.stageEl = document.getElementById("lab-stage");
    this.controlsEl = document.getElementById("lab-controls");

    this.activeLab = null;
    this.rafId = null;
    this.cleanupFns = [];
  }

  isOpen() {
    return Boolean(this.modal && this.modal.classList.contains("open"));
  }

  open(labId) {
    if (!this.modal || !this.stageEl) return;
    if (typeof window.exitUniverseMouseLook === "function") window.exitUniverseMouseLook();
    if (!this.isOpen()) this.returnFocus = document.activeElement;
    this.close(true);
    this.activeLab = labId;
    this.onLaunch?.(labId);
    this.stageEl.replaceChildren();
    this.controlsEl.replaceChildren();
    this.modal.classList.add("open");
    this.modal.querySelector(".holo-close")?.focus();
    AudioEngine.ping();

    if (labId === "stellar-assault") {
      this._mountStellarAssault();
    } else if (labId === "trippy") {
      this._mountTrippy();
    } else if (labId === "neural-mesh") {
      this._mountNeuralMesh();
    } else if (labId === "ai-hub") {
      this._mountAIHub();
    }
  }

  close(silent = false) {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.cleanupFns.forEach((fn) => {
      try {
        fn();
      } catch {}
    });
    this.cleanupFns = [];
    this.activeLab = null;
    if (this.modal) this.modal.classList.remove("open");
    if (!silent) {
      this.returnFocus?.focus();
      this.returnFocus = null;
      AudioEngine.click();
    }
  }

  _addListener(target, evt, handler, opts) {
    target.addEventListener(evt, handler, opts);
    this.cleanupFns.push(() => target.removeEventListener(evt, handler, opts));
  }

  // ══════════════════════════════════════════════════
  // 1. STELLAR ASSAULT — Playable Arcade Space Shooter
  // ══════════════════════════════════════════════════
  _mountStellarAssault() {
    this.titleEl.textContent = "🕹️ STELLAR ASSAULT";
    this.subtitleEl.textContent = "Move with Mouse / Touch or WASD / Arrows • Auto-fire enabled • Blast enemies & bosses!";

    const canvas = document.createElement("canvas");
    canvas.className = "lab-canvas";
    this.stageEl.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    const hudBar = document.createElement("div");
    hudBar.className = "lab-hud-strip";
    const scoreSpan = document.createElement("span");
    const waveSpan = document.createElement("span");
    const shieldSpan = document.createElement("span");
    const hiSpan = document.createElement("span");
    const restartBtn = document.createElement("button");
    restartBtn.className = "lab-ctrl-btn";
    restartBtn.textContent = "↻ Restart";
    hudBar.append(scoreSpan, waveSpan, shieldSpan, hiSpan, restartBtn);
    this.controlsEl.appendChild(hudBar);

    let W = 800;
    let H = 480;
    const resize = () => {
      const rect = this.stageEl.getBoundingClientRect();
      W = Math.max(320, Math.floor(rect.width));
      H = Math.max(280, Math.floor(rect.height));
      canvas.width = W;
      canvas.height = H;
    };
    resize();
    this._addListener(window, "resize", resize);

    let state = null;
    const keys = {};
    let pointerX = null;
    let pointerY = null;

    const resetGame = () => {
      state = {
        running: true,
        gameOver: false,
        score: 0,
        highScore: this.passport.getStellarHighScore(),
        wave: 1,
        hp: 5,
        maxHp: 5,
        rapidTimer: 0,
        invuln: 0,
        fireCooldown: 0,
        spawnTimer: 0.6,
        waveKills: 0,
        bossActive: false,
        player: { x: W / 2, y: H - 56, vx: 0, vy: 0 },
        bullets: [],
        enemyBullets: [],
        enemies: [],
        powerups: [],
        particles: [],
        stars: Array.from({ length: 75 }, () => ({
          x: Math.random() * W,
          y: Math.random() * H,
          s: 0.6 + Math.random() * 1.8,
          v: 40 + Math.random() * 110
        }))
      };
      updateHud();
    };

    const updateHud = () => {
      scoreSpan.textContent = `SCORE: ${state.score}`;
      waveSpan.textContent = `WAVE: ${state.wave}${state.bossActive ? " (BOSS)" : ""}`;
      shieldSpan.textContent = `SHIELD: ${"💙".repeat(Math.max(0, state.hp)) || "💀"}`;
      hiSpan.textContent = `BEST: ${state.highScore}`;
    };

    const spawnParticles = (x, y, color, count = 14) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 170;
        state.particles.push({
          x, y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0.4 + Math.random() * 0.35,
          maxLife: 0.75,
          color,
          r: 1.5 + Math.random() * 2.6
        });
      }
    };

    const spawnEnemy = () => {
      if (state.bossActive) return;
      const isBossWave = state.wave % 3 === 0 && state.waveKills >= 8;
      if (isBossWave) {
        state.bossActive = true;
        state.enemies.push({
          boss: true,
          x: W / 2,
          y: -50,
          targetY: 85,
          vx: 105 + state.wave * 10,
          r: 36,
          hp: 18 + state.wave * 6,
          maxHp: 18 + state.wave * 6,
          fireCd: 1.1,
          color: "#f43f5e"
        });
        updateHud();
        return;
      }

      const type = Math.random() < 0.4 ? "drone" : "asteroid";
      state.enemies.push({
        boss: false,
        type,
        x: 30 + Math.random() * (W - 60),
        y: -26,
        vx: (Math.random() - 0.5) * (type === "drone" ? 110 : 60),
        vy: (type === "drone" ? 105 : 85) + state.wave * 12 + Math.random() * 45,
        r: type === "drone" ? 16 : 15 + Math.random() * 10,
        hp: type === "drone" ? 2 + Math.floor(state.wave / 3) : 1 + Math.floor(state.wave / 4),
        fireCd: 1.2 + Math.random() * 1.4,
        rot: Math.random() * Math.PI * 2,
        rotSpd: (Math.random() - 0.5) * 4,
        color: type === "drone" ? "#a855f7" : "#fb923c"
      });
    };

    restartBtn.addEventListener("click", () => {
      AudioEngine.click();
      resetGame();
    });

    this._addListener(window, "keydown", (e) => {
      if (!this.isOpen()) return;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) {
        e.preventDefault();
        e.stopPropagation();
        keys[e.code] = true;
      }
    }, true);
    this._addListener(window, "keyup", (e) => {
      keys[e.code] = false;
    }, true);

    const setPointerFromEvent = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      pointerX = ((clientX - rect.left) / rect.width) * W;
      pointerY = ((clientY - rect.top) / rect.height) * H;
    };

    this._addListener(canvas, "mousemove", (e) => setPointerFromEvent(e.clientX, e.clientY));
    this._addListener(canvas, "mouseleave", () => { pointerX = null; pointerY = null; });
    this._addListener(canvas, "touchstart", (e) => {
      if (e.touches[0]) {
        setPointerFromEvent(e.touches[0].clientX, e.touches[0].clientY - 26);
        if (state.gameOver) resetGame();
      }
    }, { passive: true });
    this._addListener(canvas, "touchmove", (e) => {
      if (e.touches[0]) setPointerFromEvent(e.touches[0].clientX, e.touches[0].clientY - 26);
    }, { passive: true });
    this._addListener(canvas, "click", () => {
      if (state.gameOver) resetGame();
    });

    resetGame();
    let lastTs = performance.now();

    const loop = (ts) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      // Deep space background
      ctx.fillStyle = "#030712";
      ctx.fillRect(0, 0, W, H);

      // Scrolling starfield
      state.stars.forEach((st) => {
        st.y += st.v * dt;
        if (st.y > H) {
          st.y = 0;
          st.x = Math.random() * W;
        }
        ctx.fillStyle = "rgba(186, 230, 253, 0.75)";
        ctx.fillRect(st.x, st.y, st.s, st.s * 2.2);
      });

      if (!state.gameOver) {
        // Player movement
        const spd = 330;
        let dx = 0;
        let dy = 0;
        if (keys.KeyA || keys.ArrowLeft) dx -= 1;
        if (keys.KeyD || keys.ArrowRight) dx += 1;
        if (keys.KeyW || keys.ArrowUp) dy -= 1;
        if (keys.KeyS || keys.ArrowDown) dy += 1;
        if (dx || dy) {
          const len = Math.hypot(dx, dy);
          state.player.x += (dx / len) * spd * dt;
          state.player.y += (dy / len) * spd * dt;
        } else if (pointerX !== null && pointerY !== null) {
          state.player.x += (pointerX - state.player.x) * Math.min(1, dt * 14);
          state.player.y += (pointerY - state.player.y) * Math.min(1, dt * 14);
        }
        state.player.x = Math.max(22, Math.min(W - 22, state.player.x));
        state.player.y = Math.max(36, Math.min(H - 26, state.player.y));

        if (state.invuln > 0) state.invuln -= dt;
        if (state.rapidTimer > 0) state.rapidTimer -= dt;

        // Auto-fire plasma lasers
        state.fireCooldown -= dt;
        const rate = state.rapidTimer > 0 ? 0.1 : 0.19;
        if (state.fireCooldown <= 0) {
          state.fireCooldown = rate;
          AudioEngine.laser();
          if (state.rapidTimer > 0) {
            state.bullets.push({ x: state.player.x - 10, y: state.player.y - 14, vx: -20, vy: -580 });
            state.bullets.push({ x: state.player.x, y: state.player.y - 18, vx: 0, vy: -600 });
            state.bullets.push({ x: state.player.x + 10, y: state.player.y - 14, vx: 20, vy: -580 });
          } else {
            state.bullets.push({ x: state.player.x - 7, y: state.player.y - 14, vx: 0, vy: -560 });
            state.bullets.push({ x: state.player.x + 7, y: state.player.y - 14, vx: 0, vy: -560 });
          }
        }

        // Spawn enemies
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          spawnEnemy();
          state.spawnTimer = Math.max(0.32, 1.05 - state.wave * 0.06);
        }

        // Update bullets
        for (let i = state.bullets.length - 1; i >= 0; i--) {
          const b = state.bullets[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.y < -20) state.bullets.splice(i, 1);
        }

        for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
          const eb = state.enemyBullets[i];
          eb.x += eb.vx * dt;
          eb.y += eb.vy * dt;
          if (eb.y > H + 20 || eb.x < -20 || eb.x > W + 20) {
            state.enemyBullets.splice(i, 1);
            continue;
          }
          if (state.invuln <= 0 && Math.hypot(eb.x - state.player.x, eb.y - state.player.y) < 18) {
            state.enemyBullets.splice(i, 1);
            state.hp -= 1;
            state.invuln = 1.0;
            AudioEngine.explosion();
            spawnParticles(state.player.x, state.player.y, "#38bdf8", 16);
            if (state.hp <= 0) {
              state.gameOver = true;
              state.highScore = this.passport.setStellarHighScore(state.score);
            }
            updateHud();
          }
        }

        // Update enemies & collisions
        for (let i = state.enemies.length - 1; i >= 0; i--) {
          const en = state.enemies[i];
          if (en.boss) {
            if (en.y < en.targetY) en.y += 95 * dt;
            else {
              en.x += en.vx * dt;
              if (en.x < 55) { en.x = 55; en.vx = Math.abs(en.vx); }
              else if (en.x > W - 55) { en.x = W - 55; en.vx = -Math.abs(en.vx); }
            }
            en.fireCd -= dt;
            if (en.fireCd <= 0) {
              en.fireCd = Math.max(0.55, 1.15 - state.wave * 0.05);
              for (let k = -2; k <= 2; k++) {
                state.enemyBullets.push({ x: en.x, y: en.y + 24, vx: k * 75, vy: 250 });
              }
            }
          } else {
            en.x += en.vx * dt;
            en.y += en.vy * dt;
            en.rot += en.rotSpd * dt;
            if (en.x < 20) { en.x = 20; en.vx = Math.abs(en.vx); }
            else if (en.x > W - 20) { en.x = W - 20; en.vx = -Math.abs(en.vx); }
            if (en.type === "drone") {
              en.fireCd -= dt;
              if (en.fireCd <= 0 && en.y > 20 && en.y < H * 0.65) {
                en.fireCd = 1.7;
                state.enemyBullets.push({ x: en.x, y: en.y + 14, vx: 0, vy: 270 });
              }
            }
            if (en.y > H + 40) {
              state.enemies.splice(i, 1);
              continue;
            }
          }

          // Bullet hits
          let destroyed = false;
          for (let j = state.bullets.length - 1; j >= 0; j--) {
            const b = state.bullets[j];
            if (Math.hypot(b.x - en.x, b.y - en.y) < en.r + 5) {
              state.bullets.splice(j, 1);
              en.hp -= 1;
              spawnParticles(b.x, b.y, "#38bdf8", 4);
              if (en.hp <= 0) {
                destroyed = true;
                AudioEngine.explosion();
                spawnParticles(en.x, en.y, en.color, en.boss ? 42 : 16);
                const pts = en.boss ? 500 : (en.type === "drone" ? 120 : 60);
                state.score += pts;
                state.highScore = this.passport.setStellarHighScore(state.score);
                state.waveKills += 1;
                if (en.boss) {
                  state.bossActive = false;
                  state.wave += 1;
                  state.waveKills = 0;
                  state.powerups.push({ x: en.x, y: en.y, vy: 85, kind: "shield" });
                } else if (state.waveKills >= 12 && state.wave % 3 !== 0) {
                  state.wave += 1;
                  state.waveKills = 0;
                }
                if (!en.boss && Math.random() < 0.14) {
                  state.powerups.push({
                    x: en.x,
                    y: en.y,
                    vy: 90,
                    kind: Math.random() < 0.6 ? "rapid" : "shield"
                  });
                }
                state.enemies.splice(i, 1);
                updateHud();
                break;
              }
            }
          }
          if (destroyed) continue;

          // Ship collision
          if (state.invuln <= 0 && Math.hypot(en.x - state.player.x, en.y - state.player.y) < en.r + 14) {
            if (!en.boss) state.enemies.splice(i, 1);
            state.hp -= 1;
            state.invuln = 1.1;
            AudioEngine.explosion();
            spawnParticles(state.player.x, state.player.y, "#f43f5e", 22);
            if (state.hp <= 0) {
              state.gameOver = true;
              state.highScore = this.passport.setStellarHighScore(state.score);
            }
            updateHud();
          }
        }

        // Powerups
        for (let i = state.powerups.length - 1; i >= 0; i--) {
          const pu = state.powerups[i];
          pu.y += pu.vy * dt;
          if (pu.y > H + 20) {
            state.powerups.splice(i, 1);
            continue;
          }
          if (Math.hypot(pu.x - state.player.x, pu.y - state.player.y) < 24) {
            AudioEngine.discover();
            if (pu.kind === "rapid") state.rapidTimer = 7.5;
            else state.hp = Math.min(state.maxHp, state.hp + 1);
            state.powerups.splice(i, 1);
            updateHud();
          }
        }
      }

      // Particles
      for (let i = state.particles.length - 1; i >= 0; i--) {
        const pt = state.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) {
          state.particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Draw powerups
      state.powerups.forEach((pu) => {
        ctx.fillStyle = pu.kind === "rapid" ? "#facc15" : "#38bdf8";
        ctx.beginPath();
        ctx.arc(pu.x, pu.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#020617";
        ctx.font = "bold 12px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(pu.kind === "rapid" ? "⚡" : "+", pu.x, pu.y + 1);
      });

      // Draw lasers
      ctx.fillStyle = state.rapidTimer > 0 ? "#fde047" : "#38bdf8";
      state.bullets.forEach((b) => ctx.fillRect(b.x - 2, b.y - 8, 4, 14));
      ctx.fillStyle = "#fb7185";
      state.enemyBullets.forEach((b) => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw enemies
      state.enemies.forEach((en) => {
        ctx.save();
        ctx.translate(en.x, en.y);
        if (en.boss) {
          ctx.fillStyle = "#be123c";
          ctx.strokeStyle = "#fda4af";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(0, -32);
          ctx.lineTo(44, -6);
          ctx.lineTo(30, 28);
          ctx.lineTo(-30, 28);
          ctx.lineTo(-44, -6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Boss HP bar
          ctx.fillStyle = "rgba(15,23,42,0.85)";
          ctx.fillRect(-38, -46, 76, 7);
          ctx.fillStyle = "#f43f5e";
          ctx.fillRect(-38, -46, 76 * Math.max(0, en.hp / en.maxHp), 7);
        } else if (en.type === "drone") {
          ctx.fillStyle = "#9333ea";
          ctx.strokeStyle = "#d8b4fe";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(0, 16);
          ctx.lineTo(16, -12);
          ctx.lineTo(0, -5);
          ctx.lineTo(-16, -12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.rotate(en.rot);
          ctx.fillStyle = "#475569";
          ctx.strokeStyle = "#fb923c";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let k = 0; k < 7; k++) {
            const a = (k / 7) * Math.PI * 2;
            const rad = en.r * (k % 2 === 0 ? 1 : 0.78);
            if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
            else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      });

      // Draw Player Starfighter
      if (!state.gameOver && (state.invuln <= 0 || Math.floor(state.invuln * 16) % 2 === 0)) {
        const p = state.player;
        ctx.save();
        ctx.translate(p.x, p.y);
        // Engine flame
        ctx.fillStyle = state.rapidTimer > 0 ? "#facc15" : "#38bdf8";
        ctx.beginPath();
        ctx.moveTo(-6, 14);
        ctx.lineTo(0, 24 + Math.random() * 7);
        ctx.lineTo(6, 14);
        ctx.closePath();
        ctx.fill();
        // Hull
        ctx.fillStyle = "#e2e8f0";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(18, 14);
        ctx.lineTo(5, 10);
        ctx.lineTo(0, 16);
        ctx.lineTo(-5, 10);
        ctx.lineTo(-18, 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      if (state.gameOver) {
        ctx.fillStyle = "rgba(2, 6, 23, 0.72)";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#f43f5e";
        ctx.font = "900 32px Orbitron, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("MISSION FAILED", W / 2, H / 2 - 24);
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "16px 'Share Tech Mono', monospace";
        ctx.fillText(`FINAL SCORE: ${state.score}   •   HIGH SCORE: ${state.highScore}`, W / 2, H / 2 + 12);
        ctx.fillStyle = "#38bdf8";
        ctx.font = "13px Orbitron, sans-serif";
        ctx.fillText("Click / Tap anywhere or press Restart to fly again", W / 2, H / 2 + 46);
      }

      this.rafId = requestAnimationFrame(loop);
    };

    this.rafId = requestAnimationFrame(loop);
  }

  // ══════════════════════════════════════════════════
  // 2. TRIPPY — Interactive Optical Visualizer
  // ══════════════════════════════════════════════════
  _mountTrippy() {
    this.titleEl.textContent = "🌀 TRIPPY LAB";
    this.subtitleEl.textContent = "Move your mouse or drag on touch to warp optical illusions in real time.";

    const canvas = document.createElement("canvas");
    canvas.className = "lab-canvas";
    this.stageEl.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    let mode = "kaleidoscope";
    let speed = 1.1;
    let symmetry = 10;
    let px = 0.5;
    let py = 0.5;

    const bar = document.createElement("div");
    bar.className = "lab-hud-strip";

    const modeSel = document.createElement("select");
    modeSel.className = "lab-ctrl-select";
    [
      ["kaleidoscope", "Neon Kaleidoscope"],
      ["tunnel", "Hypno Warp Tunnel"],
      ["mandala", "Chromatic Mandala"],
      ["plasma", "Cosmic Plasma Waves"]
    ].forEach(([val, lbl]) => {
      const opt = document.createElement("option");
      opt.value = val;
      opt.textContent = lbl;
      modeSel.appendChild(opt);
    });
    modeSel.addEventListener("change", () => {
      mode = modeSel.value;
      ctx.fillStyle = "#030712";
      ctx.fillRect(0, 0, W, H);
      AudioEngine.click();
    });

    const speedWrap = document.createElement("label");
    speedWrap.className = "lab-slider-wrap";
    speedWrap.textContent = "Speed ";
    const speedInput = document.createElement("input");
    speedInput.type = "range";
    speedInput.min = "0.2";
    speedInput.max = "3";
    speedInput.step = "0.1";
    speedInput.value = String(speed);
    speedInput.addEventListener("input", () => { speed = parseFloat(speedInput.value); });
    speedWrap.appendChild(speedInput);

    const symWrap = document.createElement("label");
    symWrap.className = "lab-slider-wrap";
    symWrap.textContent = "Symmetry ";
    const symInput = document.createElement("input");
    symInput.type = "range";
    symInput.min = "4";
    symInput.max = "18";
    symInput.step = "2";
    symInput.value = String(symmetry);
    symInput.addEventListener("input", () => { symmetry = parseInt(symInput.value, 10); });
    symWrap.appendChild(symInput);

    bar.append(modeSel, speedWrap, symWrap);
    this.controlsEl.appendChild(bar);

    let W = 800;
    let H = 480;
    const resize = () => {
      const r = this.stageEl.getBoundingClientRect();
      W = Math.max(320, Math.floor(r.width));
      H = Math.max(280, Math.floor(r.height));
      canvas.width = W;
      canvas.height = H;
    };
    resize();
    this._addListener(window, "resize", resize);

    const onMove = (cx, cy) => {
      const r = canvas.getBoundingClientRect();
      px = Math.max(0, Math.min(1, (cx - r.left) / r.width));
      py = Math.max(0, Math.min(1, (cy - r.top) / r.height));
    };
    this._addListener(canvas, "mousemove", (e) => onMove(e.clientX, e.clientY));
    this._addListener(canvas, "touchstart", (e) => {
      if (e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    this._addListener(canvas, "touchmove", (e) => {
      if (e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    let t = 0;
    let last = performance.now();

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt * speed;

      const cx = W * (0.5 + (px - 0.5) * 0.25);
      const cy = H * (0.5 + (py - 0.5) * 0.25);
      const maxR = Math.hypot(W, H) * 0.55;

      ctx.fillStyle = "rgba(3, 5, 16, 0.14)";
      ctx.fillRect(0, 0, W, H);

      if (mode === "kaleidoscope") {
        ctx.save();
        ctx.translate(cx, cy);
        for (let s = 0; s < symmetry; s++) {
          ctx.save();
          ctx.rotate((s / symmetry) * Math.PI * 2 + t * 0.35);
          for (let k = 1; k <= 7; k++) {
            const dist = k * (maxR / 8) + Math.sin(t * 2 + k) * 18;
            const hue = (t * 65 + k * 34 + s * (360 / symmetry)) % 360;
            ctx.strokeStyle = `hsla(${hue}, 95%, 62%, 0.72)`;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(dist * 0.55, Math.sin(t + k) * 28, 12 + k * 7, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }
        ctx.restore();
      } else if (mode === "tunnel") {
        ctx.save();
        ctx.translate(cx, cy);
        const rings = 26;
        for (let i = 0; i < rings; i++) {
          const p = ((i / rings) + (t * 0.35)) % 1;
          const r = Math.pow(p, 1.9) * maxR;
          const hue = (p * 360 + t * 90) % 360;
          ctx.strokeStyle = `hsla(${hue}, 100%, 60%, ${Math.sin(p * Math.PI)})`;
          ctx.lineWidth = 1.5 + p * 5;
          ctx.beginPath();
          const sides = Math.max(4, Math.floor(symmetry / 2) + 2);
          for (let j = 0; j <= sides; j++) {
            const a = (j / sides) * Math.PI * 2 + t * (i % 2 === 0 ? 0.5 : -0.5) + p * 2.2;
            const x = Math.cos(a) * r;
            const y = Math.sin(a) * r;
            if (j === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.stroke();
        }
        ctx.restore();
      } else if (mode === "mandala") {
        ctx.save();
        ctx.translate(cx, cy);
        for (let i = 0; i < symmetry * 3; i++) {
          const a = (i / (symmetry * 3)) * Math.PI * 2 + t * 0.25;
          const r1 = 30 + Math.sin(t * 2.2 + i * 0.5) * 90 + (py * 80);
          const r2 = r1 + 65 + Math.cos(t * 1.7 + i) * 45;
          const hue = (i * 14 + t * 80) % 360;
          ctx.strokeStyle = `hsla(${hue}, 95%, 64%, 0.65)`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
          ctx.quadraticCurveTo(
            Math.cos(a + 0.3) * ((r1 + r2) * 0.6),
            Math.sin(a + 0.3) * ((r1 + r2) * 0.6),
            Math.cos(a) * r2,
            Math.sin(a) * r2
          );
          ctx.stroke();
        }
        ctx.restore();
      } else {
        // Cosmic plasma waves
        const rows = 18;
        for (let r = 0; r < rows; r++) {
          const baseY = ((r + 0.5) / rows) * H;
          const hue = (r * 22 + t * 90) % 360;
          ctx.strokeStyle = `hsla(${hue}, 95%, 60%, 0.72)`;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          for (let x = 0; x <= W; x += 12) {
            const wave =
              Math.sin(x * 0.014 + t * 2.4 + r * 0.45) * (24 + py * 36) +
              Math.cos(x * 0.008 - t * 1.6 + px * 6) * 20;
            if (x === 0) ctx.moveTo(x, baseY + wave);
            else ctx.lineTo(x, baseY + wave);
          }
          ctx.stroke();
        }
      }

      this.rafId = requestAnimationFrame(loop);
    };

    this.rafId = requestAnimationFrame(loop);
  }

  // ══════════════════════════════════════════════════
  // 3. NEURAL-MESH — Interactive Synaptic Topology Lab
  // ══════════════════════════════════════════════════
  _mountNeuralMesh() {
    this.titleEl.textContent = "🧠 NEURAL-MESH LAB";
    this.subtitleEl.textContent = "Click or tap any neuron to fire synaptic pulses across the network.";

    const canvas = document.createElement("canvas");
    canvas.className = "lab-canvas";
    this.stageEl.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    const topologies = {
      transformer: [4, 7, 8, 7, 4],
      deep: [3, 6, 8, 6, 5, 3],
      core: [5, 9, 5]
    };

    let currentTopo = "transformer";
    let autoFire = true;
    let nodes = [];
    let edges = [];
    let signals = [];

    const bar = document.createElement("div");
    bar.className = "lab-hud-strip";

    const topoSel = document.createElement("select");
    topoSel.className = "lab-ctrl-select";
    [
      ["transformer", "Transformer Mesh (4-7-8-7-4)"],
      ["deep", "Deep Synaptic Net (3-6-8-6-5-3)"],
      ["core", "Dense Core (5-9-5)"]
    ].forEach(([v, l]) => {
      const o = document.createElement("option");
      o.value = v;
      o.textContent = l;
      topoSel.appendChild(o);
    });

    const pulseBtn = document.createElement("button");
    pulseBtn.className = "lab-ctrl-btn";
    pulseBtn.textContent = "⚡ Fire Wave";

    const autoBtn = document.createElement("button");
    autoBtn.className = "lab-ctrl-btn active";
    autoBtn.textContent = "Auto Pulse: ON";

    const statsSpan = document.createElement("span");

    bar.append(topoSel, pulseBtn, autoBtn, statsSpan);
    this.controlsEl.appendChild(bar);

    let W = 800;
    let H = 480;
    const buildGraph = () => {
      const r = this.stageEl.getBoundingClientRect();
      W = Math.max(320, Math.floor(r.width));
      H = Math.max(280, Math.floor(r.height));
      canvas.width = W;
      canvas.height = H;

      const layers = topologies[currentTopo];
      nodes = [];
      edges = [];
      signals = [];

      const padX = Math.max(46, W * 0.11);
      const padY = Math.max(42, H * 0.12);
      const layerStep = layers.length > 1 ? (W - padX * 2) / (layers.length - 1) : 0;

      const layerNodes = [];
      layers.forEach((count, lIdx) => {
        const col = [];
        const yStep = count > 1 ? (H - padY * 2) / (count - 1) : 0;
        for (let i = 0; i < count; i++) {
          const node = {
            id: nodes.length,
            layer: lIdx,
            x: padX + lIdx * layerStep,
            y: count === 1 ? H / 2 : padY + i * yStep,
            charge: 0
          };
          nodes.push(node);
          col.push(node);
        }
        layerNodes.push(col);
      });

      for (let l = 0; l < layerNodes.length - 1; l++) {
        for (const a of layerNodes[l]) {
          for (const b of layerNodes[l + 1]) {
            edges.push({ a, b, weight: 0.35 + Math.random() * 0.65 });
          }
        }
      }
      statsSpan.textContent = `${nodes.length} Nodes • ${edges.length} Synapses`;
    };

    const fireFromNode = (node) => {
      node.charge = 1;
      AudioEngine.ping();
      const outgoing = edges.filter((e) => e.a === node);
      outgoing.forEach((edge) => {
        signals.push({ edge, t: 0, speed: 1.2 + Math.random() * 0.9, hue: 185 + node.layer * 28 });
      });
    };

    let disposed = false;
    this.cleanupFns.push(() => { disposed = true; });

    const fireInputWave = () => {
      nodes.filter((n) => n.layer === 0).forEach((n, idx) => {
        setTimeout(() => {
          if (!disposed && this.activeLab === "neural-mesh") fireFromNode(n);
        }, idx * 80);
      });
    };

    topoSel.addEventListener("change", () => {
      currentTopo = topoSel.value;
      buildGraph();
      fireInputWave();
    });
    pulseBtn.addEventListener("click", () => fireInputWave());
    autoBtn.addEventListener("click", () => {
      autoFire = !autoFire;
      autoBtn.textContent = `Auto Pulse: ${autoFire ? "ON" : "OFF"}`;
      autoBtn.classList.toggle("active", autoFire);
      AudioEngine.click();
    });

    this._addListener(window, "resize", buildGraph);
    this._addListener(canvas, "click", (e) => {
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * W;
      const y = ((e.clientY - r.top) / r.height) * H;
      let hit = null;
      let best = 28;
      for (const n of nodes) {
        const d = Math.hypot(n.x - x, n.y - y);
        if (d < best) { best = d; hit = n; }
      }
      if (hit) fireFromNode(hit);
      else fireInputWave();
    });

    buildGraph();
    fireInputWave();

    let last = performance.now();
    let autoTimer = 0;

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (autoFire) {
        autoTimer += dt;
        if (autoTimer > 1.7) {
          autoTimer = 0;
          const inputs = nodes.filter((n) => n.layer === 0);
          if (inputs.length) fireFromNode(inputs[Math.floor(Math.random() * inputs.length)]);
        }
      }

      ctx.fillStyle = "#030712";
      ctx.fillRect(0, 0, W, H);

      // Draw synapses
      for (const edge of edges) {
        const energy = Math.max(edge.a.charge, edge.b.charge);
        ctx.strokeStyle = `rgba(56, 189, 248, ${0.12 + energy * 0.45 * edge.weight})`;
        ctx.lineWidth = 1 + energy * 1.5;
        ctx.beginPath();
        ctx.moveTo(edge.a.x, edge.a.y);
        ctx.lineTo(edge.b.x, edge.b.y);
        ctx.stroke();
      }

      // Advance & draw traveling pulses
      for (let i = signals.length - 1; i >= 0; i--) {
        const sig = signals[i];
        sig.t += dt * sig.speed;
        if (sig.t >= 1) {
          const target = sig.edge.b;
          target.charge = 1;
          const nextEdges = edges.filter((e) => e.a === target);
          if (nextEdges.length && signals.length < 220) {
            const pick = nextEdges[Math.floor(Math.random() * nextEdges.length)];
            signals.push({ edge: pick, t: 0, speed: 1.3 + Math.random() * 0.9, hue: (sig.hue + 24) % 360 });
          }
          signals.splice(i, 1);
          continue;
        }
        const sx = sig.edge.a.x + (sig.edge.b.x - sig.edge.a.x) * sig.t;
        const sy = sig.edge.a.y + (sig.edge.b.y - sig.edge.a.y) * sig.t;
        ctx.fillStyle = `hsl(${sig.hue}, 95%, 68%)`;
        ctx.beginPath();
        ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw neurons
      for (const n of nodes) {
        n.charge = Math.max(0, n.charge - dt * 1.4);
        const radius = 8 + n.charge * 5;
        ctx.save();
        ctx.shadowColor = n.charge > 0.2 ? "#38bdf8" : "#8b5cf6";
        ctx.shadowBlur = 10 + n.charge * 18;
        ctx.fillStyle = n.charge > 0.25 ? "#7dd3fc" : "#1e293b";
        ctx.strokeStyle = n.charge > 0.25 ? "#ffffff" : "#38bdf8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(n.x, n.y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      this.rafId = requestAnimationFrame(loop);
    };

    this.rafId = requestAnimationFrame(loop);
  }

  // ══════════════════════════════════════════════════
  // 4. THE AI HUB — Interactive AI Cluster Deck
  // ══════════════════════════════════════════════════
  _mountAIHub() {
    this.titleEl.textContent = "🤖 THE AI HUB CLUSTER";
    this.subtitleEl.textContent = "Explore assistants, creative studios, coding agents and compute networks.";

    const grid = document.createElement("div");
    grid.className = "lab-ai-grid";

    const planets = this.getPlanets ? this.getPlanets() : [];
    const aiWorlds = planets.filter((p) => p.userData && p.userData.sectorKey === "AI" && p.userData.id !== "ai-hub");

    const filters=document.createElement("div");
    filters.className="ai-filters";
    const query=document.createElement("input"),category=document.createElement("select"),count=document.createElement("output");
    query.type="search";query.placeholder="Search AI tools";query.setAttribute("aria-label",query.placeholder);
    category.setAttribute("aria-label","Tool category");
    category.add(new Option("All categories",""));
    for(const name of [...new Set(aiWorlds.map(p=>p.userData.category))].sort())category.add(new Option(name,name));
    filters.append(query,category,count);this.controlsEl.append(filters);
    const filter=()=>{
      let n=0;
      for(const card of grid.children){
        card.hidden=!!((category.value&&category.value!==card.dataset.category)||!card.textContent.toLowerCase().includes(query.value.toLowerCase().trim()));
        if(!card.hidden)n++;
      }
      count.textContent=n?n+" worlds":"No matches";this.stageEl.scrollTop=0;
    };
    query.oninput=category.onchange=filter;
    aiWorlds.sort((a,b)=>a.userData.label.localeCompare(b.userData.label)).forEach((p) => {
      const u = p.userData;
      const card = document.createElement("div");
      card.className = "lab-ai-card";card.dataset.category=u.category;

      const head = document.createElement("div");
      head.className = "lab-ai-head";
      const img = document.createElement("img");
      img.src = u.texUrl;
      img.alt = u.label;
      img.className = "lab-ai-img";
      const meta = document.createElement("div");
      const name = document.createElement("div");
      name.className = "lab-ai-name";
      name.textContent = u.label;
      const cat = document.createElement("div");
      cat.className = "lab-ai-cat";
      cat.textContent = u.category;
      meta.append(name, cat);
      head.append(img, meta);

      const desc = document.createElement("p");
      desc.className = "lab-ai-desc";
      desc.textContent = u.desc;

      const actions = document.createElement("div");
      actions.className = "lab-ai-actions";

      const warpBtn = document.createElement("button");
      warpBtn.className = "lab-ctrl-btn";
      warpBtn.textContent = "🚀 Warp";
      warpBtn.addEventListener("click", () => {
        this.close();
        if (this.onWarpToPlanet) this.onWarpToPlanet(p);
      });
      actions.appendChild(warpBtn);

      if (u.labId) {
        const labBtn = document.createElement("button");
        labBtn.className = "lab-ctrl-btn primary";
        labBtn.textContent = u.labLabel || "Open Lab";
        labBtn.addEventListener("click", () => {
          this.onDiscoverWorld(p);
          this.open(u.labId);
        });
        actions.appendChild(labBtn);
      } else if (u.url) {
        const visitBtn = document.createElement("button");
        visitBtn.className = "lab-ctrl-btn primary";
        visitBtn.textContent = "🌐 Visit";
        visitBtn.addEventListener("click", () => {
          AudioEngine.click();
          this.onDiscoverWorld(p);
          window.open(u.url, "_blank", "noopener,noreferrer");
        });
        actions.appendChild(visitBtn);
      }

      card.append(head, desc, actions);
      grid.appendChild(card);
    });

    this.stageEl.appendChild(grid);filter();query.focus();
  }
}
