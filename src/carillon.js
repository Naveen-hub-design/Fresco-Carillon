import { getNoteSpec } from './musicalNotes.js';
import { distanceBetween } from './collision.js';

export class CarillonNode {
  constructor({ id, networkId, noteId, x, y, radius = 24, isEchoing = false }) {
    const spec = getNoteSpec(noteId);
    this.id = id;
    this.networkId = networkId;
    this.noteId = noteId;
    this.label = spec.label;
    this.solfege = spec.solfege;
    this.freq = spec.freq;
    this.color = spec.color;
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.isEchoing = isEchoing;

    this.activated = false;
    this.strikeTimer = 0;
    this.flashTimer = 0;
    this.errorTimer = 0;
    this.swingPhase = 0;
    this.echoPendingTimer = 0;
    this.hovered = false;
    this.inRange = false;
  }

  triggerStrike(isCorrect) {
    this.strikeTimer = 0.65;
    this.flashTimer = 0.2;
    this.swingPhase = 1;
    if (isCorrect) {
      this.activated = true;
      this.errorTimer = 0;
      if (this.isEchoing) {
        this.echoPendingTimer = 0.52;
      }
    } else {
      this.errorTimer = 0.45;
      this.echoPendingTimer = 0;
    }
  }

  reset() {
    this.activated = false;
    this.strikeTimer = 0;
    this.flashTimer = 0;
    this.errorTimer = 0;
    this.swingPhase = 0;
    this.echoPendingTimer = 0;
  }

  update(dt, { audio = null, particles = null } = {}) {
    if (this.strikeTimer > 0) this.strikeTimer = Math.max(0, this.strikeTimer - dt);
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
    if (this.errorTimer > 0) this.errorTimer = Math.max(0, this.errorTimer - dt);
    if (this.swingPhase > 0) this.swingPhase = Math.max(0, this.swingPhase - dt * 1.45);

    if (this.echoPendingTimer > 0) {
      this.echoPendingTimer -= dt;
      if (this.echoPendingTimer <= 0) {
        this.echoPendingTimer = 0;
        this.swingPhase = Math.max(this.swingPhase, 0.55);
        if (audio) audio.playEchoBellNote(this.freq);
        if (particles) {
          particles.emitSoundWave(this.x, this.y, '#ffe6a3', 135, 2.5);
          particles.emitNoteGlyph(this.x, this.y, '#ffe6a3', '♫');
        }
      }
    }
  }

