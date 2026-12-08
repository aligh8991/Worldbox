/* core/camera.js - view position (x, y in tiles) and zoom (screen px per tile). */
WB.Camera = {
  x: 256, y: 256, zoom: 1, vw: 0, vh: 0,

  resize(w, h) { this.vw = w; this.vh = h; this.clamp(); },
  clamp() {
    const s = WB.World.size || WB.Config.WORLD_SIZE, C = WB.Config, u = WB.Util;
    this.zoom = u.clamp(this.zoom, C.ZOOM_MIN, C.ZOOM_MAX);
    this.x = u.clamp(this.x, 0, s);
    this.y = u.clamp(this.y, 0, s);
  },
  toWorld(sx, sy) { return { x: this.x + (sx - this.vw / 2) / this.zoom, y: this.y + (sy - this.vh / 2) / this.zoom }; },
  zoomAt(sx, sy, factor) { // zoom while keeping the world point under (sx, sy) fixed
    const before = this.toWorld(sx, sy), C = WB.Config;
    this.zoom = WB.Util.clamp(this.zoom * factor, C.ZOOM_MIN, C.ZOOM_MAX);
    this.x = before.x - (sx - this.vw / 2) / this.zoom;
    this.y = before.y - (sy - this.vh / 2) / this.zoom;
    this.clamp();
  },
  panBy(dxPx, dyPx) { this.x -= dxPx / this.zoom; this.y -= dyPx / this.zoom; this.clamp(); },
  centerOn(x, y) { this.x = x; this.y = y; this.clamp(); },
  fitWorld() { // whole world visible
    const s = WB.World.size;
    this.zoom = Math.max(WB.Config.ZOOM_MIN, Math.min(this.vw, this.vh) / s);
    this.centerOn(s / 2, s / 2);
  }
};
