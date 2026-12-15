/* sim/buildings.js - building objects and the tile grid they sit on (WB.World.bld).
   Walls, gates, towers and keeps are solid: only their own kingdom's people walk through them. */
(function () {
  const T = WB.T, BD = WB.BUILD;
  const LAND = [T.GRASS, T.FOREST, T.SAND, T.HILL, T.DESERT, T.SNOW, T.BURNT];

  WB.Buildings = {
    list: new Map(), nextId: 1,
    reset() { this.list.clear(); this.nextId = 1; },
    solid(b) { return b.type === 'wall' || b.type === 'gate' || b.type === 'tower' || b.type === 'keep'; },
    at(x, y) {
      const W = WB.World;
      if (!W.inBounds(x, y)) return null;
      const id = W.bld[y * W.size + x];
      return id ? this.list.get(id) || null : null;
    },
    footprint(type, x, y) { // (x, y) is the centre tile; the footprint is w by h tiles around it
      const d = BD[type], ox = (d.w - 1) >> 1, oy = (d.h - 1) >> 1, out = [];
      for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) out.push(x - ox + i, y - oy + j);
      return out;
    },
    free(type, x, y, kid, margin) { // can this building stand here? (land, no other building within margin, not another kingdom's land)
      const W = WB.World, fp = this.footprint(type, x, y), d = BD[type], m = margin || 0;
      for (let i = 0; i < fp.length; i += 2) {
        const tx = fp[i], ty = fp[i + 1];
        if (!W.inBounds(tx, ty)) return false;
        const j = ty * W.size + tx;
        if (LAND.indexOf(W.tiles[j]) < 0 || W.bld[j]) return false;
        if (W.owner[j] && W.owner[j] !== kid) return false;
      }
      if (m) { // keep a lane free around it so people can walk between buildings
        const fx = x - ((d.w - 1) >> 1), fy = y - ((d.h - 1) >> 1);
        for (let j = fy - m; j < fy + d.h + m; j++) for (let i = fx - m; i < fx + d.w + m; i++) if (W.inBounds(i, j) && W.bld[j * W.size + i]) return false;
      }
      return true;
    },
    place(K, type, x, y, instant, mat) {
      if (!this.free(type, x, y, K.id, type === 'wall' || type === 'gate' || type === 'tower' ? 0 : 1)) return null;
      if (WB.Nav) WB.Nav.dirty = true;
      const W = WB.World, def = BD[type];
      let hp = def.hp * (type !== 'keep' && K.race === 'dwarf' && (type === 'wall' || type === 'gate' || type === 'tower') ? 1.5 : 1);
      if (type === 'wall' && mat === 'stone') hp = 200 * (K.race === 'dwarf' ? 1.5 : 1);
      const b = { id: this.nextId++, type, k: K.id, x, y, hp, max: hp, done: instant || !def.time ? 1 : 0, prog: 0, acc: 0, res: null, cows: 0, mat: mat || 'wood' };
      this.list.set(b.id, b); K.blds.push(b);
      const fp = this.footprint(type, x, y);
      for (let i = 0; i < fp.length; i += 2) {
        W.bld[fp[i + 1] * W.size + fp[i]] = b.id;
        if (W.get(fp[i], fp[i + 1]) === T.FOREST) W.set(fp[i], fp[i + 1], T.GRASS);
      }
      const d = BD[type], ox = (d.w - 1) >> 1, oy = (d.h - 1) >> 1; // woodcutters aside, trees are cleared one tile around every building
      for (let j = y - oy - 1; j <= y - oy + d.h; j++) for (let i = x - ox - 1; i <= x - ox + d.w; i++) if (W.get(i, j) === T.FOREST && type !== 'woodcutter') W.set(i, j, T.GRASS);
      return b;
    },
    destroy(b, by) {
      const W = WB.World, K = WB.Kingdoms.get(b.k);
      if (!this.list.has(b.id)) return;
      const fp = this.footprint(b.type, b.x, b.y);
      for (let i = 0; i < fp.length; i += 2) if (W.inBounds(fp[i], fp[i + 1])) W.bld[fp[i + 1] * W.size + fp[i]] = 0;
      this.list.delete(b.id);
      if (WB.Nav) WB.Nav.dirty = true;
      if (K) K.blds = K.blds.filter(o => o !== b);
      if (by) { // destroyed in war: scorched ground and a burst of sparks
        const H = WB.History, prev = H.attr; H.attr = H.NONE;
        for (let i = 0; i < fp.length; i += 2) if (W.get(fp[i], fp[i + 1]) === T.GRASS || W.get(fp[i], fp[i + 1]) === T.FOREST) W.set(fp[i], fp[i + 1], T.BURNT);
        H.attr = prev;
        WB.Fx.spark(b.x + 0.5, b.y + 0.5, '#e5432b', 14); WB.Fx.spark(b.x + 0.5, b.y + 0.5, '#ffd43b', 8);
      }
      if (b.type === 'keep' && K && !K.dead) WB.Kingdoms.fall(K, by);
    }
  };
})();
