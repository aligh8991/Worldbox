/* sim/volcano.js - eruptions on command. Lava "heads" walk outward from the crater, ignite
   nearby forest, harden into hills when they meet water, and cool into rock over time. */
(function () {
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  WB.Volcano = {
    heads: [], cooling: new Map(), // cooling: tile index -> ticks left as lava
    reset() { this.heads = []; this.cooling.clear(); },

    erupt(x, y) {
      const W = WB.World, T = WB.T, E = WB.Config.ERUPT, t = W.get(x, y);
      if (t < 0 || t === T.DEEP || t === T.WATER) return false;
      W.forCircle(x, y, 1, (tx, ty) => { const q = W.get(tx, ty); if (q >= 0 && q !== T.DEEP && q !== T.WATER) W.set(tx, ty, T.LAVA); });
      for (let i = 0; i < E.HEADS; i++) this.heads.push({ x, y, life: E.LIFE, d: (Math.random() * 4) | 0 });
      WB.Fx.flashScreen(0.5); WB.Fx.quake(0.9); WB.Fx.ring(x, y, 10, '#ff7a1a');
      return true;
    },

    tick() {
      const W = WB.World, T = WB.T, E = WB.Config.ERUPT, size = W.size, next = [];
      for (const h of this.heads) {
        if (h.life-- <= 0) continue;
        if (Math.random() < 0.3) h.d = (Math.random() * 4) | 0; // mostly keeps its heading
        const nx = h.x + DIRS[h.d][0], ny = h.y + DIRS[h.d][1], t = W.get(nx, ny);
        if (t < 0) continue;
        if (t === T.DEEP || t === T.WATER) { if (Math.random() < 0.5) W.set(nx, ny, T.HILL); continue; }
        if (t !== T.LAVA) {
          for (const e of DIRS) if (Math.random() < E.IGNITE) WB.Fire.ignite(nx + e[0], ny + e[1]);
          W.set(nx, ny, T.LAVA);
          this.cooling.set(ny * size + nx, E.COOL_MIN + ((Math.random() * (E.COOL_MAX - E.COOL_MIN)) | 0));
        }
        h.x = nx; h.y = ny; next.push(h);
        if (Math.random() < 0.06 && next.length < E.MAX_HEADS) next.push({ x: nx, y: ny, life: h.life >> 1, d: h.d });
      }
      this.heads = next;
      for (const [i, left] of this.cooling) {
        if (W.tiles[i] !== T.LAVA) { this.cooling.delete(i); continue; } // changed by another power
        if (left <= 1) { this.cooling.delete(i); W.set(i % size, (i / size) | 0, Math.random() < 0.25 ? T.MOUNTAIN : T.HILL); }
        else this.cooling.set(i, left - 1);
      }
    }
  };
  WB.Sim.register(() => WB.Volcano.tick());
})();
