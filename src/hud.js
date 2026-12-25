import { getNoteSpec } from './musicalNotes.js';
import { COLLAPSE_DURATION_MS } from './collapsingTiles.js';

export class HudManager {
  constructor() {
    this.isDomAvailable = typeof document !== 'undefined';
    if (!this.isDomAvailable) return;

    this.overlay = document.getElementById('hud-overlay');
    this.levelNameEl = document.getElementById('hud-level-name');
    this.levelDiffEl = document.getElementById('hud-level-difficulty');
    this.objectiveEl = document.getElementById('hud-objective');
    this.levelTimerEl = document.getElementById('hud-level-timer');
    this.checkpointEl = document.getElementById('hud-checkpoint');
    this.activeTargetEl = document.getElementById('hud-active-target');
    this.seqTimerEl = document.getElementById('hud-seq-timer');
    this.puzzleProgressEl = document.getElementById('hud-puzzle-progress');
    this.sequenceTrackEl = document.getElementById('hud-sequence-track');

    this.plasterTextEl = document.getElementById('hud-plaster-text');
    this.plasterBarEl = document.getElementById('hud-plaster-bar');
    this.tileTextEl = document.getElementById('hud-tile-text');
    this.tileBarEl = document.getElementById('hud-tile-bar');
    this.heartsEl = document.getElementById('hud-hearts');

    this.toastEl = document.getElementById('hud-feedback-toast');
    this.tutorialBannerEl = document.getElementById('hud-tutorial-banner');
    this.tutorialTextEl = document.getElementById('hud-tutorial-text');

    this.toastTimer = 0;
    this.hintHighlightIndex = -1;
    this._cache = {};

    this.screens = {
      menu: document.getElementById('screen-main-menu'),
      levelSelect: document.getElementById('screen-level-select'),
      controls: document.getElementById('screen-controls'),
      settings: document.getElementById('screen-settings'),
      pause: document.getElementById('screen-pause'),
      levelComplete: document.getElementById('screen-level-complete'),
      gameOver: document.getElementById('screen-game-over'),
      campaignComplete: document.getElementById('screen-campaign-complete')
    };
  }

  setHintHighlightIndex(idx) {
    this.hintHighlightIndex = idx;
    if (!this.isDomAvailable || !this.sequenceTrackEl) return;
    const pills = this.sequenceTrackEl.children;
    for (let i = 0; i < pills.length; i++) {
      pills[i].classList.toggle('hint-playing', i === idx);
    }
  }

  formatTimer(seconds = 0) {
    const safe = Math.max(0, Number(seconds) || 0);
    const mins = Math.floor(safe / 60);
    const secs = Math.floor(safe % 60);
    const tenths = Math.floor((safe * 10) % 10);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
  }

  _setTextCached(key, el, text) {
    if (!el || this._cache[key] === text) return;
    this._cache[key] = text;
    el.textContent = text;
  }

  showScreen(name) {
    if (!this.isDomAvailable) return;
    for (const [key, el] of Object.entries(this.screens)) {
      if (!el) continue;
      const isHidden = key !== name;
      el.classList.toggle('hidden', isHidden);
      el.setAttribute('aria-hidden', isHidden ? 'true' : 'false');
      el.inert = isHidden;
    }
    if (this.overlay) {
      const overlayHidden = name !== 'playing';
      this.overlay.classList.toggle('hidden', overlayHidden);
      this.overlay.setAttribute('aria-hidden', overlayHidden ? 'true' : 'false');
      this.overlay.inert = overlayHidden;
    }
    const activeScreen = this.screens[name];
    if (activeScreen && name !== 'playing') {
      const firstFocusable = activeScreen.querySelector(
        'button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])'
      );
      firstFocusable?.focus?.();
    }
  }

  showToast(message, type = 'info', duration = 2.2) {
    if (!this.isDomAvailable || !this.toastEl) return;
    this.toastEl.textContent = message;
    this.toastEl.className = `feedback-toast ${type}`;
    this.toastEl.classList.remove('hidden');
    this.toastTimer = duration;
  }

