// Keyboard + mouse input, one job: turn raw events into a single clean
// state the simulation reads (held keys, just-pressed edges, pointer).
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set(); // just-pressed edges, consumed each frame
    this.mouseX = 640;
    this.mouseY = 360;
    this.mouseDown = false;
    this.mouseClicked = false;
    this.usingMouse = false;
    this._onKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    };
    this._onMouseMove = (e) => {
      const r = this.canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - r.left) / r.width) * 1280;
      this.mouseY = ((e.clientY - r.top) / r.height) * 720;
      this.usingMouse = true;
    };
    this._onMouseDown = (e) => {
      this._onMouseMove(e);
      this.mouseDown = true;
      this.mouseClicked = true;
      this.usingMouse = true;
    };
    this._onMouseUp = () => { this.mouseDown = false; };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
  }

  get left() { return this.keys.has('ArrowLeft') || this.keys.has('a'); }
  get right() { return this.keys.has('ArrowRight') || this.keys.has('d'); }
  get firing() { return this.keys.has(' ') || this.mouseDown; }
  get up() { return this.keys.has('ArrowUp') || this.keys.has('w'); }
  get down() { return this.keys.has('ArrowDown') || this.keys.has('s'); }

  wasPressed(...names) {
    for (const n of names) if (this.pressed.has(n)) return true;
    return false;
  }

  // Call at the end of each frame: edges live exactly one frame.
  endFrame() {
    this.pressed.clear();
    this.mouseClicked = false;
  }
}
