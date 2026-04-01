export class UIManager {
  constructor() {
    this._fadeOverlay = null;
    this._worldName = null;
    this._loadingScreen = null;
    this._crosshair = null;
    this._controls = null;

    this._build();
  }

  _build() {
    // Fade overlay for world transitions
    this._fadeOverlay = document.createElement("div");
    Object.assign(this._fadeOverlay.style, {
      position: "fixed", inset: "0", background: "black",
      opacity: "0", pointerEvents: "none", zIndex: "200",
      transition: "opacity 0.4s ease",
    });
    document.body.appendChild(this._fadeOverlay);

    // World name display
    this._worldName = document.createElement("div");
    Object.assign(this._worldName.style, {
      position: "fixed", top: "20px", left: "20px",
      color: "white", font: "bold 18px Arial",
      textShadow: "0 0 8px rgba(0,0,0,0.9), 0 0 20px rgba(0,0,0,0.5)",
      pointerEvents: "none", zIndex: "100",
    });
    document.body.appendChild(this._worldName);

    // Crosshair
    this._crosshair = document.createElement("div");
    Object.assign(this._crosshair.style, {
      position: "fixed", top: "50%", left: "50%",
      width: "6px", height: "6px",
      background: "rgba(255,255,255,0.8)", borderRadius: "50%",
      transform: "translate(-50%, -50%)",
      pointerEvents: "none", zIndex: "100",
      boxShadow: "0 0 4px rgba(0,0,0,0.8)",
    });
    document.body.appendChild(this._crosshair);

    // Loading screen
    this._loadingScreen = document.createElement("div");
    Object.assign(this._loadingScreen.style, {
      position: "fixed", inset: "0", background: "rgba(0,0,0,0.85)",
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      zIndex: "300", color: "white", font: "16px Arial",
      display: "none",
    });
    this._loadingScreen.innerHTML = `
      <div style="font-size:24px;font-weight:bold;margin-bottom:12px" id="pw-loading-title">Loading...</div>
      <div style="width:260px;height:4px;background:rgba(255,255,255,0.2);border-radius:2px;overflow:hidden">
        <div id="pw-loading-bar" style="height:100%;width:0%;background:white;transition:width 0.1s ease;border-radius:2px"></div>
      </div>
    `;
    document.body.appendChild(this._loadingScreen);

    // Controls hint (bottom)
    this._controls = document.createElement("div");
    Object.assign(this._controls.style, {
      position: "fixed", bottom: "16px", left: "50%",
      transform: "translateX(-50%)",
      color: "rgba(255,255,255,0.5)", font: "13px Arial",
      pointerEvents: "none", zIndex: "100",
      textAlign: "center",
    });
    this._controls.textContent = "Click to capture mouse  |  WASD to move  |  Space/Shift to rise/fall  |  Mouse to look  |  Click to shoot  |  Tab to toggle coords";
    document.body.appendChild(this._controls);

    // Coordinate debug overlay (toggle with Tab)
    this._coords = document.createElement("div");
    Object.assign(this._coords.style, {
      position: "fixed", bottom: "16px", right: "16px",
      color: "rgba(255,255,0,0.9)", font: "bold 13px monospace",
      textShadow: "0 0 6px rgba(0,0,0,1)",
      pointerEvents: "none", zIndex: "100",
      display: "none",
    });
    document.body.appendChild(this._coords);
    this._coordsVisible = false;

    document.addEventListener("keydown", (e) => {
      if (e.code === "Tab") {
        e.preventDefault();
        this._coordsVisible = !this._coordsVisible;
        this._coords.style.display = this._coordsVisible ? "block" : "none";
      }
    });
  }

  setWorldName(name) {
    if (this._worldName) this._worldName.textContent = name;
  }

  showLoading(worldName) {
    const title = document.getElementById("pw-loading-title");
    if (title) title.textContent = `Entering ${worldName}...`;
    this.setLoadingProgress(0);
    if (this._loadingScreen) this._loadingScreen.style.display = "flex";
  }

  hideLoading() {
    if (this._loadingScreen) this._loadingScreen.style.display = "none";
  }

  setLoadingProgress(p) {
    const bar = document.getElementById("pw-loading-bar");
    if (bar) bar.style.width = `${Math.round(p * 100)}%`;
  }

  fadeOut() {
    return new Promise((resolve) => {
      if (!this._fadeOverlay) { resolve(); return; }
      this._fadeOverlay.style.opacity = "1";
      setTimeout(resolve, 450);
    });
  }

  fadeIn() {
    return new Promise((resolve) => {
      if (!this._fadeOverlay) { resolve(); return; }
      this._fadeOverlay.style.opacity = "0";
      setTimeout(resolve, 450);
    });
  }

  updateCoords(x, y, z) {
    if (!this._coordsVisible) return;
    this._coords.textContent = `x: ${x.toFixed(2)}  y: ${y.toFixed(2)}  z: ${z.toFixed(2)}`;
  }

  hideControls() {
    if (this._controls) this._controls.style.display = "none";
  }
}
