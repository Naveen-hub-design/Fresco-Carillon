import { LEVELS } from './levels.js';
import { Player } from './player.js';
import { Platform } from './platforms.js';
import { CarillonSystem } from './carillon.js';
import { AcousticGate, GATE_STATE } from './acousticGates.js';
import { CollapsingTileManager } from './collapsingTiles.js';
import { PendulumHazard, FallingDebrisHazard } from './hazards.js';
import { PlasterDryingSystem } from './plaster.js';
import { ParticleSystem } from './particles.js';
import { AudioManager } from './audio.js';
import { HudManager } from './hud.js';
import { InputHandler } from './input.js';
import { Camera } from './camera.js';
import { ProgressionManager } from './progression.js';
import { rectsOverlap, distanceBetween } from './collision.js';
import { getNoteSpec } from './musicalNotes.js';

export const VIRTUAL_HEIGHT = 675;

export const GAME_STATE = {
  MENU: 'menu',
  LEVEL_SELECT: 'levelSelect',
  CONTROLS: 'controls',
  SETTINGS: 'settings',
  PLAYING: 'playing',
  PAUSED: 'paused',
  LEVEL_COMPLETE: 'levelComplete',
  GAME_OVER: 'gameOver',
  CAMPAIGN_COMPLETE: 'campaignComplete'
};

export class FrescoCarillonGame {
  constructor({ canvas = null, headless = false } = {}) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.headless = headless;

    this.viewWidth = 1200;
    this.viewHeight = VIRTUAL_HEIGHT;
    this.renderScale = 1;
    this.dpr = 1;

    this.camera = new Camera(this.viewWidth, this.viewHeight);
    this.progression = new ProgressionManager(LEVELS.length);
    this.input = new InputHandler(canvas);
    this.audio = new AudioManager();
    this.hud = new HudManager();
    this.particles = new ParticleSystem();
    this.carillons = new CarillonSystem();
    this.collapsingTiles = new CollapsingTileManager();
    this.plaster = new PlasterDryingSystem();
    this.player = new Player();

    this.platforms = [];
    this.hazards = [];
    this.gates = [];
    this.checkpoints = [];
    this.exit = null;
    this.currentLevel = null;
    this.currentLevelIndex = 0;

    this.state = GAME_STATE.MENU;
    this.previousState = GAME_STATE.MENU;
    this.time = 0;
    this.levelTime = 0;
    this.levelBellsStruck = 0;
    this.hearts = 3;
    this.maxHearts = 3;
    this.victoryIllumination = 0;

    this.audio.setVolume(this.progression.data.volume);
    this.audio.setMuted(this.progression.data.muted);
    this.setReducedMotion(this.progression.data.reducedMotion);

    if (this.canvas && typeof window !== 'undefined') {
      this.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
    }

