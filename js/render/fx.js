/* render/fx.js - short-lived visual effects (rings, rain, screen flash, shake). Pure visuals, no game logic. */
WB.Fx = {
  rings: [], flash: 0, shake: 0, rain: null,
  ring(x, y, r, color) { this.rings.push({ x, y, r, color, age: 0 }); },
  flashScreen(a) { this.flash = Math.max(this.flash, a); },
  quake(a) { this.shake = Math.max(this.shake, a); },
  rainAt(x, y, r) { this.rain = { x, y, r, ttl: 0.25 }; }, // refreshed while the brush is held
  clear() { this.rings.length = 0; this.flash = 0; this.shake = 0; this.rain = null; },
  update(dt) {
    this.flash = Math.max(0, this.flash - dt * 2.5);
    this.shake = Math.max(0, this.shake - dt * 1.5);
    if (this.rain && (this.rain.ttl -= dt) <= 0) this.rain = null;
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].age += dt;
      if (this.rings[i].age > 0.6) this.rings.splice(i, 1);
    }
  }
};
