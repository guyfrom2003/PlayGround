export class UIManager {
  constructor(root) {
    root.insertAdjacentHTML("beforeend", `
      <div class="game-ui">
        <div class="brand"><span>CHOCOLATE</span><strong>RUSH</strong></div>
        <div class="status" id="status" role="status" aria-live="polite">
          <b>TEST FLIGHT</b><span id="statusText">Pull Charlie back and release</span>
        </div>
        <button id="resetButton" type="button">Reset</button>
      </div>
      <div class="pull-guide" id="pullGuide"></div>
    `);
    this.statusText = document.querySelector("#statusText");
    this.resetButton = document.querySelector("#resetButton");
  }

  setStatus(text) {
    this.statusText.textContent = text;
  }

  onReset(callback) {
    this.resetButton.addEventListener("click", callback);
  }
}
