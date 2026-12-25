export class Platform {
  constructor({
    x,
    y,
    width,
    height,
    style = 'stone',
    oneWay = false,
    moveX = 0,
    moveY = 0,
    speed = 1.2,
    phase = 0
  }) {
    this.originX = x;
    this.originY = y;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.style = style;
    this.oneWay = oneWay;
    this.solid = true;

    this.moveX = moveX;
    this.moveY = moveY;
    this.speed = speed;
    this.phase = phase;
    this.isMoving = moveX !== 0 || moveY !== 0;
    this.elapsed = 0;
    this.deltaX = 0;
    this.deltaY = 0;
  }

  update(dt, isPaused = false) {
    if (!this.isMoving || isPaused) {
      this.deltaX = 0;
      this.deltaY = 0;
      return;
    }

    const prevX = this.x;
    const prevY = this.y;
    this.elapsed += dt;
    const wave = Math.sin(this.elapsed * this.speed + this.phase);
    this.x = this.originX + this.moveX * wave;
    this.y = this.originY + this.moveY * wave;
    this.deltaX = this.x - prevX;
    this.deltaY = this.y - prevY;
  }

  reset() {
    this.elapsed = 0;
    const wave = Math.sin(this.phase);
    this.x = this.originX + (this.isMoving ? this.moveX * wave : 0);
    this.y = this.originY + (this.isMoving ? this.moveY * wave : 0);
    this.deltaX = 0;
    this.deltaY = 0;
  }

  render(ctx, { reducedMotion = false } = {}) {
    ctx.save();

    if (this.isMoving) {
      const startX = this.originX - this.moveX + this.width / 2;
      const startY = this.originY - this.moveY + this.height / 2;
      const endX = this.originX + this.moveX + this.width / 2;
      const endY = this.originY + this.moveY + this.height / 2;

      // Draw subtle rope guide rails for moving scaffolds
      ctx.strokeStyle = 'rgba(212, 165, 72, 0.32)';
      if (typeof ctx.setLineDash === 'function') {
        ctx.setLineDash([4, 5]);
      }
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      if (typeof ctx.setLineDash === 'function') {
        ctx.setLineDash([]);
      }

      // Bronze endpoint anchor markers
      ctx.fillStyle = 'rgba(212, 165, 72, 0.55)';
      ctx.beginPath();
      ctx.arc(startX, startY, 4.5, 0, Math.PI * 2);
      ctx.arc(endX, endY, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Hanging suspension ropes
      ctx.strokeStyle = '#8b6f47';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.x + 12, this.y);
      ctx.lineTo(this.x + 12, this.y - 60);
      ctx.moveTo(this.x + this.width - 12, this.y);
      ctx.lineTo(this.x + this.width - 12, this.y - 60);
      ctx.stroke();

      // Subtle trailing glow while moving (disabled under Reduced Motion)
      if (!reducedMotion && (this.deltaX !== 0 || this.deltaY !== 0)) {
        ctx.fillStyle = 'rgba(255, 224, 130, 0.16)';
        ctx.fillRect(
          this.x - this.deltaX * 2,
          this.y - this.deltaY * 2,
          this.width,
          this.height
        );
      }
    }

    if (this.style === 'scaffold' || this.isMoving) {
      ctx.fillStyle = this.isMoving ? '#84552f' : '#734b2c';
      ctx.fillRect(this.x, this.y, this.width, this.height);
      ctx.fillStyle = this.isMoving ? '#d4a548' : '#92643d';
      ctx.fillRect(this.x, this.y, this.width, 5);
      ctx.strokeStyle = '#3b2c22';
      ctx.lineWidth = 2;
      ctx.strokeRect(this.x, this.y, this.width, this.height);

      if (this.isMoving) {
        const velFactor = Math.cos(this.elapsed * this.speed + this.phase);
        const dirX = this.deltaX !== 0 ? this.deltaX : this.moveX * velFactor;
        const dirY = this.deltaY !== 0 ? this.deltaY : this.moveY * velFactor;
        const angle = Math.atan2(dirY, dirX);
        const cx = this.x + this.width / 2;
        const cy = this.y + this.height / 2 + 1;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.fillStyle = '#ffe6a3';
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(-4, -4.5);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-4, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      if (!this.isMoving) {
        ctx.strokeStyle = 'rgba(59, 44, 34, 0.55)';
        ctx.lineWidth = 2;
        for (let px = this.x + 18; px < this.x + this.width - 12; px += 48) {
          ctx.beginPath();
          ctx.moveTo(px, this.y + this.height);
          ctx.lineTo(px + 18, this.y + this.height + 24);
          ctx.stroke();
        }
      }
    } else if (this.style === 'mosaic') {
      ctx.fillStyle = '#e7dcc6';
      ctx.fillRect(this.x, this.y, this.width, this.height);

      const tileColors = ['#2e5e8a', '#c46345', '#d4a548', '#5f8564'];
      const tileW = 24;
      for (let tx = this.x + 4, i = 0; tx < this.x + this.width - 12; tx += tileW, i++) {
        ctx.fillStyle = tileColors[i % tileColors.length];
        ctx.fillRect(tx, this.y + 4, tileW - 6, 8);
      }

      ctx.strokeStyle = '#3b2c22';
      ctx.lineWidth = 2;
      ctx.strokeRect(this.x, this.y, this.width, this.height);

      if (this.isMoving) {
        const velFactor = Math.cos(this.elapsed * this.speed + this.phase);
        const dirX = this.deltaX !== 0 ? this.deltaX : this.moveX * velFactor;
        const dirY = this.deltaY !== 0 ? this.deltaY : this.moveY * velFactor;
        const angle = Math.atan2(dirY, dirX);
        const cx = this.x + this.width / 2;
        const cy = this.y + this.height / 2 + 1;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.fillStyle = '#ffe6a3';
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(-4, -4.5);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-4, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else {
      const grad = ctx.createLinearGradient(this.x, this.y, this.x, this.y + this.height);
      grad.addColorStop(0, '#ddd0b8');
      grad.addColorStop(1, '#a9977f');
      ctx.fillStyle = grad;
      ctx.fillRect(this.x, this.y, this.width, this.height);

      ctx.fillStyle = '#d4a548';
      ctx.fillRect(this.x, this.y, this.width, 4);

      ctx.strokeStyle = '#3b2c22';
      ctx.lineWidth = 2;
      ctx.strokeRect(this.x, this.y, this.width, this.height);

      if (this.isMoving) {
        const velFactor = Math.cos(this.elapsed * this.speed + this.phase);
        const dirX = this.deltaX !== 0 ? this.deltaX : this.moveX * velFactor;
        const dirY = this.deltaY !== 0 ? this.deltaY : this.moveY * velFactor;
        const angle = Math.atan2(dirY, dirX);
        const cx = this.x + this.width / 2;
        const cy = this.y + this.height / 2 + 1;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.fillStyle = '#ffe6a3';
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(-4, -4.5);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-4, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore();
  }
}
