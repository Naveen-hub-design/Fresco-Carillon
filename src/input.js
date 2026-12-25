export class InputHandler {
  constructor(canvas = null) {
    this.canvas = canvas;
    this.keys = new Set();
    this.justPressed = new Set();
    this.pendingClicks = [];
    this.mousePos = { x: 0, y: 0 };
    this.viewWidth = 1200;
    this.viewHeight = 675;

    if (typeof window !== 'undefined') {
      this._onKeyDown = (e) => {
        const code = e.code;
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
          e.preventDefault();
        }
        if (!this.keys.has(code)) {
          this.justPressed.add(code);
        }
        this.keys.add(code);
      };

      this._onKeyUp = (e) => {
        this.keys.delete(e.code);
      };

      this._onBlur = () => {
        this.keys.clear();
        this.justPressed.clear();
      };

      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('blur', this._onBlur);
    }

    if (this.canvas) {
      this._onMouseMove = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        this.mousePos.x = ((e.clientX - rect.left) / rect.width) * this.viewWidth;
        this.mousePos.y = ((e.clientY - rect.top) / rect.height) * this.viewHeight;
      };

      this._onMouseDown = (e) => {
        if (e.button !== 0) return;
        const rect = this.canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        this.pendingClicks.push({
          x: ((e.clientX - rect.left) / rect.width) * this.viewWidth,
          y: ((e.clientY - rect.top) / rect.height) * this.viewHeight
        });
      };

      this.canvas.addEventListener('mousemove', this._onMouseMove);
      this.canvas.addEventListener('mousedown', this._onMouseDown);
    }
  }

  setViewSize(viewWidth, viewHeight) {
    this.viewWidth = viewWidth;
    this.viewHeight = viewHeight;
  }

  isDown(code) {
    return this.keys.has(code);
  }

  wasPressed(code) {
    return this.justPressed.has(code);
  }

  get moveLeft() {
    return this.isDown('ArrowLeft') || this.isDown('KeyA');
  }

  get moveRight() {
    return this.isDown('ArrowRight') || this.isDown('KeyD');
  }

  get jumpPressed() {
    return (
      this.wasPressed('Space') ||
      this.wasPressed('ArrowUp') ||
      this.wasPressed('KeyW')
    );
  }

  get jumpHeld() {
    return (
      this.isDown('Space') ||
      this.isDown('ArrowUp') ||
      this.isDown('KeyW')
    );
  }

  get strikePressed() {
    return (
      this.wasPressed('KeyE') ||
      this.wasPressed('KeyF') ||
      this.wasPressed('Enter')
    );
  }

  get pausePressed() {
    return this.wasPressed('Escape') || this.wasPressed('KeyP');
  }

  get restartPressed() {
    return this.wasPressed('KeyR');
  }

  get mutePressed() {
    return this.wasPressed('KeyM');
  }

  consumeClicks() {
    const clicks = this.pendingClicks.slice();
    this.pendingClicks.length = 0;
    return clicks;
  }

  endFrame() {
    this.justPressed.clear();
    this.pendingClicks.length = 0;
  }

  setKey(code, pressed) {
    if (pressed) {
      if (!this.keys.has(code)) {
        this.justPressed.add(code);
      }
      this.keys.add(code);
    } else {
      this.keys.delete(code);
    }
  }

  destroy() {
    if (typeof window !== 'undefined' && this._onKeyDown) {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('blur', this._onBlur);
    }
    if (this.canvas && this._onMouseMove) {
      this.canvas.removeEventListener('mousemove', this._onMouseMove);
      this.canvas.removeEventListener('mousedown', this._onMouseDown);
    }
  }
}