  render(ctx, time = 0) {
    const swing = this.swingPhase > 0 ? Math.sin(time * 24) * 0.25 * this.swingPhase : 0;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Hanging rope from ceiling/scaffold
    ctx.strokeStyle = '#8b6f47';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.lineTo(0, -this.radius + 4);
    ctx.stroke();

    // Echoing halo ring
    if (this.isEchoing) {
      const pulse = 0.45 + Math.sin(time * 3.5) * 0.25;
      ctx.save();
      ctx.strokeStyle = `rgba(138, 180, 216, ${pulse})`;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Highlight aura if in range, activated, or error
    if (this.activated || this.inRange || this.hovered || this.errorTimer > 0) {
      ctx.save();
      ctx.globalAlpha = this.errorTimer > 0 ? 0.36 : this.activated ? 0.36 : 0.24;
      ctx.fillStyle = this.errorTimer > 0 ? '#e05344' : this.activated ? '#8fd19e' : this.color;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.rotate(swing);

    // Bronze bell body
    const bellGrad = ctx.createLinearGradient(-this.radius, -this.radius, this.radius, this.radius);
    bellGrad.addColorStop(0, '#f2cb72');
    bellGrad.addColorStop(0.45, '#b68335');
    bellGrad.addColorStop(1, '#4f351a');

    ctx.fillStyle = bellGrad;
    ctx.strokeStyle = this.errorTimer > 0 ? '#ff6f59' : this.activated ? '#ffe6a3' : '#2a1d13';
    ctx.lineWidth = this.activated ? 3 : 2;

    ctx.beginPath();
    ctx.moveTo(-this.radius * 0.55, -this.radius * 0.8);
    ctx.quadraticCurveTo(0, -this.radius * 1.05, this.radius * 0.55, -this.radius * 0.8);
    ctx.quadraticCurveTo(this.radius * 0.85, 0, this.radius * 0.95, this.radius * 0.72);
    ctx.lineTo(-this.radius * 0.95, this.radius * 0.72);
    ctx.quadraticCurveTo(-this.radius * 0.85, 0, -this.radius * 0.55, -this.radius * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Colored mosaic inlay medallion
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(0, 2, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#221812';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Bell clapper
    ctx.fillStyle = '#3b2c22';
    ctx.beginPath();
    ctx.arc(0, this.radius * 0.78, 5, 0, Math.PI * 2);
    ctx.fill();

    // Short bright impact flash on strike
    if (this.flashTimer > 0) {
      ctx.save();
      ctx.globalAlpha = this.flashTimer / 0.2;
      ctx.fillStyle = this.errorTimer > 0 ? '#ff8a75' : '#fff8dc';
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    // Note label badge
    ctx.save();
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = this.activated ? '#ffe6a3' : '#f6efe0';
    ctx.fillText(this.isEchoing ? `${this.label} ∿` : this.label, this.x, this.y + this.radius + 20);
    if (this.inRange) {
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = '#d4a548';
      ctx.fillText('[E] Strike', this.x, this.y - this.radius - 16);
    }
    ctx.restore();
  }
}

export class CarillonNetwork {
  constructor({ id, name, requiredSequence, targetGateIds = [], sequenceWindowSeconds = 0 }) {
    this.id = id;
    this.name = name;
    this.requiredSequence = requiredSequence.slice();
    this.targetGateIds = targetGateIds.slice();
    this.sequenceWindowSeconds = sequenceWindowSeconds;
    this.windowRemaining = sequenceWindowSeconds;
    this.progress = 0;
    this.completed = false;
    this.enteredHistory = [];
    this.nodes = [];
  }

  addNode(node) {
    this.nodes.push(node);
  }

  get expectedNote() {
    if (this.completed) return null;
    return this.requiredSequence[this.progress] || null;
  }

  get hasTimedWindow() {
    return this.sequenceWindowSeconds > 0 && this.progress > 0 && !this.completed;
  }

  reset() {
    this.progress = 0;
    this.completed = false;
    this.windowRemaining = this.sequenceWindowSeconds;
    this.enteredHistory = [];
    for (const node of this.nodes) {
      node.reset();
    }
  }
}

export class CarillonSystem {
  constructor() {
    this.networks = new Map();
    this.nodes = [];
    this.activeNetworkId = null;
  }

  clear() {
    this.networks.clear();
    this.nodes = [];
    this.activeNetworkId = null;
  }

  loadLevelCarillons(networkSpecs = [], nodeSpecs = []) {
    this.clear();
    for (const spec of networkSpecs) {
      const net = new CarillonNetwork(spec);
      this.networks.set(net.id, net);
      if (!this.activeNetworkId) {
        this.activeNetworkId = net.id;
      }
    }
    for (const nSpec of nodeSpecs) {
      const node = new CarillonNode(nSpec);
      this.nodes.push(node);
      const net = this.networks.get(node.networkId);
      if (net) {
        net.addNode(node);
      }
    }
  }

  getActiveNetwork() {
    if (!this.activeNetworkId) return null;
    const current = this.networks.get(this.activeNetworkId);
    if (current && !current.completed) return current;
    for (const net of this.networks.values()) {
      if (!net.completed) return net;
    }
    return current || null;
  }

  findNearestNodeInRange(px, py, maxRange = 82) {
    let best = null;
    let bestDist = maxRange;
    for (const node of this.nodes) {
      const d = distanceBetween(px, py, node.x, node.y);
      if (d <= bestDist) {
        bestDist = d;
        best = node;
      }
    }
    return best;
  }

  findNodeAtPoint(wx, wy, extraRadius = 18) {
    for (const node of this.nodes) {
      if (distanceBetween(wx, wy, node.x, node.y) <= node.radius + extraRadius) {
        return node;
      }
    }
    return null;
  }

  strikeNode(node, { audio = null, particles = null, gates = [], camera = null } = {}) {
    if (!node) return null;
    const network = this.networks.get(node.networkId);
    if (!network) return null;

    this.activeNetworkId = network.id;

    if (network.completed) {
      node.triggerStrike(true);
      if (audio) audio.playBellNote(node.freq, 0.8);
      if (particles) {
        particles.emitSoundWave(node.x, node.y, node.color, 95);
        particles.emitNoteGlyph(node.x, node.y, node.color, '♪');
      }
      return {
        valid: true,
        alreadyCompleted: true,
        completed: true,
        noteId: node.noteId,
        network
      };
    }

    const expected = network.requiredSequence[network.progress];
    network.enteredHistory.push(node.noteId);

    if (node.noteId === expected) {
      if (network.progress === 0 && network.sequenceWindowSeconds > 0) {
        network.windowRemaining = network.sequenceWindowSeconds;
      }

      node.triggerStrike(true);
      network.progress += 1;

      if (audio) audio.playBellNote(node.freq, 0.95);
      if (particles) {
        particles.emitSoundWave(node.x, node.y, '#f2cb72', 120, 3);
        particles.emitBurst(node.x, node.y, '#8fd19e', 10, 115);
        particles.emitNoteGlyph(node.x, node.y, '#ffe6a3', '♪');
      }

      if (network.progress >= network.requiredSequence.length) {
        network.completed = true;
        const freqs = network.requiredSequence.map((id) => getNoteSpec(id).freq);
        if (audio) audio.playChordCompletion(freqs);
        if (camera) camera.addShake(2.8, 0.16);

        for (const gate of gates) {
          if (network.targetGateIds.includes(gate.id)) {
            gate.receiveHarmonicEnergy(network.id, audio, particles);
            if (particles) {
              for (const n of network.nodes) {
                particles.emitHarmonicPulse(
                  n.x,
                  n.y,
                  gate.x + gate.width / 2,
                  gate.y + gate.height / 2,
                  n.color
                );
              }
            }
          }
        }

        return {
          valid: true,
          completed: true,
          noteId: node.noteId,
          network
        };
      }

      return {
        valid: true,
        completed: false,
        noteId: node.noteId,
        network
      };
    }

    // Incorrect note: reset this network cleanly
    node.triggerStrike(false);
    network.progress = 0;
    network.windowRemaining = network.sequenceWindowSeconds;
    for (const n of network.nodes) {
      n.activated = false;
      n.echoPendingTimer = 0;
    }

    if (audio) audio.playWrongNote();
    if (camera) camera.addShake(2.0, 0.1);
    if (particles) {
      particles.emitSoundWave(node.x, node.y, '#c46345', 85, 2.5);
    }

    return {
      valid: false,
      completed: false,
      expectedNote: expected,
      struckNote: node.noteId,
      network
    };
  }

  ringCelebration(particles = null) {
    for (const node of this.nodes) {
      node.swingPhase = 1;
      node.flashTimer = 0.22;
      if (particles) {
        particles.emitSoundWave(node.x, node.y, node.color, 130, 3);
        particles.emitNoteGlyph(node.x, node.y, '#ffe6a3', '♫');
      }
    }
  }

  update(dt, playerCenterX = null, playerCenterY = null, mouseWorld = null, isPaused = false, fx = {}) {
    const expiredNetworks = [];
    if (!isPaused) {
      for (const net of this.networks.values()) {
        if (net.hasTimedWindow) {
          net.windowRemaining -= dt;
          if (net.windowRemaining <= 0) {
            net.reset();
            expiredNetworks.push(net);
          }
        }
      }
    }

    for (const node of this.nodes) {
      if (!isPaused) {
        node.update(dt, fx);
      }
      node.inRange =
        playerCenterX !== null &&
        playerCenterY !== null &&
        distanceBetween(playerCenterX, playerCenterY, node.x, node.y) <= 82;
      node.hovered =
        mouseWorld !== null &&
        distanceBetween(mouseWorld.x, mouseWorld.y, node.x, node.y) <= node.radius + 18;
    }

    return expiredNetworks;
  }

  resetAll() {
    for (const net of this.networks.values()) {
      net.reset();
    }
    const first = this.networks.keys().next();
    this.activeNetworkId = first.done ? null : first.value;
  }

  getNetworkProgressSummary() {
    let completed = 0;
    for (const net of this.networks.values()) {
      if (net.completed) completed += 1;
    }
    return { completed, total: this.networks.size };
  }

  render(ctx, time = 0) {
    for (const node of this.nodes) {
      node.render(ctx, time);
    }
  }
}