  updateToast(dt) {
    if (!this.isDomAvailable || !this.toastEl) return;
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastEl.classList.add('hidden');
      }
    }
  }

  showLevelComplete(level, clearTime, bellsStruck, stars = 1) {
    if (!this.isDomAvailable) return;
    const titleEl = document.getElementById('complete-title');
    const sumEl = document.getElementById('complete-summary');
    const statsEl = document.getElementById('complete-stats');
    if (titleEl) titleEl.textContent = `${level.name} Harmonized!`;
    if (sumEl) sumEl.textContent = `The chamber bells resonate clearly. Chamber ${level.id + 1} is now unlocked!`;
    const starText = '★'.repeat(stars) + '☆'.repeat(Math.max(0, 3 - stars));
    if (statsEl) {
      statsEl.innerHTML =
        `<div><strong>Mastery:</strong> ${starText}</div>` +
        `<div><strong>Difficulty:</strong> ${level.difficulty}</div>` +
        `<div><strong>Clear Time:</strong> ${clearTime.toFixed(1)}s</div>` +
        `<div><strong>Bells Struck:</strong> ${bellsStruck}</div>`;
    }
    this.showScreen('levelComplete');
  }

  showCampaignVictory(progression) {
    if (!this.isDomAvailable) return;
    const statsEl = document.getElementById('campaign-stats');
    if (statsEl) {
      const { stats, completedLevels, bestTimes } = progression.data;
      const totalBest = Object.values(bestTimes).reduce((acc, v) => acc + v, 0);
      statsEl.innerHTML =
        `<div><strong>Chambers Completed:</strong> ${completedLevels.length} / ${progression.totalLevels}</div>` +
        `<div><strong>Total Play Time:</strong> ${stats.totalPlayTime.toFixed(1)}s</div>` +
        `<div><strong>Sum of Best Times:</strong> ${totalBest.toFixed(1)}s</div>` +
        `<div><strong>Total Bells Struck:</strong> ${stats.totalBellsStruck}</div>` +
        `<div><strong>Falls / Respawns:</strong> ${stats.totalFalls}</div>`;
    }
    this.showScreen('campaignComplete');
  }

  updateGameplay({
    level,
    levelTime = 0,
    checkpointName,
    activeNetwork,
    plaster,
    urgentTile,
    hearts,
    maxHearts = 3,
    tutorialText
  }) {
    if (!this.isDomAvailable || !level) return;

    this._setTextCached('lvlName', this.levelNameEl, level.name);
    this._setTextCached('lvlDiff', this.levelDiffEl, level.difficulty || 'Easy');
    this._setTextCached('lvlTimer', this.levelTimerEl, this.formatTimer(levelTime));
    this._setTextCached('lvlObj', this.objectiveEl, level.objectiveText || '');
    this._setTextCached('cpName', this.checkpointEl, `CP: ${checkpointName}`);

    if (activeNetwork) {
      this._setTextCached('target', this.activeTargetEl, activeNetwork.name);
      this._setTextCached('prog', this.puzzleProgressEl, `${activeNetwork.progress} / ${activeNetwork.requiredSequence.length}`);

      if (this.seqTimerEl) {
        if (activeNetwork.hasTimedWindow) {
          this.seqTimerEl.classList.remove('hidden');
          this._setTextCached('seqTimer', this.seqTimerEl, `${activeNetwork.windowRemaining.toFixed(1)}s`);
        } else {
          this.seqTimerEl.classList.add('hidden');
        }
      }

      const seqKey = `${activeNetwork.id}:${activeNetwork.progress}:${activeNetwork.completed}`;
      if (this.sequenceTrackEl && this._cache.seqKey !== seqKey) {
        this._cache.seqKey = seqKey;
        this.sequenceTrackEl.innerHTML = '';
        activeNetwork.requiredSequence.forEach((noteId, idx) => {
          const spec = getNoteSpec(noteId);
          const pill = document.createElement('span');
          pill.className = 'note-pill';
          pill.setAttribute('aria-label', `${spec.label} (${spec.solfege})`);
          if (idx < activeNetwork.progress || activeNetwork.completed) {
            pill.classList.add('completed');
          } else if (idx === activeNetwork.progress) {
            pill.classList.add('current');
          }
          if (idx === this.hintHighlightIndex) {
            pill.classList.add('hint-playing');
          }
          const swatch = document.createElement('span');
          swatch.className = 'note-swatch';
          swatch.style.backgroundColor = spec.color;
          swatch.textContent = spec.shape;
          pill.appendChild(swatch);
          pill.appendChild(document.createTextNode(spec.label));
          this.sequenceTrackEl.appendChild(pill);
        });
      }
    }

    if (plaster && this.plasterTextEl && this.plasterBarEl) {
      this._setTextCached('plasterText', this.plasterTextEl, plaster.label);
      const pctStr = `${plaster.percent}%`;
      if (this._cache.plasterPct !== pctStr) {
        this._cache.plasterPct = pctStr;
        this.plasterBarEl.style.width = pctStr;
      }
      const cls =
        plaster.stage === 'fresh'
          ? 'meter-fill plaster-fresh'
          : plaster.stage === 'setting'
            ? 'meter-fill plaster-setting'
            : 'meter-fill plaster-hard';
      if (this._cache.plasterCls !== cls) {
        this._cache.plasterCls = cls;
        this.plasterBarEl.className = cls;
      }
    }

    if (this.tileTextEl && this.tileBarEl) {
      if (urgentTile) {
        const sec = (urgentTile.remainingMs / 1000).toFixed(1);
        const pct = Math.round((urgentTile.remainingMs / (urgentTile.durationMs || COLLAPSE_DURATION_MS)) * 100);
        this._setTextCached('tileText', this.tileTextEl, `${sec}s`);
        this.tileBarEl.style.width = `${pct}%`;
        if (this._cache.tileCls !== 'warn') {
          this._cache.tileCls = 'warn';
          this.tileBarEl.className = 'meter-fill tile-warning';
        }
      } else {
        this._setTextCached('tileText', this.tileTextEl, 'Stable');
        if (this._cache.tileCls !== 'stable') {
          this._cache.tileCls = 'stable';
          this.tileBarEl.style.width = '100%';
          this.tileBarEl.className = 'meter-fill tile-stable';
        }
      }
    }

    if (this.heartsEl) {
      const heartText = '♥'.repeat(Math.max(0, hearts)) + '♡'.repeat(Math.max(0, maxHearts - hearts));
      this._setTextCached('hearts', this.heartsEl, heartText);
    }

    if (this.tutorialBannerEl && this.tutorialTextEl) {
      if (tutorialText) {
        this.tutorialBannerEl.classList.remove('hidden');
        this._setTextCached('tutText', this.tutorialTextEl, tutorialText);
      } else {
        this.tutorialBannerEl.classList.add('hidden');
      }
    }
  }
}
