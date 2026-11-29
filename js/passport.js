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
  } catch {}
}

export class CosmicPassport {
  constructor(totalWorlds, onChange) {
    this.totalWorlds = totalWorlds;
    this.onChange = onChange || (() => {});
    this.discovered = loadSet(KEY_DISCOVERED);
    this.favorites = loadSet(KEY_FAVORITES);
  }

  hasDiscovered(id) {
    return this.discovered.has(id);
  }

  markDiscovered(id) {
    if (!id || this.discovered.has(id)) return false;
    this.discovered.add(id);
    saveSet(KEY_DISCOVERED, this.discovered);
    this.onChange();
    return true;
  }

  isFavorite(id) {
    return this.favorites.has(id);
  }

  toggleFavorite(id) {
    if (!id) return false;
    let added = false;
    if (this.favorites.has(id)) {
      this.favorites.delete(id);
    } else {
      this.favorites.add(id);
      added = true;
    }
    saveSet(KEY_FAVORITES, this.favorites);
    this.onChange();
    return added;
  }

  resetProgress() {
    this.discovered.clear();
    saveSet(KEY_DISCOVERED, this.discovered);
    this.onChange();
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
      return parseInt(localStorage.getItem(KEY_STELLAR_HI) || "0", 10) || 0;
    } catch {
      return 0;
    }
  }

  setStellarHighScore(score) {
    const cur = this.getStellarHighScore();
    if (score > cur) {
      try {
        localStorage.setItem(KEY_STELLAR_HI, String(score));
      } catch {}
      return score;
    }
    return cur;
  }
}
