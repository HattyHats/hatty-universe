// Web Audio Synthesizer + Multi-Track Music Manager for Hatty's Universe

export const MUSIC_TRACKS = [
  { id: "freedom", label: "Freedom Costs Too Much", src: "freedom_costs_too_much.MP3" },
  { id: "ambient", label: "Deep Space Ambient", src: "img/ambient.mp3" }
];

function safeGet(key, fallback) {
  try {
    const val = localStorage.getItem(key);
    return val !== null ? val : fallback;
  } catch {
    return fallback;
  }
}

function safeSet(key, val) {
  try {
    localStorage.setItem(key, String(val));
  } catch {}
}

const _savedVol = parseFloat(safeGet("hattys_volume", "0.7"));

export const AudioEngine = {
  ctx: null,
  thrusterOsc: null,
  thrusterGain: null,
  muted: safeGet("hattys_sfx_muted", "false") === "true",
  volume: Number.isFinite(_savedVol) ? Math.max(0, Math.min(1, _savedVol)) : 0.7,
  trackId: safeGet("hattys_music_track", "freedom"),

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  },

  gainScale(base) {
    return Math.max(0.001, base * this.volume);
  },

  toggleMute() {
    this.muted = !this.muted;
    safeSet("hattys_sfx_muted", this.muted);
    if (this.muted) this.stopThruster();
    this.updateUI();
    return this.muted;
  },

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v)));
    safeSet("hattys_volume", this.volume.toFixed(2));
    const audio = document.getElementById("bg-music");
    if (audio) audio.volume = this.volume;
    if (this.thrusterGain && this.ctx) {
      this.thrusterGain.gain.setTargetAtTime(this.gainScale(0.12), this.ctx.currentTime, 0.05);
    }
    this.updateUI();
  },

  setTrack(trackId, autoPlayIfPlaying = true) {
    const track = MUSIC_TRACKS.find((t) => t.id === trackId) || MUSIC_TRACKS[0];
    this.trackId = track.id;
    safeSet("hattys_music_track", track.id);
    const audio = document.getElementById("bg-music");
    if (audio) {
      const wasPlaying = !audio.paused;
      audio.src = track.src;
      audio.volume = this.volume;
      if (wasPlaying && autoPlayIfPlaying) {
        audio.play().catch(() => {});
      }
    }
    this.updateUI();
  },

  toggleMusic() {
    const audio = document.getElementById("bg-music");
    if (!audio) return;
    audio.volume = this.volume;
    if (audio.paused) {
      audio.play().then(() => this.updateUI()).catch(() => {});
    } else {
      audio.pause();
      this.updateUI();
    }
  },

  playMusic() {
    const audio = document.getElementById("bg-music");
    if (!audio) return;
    audio.volume = this.volume;
    audio.play().then(() => this.updateUI()).catch(() => {});
  },

  pauseMusic() {
    const audio = document.getElementById("bg-music");
    if (!audio) return;
    audio.pause();
    this.updateUI();
  },

  syncAudioElement() {
    const audio = document.getElementById("bg-music");
    if (!audio) return;
    const track = MUSIC_TRACKS.find((t) => t.id === this.trackId) || MUSIC_TRACKS[0];
    if (!audio.getAttribute("src") || audio.getAttribute("src") !== track.src) {
      audio.src = track.src;
    }
    audio.volume = this.volume;
    this.updateUI();
  },

  updateUI() {
    document.dispatchEvent(new Event("hatty-audio"));
    const sfxBtn = document.getElementById("sfx-btn");
    if (sfxBtn) {
      sfxBtn.textContent = this.muted ? "🔇" : "🔊";
      sfxBtn.setAttribute("title", this.muted ? "Sound Effects Muted (Click to Unmute)" : "Sound Effects Active (Click to Mute)");
      sfxBtn.classList.toggle("is-muted", this.muted);
    }
    const setSfxBtn = document.getElementById("settings-sfx-toggle");
    if (setSfxBtn) {
      setSfxBtn.textContent = this.muted ? "🔇 Sound OFF" : "🔊 Sound ON";
      setSfxBtn.classList.toggle("active", !this.muted);
    }
    const audio = document.getElementById("bg-music");
    const isPlaying = Boolean(audio && !audio.paused);
    const musicBtn = document.getElementById("music-btn");
    if (musicBtn) {
      musicBtn.textContent = isPlaying ? "⏸ Music" : "🎵 Music";
      musicBtn.classList.toggle("is-playing", isPlaying);
    }
    const setMusicBtn = document.getElementById("settings-music-toggle");
    if (setMusicBtn) {
      setMusicBtn.textContent = isPlaying ? "⏸ Pause Music" : "🎵 Play Music";
      setMusicBtn.classList.toggle("active", isPlaying);
    }
    const volSlider = document.getElementById("settings-volume");
    const volLabel = document.getElementById("settings-volume-val");
    if (volSlider) volSlider.value = String(Math.round(this.volume * 100));
    if (volLabel) volLabel.textContent = `${Math.round(this.volume * 100)}%`;

    const trackSel = document.getElementById("settings-track-select");
    if (trackSel && trackSel.value !== this.trackId) {
      trackSel.value = this.trackId;
    }
  },

  click() {
    if (this.muted || this.volume <= 0) return;
    try {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(800, t);
      osc.frequency.exponentialRampToValueAtTime(1400, t + 0.05);
      gain.gain.setValueAtTime(this.gainScale(0.12), t);
      gain.gain.linearRampToValueAtTime(0.001, t + 0.05);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.055);
    } catch {}
  },

  ping(pitch=1100) {
    if (this.muted || this.volume <= 0) return;
    try {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.exponentialRampToValueAtTime(pitch*650/1100, t + 0.12);
      gain.gain.setValueAtTime(this.gainScale(0.08), t);
      gain.gain.linearRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.125);
    } catch {}
  },

  discover() {
    if (this.muted || this.volume <= 0) return;
    try {
      this.init();
      if (!this.ctx) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const t = this.ctx.currentTime + i * 0.065;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(this.gainScale(0.07), t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.23);
      });
    } catch {}
  },

  laser() {
    if (this.muted || this.volume <= 0) return;
    try {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(920, t);
      osc.frequency.exponentialRampToValueAtTime(220, t + 0.09);
      gain.gain.setValueAtTime(this.gainScale(0.06), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.095);
    } catch {}
  },

  explosion() {
    if (this.muted || this.volume <= 0) return;
    try {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(32, t + 0.24);
      gain.gain.setValueAtTime(this.gainScale(0.14), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    } catch {}
  },

  hit() {
    if (this.muted || this.volume <= 0) return;
    try {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1600, t);
      osc.frequency.exponentialRampToValueAtTime(980, t + 0.05);
      gain.gain.setValueAtTime(this.gainScale(0.11), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.06);
    } catch {}
  },

  damage() {
    if (this.muted || this.volume <= 0) return;
    try {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(210, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.16);
      gain.gain.setValueAtTime(this.gainScale(0.16), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    } catch {}
  },

  kill() {
    if (this.muted || this.volume <= 0) return;
    try {
      this.init();
      if (!this.ctx) return;
      const freqs = [660, 880, 1320];
      freqs.forEach((f, i) => {
        const t = this.ctx.currentTime + i * 0.055;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(this.gainScale(0.1), t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.19);
      });
    } catch {}
  },

  warp() {
    if (this.muted || this.volume <= 0) return;
    try {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(90, t);
      osc.frequency.exponentialRampToValueAtTime(600, t + 0.4);
      osc.frequency.exponentialRampToValueAtTime(70, t + 1.2);
      gain.gain.setValueAtTime(0.01, t);
      gain.gain.linearRampToValueAtTime(this.gainScale(0.22), t + 0.3);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 1.22);
    } catch {}
  },

  startThruster() {
    if (this.muted || this.volume <= 0) return;
    try {
      this.init();
      if (!this.ctx || this.thrusterOsc) return;
      const t = this.ctx.currentTime;
      this.thrusterOsc = this.ctx.createOscillator();
      this.thrusterGain = this.ctx.createGain();
      this.thrusterOsc.type = "triangle";
      this.thrusterOsc.frequency.setValueAtTime(60, t);
      this.thrusterGain.gain.setValueAtTime(0.01, t);
      this.thrusterGain.gain.linearRampToValueAtTime(this.gainScale(0.12), t + 0.15);
      this.thrusterOsc.connect(this.thrusterGain);
      this.thrusterGain.connect(this.ctx.destination);
      this.thrusterOsc.start(t);
    } catch {}
  },

  stopThruster() {
    try {
      if (this.thrusterGain && this.ctx) {
        this.thrusterGain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.12);
        const oscRef = this.thrusterOsc;
        this.thrusterOsc = null;
        this.thrusterGain = null;
        setTimeout(() => {
          try {
            if (oscRef) {
              oscRef.stop();
              oscRef.disconnect();
            }
          } catch {}
        }, 140);
      }
    } catch {}
  }
};
