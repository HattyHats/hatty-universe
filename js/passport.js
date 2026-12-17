// Cosmic Passport: Discovered Worlds, Explorer Ranks, Favorites & Arcade High Score

const KEY_DISCOVERED = "hattys_discovered_v1";
const KEY_FAVORITES = "hattys_favorites_v1";
const KEY_STELLAR_HI = "hattys_stellar_hi_v1";

function loadSet(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveSet(key, set) {
  try {
    localStorage.setItem(key, JSON.stringify([...set]));
    return true;
  } catch { return false; }
}

export class CosmicPassport {
  constructor(worldIds, onChange) {
    this.worldIds = new Set(worldIds);
    this.totalWorlds = this.worldIds.size;
    this.onChange = onChange || (() => {});
    this.saveStatus = { persisted: null, operation: null };
    this.sessionHighScore = 0;
    this.discovered = loadSet(KEY_DISCOVERED);
    this.favorites = loadSet(KEY_FAVORITES);
    for (const entries of [this.discovered, this.favorites]) {
      for (const id of entries) if (!this.worldIds.has(id)) entries.delete(id);
    }
  }

  reportSave(operation, persisted) {
    this.saveStatus = { operation, persisted };
    this.onChange(this.saveStatus);
    return persisted;
  }

  getSaveStatus() {
    return { ...this.saveStatus };
  }

  hasDiscovered(id) {
    return this.discovered.has(id);
  }

  markDiscovered(id) {
    if (!this.worldIds.has(id) || this.discovered.has(id)) return false;
    this.discovered.add(id);
    this.reportSave("discovery", saveSet(KEY_DISCOVERED, this.discovered));
    return true;
  }

  isFavorite(id) {
    return this.favorites.has(id);
  }

  toggleFavorite(id) {
    if (!this.worldIds.has(id)) return false;
    let added = false;
    if (this.favorites.has(id)) {
      this.favorites.delete(id);
    } else {
      this.favorites.add(id);
      added = true;
    }
    this.reportSave("favorite", saveSet(KEY_FAVORITES, this.favorites));
    return added;
  }

  resetProgress() {
    this.discovered.clear();
    return this.reportSave("reset", saveSet(KEY_DISCOVERED, this.discovered));
  }

  getCount() {
    return this.discovered.size;
  }

  getFavoriteCount() {
    return this.favorites.size;
  }

  getPercent() {
    if (!this.totalWorlds) return 0;
    return Math.min(100, Math.round((this.discovered.size / this.totalWorlds) * 100));
  }

  getRank() {
    const pct = this.getPercent();
    if (pct >= 100) return { title: "Galaxy Master", icon: "👑" };
    if (pct >= 70) return { title: "Nebula Captain", icon: "🌟" };
    if (pct >= 40) return { title: "Cosmic Voyager", icon: "🚀" };
    if (pct >= 15) return { title: "Orbit Scout", icon: "🛰️" };
    return { title: "Star Rookie", icon: "🛸" };
  }

  getStellarHighScore() {
    try {
      const stored = parseInt(localStorage.getItem(KEY_STELLAR_HI) || "0", 10) || 0;
      return Math.max(this.sessionHighScore, stored);
    } catch {
      return this.sessionHighScore;
    }
  }

  setStellarHighScore(score) {
    const cur = this.getStellarHighScore();
    if (Number.isFinite(score) && score > cur) {
      this.sessionHighScore = score;
      let persisted = false;
      try {
        localStorage.setItem(KEY_STELLAR_HI, String(score));
        persisted = true;
      } catch {}
      this.reportSave("score", persisted);
      return score;
    }
    return cur;
  }
}
