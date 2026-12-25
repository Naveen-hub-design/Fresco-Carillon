import { clamp } from './physics.js';

export const SAVE_STORAGE_KEY = 'fresco_carillon_save_v2';

export class ProgressionManager {
  constructor(totalLevels = 6) {
    this.totalLevels = totalLevels;
    this.data = this.load();
  }

  getDefaultData() {
    return {
      unlockedLevel: 1,
      completedLevels: [],
      bestTimes: {},
      bestStars: {},
      stats: {
        totalPlayTime: 0,
        totalBellsStruck: 0,
        totalFalls: 0
      },
      volume: 0.75,
      muted: false,
      reducedMotion:
        typeof window !== 'undefined' && typeof window.matchMedia === 'function'
          ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
          : false
    };
  }

  load() {
    const defaults = this.getDefaultData();
    if (typeof localStorage === 'undefined') return defaults;

    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY) || localStorage.getItem('fresco_carillon_save_v1');
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: clamp(Number(parsed.unlockedLevel) || 1, 1, this.totalLevels),
        completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
        bestTimes: parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {},
        bestStars: parsed.bestStars && typeof parsed.bestStars === 'object' ? parsed.bestStars : {},
        stats: {
          totalPlayTime: Number(parsed.stats?.totalPlayTime) || 0,
          totalBellsStruck: Number(parsed.stats?.totalBellsStruck) || 0,
          totalFalls: Number(parsed.stats?.totalFalls) || 0
        },
        volume: typeof parsed.volume === 'number' ? clamp(parsed.volume, 0, 1) : 0.75,
        muted: Boolean(parsed.muted),
        reducedMotion:
          typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : defaults.reducedMotion
      };
    } catch {
      return defaults;
    }
  }

  save() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota errors
    }
  }

  isLevelUnlocked(levelId) {
    return levelId >= 1 && levelId <= this.data.unlockedLevel;
  }

  isLevelCompleted(levelId) {
    return this.data.completedLevels.includes(levelId);
  }

  getCompletedCount() {
    return this.data.completedLevels.length;
  }

  recordLevelCompletion(levelId, clearTimeSeconds, stars = 1) {
    if (!this.data.completedLevels.includes(levelId)) {
      this.data.completedLevels.push(levelId);
    }
    const prevBest = this.data.bestTimes[levelId];
    if (typeof prevBest !== 'number' || clearTimeSeconds < prevBest) {
      this.data.bestTimes[levelId] = Number(clearTimeSeconds.toFixed(1));
    }
    const safeStars = Math.max(1, Math.min(3, Math.round(stars || 1)));
    const prevStars = this.data.bestStars[levelId] || 0;
    if (safeStars > prevStars) {
      this.data.bestStars[levelId] = safeStars;
    }
    if (levelId >= this.data.unlockedLevel && levelId < this.totalLevels) {
      this.data.unlockedLevel = levelId + 1;
    }
    this.save();
  }

  recordBellStrike() {
    this.data.stats.totalBellsStruck += 1;
  }

  recordFall() {
    this.data.stats.totalFalls += 1;
  }

  addPlayTime(dt) {
    this.data.stats.totalPlayTime += dt;
  }

  resetCampaignProgress() {
    this.data.unlockedLevel = 1;
    this.data.completedLevels = [];
    this.data.bestTimes = {};
    this.data.stats = {
      totalPlayTime: 0,
      totalBellsStruck: 0,
      totalFalls: 0
    };
    this.save();
  }

  exportSaveJson() {
    return JSON.stringify({ version: 1, ...this.data }, null, 2);
  }

  importSaveJson(jsonString) {
    let parsed;
    try {
      parsed = JSON.parse(jsonString);
    } catch {
      return { ok: false, error: 'Invalid JSON file.' };
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Invalid save data format.' };
    }
    if (parsed.version !== undefined && parsed.version !== 1) {
      return { ok: false, error: `Unsupported save version: ${parsed.version}` };
    }
    if (
      typeof parsed.unlockedLevel !== 'number' ||
      !Number.isFinite(parsed.unlockedLevel) ||
      !Array.isArray(parsed.completedLevels)
    ) {
      return { ok: false, error: 'Missing required progression fields.' };
    }

    const defaults = this.getDefaultData();
    const validCompleted = [...new Set(
      parsed.completedLevels.filter(
        (id) => Number.isInteger(id) && id >= 1 && id <= this.totalLevels
      )
    )];

    const validBestTimes = {};
    if (parsed.bestTimes && typeof parsed.bestTimes === 'object') {
      for (const [k, v] of Object.entries(parsed.bestTimes)) {
        const id = Number(k);
        if (Number.isInteger(id) && id >= 1 && id <= this.totalLevels && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
          validBestTimes[id] = Number(v.toFixed(1));
        }
      }
    }

    const validBestStars = {};
    if (parsed.bestStars && typeof parsed.bestStars === 'object') {
      for (const [k, v] of Object.entries(parsed.bestStars)) {
        const id = Number(k);
        if (Number.isInteger(id) && id >= 1 && id <= this.totalLevels && typeof v === 'number' && Number.isFinite(v)) {
          validBestStars[id] = clamp(Math.round(v), 1, 3);
        }
      }
    }

    this.data = {
      unlockedLevel: clamp(Math.round(parsed.unlockedLevel), 1, this.totalLevels),
      completedLevels: validCompleted,
      bestTimes: validBestTimes,
      bestStars: validBestStars,
      stats: {
        totalPlayTime: Math.max(0, Number(parsed.stats?.totalPlayTime) || 0),
        totalBellsStruck: Math.max(0, Number(parsed.stats?.totalBellsStruck) || 0),
        totalFalls: Math.max(0, Number(parsed.stats?.totalFalls) || 0)
      },
      volume: typeof parsed.volume === 'number' ? clamp(parsed.volume, 0, 1) : defaults.volume,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : defaults.muted,
      reducedMotion: typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : defaults.reducedMotion
    };
    this.save();
    return { ok: true };
  }
}
