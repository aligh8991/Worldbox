/* render/fx.js - short-lived visual effects: rings, screen flash, shake, sparks and smoke from
   battles, and little pop-ups above busy workplaces. Pure visuals, no game logic. */
WB.Fx = {
  rings: [], flash: 0, shake: 0, rain: null, parts: [], floats: [],
  ring(x, y, r, color) { this.rings.push({ x, y, r, color, age: 0 }); },
  flashScreen(a) { this.flash = Math.max(this.flash, a); },
  quake(a) { this.shake = Math.max(this.shake, a); },
  rainAt(x, y, r) { this.rain = { x, y, r, ttl: 0.25 }; }, // refreshed while the brush is held
  spark(x, y, color, n) {
    for (let i = 0; i < (n || 5) && this.parts.length < 400; i++) {
      const a = Math.random() * 6.283, s = 1 + Math.random() * 2.5;
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.6, life: 0.5, t: 0, c: color, g: 4 });
    }
  },
  smoke(x, y) { if (this.parts.length < 400) this.parts.push({ x: x + (Math.random() - 0.5) * 0.6, y, vx: (Math.random() - 0.5) * 0.3, vy: -0.8, life: 1.4, t: 0, c: '#8a8f9c', g: 0, big: 1 }); },
  float(x, y, color) { if (this.floats.length < 150) this.floats.push({ x: x + 0.2 + Math.random() * 0.6, y, c: color, t: 0 }); },
  clear() { this.rings.length = 0; this.parts.length = 0; this.floats.length = 0; this.flash = 0; this.shake = 0; this.rain = null; },
  update(dt) {
    this.flash = Math.max(0, this.flash - dt * 2.5);
    this.shake = Math.max(0, this.shake - dt * 1.5);
    if (this.rain && (this.rain.ttl -= dt) <= 0) this.rain = null;
    for (let i = this.rings.length - 1; i >= 0; i--) { this.rings[i].age += dt; if (this.rings[i].age > 0.6) this.rings.splice(i, 1); }
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt;
      if (p.t > p.life) this.parts.splice(i, 1);
    }
    for (let i = this.floats.length - 1; i >= 0; i--) { const f = this.floats[i]; f.t += dt; f.y -= 0.9 * dt; if (f.t > 1.3) this.floats.splice(i, 1); }
  }
};
