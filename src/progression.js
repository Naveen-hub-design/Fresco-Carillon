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
}
