import { MUSICAL_NOTES } from './musicalNotes.js';

export const LEVELS = [
  {
    id: 1,
    name: 'Level 1 — The First Chord',
    difficulty: 'Very Easy',
    shortDesc: 'Beginner scaffold chamber: learn movement, jumping, and play a 3-note C-major chord.',
    objectiveText: 'Strike C4 → E4 → G4 to open the Acoustic Gate, then reach the Exit.',
    worldWidth: 1600,
    worldHeight: 720,
    spawn: { x: 80, y: 530 },
    plaster: { enabled: false, durationSeconds: 180 },
    platforms: [
      { x: 0, y: 580, width: 520, height: 140, style: 'mosaic', oneWay: false },
      { x: 360, y: 500, width: 150, height: 22, style: 'scaffold', oneWay: true },
      { x: 560, y: 540, width: 580, height: 180, style: 'mosaic', oneWay: false },
      { x: 680, y: 455, width: 280, height: 22, style: 'scaffold', oneWay: true },
      { x: 1180, y: 540, width: 420, height: 180, style: 'mosaic', oneWay: false }
    ],
    collapsingTiles: [],
    hazards: [],
    checkpoints: [
      { id: 'cp-1', x: 585, y: 494, width: 34, height: 46, name: 'Carillon Plaza' }
    ],
    carillonNetworks: [
      {
        id: 'first-chord',
        name: 'First Chord (C Major)',
        requiredSequence: ['C4', 'E4', 'G4'],
        targetGateIds: ['gate-1']
      }
    ],
    carillonNodes: [
      { id: 'n1-c4', networkId: 'first-chord', noteId: 'C4', x: 650, y: 490 },
      { id: 'n1-e4', networkId: 'first-chord', noteId: 'E4', x: 820, y: 405 },
      { id: 'n1-g4', networkId: 'first-chord', noteId: 'G4', x: 1010, y: 490 }
    ],
    gates: [
      {
        id: 'gate-1',
        x: 1190,
        y: 400,
        width: 34,
        height: 140,
        requiredNetworks: ['first-chord'],
        label: 'Nave Acoustic Gate'
      }
    ],
    exit: { x: 1420, y: 430, width: 72, height: 110 },
    getTutorial(player, gates) {
      const gateOpen = gates.some((g) => g.state === 'open' || g.state === 'opening');
      if (gateOpen) return 'The Acoustic Gate is open! Walk through to the golden Exit Arch.';
      if (player.x < 280) return 'Welcome! Move with A / D (or Arrow Keys) and jump with W / ↑ / Space.';
      if (player.x < 560) return 'Cross to Carillon Plaza. Approach a bronze bell and press E (or click it) to strike.';
      return 'Strike the bells in order: C4 (Ivory) → E4 (Gold) → G4 (Blue).';
    }
  },
  {
    id: 2,
    name: 'Level 2 — The Shattered Harmony',
    difficulty: 'Easy',
    shortDesc: 'Split-lane scaffolds, 2-second collapsing plaster tiles, drying lime plaster, and dual targets.',
    objectiveText: 'Complete Target A to unlock the West Gate, then Target B for the Final Gate.',
    worldWidth: 2200,
    worldHeight: 820,
    spawn: { x: 70, y: 590 },
    plaster: { enabled: true, durationSeconds: 120 },
    platforms: [
      { x: 0, y: 640, width: 340, height: 180, style: 'mosaic', oneWay: false },
      { x: 660, y: 590, width: 260, height: 230, style: 'stone', oneWay: false },
      { x: 640, y: 505, width: 150, height: 22, style: 'scaffold', oneWay: true },
      { x: 430, y: 430, width: 170, height: 22, style: 'scaffold', oneWay: true },
      { x: 40, y: 430, width: 170, height: 30, style: 'stone', oneWay: false },
      { x: 1260, y: 560, width: 520, height: 260, style: 'mosaic', oneWay: false },
      { x: 1360, y: 475, width: 150, height: 22, style: 'scaffold', oneWay: true },
      { x: 1680, y: 475, width: 140, height: 22, style: 'scaffold', oneWay: true },
      { x: 1840, y: 560, width: 360, height: 260, style: 'mosaic', oneWay: false }
    ],
    collapsingTiles: [
      { id: 'tile-1', x: 380, y: 620, width: 96, height: 22 },
      { id: 'tile-2', x: 520, y: 590, width: 96, height: 22 },
      { id: 'tile-a3', x: 260, y: 430, width: 110, height: 22 },
      { id: 'tile-e1', x: 960, y: 590, width: 100, height: 22 },
      { id: 'tile-e2', x: 1110, y: 560, width: 100, height: 22 },
      { id: 'tile-b2', x: 1550, y: 425, width: 100, height: 22 }
    ],
    hazards: [],
    checkpoints: [
      { id: 'cp-2a', x: 720, y: 544, width: 34, height: 46, name: 'Central Junction' },
      { id: 'cp-2b', x: 1295, y: 514, width: 34, height: 46, name: 'East Harmony Plaza' }
    ],
    carillonNetworks: [
      {
        id: 'terrazzo-triad',
        name: 'Target A: Terrazzo Triad',
        requiredSequence: ['D4', 'F#4', 'A4'],
        targetGateIds: ['gate-west', 'gate-final']
      },
      {
        id: 'dome-resonance',
        name: 'Target B: Dome Resonance',
        requiredSequence: ['G4', 'B4', 'D5', 'G5'],
        targetGateIds: ['gate-final']
      }
    ],
    carillonNodes: [
      { id: 'n2-d4', networkId: 'terrazzo-triad', noteId: 'D4', x: 715, y: 455 },
      { id: 'n2-fs4', networkId: 'terrazzo-triad', noteId: 'F#4', x: 515, y: 380 },
      { id: 'n2-a4', networkId: 'terrazzo-triad', noteId: 'A4', x: 125, y: 380 },
      { id: 'n2-g4', networkId: 'dome-resonance', noteId: 'G4', x: 1330, y: 510 },
      { id: 'n2-b4', networkId: 'dome-resonance', noteId: 'B4', x: 1435, y: 425 },
      { id: 'n2-d5', networkId: 'dome-resonance', noteId: 'D5', x: 1600, y: 375 },
      { id: 'n2-g5', networkId: 'dome-resonance', noteId: 'G5', x: 1745, y: 425 }
    ],
    gates: [
      {
        id: 'gate-west',
        x: 885,
        y: 450,
        width: 34,
        height: 140,
        requiredNetworks: ['terrazzo-triad'],
        label: 'West Wing Gate'
      },
      {
        id: 'gate-final',
        x: 1846,
        y: 420,
        width: 34,
        height: 140,
        requiredNetworks: ['terrazzo-triad', 'dome-resonance'],
        label: 'Dual-Harmony Dome Gate'
      }
    ],
    exit: { x: 2045, y: 450, width: 72, height: 110 },
    getTutorial(player, gates) {
      const westGate = gates.find((g) => g.id === 'gate-west');
      const finalGate = gates.find((g) => g.id === 'gate-final');
      if (finalGate && (finalGate.state === 'open' || finalGate.state === 'opening')) {
        return 'Dual Harmony achieved! Enter the Exit Arch!';
      }
      if (player.x < 650 && (!westGate || westGate.state === 'locked')) {
        return 'Unstable lime tiles collapse exactly 2.0s after you step on them.';
      }
      if (westGate && westGate.state === 'locked') {
        return 'Ascend the West Scaffolds and strike Target A (D4 → F#4 → A4) to open the West Gate.';
      }
      if (player.x < 1260) {
        return 'West Gate open! Cross the East Bridge before the lime plaster dries.';
      }
      return 'Complete Target B (G4 → B4 → D5 → G5) to unlock the Dual-Harmony Gate.';
    }
  },
  {
    id: 3,
    name: 'Level 3 — The Echoing Corridor',
    difficulty: 'Medium',
    shortDesc: 'Long Renaissance echo corridor with echoing carillon nodes, moving platforms, and two targets.',
    objectiveText: 'Complete Echo Triad & Corridor Cadence, ride moving scaffolds, and unlock the Echo Gate.',
    worldWidth: 2600,
    worldHeight: 820,
    spawn: { x: 60, y: 590 },
    plaster: { enabled: true, durationSeconds: 150 },
    platforms: [
      { x: 0, y: 640, width: 320, height: 180, style: 'mosaic', oneWay: false },
      { x: 370, y: 590, width: 120, height: 24, style: 'stone', oneWay: false },
      { x: 610, y: 560, width: 120, height: 22, style: 'scaffold', oneWay: true, moveX: 70, speed: 1.3 },
      { x: 760, y: 560, width: 320, height: 260, style: 'mosaic', oneWay: false },
      { x: 785, y: 475, width: 220, height: 22, style: 'scaffold', oneWay: true },
      { x: 1225, y: 560, width: 120, height: 22, style: 'scaffold', oneWay: true, moveX: 75, speed: 1.35 },
      { x: 1590, y: 510, width: 115, height: 22, style: 'scaffold', oneWay: true, moveY: 50, speed: 1.25 },
      { x: 1760, y: 540, width: 470, height: 280, style: 'mosaic', oneWay: false },
      { x: 1920, y: 455, width: 220, height: 22, style: 'scaffold', oneWay: true },
      { x: 2274, y: 540, width: 326, height: 280, style: 'mosaic', oneWay: false }
    ],
    collapsingTiles: [
      { id: 'l3-tile1', x: 1390, y: 530, width: 100, height: 22 }
    ],
    hazards: [],
    checkpoints: [
      { id: 'cp-3a', x: 780, y: 514, width: 34, height: 46, name: 'Echo Rotunda' },
      { id: 'cp-3b', x: 1790, y: 494, width: 34, height: 46, name: 'Resonance Gallery' }
    ],
    carillonNetworks: [
      {
        id: 'echo-triad',
        name: 'Echo Triad',
        requiredSequence: ['E4', 'G4', 'B4'],
        targetGateIds: ['gate-echo-mid']
      },
      {
        id: 'corridor-cadence',
        name: 'Corridor Cadence',
        requiredSequence: ['D4', 'F#4', 'A4', 'D5'],
        targetGateIds: ['gate-echo-exit']
      }
    ],
    carillonNodes: [
      { id: 'n3-e4', networkId: 'echo-triad', noteId: 'E4', x: 830, y: 510, isEchoing: true },
      { id: 'n3-g4', networkId: 'echo-triad', noteId: 'G4', x: 895, y: 425, isEchoing: true },
      { id: 'n3-b4', networkId: 'echo-triad', noteId: 'B4', x: 1005, y: 510, isEchoing: true },
      { id: 'n3-d4', networkId: 'corridor-cadence', noteId: 'D4', x: 1860, y: 490, isEchoing: true },
      { id: 'n3-fs4', networkId: 'corridor-cadence', noteId: 'F#4', x: 1970, y: 405, isEchoing: true },
      { id: 'n3-a4', networkId: 'corridor-cadence', noteId: 'A4', x: 2090, y: 405, isEchoing: true },
      { id: 'n3-d5', networkId: 'corridor-cadence', noteId: 'D5', x: 2165, y: 490, isEchoing: true }
    ],
    gates: [
      {
        id: 'gate-echo-mid',
        x: 1075,
        y: 420,
        width: 34,
        height: 140,
        requiredNetworks: ['echo-triad'],
        label: 'Mid Echo Gate'
      },
      {
        id: 'gate-echo-exit',
        x: 2238,
        y: 400,
        width: 34,
        height: 140,
        requiredNetworks: ['corridor-cadence'],
        label: 'Grand Echo Gate'
      }
    ],
    exit: { x: 2440, y: 430, width: 72, height: 110 },
    getTutorial(player, gates) {
      const midOpen = gates[0]?.state === 'open' || gates[0]?.state === 'opening';
      const endOpen = gates[1]?.state === 'open' || gates[1]?.state === 'opening';
      if (endOpen) return 'The Echo Gate resonates open! Proceed to the Exit Arch.';
      if (!midOpen) return 'Echoing Bells (∿) repeat their chime and harmonic pulse! Play E4 → G4 → B4.';
      if (player.x < 1760) return 'Ride the moving scaffolds across the long corridor.';
      return 'Complete Corridor Cadence (D4 → F#4 → A4 → D5) to unlock the Echo Gate.';
    }
  },
  {
    id: 4,
    name: 'Level 4 — The Crumbling Dome',
    difficulty: 'Medium-Hard',
    shortDesc: 'High dome climb with faster 1.4s collapsing tiles, narrow ledges, timed chords, and falling debris.',
    objectiveText: 'Ascend to the Lantern Spire and complete both timed musical sequences.',
    worldWidth: 2200,
    worldHeight: 1060,
    spawn: { x: 60, y: 850 },
    plaster: { enabled: true, durationSeconds: 135 },
    platforms: [
      { x: 0, y: 900, width: 320, height: 160, style: 'stone', oneWay: false },
      { x: 500, y: 810, width: 95, height: 24, style: 'stone', oneWay: false },
      { x: 650, y: 740, width: 110, height: 22, style: 'scaffold', oneWay: true, moveY: 55, speed: 1.35 },
      { x: 820, y: 700, width: 420, height: 360, style: 'mosaic', oneWay: false },
      { x: 920, y: 615, width: 220, height: 22, style: 'scaffold', oneWay: true },
      { x: 1460, y: 615, width: 95, height: 24, style: 'stone', oneWay: false },
      { x: 1730, y: 540, width: 470, height: 520, style: 'mosaic', oneWay: false },
      { x: 1800, y: 455, width: 180, height: 22, style: 'scaffold', oneWay: true }
    ],
    collapsingTiles: [
      { id: 'l4-f1', x: 365, y: 860, width: 88, height: 22, durationMs: 1400 },
      { id: 'l4-f2', x: 1325, y: 670, width: 88, height: 22, durationMs: 1400 },
      { id: 'l4-f3', x: 1600, y: 565, width: 88, height: 22, durationMs: 1400 }
    ],
    hazards: [
      { type: 'debris', x: 965, startY: 360, floorY: 700, interval: 3.8, phase: 0.5 },
      { type: 'debris', x: 1890, startY: 200, floorY: 540, interval: 3.5, phase: 1.8 }
    ],
    checkpoints: [
      { id: 'cp-4a', x: 845, y: 654, width: 34, height: 46, name: 'Mid Dome Scaffold' },
      { id: 'cp-4b', x: 1755, y: 494, width: 34, height: 46, name: 'Lantern Spire' }
    ],
    carillonNetworks: [
      {
        id: 'dome-ascent',
        name: 'Ascent Chord (Timed)',
        requiredSequence: ['C4', 'E4', 'A4'],
        targetGateIds: ['gate-dome-mid'],
        sequenceWindowSeconds: 18
      },
      {
        id: 'lantern-spire',
        name: 'Lantern Spire (Timed)',
        requiredSequence: ['F#4', 'A4', 'D5'],
        targetGateIds: ['gate-dome-final'],
        sequenceWindowSeconds: 16
      }
    ],
    carillonNodes: [
      { id: 'n4-c4', networkId: 'dome-ascent', noteId: 'C4', x: 895, y: 650 },
      { id: 'n4-e4', networkId: 'dome-ascent', noteId: 'E4', x: 1030, y: 565 },
      { id: 'n4-a4a', networkId: 'dome-ascent', noteId: 'A4', x: 1185, y: 650 },
      { id: 'n4-fs4', networkId: 'lantern-spire', noteId: 'F#4', x: 1815, y: 490 },
      { id: 'n4-a4b', networkId: 'lantern-spire', noteId: 'A4', x: 1890, y: 405 },
      { id: 'n4-d5', networkId: 'lantern-spire', noteId: 'D5', x: 1975, y: 490 }
    ],
    gates: [
      {
        id: 'gate-dome-mid',
        x: 1242,
        y: 560,
        width: 34,
        height: 140,
        requiredNetworks: ['dome-ascent'],
        label: 'Upper Scaffold Gate'
      },
      {
        id: 'gate-dome-final',
        x: 2015,
        y: 400,
        width: 34,
        height: 140,
        requiredNetworks: ['lantern-spire'],
        label: 'Dome Lantern Gate'
      }
    ],
    exit: { x: 2090, y: 430, width: 72, height: 110 },
    getTutorial(player, gates) {
      const endOpen = gates[1]?.state === 'open' || gates[1]?.state === 'opening';
      if (endOpen) return 'Dome Gate open! Enter the Exit Arch!';
      if (player.x < 820) return 'Amber-rimmed tiles collapse in 1.4s! Climb swiftly toward the Mid Dome.';
      if (player.x < 1260) return 'Timed Sequence: Complete C4 → E4 → A4 before the resonance timer expires. Watch for falling plaster!';
      return 'Final Ascent: Complete F#4 → A4 → D5 swiftly to unlock the Dome Gate!';
    }
  },
  {
    id: 5,
    name: 'Level 5 — The Twin Harmonies',
    difficulty: 'Hard',
    shortDesc: 'Two interconnected bell towers, swinging bronze pendulums, and a combined dual-tower gate.',
    objectiveText: 'Harmonize the West Tower, cross the Sky-Bridge, and harmonize the East Tower.',
    worldWidth: 2500,
    worldHeight: 960,
    spawn: { x: 70, y: 690 },
    plaster: { enabled: true, durationSeconds: 140 },
    platforms: [
      { x: 0, y: 740, width: 520, height: 220, style: 'mosaic', oneWay: false },
      { x: 80, y: 655, width: 220, height: 22, style: 'scaffold', oneWay: true },
      { x: 260, y: 570, width: 220, height: 22, style: 'scaffold', oneWay: true },
      { x: 820, y: 690, width: 120, height: 22, style: 'scaffold', oneWay: true, moveX: 85, speed: 1.45 },
      { x: 1200, y: 670, width: 640, height: 290, style: 'mosaic', oneWay: false },
      { x: 1320, y: 585, width: 210, height: 22, style: 'scaffold', oneWay: true },
      { x: 1520, y: 500, width: 220, height: 22, style: 'scaffold', oneWay: true },
      { x: 1884, y: 670, width: 616, height: 290, style: 'mosaic', oneWay: false }
    ],
    collapsingTiles: [
      { id: 'l5-s1', x: 595, y: 720, width: 96, height: 22 },
      { id: 'l5-s2', x: 1055, y: 670, width: 96, height: 22 }
    ],
    hazards: [
      { type: 'pendulum', pivotX: 390, pivotY: 420, length: 125, maxAngle: 0.78, speed: 2.1, phase: 0 },
      { type: 'pendulum', pivotX: 930, pivotY: 495, length: 145, maxAngle: 0.85, speed: 2.25, phase: 1.2 }
    ],
    checkpoints: [
      { id: 'cp-5a', x: 1235, y: 624, width: 34, height: 46, name: 'East Bell Tower' },
      { id: 'cp-5b', x: 1920, y: 624, width: 34, height: 46, name: 'Summit Sanctuary' }
    ],
    carillonNetworks: [
      {
        id: 'west-tower',
        name: 'West Tower Chord',
        requiredSequence: ['C4', 'G4', 'E4'],
        targetGateIds: ['gate-west-bridge', 'gate-twin-combined']
      },
      {
        id: 'east-tower',
        name: 'East Tower Chord',
        requiredSequence: ['D4', 'A4', 'F#4', 'D5'],
        targetGateIds: ['gate-twin-combined']
      }
    ],
    carillonNodes: [
      { id: 'n5-c4', networkId: 'west-tower', noteId: 'C4', x: 180, y: 605 },
      { id: 'n5-g4', networkId: 'west-tower', noteId: 'G4', x: 350, y: 520 },
      { id: 'n5-e4', networkId: 'west-tower', noteId: 'E4', x: 455, y: 690 },
      { id: 'n5-d4', networkId: 'east-tower', noteId: 'D4', x: 1310, y: 620 },
      { id: 'n5-a4', networkId: 'east-tower', noteId: 'A4', x: 1425, y: 535 },
      { id: 'n5-fs4', networkId: 'east-tower', noteId: 'F#4', x: 1630, y: 450 },
      { id: 'n5-d5', networkId: 'east-tower', noteId: 'D5', x: 1765, y: 620 }
    ],
    gates: [
      {
        id: 'gate-west-bridge',
        x: 520,
        y: 600,
        width: 34,
        height: 140,
        requiredNetworks: ['west-tower'],
        label: 'Sky-Bridge Gate'
      },
      {
        id: 'gate-twin-combined',
        x: 1848,
        y: 530,
        width: 34,
        height: 140,
        requiredNetworks: ['west-tower', 'east-tower'],
        label: 'Combined Twin Gate'
      }
    ],
    exit: { x: 2320, y: 560, width: 72, height: 110 },
    getTutorial(player, gates) {
      const bridgeOpen = gates[0]?.state === 'open' || gates[0]?.state === 'opening';
      const combinedOpen = gates[1]?.state === 'open' || gates[1]?.state === 'opening';
      if (combinedOpen) return 'Both towers harmonize! Enter the Summit Sanctuary Exit.';
      if (!bridgeOpen) return 'Harmonize the West Tower (C4 → G4 → E4) while dodging the swinging bronze pendulum.';
      if (player.x < 1200) return 'Cross the Sky-Bridge to the East Bell Tower!';
      return 'Play the East Tower sequence (D4 → A4 → F#4 → D5) to unlock the Combined Gate.';
    }
  },
  {
    id: 6,
    name: 'Level 6 — The Final Masterpiece',
    difficulty: 'Very Hard',
    shortDesc: 'The Grand Renaissance Dome: three musical movements, moving scaffolds, collapsing tiles, and hazards.',
    objectiveText: 'Complete Prelude, Scherzo, and the Master Chord to unlock the Grand Acoustic Gate.',
    worldWidth: 3000,
    worldHeight: 1020,
    spawn: { x: 70, y: 730 },
    plaster: { enabled: true, durationSeconds: 165 },
    platforms: [
      // Section 1: Prelude Chamber
      { x: 0, y: 780, width: 560, height: 240, style: 'mosaic', oneWay: false },
      { x: 170, y: 695, width: 220, height: 22, style: 'scaffold', oneWay: true },
      // Section 2: Unstable Nave Crossing
      { x: 600, y: 780, width: 160, height: 240, style: 'stone', oneWay: false },
      { x: 930, y: 750, width: 120, height: 22, style: 'scaffold', oneWay: true, moveX: 65, speed: 1.45 },
      // Section 3: Scherzo Choir
      { x: 1280, y: 740, width: 560, height: 280, style: 'mosaic', oneWay: false },
      { x: 1390, y: 655, width: 220, height: 22, style: 'scaffold', oneWay: true },
      { x: 1580, y: 570, width: 190, height: 22, style: 'scaffold', oneWay: true },
      // Section 4: Central Grand Carillon
      { x: 1880, y: 740, width: 670, height: 280, style: 'mosaic', oneWay: false },
      { x: 1990, y: 655, width: 200, height: 22, style: 'scaffold', oneWay: true },
      { x: 2260, y: 585, width: 180, height: 22, style: 'scaffold', oneWay: true },
      // Final Exit Gallery
      { x: 2595, y: 740, width: 405, height: 280, style: 'mosaic', oneWay: false }
    ],
    collapsingTiles: [
      { id: 'l6-t1', x: 795, y: 765, width: 92, height: 22 },
      { id: 'l6-t2', x: 1135, y: 740, width: 92, height: 22 },
      { id: 'l6-t3', x: 2170, y: 620, width: 82, height: 22, durationMs: 1500 }
    ],
    hazards: [
      { type: 'pendulum', pivotX: 1030, pivotY: 565, length: 135, maxAngle: 0.78, speed: 2.2, phase: 0.4 },
      { type: 'debris', x: 1510, startY: 360, floorY: 740, interval: 3.6, phase: 1.0 },
      { type: 'pendulum', pivotX: 2330, pivotY: 420, length: 120, maxAngle: 0.72, speed: 2.0, phase: 1.5 }
    ],
    checkpoints: [
      { id: 'cp-6a', x: 630, y: 734, width: 34, height: 46, name: 'Nave Crossing' },
      { id: 'cp-6b', x: 1315, y: 694, width: 34, height: 46, name: 'Grand Choir' },
      { id: 'cp-6c', x: 1915, y: 694, width: 34, height: 46, name: 'Central Carillon' }
    ],
    carillonNetworks: [
      {
        id: 'master-prelude',
        name: 'Movement I: Prelude',
        requiredSequence: ['C4', 'E4', 'G4'],
        targetGateIds: ['gate-6a', 'gate-grand']
      },
      {
        id: 'master-scherzo',
        name: 'Movement II: Scherzo',
        requiredSequence: ['D4', 'F#4', 'A4', 'D5'],
        targetGateIds: ['gate-6b', 'gate-grand']
      },
      {
        id: 'master-chord',
        name: 'Movement III: Master Chord',
        requiredSequence: ['G4', 'B4', 'D5', 'G5'],
        targetGateIds: ['gate-grand'],
        sequenceWindowSeconds: 22
      }
    ],
    carillonNodes: [
      { id: 'n6-c4', networkId: 'master-prelude', noteId: 'C4', x: 145, y: 730 },
      { id: 'n6-e4', networkId: 'master-prelude', noteId: 'E4', x: 280, y: 645 },
      { id: 'n6-g4p', networkId: 'master-prelude', noteId: 'G4', x: 460, y: 730 },

      { id: 'n6-d4', networkId: 'master-scherzo', noteId: 'D4', x: 1380, y: 690 },
      { id: 'n6-fs4', networkId: 'master-scherzo', noteId: 'F#4', x: 1500, y: 605 },
      { id: 'n6-a4', networkId: 'master-scherzo', noteId: 'A4', x: 1675, y: 520 },
      { id: 'n6-d5s', networkId: 'master-scherzo', noteId: 'D5', x: 1775, y: 690 },

      { id: 'n6-g4m', networkId: 'master-chord', noteId: 'G4', x: 1985, y: 690, isEchoing: true },
      { id: 'n6-b4', networkId: 'master-chord', noteId: 'B4', x: 2090, y: 605, isEchoing: true },
      { id: 'n6-d5m', networkId: 'master-chord', noteId: 'D5', x: 2350, y: 535, isEchoing: true },
      { id: 'n6-g5', networkId: 'master-chord', noteId: 'G5', x: 2475, y: 690, isEchoing: true }
    ],
    gates: [
      {
        id: 'gate-6a',
        x: 560,
        y: 640,
        width: 34,
        height: 140,
        requiredNetworks: ['master-prelude'],
        label: 'Prelude Gate'
      },
      {
        id: 'gate-6b',
        x: 1842,
        y: 600,
        width: 34,
        height: 140,
        requiredNetworks: ['master-scherzo'],
        label: 'Choir Gate'
      },
      {
        id: 'gate-grand',
        x: 2556,
        y: 600,
        width: 34,
        height: 140,
        requiredNetworks: ['master-prelude', 'master-scherzo', 'master-chord'],
        label: 'Grand Acoustic Gate'
      }
    ],
    exit: { x: 2800, y: 630, width: 76, height: 110 },
    getTutorial(player, gates) {
      const grandOpen = gates[2]?.state === 'open' || gates[2]?.state === 'opening';
      if (grandOpen) return 'THE GRAND ACOUSTIC GATE IS OPEN! Enter the Final Sanctuary!';
      if (player.x < 560) return 'Movement I (Prelude): Strike C4 → E4 → G4 to open the Prelude Gate.';
      if (player.x < 1280) return 'Cross the unstable Nave scaffolds toward the Grand Choir!';
      if (player.x < 1850) return 'Movement II (Scherzo): Strike D4 → F#4 → A4 → D5 while dodging falling debris.';
      return 'Final Master Chord (Timed): Strike G4 → B4 → D5 → G5 to awaken the Grand Dome!';
    }
  }
];

