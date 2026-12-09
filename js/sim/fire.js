/* sim/fire.js - fire spreads through forest and grass, then leaves burnt ground.
   Each fire remembers the undo action that started it (see core/history.js). */
WB.Fire = {
  fires: new Map(), // tile index -> { life, act }
  reset() { this.fires.clear(); },
  cancel(act) { for (const [i, f] of this.fires) if (f.act === act) this.fires.delete(i); },

  ignite(x, y) {
    const W = WB.World, T = WB.T, F = WB.Config.FIRE, H = WB.History, t = W.get(x, y);
    if (t !== T.FOREST && t !== T.GRASS) return false;
    W.set(x, y, T.FIRE);
    this.fires.set(y * W.size + x, { life: F.LIFE_MIN + ((Math.random() * (F.LIFE_MAX - F.LIFE_MIN)) | 0), act: H.attr || H.rec || null });
    return true;
  },
  extinguish(x, y) {
    if (this.fires.delete(y * WB.World.size + x)) WB.World.set(x, y, WB.T.BURNT);
  },
  tick() {
    const W = WB.World, T = WB.T, F = WB.Config.FIRE, H = WB.History, size = W.size, born = [];
    for (const [i, f] of this.fires) {
      if (W.tiles[i] !== T.FIRE) { this.fires.delete(i); continue; } // painted over by a power
      const x = i % size, y = (i / size) | 0;
      H.attr = f.act || H.NONE;
      W.touch(x, y); // keeps the flicker animating
      if (f.life <= 1) { this.fires.delete(i); W.set(x, y, T.BURNT); } else f.life--;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const t = W.get(x + dx, y + dy);
        const p = t === T.FOREST ? F.SPREAD_FOREST : t === T.GRASS ? F.SPREAD_GRASS : 0;
        if (p && Math.random() < p) born.push(x + dx, y + dy, f.act);
      }
    }
    for (let k = 0; k < born.length; k += 3) { H.attr = born[k + 2] || H.NONE; this.ignite(born[k], born[k + 1]); }
    H.attr = null;
  }
};
WB.Sim.register(() => WB.Fire.tick());
