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

  drawBuildings(ctx, x0, y0, z, w, h) {
    const close = z >= WB.Config.DETAIL_ZOOM, S = WB.Config.SPRITE, spr = WB.Sprites.building;
    for (const b of WB.Buildings.list.values()) {
      const size = WB.BUILD[b.type].w, o = (size - 1) >> 1, sx = (b.x - o - x0) * z, sy = (b.y - o - y0) * z, sz = size * z;
      if (sx < -sz || sy < -sz || sx > w || sy > h) continue;
      const col = WB.Kingdoms.css(b.k);
      if (close) {
        ctx.globalAlpha = b.done ? 1 : 0.5;
        ctx.drawImage(spr[b.type === 'wall' && b.mat === 'wood' ? 'wallwood' : b.type], 0, 0, S, S, sx, sy, sz, sz);
        ctx.globalAlpha = 1;
        if (!b.done) {
          ctx.drawImage(spr.construction, 0, 0, S, S, sx, sy, sz, sz);
          const def = WB.BUILD[b.type]; ctx.fillStyle = '#12182b'; ctx.fillRect(sx, sy + sz - Math.max(3, z / 5), sz, Math.max(3, z / 5));
          ctx.fillStyle = '#3f86e0'; ctx.fillRect(sx, sy + sz - Math.max(3, z / 5), sz * Math.min(1, b.prog / def.time), Math.max(3, z / 5)); // build progress
        }
        ctx.fillStyle = col; ctx.fillRect(sx + sz * 0.62, sy + sz * 0.03, sz * 0.2, sz * 0.2); // kingdom banner
        if (b.hp < b.max) { ctx.fillStyle = '#c33'; ctx.fillRect(sx, sy - sz * 0.08, sz, Math.max(1, z / 10)); ctx.fillStyle = '#4c4'; ctx.fillRect(sx, sy - sz * 0.08, sz * b.hp / b.max, Math.max(1, z / 10)); }
      } else {
        const s = Math.max(2, sz), FLAT = { house: col, keep: '#fff', wall: '#d4d4de', gate: '#d4d4de', tower: '#fff', farm: '#e0c050', orchard: '#e5432b', hopfarm: '#5cc24a', mill: '#f0e8d0', bakery: '#e0a050', dairy: '#f4f0e8', woodcutter: '#8b5a33', quarry: '#9ba3b4', mine: '#6b6f7c', brewery: '#e0a050', inn: '#ffd43b', church: '#9bc8ff', barracks: '#e5432b', stockpile: '#a8743c', granary: '#e0c878' };
        if (b.type === 'keep') { ctx.fillStyle = col; ctx.fillRect(sx - 1.5, sy - 1.5, s + 3, s + 3); }
        ctx.fillStyle = FLAT[b.type] || col; ctx.fillRect(sx, sy, s, s); // colour tells the building type when zoomed out
      }
    }
  },

  drawCreatures(ctx, x0, y0, z, w, h, time) {
    const list = WB.Creatures.list, sprites = WB.Sprites.creature, S = WB.Config.SPRITE;
    const close = z >= WB.Config.DETAIL_ZOOM, dot = Math.max(2, z * 0.9), bar = Math.max(1, z / 10);
    for (const c of list) {
      const sx = (c.rx - x0) * z, sy = (c.ry - y0) * z;
      if (sx < -2 * z || sy < -2 * z || sx > w + z || sy > h + z) continue;
      if (close) {
        const f = c.moving || c.working ? (Math.floor(time * (c.working ? 3 : 6) + c.id) & 1) : 0, sz = z * 1.25, off = (sz - z) / 2;
        if (c.k) { // a ring in the kingdom colour under every citizen; soldiers get a white edge
          ctx.globalAlpha = 0.7; ctx.fillStyle = WB.Kingdoms.css(c.k); ctx.beginPath(); ctx.ellipse(sx + z / 2, sy + z * 0.95, z * 0.42, z * 0.16, 0, 0, 6.283); ctx.fill();
          if (c.role) { ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, z / 12); ctx.stroke(); }
          ctx.globalAlpha = 1;
        }
        ctx.drawImage(sprites[c.type][f][c.face < 0 ? 1 : 0], 0, 0, S, S, sx - off, sy - off - z * 0.15, sz, sz);
        if (c.k) { // kingdom flag, with a white stripe for soldiers
          ctx.fillStyle = WB.Kingdoms.css(c.k); ctx.fillRect(sx + z * 0.05, sy - z * 0.12, z * 0.28, z * 0.2);
          if (c.role) { ctx.fillStyle = '#fff'; ctx.fillRect(sx + z * 0.05, sy - z * 0.12, z * 0.28, Math.max(1, z * 0.05)); }
        }
        if (c.hp < c.def.hp) { // health bar when hurt
          ctx.fillStyle = '#c33'; ctx.fillRect(sx, sy - z * 0.25, z, bar);
          ctx.fillStyle = '#4c4'; ctx.fillRect(sx, sy - z * 0.25, z * Math.max(0, c.hp) / c.def.hp, bar);
        }
      } else { const col = c.k ? WB.Kingdoms.css(c.k) : c.def.color, d2 = c.role ? dot * 1.6 : dot; // soldiers are bigger with a white rim
        ctx.fillStyle = col; ctx.fillRect(sx + z / 2 - d2 / 2, sy + z / 2 - d2 / 2, d2, d2);
        if (c.role) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(sx + z / 2 - d2 / 2, sy + z / 2 - d2 / 2, d2, d2); } }
    }
  }
};
