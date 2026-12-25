import { FrescoCarillonGame, GAME_STATE } from './game.js';
import { LEVELS } from './levels.js';

function initBrowserGame() {
  const shell = document.getElementById('game-shell');
  const canvas = document.getElementById('game-canvas');
  const game = new FrescoCarillonGame({ canvas });

  const volumeInput = document.getElementById('input-volume');
  const volumeLabel = document.getElementById('label-volume');
  const muteInput = document.getElementById('input-mute');
  const reducedMotionInput = document.getElementById('input-reduced-motion');
  const hudMuteBtn = document.getElementById('btn-hud-mute');
  const pauseMuteBtn = document.getElementById('btn-pause-mute');
  const menuFsBtn = document.getElementById('btn-menu-fullscreen');
  const hudFsBtn = document.getElementById('btn-hud-fullscreen');

  function isFullscreen() {
    return Boolean(document.fullscreenElement);
  }

  function syncFullscreenUI() {
    const fs = isFullscreen();
    if (menuFsBtn) menuFsBtn.textContent = fs ? 'Exit Fullscreen ⛶' : 'Enter Fullscreen ⛶';
    if (hudFsBtn) hudFsBtn.title = fs ? 'Exit Fullscreen' : 'Enter Fullscreen';
  }

  async function toggleFullscreen() {
    try {
      if (!isFullscreen()) {
        await (shell?.requestFullscreen?.() || document.documentElement.requestFullscreen());
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Browser may block fullscreen if not triggered by user gesture
    } finally {
      syncFullscreenUI();
      handleResize();
    }
  }

  function handleResize() {
    game.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
  }

  window.addEventListener('resize', handleResize);
  window.addEventListener('keydown', (e) => {
    if (e.code === 'F11') {
      e.preventDefault();
      toggleFullscreen();
    } else if (e.code === 'Escape') {
      if (
        game.state === GAME_STATE.SETTINGS ||
        game.state === GAME_STATE.LEVEL_SELECT ||
        game.state === GAME_STATE.CONTROLS
      ) {
        if (game.previousState === GAME_STATE.PAUSED) {
          game.state = GAME_STATE.PAUSED;
          game.hud.showScreen('pause');
        } else {
          game.state = GAME_STATE.MENU;
          game.hud.showScreen('menu');
        }
      }
    }
  });
  document.addEventListener('fullscreenchange', () => {
    syncFullscreenUI();
    handleResize();
  });

  let lastMuteState = null;
  function syncSettingsUI(force = false) {
    const muted = game.saveData.muted;
    if (!force && lastMuteState === muted) return;
    lastMuteState = muted;

    const pct = Math.round(game.saveData.volume * 100);
    if (volumeInput) volumeInput.value = String(pct);
    if (volumeLabel) volumeLabel.textContent = `${pct}%`;
    if (muteInput) muteInput.checked = muted;
    if (reducedMotionInput) reducedMotionInput.checked = Boolean(game.saveData.reducedMotion);
    if (hudMuteBtn) hudMuteBtn.textContent = muted ? '🔇' : '🔊';
    if (pauseMuteBtn) pauseMuteBtn.textContent = muted ? 'Sound: Off 🔇' : 'Sound: On 🔊';
  }

  function openLevelSelect() {
    renderLevelSelect();
    game.state = GAME_STATE.LEVEL_SELECT;
    game.hud.showScreen('levelSelect');
  }

  function renderLevelSelect() {
    const list = document.getElementById('level-select-list');
    if (!list) return;
    list.innerHTML = '';

    for (const lvl of LEVELS) {
      const unlocked = game.progression.isLevelUnlocked(lvl.id);
      const completed = game.progression.isLevelCompleted(lvl.id);
      const bestTime = game.saveData.bestTimes?.[lvl.id];

      const card = document.createElement('button');
      card.className = `level-card${unlocked ? '' : ' locked'}`;
      card.disabled = !unlocked;

      const top = document.createElement('div');
      const title = document.createElement('h3');
      title.textContent = lvl.name;

      const desc = document.createElement('p');
      desc.textContent = lvl.shortDesc;

      top.appendChild(title);
      top.appendChild(desc);

      const footer = document.createElement('div');
      footer.className = 'level-card-footer';

      const diff = document.createElement('span');
      diff.className = 'level-diff';
      diff.textContent = lvl.difficulty;

      const status = document.createElement('span');
      status.className = 'level-status';
      const bestStars = game.saveData.bestStars?.[lvl.id];
      const starBadge = typeof bestStars === 'number' ? ` ${'★'.repeat(bestStars)}` : '';
      if (completed) {
        status.textContent = (typeof bestTime === 'number' ? `✓ ${bestTime}s` : '✓ Completed') + starBadge;
      } else if (unlocked) {
        status.textContent = 'Unlocked';
      } else {
        status.textContent = '🔒 Locked';
      }

      footer.appendChild(diff);
      footer.appendChild(status);

      card.appendChild(top);
      card.appendChild(footer);

      card.addEventListener('click', () => {
        if (!unlocked) return;
        game.audio.unlock();
        game.startLevel(lvl.id);
      });
      list.appendChild(card);
    }
  }

  handleResize();
  syncSettingsUI(true);
  syncFullscreenUI();

  // Main Menu
  document.getElementById('btn-play')?.addEventListener('click', () => {
    game.audio.unlock();
    const startId = game.saveData.completedLevels.length >= LEVELS.length ? 1 : game.saveData.unlockedLevel;
    game.startLevel(startId);
  });

  document.getElementById('btn-level-select')?.addEventListener('click', openLevelSelect);

  document.getElementById('btn-controls')?.addEventListener('click', () => {
    game.state = GAME_STATE.CONTROLS;
    game.hud.showScreen('controls');
  });

  document.getElementById('btn-controls-back')?.addEventListener('click', () => {
    game.state = GAME_STATE.MENU;
    game.hud.showScreen('menu');
  });

  document.getElementById('btn-settings')?.addEventListener('click', () => {
    game.previousState = GAME_STATE.MENU;
    syncSettingsUI(true);
    game.state = GAME_STATE.SETTINGS;
    game.hud.showScreen('settings');
  });

  menuFsBtn?.addEventListener('click', toggleFullscreen);
  hudFsBtn?.addEventListener('click', toggleFullscreen);
  document.getElementById('btn-settings-fullscreen')?.addEventListener('click', toggleFullscreen);

  // Level Select
  document.getElementById('btn-level-back')?.addEventListener('click', () => {
    game.state = GAME_STATE.MENU;
    game.hud.showScreen('menu');
  });

  // Settings
  volumeInput?.addEventListener('input', (e) => {
    const vol = Number(e.target.value) / 100;
    game.saveData.volume = vol;
    game.audio.setVolume(vol);
    game.persistSaveData();
    syncSettingsUI(true);
  });

  muteInput?.addEventListener('change', (e) => {
    game.saveData.muted = e.target.checked;
    game.audio.setMuted(game.saveData.muted);
    game.persistSaveData();
    syncSettingsUI(true);
  });

  reducedMotionInput?.addEventListener('change', (e) => {
    game.setReducedMotion(e.target.checked);
    game.persistSaveData();
  });

  const saveStatusEl = document.getElementById('settings-save-status');
  document.getElementById('btn-export-save')?.addEventListener('click', () => {
    const json = game.progression.exportSaveJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fresco-carillon-save.json';
    a.click();
    URL.revokeObjectURL(url);
    if (saveStatusEl) saveStatusEl.textContent = 'Save data exported.';
  });

  const importInput = document.getElementById('input-import-save');
  document.getElementById('btn-import-save')?.addEventListener('click', () => {
    if (importInput) {
      importInput.value = '';
      importInput.click();
    }
  });

  importInput?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = game.progression.importSaveJson(text);
    if (res.ok) {
      game.audio.setVolume(game.saveData.volume);
      game.audio.setMuted(game.saveData.muted);
      game.setReducedMotion(game.saveData.reducedMotion);
      syncSettingsUI(true);
      if (saveStatusEl) saveStatusEl.textContent = 'Save data imported successfully.';
    } else if (saveStatusEl) {
      saveStatusEl.textContent = `Import failed: ${res.error}`;
    }
  });

  document.getElementById('btn-reset-progress')?.addEventListener('click', () => {
    game.resetProgress();
    renderLevelSelect();
    game.hud.showToast('Saved progress reset.', 'info', 2.0);
  });

  document.getElementById('btn-settings-back')?.addEventListener('click', () => {
    if (game.previousState === GAME_STATE.PAUSED) {
      game.state = GAME_STATE.PAUSED;
      game.hud.showScreen('pause');
    } else {
      game.state = GAME_STATE.MENU;
      game.hud.showScreen('menu');
    }
  });

  // HUD buttons
  hudMuteBtn?.addEventListener('click', () => {
    game.saveData.muted = !game.saveData.muted;
    game.audio.setMuted(game.saveData.muted);
    game.persistSaveData();
    syncSettingsUI(true);
  });

  document.getElementById('btn-hud-hint')?.addEventListener('click', () => {
    game.replayActiveSequenceHint();
  });

  document.getElementById('btn-hud-restart')?.addEventListener('click', () => game.restartLevel());
  document.getElementById('btn-hud-pause')?.addEventListener('click', () => game.togglePause());

  // Pause Menu
  document.getElementById('btn-resume')?.addEventListener('click', () => game.togglePause());
  document.getElementById('btn-pause-restart')?.addEventListener('click', () => game.restartLevel());
  document.getElementById('btn-pause-levels')?.addEventListener('click', openLevelSelect);
  pauseMuteBtn?.addEventListener('click', () => {
    game.saveData.muted = !game.saveData.muted;
    game.audio.setMuted(game.saveData.muted);
    game.persistSaveData();
    syncSettingsUI(true);
  });

  document.getElementById('btn-pause-settings')?.addEventListener('click', () => {
    game.previousState = GAME_STATE.PAUSED;
    syncSettingsUI(true);
    game.state = GAME_STATE.SETTINGS;
    game.hud.showScreen('settings');
  });
  document.getElementById('btn-pause-menu')?.addEventListener('click', () => {
    game.state = GAME_STATE.MENU;
    game.hud.showScreen('menu');
  });

  // Level Complete
  document.getElementById('btn-next-level')?.addEventListener('click', () => {
    const nextId = (game.currentLevel?.id || 1) + 1;
    game.startLevel(nextId);
  });
  document.getElementById('btn-complete-replay')?.addEventListener('click', () => game.restartLevel());
  document.getElementById('btn-complete-levels')?.addEventListener('click', openLevelSelect);
  document.getElementById('btn-complete-menu')?.addEventListener('click', () => {
    game.state = GAME_STATE.MENU;
    game.hud.showScreen('menu');
  });

  // Game Over
  document.getElementById('btn-retry-level')?.addEventListener('click', () => game.restartLevel());
  document.getElementById('btn-gameover-levels')?.addEventListener('click', openLevelSelect);
  document.getElementById('btn-gameover-menu')?.addEventListener('click', () => {
    game.state = GAME_STATE.MENU;
    game.hud.showScreen('menu');
  });

  // Campaign Complete
  document.getElementById('btn-campaign-replay')?.addEventListener('click', () => game.startLevel(1));
  document.getElementById('btn-campaign-levels')?.addEventListener('click', openLevelSelect);
  document.getElementById('btn-campaign-menu')?.addEventListener('click', () => {
    game.state = GAME_STATE.MENU;
    game.hud.showScreen('menu');
  });

  // Mobile Touch Controls
  const touchBindings = [
    ['btn-touch-left', 'ArrowLeft'],
    ['btn-touch-right', 'ArrowRight'],
    ['btn-touch-jump', 'Space'],
    ['btn-touch-strike', 'KeyE']
  ];
  for (const [id, code] of touchBindings) {
    const btn = document.getElementById(id);
    if (!btn) continue;
    btn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      game.audio.unlock();
      game.input.setKey(code, true);
    }, { passive: false });
    const release = (e) => {
      e.preventDefault();
      game.input.setKey(code, false);
    };
    btn.addEventListener('touchend', release, { passive: false });
    btn.addEventListener('touchcancel', release, { passive: false });
  }

  let lastTime = performance.now();
  function frame(now) {
    const dt = (now - lastTime) / 1000;
    lastTime = now;

    game.update(dt);
    game.render();
    syncSettingsUI(false);

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (typeof document !== 'undefined') {
  window.addEventListener('DOMContentLoaded', initBrowserGame);
}