    if (!this.headless) {
      this.hud.showScreen('menu');
    }
  }

  get saveData() {
    return this.progression.data;
  }

  persistSaveData() {
    this.progression.save();
  }

  resetProgress() {
    this.progression.resetCampaignProgress();
  }

  setReducedMotion(enabled) {
    const flag = Boolean(enabled);
    this.progression.data.reducedMotion = flag;
    this.camera.setReducedMotion(flag);
    this.particles.setReducedMotion(flag);
  }

  resize(width, height, dpr = 1) {
    const safeW = Math.max(320, width);
    const safeH = Math.max(240, height);
    this.dpr = Math.min(2, Math.max(1, dpr));
    this.renderScale = safeH / VIRTUAL_HEIGHT;
    this.viewHeight = VIRTUAL_HEIGHT;
    this.viewWidth = Math.max(480, safeW / this.renderScale);

    if (this.canvas) {
      this.canvas.width = Math.round(safeW * this.dpr);
      this.canvas.height = Math.round(safeH * this.dpr);
    }
    this.camera.setViewSize(this.viewWidth, this.viewHeight);
    this.input.setViewSize(this.viewWidth, this.viewHeight);
  }

  startLevel(levelNumber) {
    const idx = LEVELS.findIndex((lvl) => lvl.id === levelNumber);
    const level = LEVELS[idx >= 0 ? idx : 0];
    this.currentLevel = level;
    this.currentLevelIndex = idx >= 0 ? idx : 0;

    this.platforms = level.platforms.map((p) => new Platform(p));
    this.collapsingTiles.load(level.collapsingTiles);
    this.hazards = (level.hazards || []).map((h) =>
      h.type === 'pendulum' ? new PendulumHazard(h) : new FallingDebrisHazard(h)
    );
    this.carillons.loadLevelCarillons(level.carillonNetworks, level.carillonNodes);
    this.gates = level.gates.map((g) => new AcousticGate(g));
    this.checkpoints = level.checkpoints.map((cp) => ({ ...cp, activated: false }));
    this.exit = { ...level.exit };

    this.plaster.configure(level.plaster);
    this.particles.setWorldSize(level.worldWidth, level.worldHeight);
    this.camera.setWorldSize(level.worldWidth, level.worldHeight);
    this.player.setSpawn(level.spawn.x, level.spawn.y, 'Entrance');
    this.camera.snapTo(this.player.centerX, this.player.centerY);

    this.hearts = this.maxHearts;
    this.levelTime = 0;
    this.levelBellsStruck = 0;
    this.victoryIllumination = 0;
    this.state = GAME_STATE.PLAYING;
    this.audio.startLevelAmbient(level.id);

    this.hud.showScreen('playing');
    this.hud.showToast(level.name, 'info', 2.4);
  }

  restartLevel() {
    if (!this.currentLevel) return;
    this.audio.clearScheduled();
    this.hud.setHintHighlightIndex(-1);
    this.startLevel(this.currentLevel.id);
  }

  replayActiveSequenceHint() {
    let net = this.carillons.getActiveNetwork();
    if (!net && this.carillons.networks instanceof Map) {
      for (const candidate of this.carillons.networks.values()) {
        if (!candidate.completed) {
          net = candidate;
          break;
        }
        if (!net) net = candidate;
      }
    }
    if (!net || !Array.isArray(net.requiredSequence) || net.requiredSequence.length === 0) return false;
    const freqs = net.requiredSequence.map((noteId) => getNoteSpec(noteId).freq);
    this.audio.unlock();
    this.audio.playSequenceHint(freqs, {
      onNote: (idx) => this.hud.setHintHighlightIndex(idx),
      onDone: () => this.hud.setHintHighlightIndex(-1)
    });
    return true;
  }

  togglePause() {
    if (this.state === GAME_STATE.PLAYING) {
      this.state = GAME_STATE.PAUSED;
      this.hud.showScreen('pause');
    } else if (this.state === GAME_STATE.PAUSED) {
      this.state = GAME_STATE.PLAYING;
      this.hud.showScreen('playing');
    }
  }

  getAllColliders() {
    return [...this.platforms, ...this.collapsingTiles.tiles, ...this.gates];
  }

  getPlatformCount() {
    return this.platforms.length;
  }

  handleNodeStrike(node) {
    if (!node) return null;
    this.player.triggerStrikeAnimation();
    this.levelBellsStruck += 1;
    this.progression.recordBellStrike();

    const res = this.carillons.strikeNode(node, {
      audio: this.audio,
      particles: this.particles,
      gates: this.gates,
      camera: this.camera
    });
    if (!res) return null;

    if (res.valid) {
      if (res.completed && !res.alreadyCompleted) {
        this.hud.showToast(`${res.network.name} Complete! Gate Unlocked!`, 'success', 2.8);
      } else if (!res.alreadyCompleted) {
        this.hud.showToast(`Note ${res.noteId} resonated!`, 'info', 1.3);
      }
    } else {
      this.hud.showToast(
        `Discordant ${res.struckNote}! Expected ${res.expectedNote} — Sequence reset.`,
        'error',
        2.3
      );
    }
    return res;
  }

  update(dt) {
    const safeDt = Math.min(dt, 0.05);
    this.time += safeDt;

    if (this.input.mutePressed) {
      this.progression.data.muted = !this.progression.data.muted;
      this.audio.setMuted(this.progression.data.muted);
      this.progression.save();
    }

    if (this.state === GAME_STATE.PLAYING || this.state === GAME_STATE.PAUSED) {
      if (this.input.pausePressed) {
        this.togglePause();
        this.input.endFrame();
        return;
      }
      if (this.input.restartPressed) {
        this.restartLevel();
        this.input.endFrame();
        return;
      }
    }

    // Animate background dust motes on non-paused menu & victory screens
    if (this.state === GAME_STATE.MENU || this.state === GAME_STATE.CAMPAIGN_COMPLETE) {
      this.particles.update(safeDt);
      if (this.state === GAME_STATE.CAMPAIGN_COMPLETE) {
        this.victoryIllumination = Math.min(1, this.victoryIllumination + safeDt * 0.9);
        this.carillons.update(safeDt, null, null, null, false, { audio: this.audio, particles: this.particles });
      }
      this.input.endFrame();
      return;
    }

    // Pause freezes all gameplay simulation, collapse timers, moving platforms, hazards & plaster!
    if (this.state !== GAME_STATE.PLAYING) {
      this.input.endFrame();
      return;
    }

    this.levelTime += safeDt;
    this.progression.addPlayTime(safeDt);
    this.hud.updateToast(safeDt);

    const worldBounds = {
      width: this.currentLevel.worldWidth,
      height: this.currentLevel.worldHeight
    };

    // Update moving platforms before player collision
    for (const plat of this.platforms) {
      plat.update(safeDt, false);
    }

    const colliders = this.getAllColliders();
    const playerEvents = this.player.update(safeDt, this.input, colliders, {
      audio: this.audio,
      worldBounds
    });
    if (playerEvents.landed) {
      this.particles.emitBurst(this.player.centerX, this.player.y + this.player.height, '#e7dcc6', 5, 70);
    }

    // Collapsing tiles
    this.collapsingTiles.update(safeDt, false, playerEvents.standingOn, {
      audio: this.audio,
      particles: this.particles
    });

    // Moving & falling hazards
    for (const hazard of this.hazards) {
      hazard.update(safeDt, false, this.particles);
      if (hazard.hitsPlayer(this.player)) {
        const knockDir = this.player.centerX < hazard.x ? -1 : 1;
        if (this.player.takeDamage(knockDir)) {
          this.audio.playHurt();
          this.camera.addShake(5.5, 0.22);
          this.particles.emitBurst(this.player.centerX, this.player.centerY, '#ff6f59', 12, 140);
          this.hearts -= 1;
          if (this.hearts <= 0) {
            this._triggerGameOver('You were overcome by the dome hazards.');
            this.input.endFrame();
            return;
          }
          this.hud.showToast('Ouch! Watch out for falling debris & pendulums!', 'error', 1.8);
        }
      }
    }

    // Lime plaster drying
    this.plaster.update(safeDt, false);
    if (this.plaster.cured) {
      this._triggerGameOver('The lime plaster cured completely before the final harmony was played.');
      this.input.endFrame();
      return;
    }

    // Falling into abyss
    if (playerEvents.fell) {
      this.hearts -= 1;
      this.progression.recordFall();
      this.camera.addShake(5, 0.2);
      if (this.hearts <= 0) {
        this._triggerGameOver('You lost your footing among the dome scaffolds.');
        this.input.endFrame();
        return;
      }
      this.collapsingTiles.resetAll();
      for (const plat of this.platforms) plat.reset();
      this.player.respawnAtCheckpoint();
      this.camera.snapTo(this.player.centerX, this.player.centerY);
      this.particles.emitBurst(this.player.centerX, this.player.centerY, '#ffe6a3', 10, 110);
      this.audio.playBellNote(392.0, 0.45, 0.45);
      this.hud.showToast(`Respawned at ${this.player.checkpointName}`, 'info', 2.0);
    }

    // Checkpoints
    for (const cp of this.checkpoints) {
      if (!cp.activated && rectsOverlap(this.player, cp)) {
        cp.activated = true;
        this.player.setCheckpoint(cp.x, cp.y, cp.name);
        this.particles.emitBurst(cp.x + cp.width / 2, cp.y + 12, '#ffe6a3', 14, 130);
        this.audio.playBellNote(523.25, 0.45, 0.45);
        this.hud.showToast(`Checkpoint Reached: ${cp.name}`, 'success', 2.0);
      }
    }

    // Carillon interactions & timed sequence windows
    const mouseWorld = {
      x: this.input.mousePos.x + this.camera.x,
      y: this.input.mousePos.y + this.camera.y
    };
    const expiredNets = this.carillons.update(
      safeDt,
      this.player.centerX,
      this.player.centerY,
      mouseWorld,
      false,
      { audio: this.audio, particles: this.particles }
    );
    if (expiredNets.length > 0) {
      this.audio.playWrongNote();
      this.hud.showToast(`${expiredNets[0].name} timed out — sequence reset!`, 'error', 2.0);
    }

    if (this.input.hintPressed) {
      this.replayActiveSequenceHint();
    }

    if (this.input.strikePressed) {
      const nearest = this.carillons.findNearestNodeInRange(this.player.centerX, this.player.centerY, 82);
      if (nearest) {
        this.audio.unlock();
        this.handleNodeStrike(nearest);
      }
    }

    const clicks = this.input.consumeClicks();
    for (const click of clicks) {
      this.audio.unlock();
      const wx = click.x + this.camera.x;
      const wy = click.y + this.camera.y;
      const clickedNode = this.carillons.findNodeAtPoint(wx, wy, 18);
      if (clickedNode) {
        const dist = distanceBetween(this.player.centerX, this.player.centerY, clickedNode.x, clickedNode.y);
        if (dist <= 160) {
          this.handleNodeStrike(clickedNode);
        } else {
          this.hud.showToast('Move closer to strike that bell!', 'info', 1.4);
        }
      }
    }

    // Gates & Particles
    for (const gate of this.gates) {
      gate.update(safeDt, false);
    }
    this.particles.update(safeDt);

    // Smooth camera follow
    this.camera.update(safeDt, this.player.centerX, this.player.centerY, this.player.facing);

    // Exit Arch completion
    if (this.exit && rectsOverlap(this.player, this.exit)) {
      const allGatesOpen = this.gates.every((g) => g.state === GATE_STATE.OPEN || g.state === GATE_STATE.OPENING);
      if (allGatesOpen) {
        this._completeCurrentLevel();
      }
    }

    const tutorialText = this.currentLevel.getTutorial
      ? this.currentLevel.getTutorial(this.player, this.gates)
      : '';
    this.hud.updateGameplay({
      level: this.currentLevel,
      levelTime: this.levelTime,
      checkpointName: this.player.checkpointName,
      activeNetwork: this.carillons.getActiveNetwork(),
      plaster: this.plaster,
      urgentTile: this.collapsingTiles.getMostUrgentTile(),
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      tutorialText
    });

    this.input.endFrame();
  }

  _completeCurrentLevel() {
    this.audio.stopAmbient();
    this.player.triggerVictory();
    const stars = this.hearts >= this.maxHearts ? 3 : this.hearts >= 2 ? 2 : 1;
    this.progression.recordLevelCompletion(this.currentLevel.id, this.levelTime, stars);

    const isFinalLevel = this.currentLevelIndex >= LEVELS.length - 1;
    if (isFinalLevel) {
      this.state = GAME_STATE.CAMPAIGN_COMPLETE;
      this.victoryIllumination = 0.25;
      this.carillons.ringCelebration(this.particles);
      this.audio.playGrandVictoryMelody();
      this.hud.showCampaignVictory(this.progression);
    } else {
      this.audio.playLevelComplete();
      this.state = GAME_STATE.LEVEL_COMPLETE;
      this.hud.showLevelComplete(this.currentLevel, this.levelTime, this.levelBellsStruck, stars);
    }
  }

  _triggerGameOver(reason) {
    this.audio.clearScheduled();
    this.audio.stopAmbient();
    this.hud.setHintHighlightIndex(-1);
    this.state = GAME_STATE.GAME_OVER;
    this.progression.save();
    this.hud.showScreen('gameOver');
    if (typeof document !== 'undefined') {
      const reasonEl = document.getElementById('game-over-reason');
      if (reasonEl) reasonEl.textContent = reason;
    }
  }

  render() {
    if (!this.ctx || !this.canvas) return;
    const ctx = this.ctx;

    ctx.save();
    ctx.setTransform(this.renderScale * this.dpr, 0, 0, this.renderScale * this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.viewWidth, this.viewHeight);

    this._renderBackground(ctx);

    if (!this.currentLevel) {
      // Animated ambient motes on menu screen
      this.particles.render(ctx);
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(-(this.camera.x + this.camera.shakeX), -(this.camera.y + this.camera.shakeY));

    // Plaster moisture ambient tint
    ctx.fillStyle = this.plaster.getEnvironmentTint();
    ctx.fillRect(0, 0, this.currentLevel.worldWidth, this.currentLevel.worldHeight);

    // Checkpoints
    for (const cp of this.checkpoints) {
      this._renderCheckpoint(ctx, cp);
    }

    // Exit Arch
    if (this.exit) {
      this._renderExitArch(ctx, this.exit);
    }

    // Platforms & Collapsing tiles
    const reducedMotion = Boolean(this.progression?.data?.reducedMotion);
    for (const plat of this.platforms) {
      plat.render(ctx, { reducedMotion });
    }
    this.collapsingTiles.render(ctx, { reducedMotion });

    // Acoustic Gates & Carillons
    for (const gate of this.gates) {
      gate.render(ctx, this.time);
    }
    this.carillons.render(ctx, this.time);

    // Hazards & Player & Particles
    for (const hazard of this.hazards) {
      hazard.render(ctx);
    }
    this._renderResonanceIndicator(ctx);
    this.player.render(ctx);
    this.particles.render(ctx);

    ctx.restore();

    // Level 6 grand golden illumination overlay
    if (this.victoryIllumination > 0) {
      ctx.fillStyle = `rgba(255, 230, 163, ${0.22 * this.victoryIllumination})`;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
    }

    ctx.restore();
  }

  _renderResonanceIndicator(ctx) {
    const range = 82;
    const nearest = this.carillons.findNearestNodeInRange(
      this.player.centerX,
      this.player.centerY,
      range
    );
    if (!nearest) return;

    const px = this.player.centerX;
    const py = this.player.centerY;
    const reducedMotion = Boolean(this.progression?.data?.reducedMotion);

    ctx.save();
    // Subtle static range indicator
    ctx.strokeStyle = 'rgba(255, 224, 130, 0.28)';
    ctx.lineWidth = 1.5;
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash([5, 5]);
    }
    ctx.beginPath();
    ctx.arc(px, py, range, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle animated resonance ripple (disabled under Reduced Motion)
    if (!reducedMotion) {
      const phase = (this.time * 1.4) % 1;
      const rippleRadius = 22 + phase * (range - 22);
      const alpha = (1 - phase) * 0.35;
      if (typeof ctx.setLineDash === 'function') {
        ctx.setLineDash([]);
      }
      ctx.strokeStyle = `rgba(255, 230, 163, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, rippleRadius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderBackground(ctx) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, this.viewHeight);
    skyGrad.addColorStop(0, '#2a221d');
    skyGrad.addColorStop(0.55, '#443429');
    skyGrad.addColorStop(1, '#231a14');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    const reducedMotion = Boolean(this.progression?.data?.reducedMotion);

    // Far layer: subtle Renaissance dome ribs & clerestory arches (0.1x parallax)
    const farParallaxX = reducedMotion ? 0 : -(this.camera.x * 0.1) % 480;
    ctx.save();
    ctx.strokeStyle = 'rgba(232, 194, 122, 0.07)';
    ctx.fillStyle = 'rgba(214, 198, 170, 0.035)';
    ctx.lineWidth = 2;
    for (let x = farParallaxX - 480; x < this.viewWidth + 480; x += 480) {
      ctx.beginPath();
      ctx.arc(x + 240, 260, 175, Math.PI, 0);
      ctx.stroke();

      // Subtle oculus rose window
      ctx.beginPath();
      ctx.arc(x + 240, 145, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Mid layer: stone pilasters, sconces & banners (0.22x parallax)
    const parallaxX = reducedMotion ? 0 : -(this.camera.x * 0.22) % 360;

    for (let x = parallaxX - 360; x < this.viewWidth + 360; x += 360) {
      // Stone pilaster
      ctx.fillStyle = 'rgba(214, 198, 170, 0.08)';
      ctx.fillRect(x, 36, 36, this.viewHeight - 36);

      // Flickering Renaissance torch sconce on pilaster
      const flicker = reducedMotion ? 0.85 : 0.75 + Math.sin(this.time * 13 + x) * 0.25;
      ctx.fillStyle = `rgba(255, 195, 95, ${0.24 * flicker})`;
      ctx.beginPath();
      ctx.arc(x + 18, 250, 26 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffcf70';
      ctx.beginPath();
      ctx.arc(x + 18, 250, 5.5, 0, Math.PI * 2);
      ctx.fill();

      // Gentle swaying decorative Renaissance banner
      const sway = reducedMotion ? 0 : Math.sin(this.time * 1.8 + x * 0.01) * 4;
      ctx.fillStyle = 'rgba(196, 99, 69, 0.35)';
      ctx.beginPath();
      ctx.moveTo(x + 58, 70);
      ctx.lineTo(x + 92, 70);
      ctx.lineTo(x + 92 + sway, 170);
      ctx.lineTo(x + 75 + sway, 152);
      ctx.lineTo(x + 58 + sway, 170);
      ctx.closePath();
      ctx.fill();

      // Painted fresco arch
      ctx.strokeStyle = 'rgba(212, 165, 72, 0.24)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x + 180, 220, 130, Math.PI, 0);
      ctx.stroke();

      // Animated stained glass oculus window
      const winX = x + 180;
      const winY = 145;
      const glassShimmer = 0.85 + Math.sin(this.time * 1.4 + x * 0.02) * 0.15;
      const winGrad = ctx.createRadialGradient(winX, winY, 6, winX, winY, 54);
      winGrad.addColorStop(0, `rgba(255, 230, 163, ${0.72 * glassShimmer})`);
      winGrad.addColorStop(0.55, 'rgba(46, 94, 138, 0.45)');
      winGrad.addColorStop(1, 'rgba(196, 99, 69, 0.26)');
      ctx.fillStyle = winGrad;
      ctx.beginPath();
      ctx.arc(winX, winY, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(212, 165, 72, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Subtle sunlight ray
      const beamGrad = ctx.createLinearGradient(winX, winY, winX + 90, this.viewHeight);
      beamGrad.addColorStop(0, `rgba(255, 230, 163, ${0.15 * glassShimmer})`);
      beamGrad.addColorStop(1, 'rgba(255, 230, 163, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(winX - 38, winY + 28);
      ctx.lineTo(winX + 38, winY + 28);
      ctx.lineTo(winX + 165, this.viewHeight);
      ctx.lineTo(winX - 75, this.viewHeight);
      ctx.closePath();
      ctx.fill();
    }
  }

  _renderCheckpoint(ctx, cp) {
    ctx.save();
    const cx = cp.x + cp.width / 2;
    const baseY = cp.y + cp.height;

    ctx.fillStyle = '#5a4635';
    ctx.fillRect(cx - 8, baseY - 24, 16, 24);
    ctx.fillStyle = '#d4a548';
    ctx.beginPath();
    ctx.moveTo(cx - 14, baseY - 24);
    ctx.lineTo(cx + 14, baseY - 24);
    ctx.lineTo(cx + 9, baseY - 16);
    ctx.lineTo(cx - 9, baseY - 16);
    ctx.closePath();
    ctx.fill();

    const reducedMotion = Boolean(this.progression?.data?.reducedMotion);
    const flamePulse = cp.activated
      ? (reducedMotion ? 8 : 7.5 + Math.sin(this.time * 10) * 1.5)
      : 4.0;

    if (cp.activated) {
      if (!reducedMotion) {
        ctx.fillStyle = 'rgba(255, 230, 163, 0.22)';
        ctx.beginPath();
        ctx.arc(cx, baseY - 30, flamePulse * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffe6a3';
      ctx.beginPath();
      ctx.arc(cx, baseY - 30, flamePulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, baseY - 30, flamePulse * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(212, 165, 72, 0.25)';
      ctx.beginPath();
      ctx.arc(cx, baseY - 30, flamePulse, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderExitArch(ctx, exit) {
    ctx.save();
    const cx = exit.x + exit.width / 2;
    const glow = 0.2 + Math.sin(this.time * 3) * 0.06;
    ctx.fillStyle = `rgba(255, 230, 163, ${glow})`;
    ctx.strokeStyle = '#f2cb72';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(exit.x, exit.y + exit.height);
    ctx.lineTo(exit.x, exit.y + 36);
    ctx.arc(cx, exit.y + 36, exit.width / 2, Math.PI, 0);
    ctx.lineTo(exit.x + exit.width, exit.y + exit.height);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffe6a3';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('EXIT', cx, exit.y - 10);
    ctx.restore();
  }
}
