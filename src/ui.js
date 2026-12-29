export class UI {
  constructor() {
    this.menu = document.querySelector("#menu");
    this.hud = document.querySelector("#hud");
    this.panel = document.querySelector("#panel");
    this.lockPanel = document.querySelector("#lock-panel");
    this.pause = document.querySelector("#pause");
    this.toastEl = document.querySelector("#toast");
    this.toastTimer = 0;
    this.isTouch = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
    if (this.isTouch) document.querySelector("#mobile-controls").classList.remove("hidden");
  }
  showGame() { this.menu.classList.add("hidden"); this.hud.classList.remove("hidden"); }
  showMenu() { this.menu.classList.remove("hidden"); this.hud.classList.add("hidden"); }
  objective(text) { document.querySelector("#objective").textContent = text; }
  prompt(text = "") { document.querySelector("#prompt").textContent = text; }
  battery(value) { document.querySelector("#battery-value").textContent = Math.ceil(value) + "%"; }
  toast(text) {
    this.toastEl.textContent = text; this.toastEl.classList.add("visible");
    clearTimeout(this.toastTimer); this.toastTimer = setTimeout(() => this.toastEl.classList.remove("visible"), 2600);
  }
  openPanel(title, kicker, html) {
    document.querySelector("#panel-title").textContent = title;
    document.querySelector("#panel-kicker").textContent = kicker;
    document.querySelector("#panel-body").innerHTML = html;
    this.panel.classList.remove("hidden");
  }
  closePanel() { this.panel.classList.add("hidden"); }
  openLock() { this.lockPanel.classList.remove("hidden"); document.querySelector("#lock-code").value = ""; document.querySelector("#lock-feedback").textContent = ""; }
  closeLock() { this.lockPanel.classList.add("hidden"); }
  isOverlayOpen() { return !this.panel.classList.contains("hidden") || !this.lockPanel.classList.contains("hidden") || !this.pause.classList.contains("hidden") || !document.querySelector("#settings-panel").classList.contains("hidden"); }
  setBatteryLow() { document.querySelector("#battery").classList.toggle("low", Number(document.querySelector("#battery-value").textContent.replace("%","")) < 20); }
}
