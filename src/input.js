export class InputHandler {
  constructor(canvas = null) {
    this.canvas = canvas;
    this.keys = new Set();
    this.justPressed = new Set();
    this.pendingClicks = [];
    this.mousePos = { x: 0, y: 0 };
    this.viewWidth = 1200;
    this.viewHeight = 675;
    this._prevGamepadJump = false;
    this._prevGamepadStrike = false;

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

  _getActiveGamepad() {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return null;
    }
    const gamepads = navigator.getGamepads();
    if (!gamepads) return null;
    for (const gp of gamepads) {
      if (gp && gp.connected) return gp;
    }
    return null;
  }

  _isGamepadJumpDown() {
    const gp = this._getActiveGamepad();
    if (!gp || !gp.buttons) return false;
    return Boolean(gp.buttons[0]?.pressed || gp.buttons[12]?.pressed);
  }

  _isGamepadStrikeDown() {
    const gp = this._getActiveGamepad();
    if (!gp || !gp.buttons) return false;
    return Boolean(gp.buttons[1]?.pressed || gp.buttons[2]?.pressed);
  }

  get moveLeft() {
    const gp = this._getActiveGamepad();
    const gpLeft = gp
      ? Boolean(gp.buttons?.[14]?.pressed || (gp.axes?.[0] ?? 0) < -0.3)
      : false;
    return this.isDown('ArrowLeft') || this.isDown('KeyA') || gpLeft;
  }

  get moveRight() {
    const gp = this._getActiveGamepad();
    const gpRight = gp
      ? Boolean(gp.buttons?.[15]?.pressed || (gp.axes?.[0] ?? 0) > 0.3)
      : false;
    return this.isDown('ArrowRight') || this.isDown('KeyD') || gpRight;
  }

  get jumpPressed() {
    const kb =
      this.wasPressed('Space') ||
      this.wasPressed('ArrowUp') ||
      this.wasPressed('KeyW');
    return kb || (this._isGamepadJumpDown() && !this._prevGamepadJump);
  }

  get jumpHeld() {
    return (
      this.isDown('Space') ||
      this.isDown('ArrowUp') ||
      this.isDown('KeyW') ||
      this._isGamepadJumpDown()
    );
  }

  get strikePressed() {
    const kb =
      this.wasPressed('KeyE') ||
      this.wasPressed('KeyF') ||
      this.wasPressed('Enter');
    return kb || (this._isGamepadStrikeDown() && !this._prevGamepadStrike);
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

  get hintPressed() {
    return this.wasPressed('KeyH');
  }

  consumeClicks() {
    const clicks = this.pendingClicks.slice();
    this.pendingClicks.length = 0;
    return clicks;
  }

  endFrame() {
    this.justPressed.clear();
    this.pendingClicks.length = 0;
    this._prevGamepadJump = this._isGamepadJumpDown();
    this._prevGamepadStrike = this._isGamepadStrikeDown();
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
