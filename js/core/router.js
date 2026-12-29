export class Router {
  constructor(screenIds, onNavigate = null) {
    this.screenIds = new Set(screenIds);
    this.onNavigate = onNavigate;
    this.currentScreen = 'screen-menu';
  }

  navigate(screenId) {
    if (!this.screenIds.has(screenId)) return;
    this.currentScreen = screenId;
    for (const id of this.screenIds) {
      const el = document.getElementById(id);
      if (el) {
        el.classList.toggle('active', id === screenId);
      }
    }
    if (typeof this.onNavigate === 'function') {
      this.onNavigate(screenId);
    }
  }
}
