/* render/detail.js - close-up view. Above WB.Config.DETAIL_ZOOM the visible tiles are drawn as
   sprites (with shore foam) and creatures as animated sprites; zoomed out they are flat tiles and dots. */
WB.Detail = {
  drawTiles(ctx, x0, y0, z, w, h, frame) { // returns lava/fire sprites for the night glow, or null if skipped
    const W = WB.World, size = W.size, A = WB.Sprites.tile, T = WB.T, tiles = W.tiles, S = WB.Config.SPRITE;
    const tx0 = Math.max(0, Math.floor(x0)), ty0 = Math.max(0, Math.floor(y0));
    const tx1 = Math.min(size - 1, Math.floor(x0 + w / z)), ty1 = Math.min(size - 1, Math.floor(y0 + h / z));
    if ((tx1 - tx0 + 1) * (ty1 - ty0 + 1) > WB.Config.DETAIL_MAX_TILES) return null;
    const th = Math.max(1, Math.round(z / 8)), glow = [];
    ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + 0.2 * Math.sin(frame * 1.57)).toFixed(2) + ')';
    for (let y = ty0; y <= ty1; y++) {
      const sy = Math.round((y - y0) * z), sh = Math.round((y + 1 - y0) * z) - sy;
      for (let x = tx0; x <= tx1; x++) {
        const t = tiles[y * size + x], sp = A[t][((x * 73856093) ^ (y * 19349663)) & 3], cv = sp[frame % sp.length];
        const sx = Math.round((x - x0) * z), sw = Math.round((x + 1 - x0) * z) - sx;
        ctx.drawImage(cv, 0, 0, S, S, sx, sy, sw, sh);
        if (t === T.LAVA || t === T.FIRE) glow.push(cv, sx, sy, sw, sh);
        else if (t === T.WATER) { // foam where water meets land
          if (W.get(x - 1, y) >= T.SAND) ctx.fillRect(sx, sy, th, sh);
          if (W.get(x + 1, y) >= T.SAND) ctx.fillRect(sx + sw - th, sy, th, sh);
          if (W.get(x, y - 1) >= T.SAND) ctx.fillRect(sx, sy, sw, th);
          if (W.get(x, y + 1) >= T.SAND) ctx.fillRect(sx, sy + sh - th, sw, th);
        }
      }
    }
    return glow;
  },

  drawCreatures(ctx, x0, y0, z, w, h, time) {
    const list = WB.Creatures.list, sprites = WB.Sprites.creature, S = WB.Config.SPRITE;
    const close = z >= WB.Config.DETAIL_ZOOM, dot = Math.max(2, z * 0.9), bar = Math.max(1, z / 10);
    for (const c of list) {
      const sx = (c.rx - x0) * z, sy = (c.ry - y0) * z;
      if (sx < -2 * z || sy < -2 * z || sx > w + z || sy > h + z) continue;
      if (close) {
        const f = c.moving ? (Math.floor(time * 6 + c.id) & 1) : 0, sz = z * 1.25, off = (sz - z) / 2;
        ctx.drawImage(sprites[c.type][f][c.face < 0 ? 1 : 0], 0, 0, S, S, sx - off, sy - off - z * 0.15, sz, sz);
        if (c.hp < c.def.hp) { // health bar when hurt
          ctx.fillStyle = '#c33'; ctx.fillRect(sx, sy - z * 0.25, z, bar);
          ctx.fillStyle = '#4c4'; ctx.fillRect(sx, sy - z * 0.25, z * Math.max(0, c.hp) / c.def.hp, bar);
        }
      } else { ctx.fillStyle = c.def.color; ctx.fillRect(sx + z / 2 - dot / 2, sy + z / 2 - dot / 2, dot, dot); }
    }
  }
};