export function validateLevel(level) {
  const errors = [];
  const label = `Level ${level?.id ?? 'unknown'}`;

  if (!level || typeof level !== 'object') {
    return { valid: false, errors: [`${label}: level must be an object.`] };
  }
  if (typeof level.id !== 'number' || !Number.isFinite(level.id)) {
    errors.push(`${label} (id): must be a finite number.`);
  }
  if (typeof level.name !== 'string' || level.name.trim().length === 0) {
    errors.push(`${label} (name): must be a non-empty string.`);
  }
  if (!(level.worldWidth > 0) || !(level.worldHeight > 0)) {
    errors.push(`${label} (worldWidth/worldHeight): must be positive numbers.`);
  }
  if (
    !level.spawn ||
    !Number.isFinite(level.spawn.x) ||
    !Number.isFinite(level.spawn.y) ||
    level.spawn.x < 0 ||
    level.spawn.x > level.worldWidth ||
    level.spawn.y < 0 ||
    level.spawn.y > level.worldHeight
  ) {
    errors.push(`${label} (spawn): must have finite x, y within world bounds.`);
  }
  if (!level.exit || !(level.exit.width > 0) || !(level.exit.height > 0)) {
    errors.push(`${label} (exit): must have positive width and height.`);
  }

  if (!Array.isArray(level.platforms) || level.platforms.length === 0) {
    errors.push(`${label} (platforms): must be a non-empty array.`);
  } else {
    level.platforms.forEach((p, idx) => {
      if (!(p.width > 0) || !(p.height > 0) || !Number.isFinite(p.x) || !Number.isFinite(p.y)) {
        errors.push(`${label} (platforms[${idx}]): invalid dimensions or coordinates.`);
      }
      if ((p.moveX || p.moveY) && !(p.speed > 0)) {
        errors.push(`${label} (platforms[${idx}].speed): moving platform must have speed > 0.`);
      }
    });
  }

  if (Array.isArray(level.checkpoints)) {
    level.checkpoints.forEach((cp, idx) => {
      if (
        !Number.isFinite(cp.x) ||
        !Number.isFinite(cp.y) ||
        cp.x < 0 ||
        cp.x > level.worldWidth ||
        !(cp.width > 0) ||
        !(cp.height > 0)
      ) {
        errors.push(`${label} (checkpoints[${idx}]): invalid position or dimensions.`);
      }
    });
  }

  const gateIds = new Set((level.gates || []).map((g) => g.id));
  const netIds = new Set();
  if (!Array.isArray(level.carillonNetworks) || level.carillonNetworks.length === 0) {
    errors.push(`${label} (carillonNetworks): must be a non-empty array.`);
  } else {
    level.carillonNetworks.forEach((net, idx) => {
      netIds.add(net.id);
      if (!Array.isArray(net.requiredSequence) || net.requiredSequence.length === 0) {
        errors.push(`${label} (carillonNetworks[${idx}].requiredSequence): must be non-empty.`);
      } else {
        for (const noteId of net.requiredSequence) {
          if (!MUSICAL_NOTES[noteId]) {
            errors.push(`${label} (carillonNetworks[${idx}].requiredSequence): unknown note '${noteId}'.`);
          }
        }
      }
      if (Array.isArray(net.targetGateIds)) {
        for (const gid of net.targetGateIds) {
          if (!gateIds.has(gid)) {
            errors.push(`${label} (carillonNetworks[${idx}].targetGateIds): unknown gate '${gid}'.`);
          }
        }
      }
    });
  }

  if (!Array.isArray(level.carillonNodes) || level.carillonNodes.length === 0) {
    errors.push(`${label} (carillonNodes): must be a non-empty array.`);
  } else {
    level.carillonNodes.forEach((node, idx) => {
      if (!netIds.has(node.networkId)) {
        errors.push(`${label} (carillonNodes[${idx}].networkId): unknown network '${node.networkId}'.`);
      }
      if (!MUSICAL_NOTES[node.noteId]) {
        errors.push(`${label} (carillonNodes[${idx}].noteId): unknown note '${node.noteId}'.`);
      }
    });
  }

  if (Array.isArray(level.hazards)) {
    level.hazards.forEach((h, idx) => {
      if (h.type !== 'pendulum' && h.type !== 'debris') {
        errors.push(`${label} (hazards[${idx}].type): invalid hazard type '${h.type}'.`);
      }
      const hasCoords =
        h.type === 'pendulum'
          ? Number.isFinite(h.pivotX) && Number.isFinite(h.pivotY)
          : Number.isFinite(h.x) && (Number.isFinite(h.y) || Number.isFinite(h.startY));
      if (!hasCoords) {
        errors.push(`${label} (hazards[${idx}]): invalid coordinates.`);
      }
    });
  }

  return { valid: errors.length === 0, errors };
}

export function validateAllLevels(levels = LEVELS) {
  const allErrors = [];
  for (const level of levels) {
    const res = validateLevel(level);
    allErrors.push(...res.errors);
  }
  return { valid: allErrors.length === 0, errors: allErrors };
}
