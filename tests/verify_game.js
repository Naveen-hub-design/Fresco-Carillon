import assert from 'node:assert/strict';
import { getNoteSpec, MUSICAL_NOTES } from '../src/musicalNotes.js';
import { Platform } from '../src/platforms.js';
import { FrescoCarillonGame, GAME_STATE } from '../src/game.js';
import { GATE_STATE } from '../src/acousticGates.js';
import { CollapsingTile, TILE_STATE, COLLAPSE_DURATION_MS } from '../src/collapsingTiles.js';
import { PLAYER_ANIM } from '../src/player.js';
import { LEVELS, validateAllLevels, validateLevel } from '../src/levels.js';

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`✓ ${name}`);
  } catch (err) {
    console.error(`✗ ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

function stepFrames(game, frames, dt = 1 / 60) {
  for (let i = 0; i < frames; i++) {
    game.update(dt);
  }
}

function createMockStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear()
  };
}

test('Exactly 6 distinct levels defined with valid geometry and sequences', () => {
  assert.equal(LEVELS.length, 6);
  const names = new Set(LEVELS.map((l) => l.name));
  assert.equal(names.size, 6);
  for (let i = 0; i < 6; i++) {
    assert.equal(LEVELS[i].id, i + 1);
    assert.ok(LEVELS[i].carillonNetworks.length >= 1);
    assert.ok(LEVELS[i].gates.length >= 1);
    assert.ok(LEVELS[i].exit);
  }
});

test('Responsive resize maintains aspect projection without stretching', () => {
  const game = new FrescoCarillonGame({ headless: true });
  game.resize(1920, 1080, 1);
  assert.equal(game.viewHeight, 675);
  assert.equal(Math.round(game.viewWidth), 1200);

  game.resize(2560, 1080, 1.5);
  assert.equal(game.viewHeight, 675);
  assert.equal(Math.round(game.viewWidth), 1600);
  assert.equal(game.dpr, 1.5);
});

test('Player movement and smooth animation states (idle, walk, run, jump, fall, land, strike, hurt, victory)', () => {
  const game = new FrescoCarillonGame({ headless: true });
  game.startLevel(1);
  stepFrames(game, 15);
  assert.equal(game.player.animState, PLAYER_ANIM.IDLE);

  // Move right: walk -> run
  game.input.setKey('KeyD', true);
  stepFrames(game, 3);
  assert.equal(game.player.animState, PLAYER_ANIM.WALK);
  stepFrames(game, 15);
  assert.equal(game.player.animState, PLAYER_ANIM.RUN);
  game.input.setKey('KeyD', false);

  // Jump -> Fall -> Land
  game.input.setKey('Space', true);
  game.update(1 / 60);
  game.input.setKey('Space', false);
  stepFrames(game, 5);
  assert.equal(game.player.animState, PLAYER_ANIM.JUMP);

  stepFrames(game, 25);
  assert.equal(game.player.animState, PLAYER_ANIM.FALL);

  stepFrames(game, 35);
  assert.equal(game.player.grounded, true);

  // Strike animation
  game.player.triggerStrikeAnimation();
  assert.equal(game.player.animState, PLAYER_ANIM.STRIKE);

  // Hurt animation
  assert.equal(game.player.takeDamage(-1), true);
  assert.equal(game.player.animState, PLAYER_ANIM.HURT);

  // Victory animation
  game.player.triggerVictory();
  assert.equal(game.player.animState, PLAYER_ANIM.VICTORY);
});

test('Carillon node activation, incorrect reset, echoing nodes, and chord validation', () => {
  const game = new FrescoCarillonGame({ headless: true });
  game.startLevel(3); // Echoing Corridor
  const net = game.carillons.networks.get('echo-triad');
  const [nE, nG, nB] = net.nodes;

  assert.equal(nE.isEchoing, true);
  const r1 = game.handleNodeStrike(nE);
  assert.equal(r1.valid, true);
  assert.ok(nE.echoPendingTimer > 0, 'Echoing node should schedule delayed echo');

  // Step 0.6s so echo fires
  stepFrames(game, 36, 1 / 60);
  assert.equal(nE.echoPendingTimer, 0, 'Echo should complete after ~0.52s');

  // Wrong note resets progress
  const rWrong = game.handleNodeStrike(nB);
  assert.equal(rWrong.valid, false);
  assert.equal(net.progress, 0);

  // Complete correct sequence
  assert.equal(game.handleNodeStrike(nE).valid, true);
  assert.equal(game.handleNodeStrike(nG).valid, true);
  const rDone = game.handleNodeStrike(nB);
  assert.equal(rDone.completed, true);
  assert.equal(net.completed, true);
});

test('Gate does not unlock on touch; unlocks and opens only on chord completion', () => {
  const game = new FrescoCarillonGame({ headless: true });
  game.startLevel(1);
  const gate = game.gates[0];
  assert.equal(gate.state, GATE_STATE.LOCKED);

  game.player.x = gate.x - game.player.width;
  game.player.y = gate.y + 40;
  game.input.setKey('KeyD', true);
  stepFrames(game, 10);
  game.input.setKey('KeyD', false);
  assert.equal(gate.state, GATE_STATE.LOCKED);
  assert.ok(game.player.x <= gate.x - game.player.width);

  for (const n of game.carillons.nodes) {
    game.handleNodeStrike(n);
  }
  assert.equal(gate.state, GATE_STATE.RECEIVING_ENERGY);
  stepFrames(game, 95, 1 / 60);
  assert.equal(gate.state, GATE_STATE.OPEN);
  assert.equal(gate.solid, false);
});

test('Collapsing tile exact 2000ms countdown, pause freeze, collision removal, and restart reset', () => {
  const game = new FrescoCarillonGame({ headless: true });
  game.startLevel(2);
  const tile = game.collapsingTiles.tiles[0];
  assert.equal(tile.durationMs, COLLAPSE_DURATION_MS);
  assert.equal(tile.state, TILE_STATE.STABLE);

  // Passing nearby does not trigger
  game.player.x = tile.x - 45;
  game.player.y = tile.y - game.player.height;
  stepFrames(game, 10);
  assert.equal(tile.state, TILE_STATE.STABLE);

  // Step onto tile
  game.player.x = tile.x + 20;
  game.player.y = tile.y - game.player.height - 1;
  game.player.vy = 10;
  game.update(0.05);
  assert.equal(tile.state, TILE_STATE.TRIGGERED);
  assert.equal(tile.elapsedMs, 50);

  game.player.x = 50;
  game.player.y = 500;

  // Pause freezes tile timer AND moving platforms
  game.togglePause();
  assert.equal(game.state, GAME_STATE.PAUSED);
  stepFrames(game, 60, 0.05);
  assert.equal(tile.elapsedMs, 50);

  game.togglePause();
  for (let i = 0; i < 38; i++) {
    game.update(0.05);
  }
  assert.equal(tile.elapsedMs, 1950);
  assert.equal(tile.state, TILE_STATE.COLLAPSING);
  assert.equal(tile.solid, true);

  game.update(0.05);
  assert.equal(tile.elapsedMs, 2000);
  assert.equal(tile.state, TILE_STATE.MISSING);
  assert.equal(tile.solid, false);

  game.restartLevel();
  const resetTile = game.collapsingTiles.tiles[0];
  assert.equal(resetTile.state, TILE_STATE.STABLE);
  assert.equal(resetTile.solid, true);
});

test('Moving platforms carry player cleanly and pause freezes them', () => {
  const game = new FrescoCarillonGame({ headless: true });
  game.startLevel(3);
  const movingPlat = game.platforms.find((p) => p.isMoving && p.moveX > 0);
  assert.ok(movingPlat);

  game.player.x = movingPlat.x + 25;
  game.player.y = movingPlat.y - game.player.height;
  game.player.vy = 0;
  game.player.grounded = true;
  game.player.standingOn = movingPlat;

  const startPlayerX = game.player.x;
  const startPlatX = movingPlat.x;
  stepFrames(game, 20, 1 / 60);
  assert.notEqual(movingPlat.x, startPlatX, 'Moving platform should advance');
  assert.ok(Math.abs((game.player.x - startPlayerX) - (movingPlat.x - startPlatX)) < 2, 'Player should move with platform');

  const pausedPlatX = movingPlat.x;
  game.togglePause();
  stepFrames(game, 30, 1 / 60);
  assert.equal(movingPlat.x, pausedPlatX, 'Pause must freeze moving platforms');
});

test('Level 4 faster tiles, timed sequence expiration, and hazards', () => {
  const game = new FrescoCarillonGame({ headless: true });
  game.startLevel(4);
  const fastTile = game.collapsingTiles.tiles[0];
  assert.equal(fastTile.durationMs, 1400);

  // Timed sequence reset on expiration
  const net = game.carillons.networks.get('dome-ascent');
  assert.ok(net.sequenceWindowSeconds > 0);
  game.handleNodeStrike(net.nodes[0]);
  assert.equal(net.progress, 1);

  // Advance past sequenceWindowSeconds (18s)
  for (let i = 0; i < 380; i++) {
    game.update(0.05);
  }
  assert.equal(net.progress, 0, 'Timed sequence should reset when window expires');
});

test('Progression unlocks sequentially, persists to localStorage, and completes all 6 levels', () => {
  globalThis.localStorage = createMockStorage();
  const game = new FrescoCarillonGame({ headless: true });

  assert.equal(game.progression.isLevelUnlocked(1), true);
  assert.equal(game.progression.isLevelUnlocked(2), false);

  for (let levelId = 1; levelId <= 6; levelId++) {
    game.startLevel(levelId);
    assert.equal(game.currentLevel.id, levelId);

    // Complete every carillon network in the level in exact required order
    for (const net of game.carillons.networks.values()) {
      for (const noteId of net.requiredSequence) {
        const node = net.nodes.find((n) => n.noteId === noteId);
        assert.ok(node, `Missing node ${noteId} in Level ${levelId}`);
        const res = game.handleNodeStrike(node);
        assert.equal(res.valid, true);
      }
      assert.equal(net.completed, true);
    }

    // Advance frames so all gates open
    stepFrames(game, 100, 1 / 60);
    for (const gate of game.gates) {
      assert.equal(gate.state, GATE_STATE.OPEN, `Gate ${gate.id} in Level ${levelId} should open`);
    }

    // Enter Exit Arch
    game.player.x = game.exit.x + 12;
    game.player.y = game.exit.y + 12;
    game.update(1 / 60);

    if (levelId < 6) {
      assert.equal(game.state, GAME_STATE.LEVEL_COMPLETE);
      assert.equal(game.progression.isLevelUnlocked(levelId + 1), true);
    } else {
      assert.equal(game.state, GAME_STATE.CAMPAIGN_COMPLETE);
    }
  }

  // Simulate browser refresh by creating a fresh game instance reading localStorage
  const reloadedGame = new FrescoCarillonGame({ headless: true });
  assert.equal(reloadedGame.progression.data.unlockedLevel, 6);
  assert.equal(reloadedGame.progression.data.completedLevels.length, 6);

  delete globalThis.localStorage;
});


import { clamp, lerp, approach } from '../src/physics.js';
test('Physics helpers clamp, lerp, and approach', () => {
  assert.equal(clamp(15, 0, 10), 10);
  assert.equal(clamp(-5, 0, 10), 0);
  assert.equal(lerp(0, 100, 0.25), 25);
  assert.equal(approach(0, 10, 4), 4);
  assert.equal(approach(10, 0, 4), 6);
});


import { rectsOverlap, pointInCircle } from '../src/collision.js';
test('Collision helpers rectsOverlap and pointInCircle', () => {
  assert.equal(rectsOverlap({ x: 0, y: 0, width: 10, height: 10 }, { x: 5, y: 5, width: 10, height: 10 }), true);
  assert.equal(rectsOverlap({ x: 0, y: 0, width: 10, height: 10 }, { x: 10, y: 0, width: 10, height: 10 }), false);
  assert.equal(pointInCircle(3, 4, 0, 0, 5), true);
  assert.equal(pointInCircle(4, 4, 0, 0, 5), false);
});


import { PlasterDryingSystem } from '../src/plaster.js';
test('PlasterDryingSystem stages and pause freeze', () => {
  const p = new PlasterDryingSystem();
  p.configure({ enabled: true, durationSeconds: 100 });
  assert.equal(p.stage, 'fresh');
  p.update(50, true);
  assert.equal(p.elapsedSeconds, 0, 'Pause must freeze plaster drying');
  p.update(50, false);
  assert.equal(p.stage, 'setting');
  p.update(50, false);
  assert.equal(p.cured, true);
});


import { ParticleSystem } from '../src/particles.js';
test('ParticleSystem enforces MAX_PARTICLES cap and cleans expired', () => {
  const ps = new ParticleSystem();
  ps.emitBurst(100, 100, '#fff', 220, 100);
  assert.ok(ps.particles.length <= 180);
  ps.update(2.0);
  assert.equal(ps.particles.length, 0);
});


import { AudioManager } from '../src/audio.js';
test('AudioManager volume clamping and mute toggle', () => {
  const a = new AudioManager();
  a.setVolume(1.5);
  assert.equal(a.volume, 1);
  a.setVolume(-0.2);
  assert.equal(a.volume, 0);
  a.setMuted(true);
  assert.equal(a.muted, true);
});


import { Camera } from '../src/camera.js';
test('Camera clamps to world bounds and decays shake', () => {
  const cam = new Camera(800, 600);
  cam.setWorldSize(1600, 720);
  cam.snapTo(-200, -100);
  assert.equal(cam.x, 0);
  assert.equal(cam.y, 0);
  cam.addShake(6, 0.2);
  cam.update(0.25, 400, 300, 1);
  assert.equal(cam.shakeTimer, 0);
});


test('Level 5 dual-tower combined gate requires both towers', () => {
  const game = new FrescoCarillonGame({ headless: true });
  game.startLevel(5);
  const west = game.carillons.networks.get('west-tower');
  for (const n of west.requiredSequence) {
    game.handleNodeStrike(west.nodes.find((x) => x.noteId === n));
  }
  stepFrames(game, 95, 1 / 60);
  assert.equal(game.gates.find((g) => g.id === 'gate-west-bridge').state, GATE_STATE.OPEN);
  assert.equal(game.gates.find((g) => g.id === 'gate-twin-combined').state, GATE_STATE.LOCKED);
});


test('Level 6 Grand Acoustic Gate requires all 3 movements', () => {
  const game = new FrescoCarillonGame({ headless: true });
  game.startLevel(6);
  const grand = game.gates.find((g) => g.id === 'gate-grand');
  assert.equal(grand.requiredNetworks.length, 3);
  assert.equal(grand.state, GATE_STATE.LOCKED);
});


import { InputHandler } from '../src/input.js';
test('InputHandler tracks key presses and clears on endFrame', () => {
  const inp = new InputHandler();
  inp.setKey('Space', true);
  assert.equal(inp.jumpPressed, true);
  inp.endFrame();
  assert.equal(inp.jumpPressed, false);
  assert.equal(inp.isDown('Space'), true);
});


import { ProgressionManager } from '../src/progression.js';
test('ProgressionManager records best times and resets cleanly', () => {
  const pm = new ProgressionManager(6);
  pm.recordLevelCompletion(1, 24.5);
  pm.recordLevelCompletion(1, 18.2);
  assert.equal(pm.data.bestTimes[1], 18.2);
  pm.resetCampaignProgress();
  assert.equal(pm.data.unlockedLevel, 1);
  assert.equal(pm.data.completedLevels.length, 0);
});

test('Regression: guards and helper methods behave safely', () => {
  const cam = new Camera(800, 600);
  cam.addShake(-5, NaN);
  assert.equal(cam.shakeTimer, 0);

  const game = new FrescoCarillonGame({ headless: true });
  game.startLevel(1);
  assert.ok(game.getPlatformCount() >= 4);
  const summary = game.carillons.getNetworkProgressSummary();
  assert.equal(summary.total, 1);
  assert.equal(summary.completed, 0);
});

test('Harmonic hint replays active sequence and cleans up scheduled timers', () => {
  const game = new FrescoCarillonGame({ headless: true });
  game.startLevel(1);
  game.update(1 / 60);

  game.input.setKey('KeyH', true);
  assert.equal(game.input.hintPressed, true);
  game.input.endFrame();

  const replayed = game.replayActiveSequenceHint();
  assert.equal(replayed, true);
  assert.ok(game.audio._scheduledTimers.length > 0);

  // Calling again clears previous timers before scheduling new ones
  const firstCount = game.audio._scheduledTimers.length;
  game.replayActiveSequenceHint();
  assert.equal(game.audio._scheduledTimers.length, firstCount);

  game.audio.clearScheduled();
  assert.equal(game.audio._scheduledTimers.length, 0);
});

test('Colorblind accessibility: musical notes have distinct shapes and labels', () => {
  const shapes = new Set();
  for (const [id, spec] of Object.entries(MUSICAL_NOTES)) {
    assert.ok(spec.label && spec.label.length > 0, `Missing label for ${id}`);
    assert.ok(spec.shape && spec.shape.length > 0, `Missing shape for ${id}`);
    shapes.add(spec.shape);
  }
  assert.equal(shapes.size, Object.keys(MUSICAL_NOTES).length);

  const fallback = getNoteSpec('UNKNOWN_NOTE');
  assert.equal(fallback.label, 'UNKNOWN_NOTE');
  assert.ok(fallback.shape && fallback.shape.length > 0);
});

test('Reduced Motion disables camera shake and limits non-essential particles', () => {
  const game = new FrescoCarillonGame({ headless: true });
  game.setReducedMotion(true);
  assert.equal(game.saveData.reducedMotion, true);

  game.camera.addShake(6, 0.25);
  assert.equal(game.camera.shakeTimer, 0);
  assert.equal(game.camera.shakeMagnitude, 0);

  game.particles.particles = [];
  game.particles.emitBurst(100, 100, '#fff', 14, 120);
  assert.ok(game.particles.particles.length <= 2);

  game.setReducedMotion(false);
  assert.equal(game.saveData.reducedMotion, false);
});

test('Parallax dome background renders safely and respects Reduced Motion', () => {
  const game = new FrescoCarillonGame({ headless: true });
  game.startLevel(1);
  game.camera.x = 240;

  const rects = [];
  const mockCtx = {
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
    fillRect: (...args) => rects.push(args),
    save: () => {},
    restore: () => {},
    beginPath: () => {},
    arc: () => {},
    moveTo: () => {},
    lineTo: () => {},
    closePath: () => {},
    fill: () => {},
    stroke: () => {},
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1
  };

  game.setReducedMotion(false);
  game._renderBackground(mockCtx);
  const normalPilasterX = rects[1][0];

  rects.length = 0;
  game.setReducedMotion(true);
  game._renderBackground(mockCtx);
  const reducedPilasterX = rects[1][0];

  assert.notEqual(normalPilasterX, reducedPilasterX);
  assert.equal(reducedPilasterX, -360);
});

test('Resonance indicator renders when node is in range and respects Reduced Motion', () => {
  const game = new FrescoCarillonGame({ headless: true });
  game.startLevel(1);

  const arcs = [];
  const mockCtx = {
    save: () => {},
    restore: () => {},
    setLineDash: () => {},
    beginPath: () => {},
    arc: (...args) => arcs.push(args),
    stroke: () => {},
    strokeStyle: '',
    lineWidth: 1
  };

  // Out of range: no arcs drawn
  game.player.x = -500;
  game.player.y = -500;
  game._renderResonanceIndicator(mockCtx);
  assert.equal(arcs.length, 0);

  // Move player onto first carillon node
  const firstNode = game.carillons.nodes[0];
  game.player.x = firstNode.x - game.player.width / 2;
  game.player.y = firstNode.y - game.player.height / 2;

  game.setReducedMotion(false);
  game._renderResonanceIndicator(mockCtx);
  assert.equal(arcs.length, 2); // range ring + animated ripple

  arcs.length = 0;
  game.setReducedMotion(true);
  game._renderResonanceIndicator(mockCtx);
  assert.equal(arcs.length, 1); // range ring only, no animated ripple
});

test('Checkpoint visuals distinguish active vs inactive and respect Reduced Motion', () => {
  const game = new FrescoCarillonGame({ headless: true });
  game.startLevel(1);

  const arcs = [];
  const mockCtx = {
    save: () => {},
    restore: () => {},
    fillRect: () => {},
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    closePath: () => {},
    arc: (...args) => arcs.push(args),
    fill: () => {},
    fillStyle: ''
  };

  const cp = { x: 100, y: 200, width: 32, height: 48, activated: false };
  game._renderCheckpoint(mockCtx, cp);
  assert.equal(arcs.length, 1);

  arcs.length = 0;
  cp.activated = true;
  game.setReducedMotion(false);
  game._renderCheckpoint(mockCtx, cp);
  assert.equal(arcs.length, 3); // outer halo + flame + core

  arcs.length = 0;
  game.setReducedMotion(true);
  game._renderCheckpoint(mockCtx, cp);
  assert.equal(arcs.length, 2); // flame + core only, no animated halo
});

test('Moving platform renders direction indicator and respects Reduced Motion', () => {
  const plat = new Platform({ x: 200, y: 300, width: 100, height: 18, moveX: 80, speed: 1.5 });
  plat.update(1 / 60, false);

  const rects = [];
  const mockCtx = {
    save: () => {},
    restore: () => {},
    translate: () => {},
    rotate: () => {},
    setLineDash: () => {},
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    closePath: () => {},
    arc: () => {},
    stroke: () => {},
    fill: () => {},
    fillRect: (...args) => rects.push(args),
    strokeRect: () => {},
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1
  };

  plat.render(mockCtx, { reducedMotion: false });
  const normalRectCount = rects.length;

  rects.length = 0;
  plat.render(mockCtx, { reducedMotion: true });
  const reducedRectCount = rects.length;

  // Normal mode draws an extra trailing glow rect while moving; reducedMotion skips it
  assert.equal(normalRectCount, reducedRectCount + 1);
});

test('Collapsing tile renders progressive dust telegraphing and respects Reduced Motion', () => {
  const tile = new CollapsingTile({ x: 100, y: 200, width: 64, height: 18 });
  tile.state = TILE_STATE.CRACKING;
  tile.elapsedMs = 1200;

  const arcs = [];
  const mockCtx = {
    save: () => {},
    restore: () => {},
    translate: () => {},
    setLineDash: () => {},
    fillRect: () => {},
    strokeRect: () => {},
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: (...args) => arcs.push(args),
    stroke: () => {},
    fill: () => {},
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1
  };

  tile.render(mockCtx, { reducedMotion: false });
  assert.equal(arcs.length, 4); // 4 falling dust motes in CRACKING state

  arcs.length = 0;
  tile.render(mockCtx, { reducedMotion: true });
  assert.equal(arcs.length, 0); // No animated dust motes under Reduced Motion
});

test('Level-specific ambient soundscape tracks level, mute, and cleanup', () => {
  const game = new FrescoCarillonGame({ headless: true });
  game.startLevel(1);
  assert.equal(game.audio.currentAmbientLevel, 1);

  game.startLevel(4);
  assert.equal(game.audio.currentAmbientLevel, 4);

  game.audio.setMuted(true);
  assert.equal(game.audio._ambientNodes, null);

  game.audio.stopAmbient();
  assert.equal(game.audio._ambientNodes, null);
});

test('Per-level 1-3 star mastery rating calculates and persists bestStars', () => {
  const game = new FrescoCarillonGame({ headless: true });
  game.resetProgress();
  game.startLevel(1);

  // Full hearts (3) -> 3 stars
  game.hearts = 3;
  game._completeCurrentLevel();
  assert.equal(game.saveData.bestStars[1], 3);

  // Completing again with fewer hearts (1) does not downgrade bestStars
  game.startLevel(1);
  game.hearts = 1;
  game._completeCurrentLevel();
  assert.equal(game.saveData.bestStars[1], 3);

  // Level 2 with 2 hearts -> 2 stars
  game.startLevel(2);
  game.hearts = 2;
  game._completeCurrentLevel();
  assert.equal(game.saveData.bestStars[2], 2);
});

test('Speedrun timer formats MM:SS.d, freezes on pause/complete/gameover, and resets on restart', () => {
  const game = new FrescoCarillonGame({ headless: true });
  assert.equal(game.hud.formatTimer(0), '00:00.0');
  assert.equal(game.hud.formatTimer(65.4), '01:05.4');

  game.startLevel(1);
  stepFrames(game, 30); // 0.5s
  assert.ok(game.levelTime > 0.45 && game.levelTime < 0.55);

  const pausedTime = game.levelTime;
  game.togglePause();
  stepFrames(game, 30);
  assert.equal(game.levelTime, pausedTime);

  game.togglePause();
  game.restartLevel();
  assert.equal(game.levelTime, 0);
});

test('Export and Import Save Data validates JSON, version, and structure safely', () => {
  const game = new FrescoCarillonGame({ headless: true });
  game.resetProgress();
  game.progression.recordLevelCompletion(1, 14.5, 3);

  const exported = game.progression.exportSaveJson();
  const parsed = JSON.parse(exported);
  assert.equal(parsed.version, 1);
  assert.equal(parsed.bestStars[1], 3);

  // Reject malformed JSON without overwriting
  const badJson = game.progression.importSaveJson('{not valid json');
  assert.equal(badJson.ok, false);
  assert.equal(game.saveData.bestStars[1], 3);

  // Reject unsupported version without overwriting
  const badVer = game.progression.importSaveJson(JSON.stringify({ ...parsed, version: 99 }));
  assert.equal(badVer.ok, false);
  assert.equal(game.saveData.bestStars[1], 3);

  // Reject missing required fields without overwriting
  const badStruct = game.progression.importSaveJson(JSON.stringify({ version: 1 }));
  assert.equal(badStruct.ok, false);
  assert.equal(game.saveData.bestStars[1], 3);

  // Valid import restores data and clamps invalid level IDs/stars
  const validImport = game.progression.importSaveJson(
    JSON.stringify({
      version: 1,
      unlockedLevel: 3,
      completedLevels: [1, 2, 99],
      bestTimes: { 1: 10.2, 99: 5.0 },
      bestStars: { 1: 5, 2: 2 },
      volume: 0.5,
      muted: true,
      reducedMotion: true
    })
  );
  assert.equal(validImport.ok, true);
  assert.equal(game.saveData.unlockedLevel, 3);
  assert.deepEqual(game.saveData.completedLevels, [1, 2]);
  assert.equal(game.saveData.bestStars[1], 3);
  assert.equal(game.saveData.bestStars[2], 2);
});

test('Pause state remains frozen when navigating to Settings and back', () => {
  const game = new FrescoCarillonGame({ headless: true });
  game.startLevel(1);
  stepFrames(game, 10);
  const timeBeforePause = game.levelTime;

  game.togglePause();
  assert.equal(game.state, GAME_STATE.PAUSED);

  game.previousState = GAME_STATE.PAUSED;
  game.state = GAME_STATE.SETTINGS;
  stepFrames(game, 15);
  assert.equal(game.levelTime, timeBeforePause);

  game.state = game.previousState;
  assert.equal(game.state, GAME_STATE.PAUSED);
  assert.equal(game.levelTime, timeBeforePause);
});

test('ParticleSystem reuses expired particle objects via pool and respects cap', () => {
  const ps = new ParticleSystem(800, 600);
  ps.emitBurst(100, 100, '#fff', 5, 80);
  const firstRef = ps.particles[0];

  // Expire all particles so they move to _particlePool
  ps.update(2.0);
  assert.equal(ps.particles.length, 0);
  assert.equal(ps._particlePool.length, 5);

  // Emit 1 new particle; it should reuse an object from _particlePool
  ps.emitBurst(200, 200, '#f00', 1, 50);
  assert.equal(ps.particles.length, 1);
  assert.equal(ps._particlePool.length, 4);
  assert.ok(ps.particles[0].life > 0);
  assert.equal(ps.particles[0].x, 200);
  assert.ok(firstRef !== undefined);
});

test('Level Geometry & Sequence Validator passes all 6 levels and catches invalid data', () => {
  const allRes = validateAllLevels(LEVELS);
  assert.equal(allRes.valid, true, `Unexpected level errors: ${allRes.errors.join('; ')}`);
  assert.equal(allRes.errors.length, 0);

  const invalid = validateLevel({
    id: 99,
    name: '',
    worldWidth: -100,
    worldHeight: 500,
    spawn: { x: 999, y: 100 },
    exit: { width: 0, height: 0 },
    platforms: [{ x: 0, y: 0, width: 0, height: 20, moveX: 50, speed: 0 }],
    carillonNetworks: [{ id: 'n1', requiredSequence: ['INVALID_NOTE'], targetGateIds: ['missing_gate'] }],
    carillonNodes: [{ id: 'b1', networkId: 'missing_net', noteId: 'BAD' }],
    gates: [],
    hazards: [{ type: 'laser', x: 10, y: 20 }]
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.length >= 6);
});

test('HudManager.showScreen manages inert, aria-hidden, and focus', () => {
  const game = new FrescoCarillonGame({ headless: true });
  let focused = false;
  const makeScreen = (withBtn = false) => ({
    attrs: {},
    inert: false,
    classList: { toggle: () => {} },
    setAttribute(k, v) {
      this.attrs[k] = v;
    },
    querySelector() {
      return withBtn ? { focus: () => { focused = true; } } : null;
    }
  });

  game.hud.isDomAvailable = true;
  game.hud.screens = {
    menu: makeScreen(true),
    pause: makeScreen(true)
  };
  game.hud.overlay = makeScreen(false);

  game.hud.showScreen('pause');
  assert.equal(game.hud.screens.menu.inert, true);
  assert.equal(game.hud.screens.menu.attrs['aria-hidden'], 'true');
  assert.equal(game.hud.screens.pause.inert, false);
  assert.equal(game.hud.screens.pause.attrs['aria-hidden'], 'false');
  assert.equal(focused, true);
});

console.log(`\nTest Summary: ${passed} passed, ${process.exitCode ? 1 : 0} failed.`);
