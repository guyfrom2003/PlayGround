export class InputManager {
  constructor(canvas) {
    this.pointer = { down: false, startX: 0, startY: 0, x: 0, y: 0 };
    this.launchRequested = null;
    canvas.addEventListener("pointerdown", (event) => {
      this.pointer.down = true;
      this.pointer.startX = this.pointer.x = event.clientX;
      this.pointer.startY = this.pointer.y = event.clientY;
      canvas.setPointerCapture?.(event.pointerId);
    });
    canvas.addEventListener("pointermove", (event) => {
      if (this.pointer.down) {
        this.pointer.x = event.clientX;
        this.pointer.y = event.clientY;
      }
    });
    canvas.addEventListener("pointerup", (event) => {
      if (!this.pointer.down) return;
      this.pointer.down = false;
      this.pointer.x = event.clientX;
      this.pointer.y = event.clientY;
      const dx = this.pointer.startX - this.pointer.x;
      const dy = this.pointer.startY - this.pointer.y;
      if (Math.hypot(dx, dy) > 12) {
        this.launchRequested = { x: dx * 0.032, y: dy * 0.032 };
      }
    });
  }

  consumeLaunch() {
    const result = this.launchRequested;
    this.launchRequested = null;
    return result;
  }
}
