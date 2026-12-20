export class InputManager {
  constructor(statusEl) {
    this.statusEl = statusEl;
    this.keys = {};
    this.justPressed = {};
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.isDragging = false;
    this.prevPadButtons = {};

    window.addEventListener("keydown", (e) => {
      if (!this.keys[e.code]) this.justPressed[e.code] = true;
      this.keys[e.code] = true;
    });

    window.addEventListener("keyup", (e) => {
      this.keys[e.code] = false;
    });

    window.addEventListener("mousedown", () => { this.isDragging = true; });
    window.addEventListener("mouseup", () => { this.isDragging = false; });
    window.addEventListener("mousemove", (e) => {
      if (document.pointerLockElement || this.isDragging) {
        this.mouseDX += e.movementX;
        this.mouseDY += e.movementY;
      }
    });

    window.addEventListener("gamepadconnected", (e) => {
      this.statusEl.textContent = `Controller: ${e.gamepad.id.slice(0, 22)}`;
      this.statusEl.classList.add("connected");
    });

    window.addEventListener("gamepaddisconnected", () => {
      this.statusEl.textContent = "No Controller";
      this.statusEl.classList.remove("connected");
    });
  }

  sample() {
    const pad = navigator.getGamepads ? navigator.getGamepads()[0] : null;
    const dz = (v) => (Math.abs(v) < 0.14 ? 0 : v);

    let moveX = (this.keys["KeyD"] || this.keys["ArrowRight"] ? 1 : 0) -
                (this.keys["KeyA"] || this.keys["ArrowLeft"] ? 1 : 0);
    let moveY = (this.keys["KeyW"] || this.keys["ArrowUp"] ? 1 : 0) -
                (this.keys["KeyS"] || this.keys["ArrowDown"] ? 1 : 0);

    let lookX = this.mouseDX * 0.004;
    let lookY = this.mouseDY * 0.003;
    this.mouseDX = 0;
    this.mouseDY = 0;

    let sprint = Boolean(this.keys["ShiftLeft"] || this.keys["ShiftRight"]);
    let jump = Boolean(this.keys["Space"]);
    let interact = Boolean(this.justPressed["KeyF"] || this.justPressed["KeyE"]);
    let horn = Boolean(this.justPressed["KeyH"]);
    let throttle = moveY > 0 ? 1 : 0;
    let brake = moveY < 0 ? 1 : 0;

    if (pad) {
      moveX += dz(pad.axes[0]);
      moveY -= dz(pad.axes[1]);
      lookX += dz(pad.axes[2]) * 0.045;
      lookY += dz(pad.axes[3]) * 0.03;

      throttle = Math.max(throttle, pad.buttons[7]?.value || 0); // RT / R2
      brake = Math.max(brake, pad.buttons[6]?.value || 0);       // LT / L2

      if (pad.buttons[0]?.pressed) sprint = true; // A / Cross
      if (pad.buttons[2]?.pressed) jump = true;   // X / Square

      const yPressed = pad.buttons[3]?.pressed;   // Y / Triangle
      if (yPressed && !this.prevPadButtons[3]) interact = true;

      const l3Pressed = pad.buttons[10]?.pressed; // L3 horn
      if (l3Pressed && !this.prevPadButtons[10]) horn = true;

      this.prevPadButtons[3] = yPressed;
      this.prevPadButtons[10] = l3Pressed;
    }

    this.justPressed = {};

    return {
      moveX: Math.max(-1, Math.min(1, moveX)),
      moveY: Math.max(-1, Math.min(1, moveY)),
      lookX,
      lookY,
      throttle,
      brake,
      sprint,
      jump,
      interact,
      horn
    };
  }
}
