export class GameState {
  constructor() {
    this.phase = "ready";
    this.launchCount = 0;
  }

  launch() {
    this.launchCount += 1;
    this.phase = "flying";
  }

  reset() {
    this.phase = "ready";
  }

  update(charlie) {
    if (this.phase === "flying" && charlie.body.sleepState === 2) {
      this.phase = "settled";
    }
  }
}
