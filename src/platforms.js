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

  render(ctx) {
    ctx.save();

    if (this.isMoving) {
      // Draw subtle rope guide rails for moving scaffolds
      ctx.strokeStyle = 'rgba(212, 165, 72, 0.32)';
      ctx.setLineDash([4, 5]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.originX - this.moveX + this.width / 2, this.originY - this.moveY + this.height / 2);
      ctx.lineTo(this.originX + this.moveX + this.width / 2, this.originY + this.moveY + this.height / 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Hanging suspension ropes
      ctx.strokeStyle = '#8b6f47';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.x + 12, this.y);
      ctx.lineTo(this.x + 12, this.y - 60);
      ctx.moveTo(this.x + this.width - 12, this.y);
      ctx.lineTo(this.x + this.width - 12, this.y - 60);
      ctx.stroke();
    }

    if (this.style === 'scaffold' || this.isMoving) {
      ctx.fillStyle = this.isMoving ? '#84552f' : '#734b2c';
      ctx.fillRect(this.x, this.y, this.width, this.height);
      ctx.fillStyle = this.isMoving ? '#d4a548' : '#92643d';
      ctx.fillRect(this.x, this.y, this.width, 5);
      ctx.strokeStyle = '#3b2c22';
      ctx.lineWidth = 2;
      ctx.strokeRect(this.x, this.y, this.width, this.height);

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
    }

    ctx.restore();
  }
}
