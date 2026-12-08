/* sim/fire.js - fire spreads through forest and grass, then leaves burnt ground. */
WB.Fire = {
  fires: new Map(), // tile index -> remaining ticks
  reset() { this.fires.clear(); },

  ignite(x, y) {
    const W = WB.World, T = WB.T, F = WB.Config.FIRE, t = W.get(x, y);
    if (t !== T.FOREST && t !== T.GRASS) return false;
    W.set(x, y, T.FIRE);
    this.fires.set(y * W.size + x, F.LIFE_MIN + ((Math.random() * (F.LIFE_MAX - F.LIFE_MIN)) | 0));
    return true;
  },
  extinguish(x, y) {
    if (this.fires.delete(y * WB.World.size + x)) WB.World.set(x, y, WB.T.BURNT);
  },
  tick() {
    const W = WB.World, T = WB.T, F = WB.Config.FIRE, size = W.size, born = [];
    for (const [i, life] of this.fires) {
      const x = i % size, y = (i / size) | 0;
      if (W.tiles[i] !== T.FIRE) { this.fires.delete(i); continue; } // painted over by a power
      W.touch(x, y); // keeps the flicker animating
      if (life <= 1) { this.fires.delete(i); W.set(x, y, T.BURNT); } else this.fires.set(i, life - 1);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const t = W.get(x + dx, y + dy);
        const p = t === T.FOREST ? F.SPREAD_FOREST : t === T.GRASS ? F.SPREAD_GRASS : 0;
        if (p && Math.random() < p) born.push(x + dx, y + dy);
      }
    }
    for (let k = 0; k < born.length; k += 2) this.ignite(born[k], born[k + 1]);
  }
};
WB.Sim.register(() => WB.Fire.tick());
