/* render/objects.js - everything that stands on the terrain: trees, rocks, bushes, buildings and
   creatures. Close up they are big multi-tile sprites sorted back to front so they overlap
   correctly; zoomed out, buildings become coloured squares (colour = building type) and creatures dots. */
(function () {
  const BD = WB.BUILD;
  const hash = (a, b) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) & 255; };
  const FLAT = { keep: '#fff', wall: '#d4d4de', gate: '#d4d4de', tower: '#fff', farm: '#e0c050', orchard: '#e5432b', hopfarm: '#5cc24a', mill: '#f0e8d0', bakery: '#e0a050',
    dairy: '#f4f0e8', woodcutter: '#8b5a33', quarry: '#9ba3b4', mine: '#6b6f7c', brewery: '#e0a050', inn: '#ffd43b', church: '#9bc8ff', barracks: '#e5432b', stockpile: '#a8743c', granary: '#e0c878' };

  WB.Objects = {
    pool: [], n: 0,
    add(k, y, a, b, c) { const o = this.pool[this.n] || (this.pool[this.n] = {}); o.k = k; o.y = y; o.a = a; o.b = b; o.c = c; this.n++; },

    draw(ctx, x0, y0, z, w, h, time) {
      const W = WB.World, T = WB.T, size = W.size, tiles = W.tiles, close = z >= WB.Config.DETAIL_ZOOM, sp = WB.Sprites, Kg = WB.Kingdoms;
      this.n = 0;
      if (close) { // trees on forest tiles, rocks on hills, bushes on grass
        const tx0 = Math.max(0, Math.floor(x0) - 2), ty0 = Math.max(0, Math.floor(y0) - 2), tx1 = Math.min(size - 1, Math.floor(x0 + w / z) + 2), ty1 = Math.min(size - 1, Math.floor(y0 + h / z) + 2);
        for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
          const t = tiles[y * size + x];
          if (t === T.FOREST) { const hs = hash(x, y); if (hs < 120) this.add(0, y + 1 + (hs & 3) * 0.05, x + 0.5 + (((hs >> 2) & 7) - 3.5) * 0.09, y + 1, hs); }
          else if (z >= 7 && (t === T.HILL || t === T.MOUNTAIN)) { const hs = hash(x + 91, y + 7); if (hs < 7) this.add(1, y + 1, x + 0.5, y + 1, hs); }
          else if (z >= 8 && t === T.GRASS) { const hs = hash(x + 13, y + 57); if (hs < 4) this.add(2, y + 1, x + 0.5, y + 1, hs); }
        }
      }
      for (const b of WB.Buildings.list.values()) {
        const d = BD[b.type], fy = b.y - ((d.h - 1) >> 1), fx = b.x - ((d.w - 1) >> 1);
        if ((fx + d.w - x0) * z < 0 || (fx - x0) * z > w || (fy + d.h - y0) * z < 0 || (fy - d.ext - y0) * z > h) continue;
        this.add(3, fy + d.h, b, fx, fy);
      }
      if (close) for (const c of WB.Creatures.list) { if (c.dead) continue; const sx = (c.rx - x0) * z, sy = (c.ry - y0) * z; if (sx < -3 * z || sy < -3 * z || sx > w + 2 * z || sy > h + 2 * z) continue; this.add(4, c.ry + 1, c); }
      const L = this.pool.slice(0, this.n).sort((p, q) => p.y - q.y);
      for (const o of L) {
        if (o.k === 0) { // tree
          const v = o.c % 7, polar = o.b < size * 0.12 || o.b > size * 0.88, img = sp.objects.tree[polar || v === 6 ? 3 : v === 5 && ((o.c >> 3) & 1) ? 2 : v & 1];
          ctx.drawImage(img, 0, 0, 32, 40, (o.a - 1 - x0) * z, (o.b - 2.5 - y0) * z, 2 * z, 2.5 * z);
        } else if (o.k === 1) { ctx.drawImage(sp.objects.rock[o.c & 1], 0, 0, 16, 12, (o.a - 0.7 - x0) * z, (o.b - 1.05 - y0) * z, 1.4 * z, 1.05 * z); }
        else if (o.k === 2) { ctx.drawImage(sp.objects.bush[0], 0, 0, 16, 12, (o.a - 0.7 - x0) * z, (o.b - 1.05 - y0) * z, 1.4 * z, 1.05 * z); }
        else if (o.k === 3) this.building(ctx, o.a, o.b, o.c, x0, y0, z, time);
        else this.creature(ctx, o.a, x0, y0, z, time);
      }
      if (!close) { // zoomed out: flat building squares and creature dots
        for (const b of WB.Buildings.list.values()) {
          const d = BD[b.type], sx = (b.x - ((d.w - 1) >> 1) - x0) * z, sy = (b.y - ((d.h - 1) >> 1) - y0) * z;
          if (sx < -20 || sy < -20 || sx > w || sy > h) continue;
          const col = Kg.css(b.k), sw = Math.max(2, d.w * z), sh = Math.max(2, d.h * z);
          if (b.type === 'keep') { ctx.fillStyle = col; ctx.fillRect(sx - 1.5, sy - 1.5, sw + 3, sh + 3); }
          ctx.fillStyle = b.type === 'house' ? col : FLAT[b.type] || col; ctx.fillRect(sx, sy, sw, sh);
        }
        const dot = Math.max(2, z * 1.4);
        for (const c of WB.Creatures.list) {
          if (c.dead) continue; const sx = (c.rx - x0) * z, sy = (c.ry - y0) * z; if (sx < -4 || sy < -4 || sx > w || sy > h) continue;
          const d2 = c.role ? dot * 1.6 : dot, px = sx + z / 2 - d2 / 2, py = sy + z / 2 - d2 / 2;
          ctx.fillStyle = c.k ? Kg.css(c.k) : c.def.color; ctx.fillRect(px, py, d2, d2);
          if (c.role) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(px, py, d2, d2); }
        }
      }
    },

    building(ctx, b, fx, fy, x0, y0, z, time) {
      const d = BD[b.type], sp = WB.Sprites.building, dx = (fx - x0) * z, dy = (fy - d.ext - y0) * z, dw = d.w * z, dh = (d.h + d.ext) * z;
      const key = b.type === 'wall' && b.mat === 'wood' ? 'wallwood' : b.type === 'mill' && (Math.floor(time * 2) & 1) ? 'mill2' : b.type, img = sp[key];
      ctx.globalAlpha = b.done ? 1 : 0.45; ctx.drawImage(img, 0, 0, img.width, img.height, dx, dy, dw, dh); ctx.globalAlpha = 1;
      if (!b.done) { // scaffolding and a build-progress bar
        const gy = dy + d.ext * z, gh = d.h * z, bar = Math.max(3, z / 4);
        ctx.strokeStyle = '#b88448'; ctx.lineWidth = Math.max(1, z / 8); ctx.strokeRect(dx + 2, gy + 2, dw - 4, gh - 4);
        ctx.beginPath(); ctx.moveTo(dx + 2, gy + 2); ctx.lineTo(dx + dw - 2, gy + gh - 2); ctx.moveTo(dx + dw - 2, gy + 2); ctx.lineTo(dx + 2, gy + gh - 2); ctx.stroke();
        ctx.fillStyle = '#12182b'; ctx.fillRect(dx, dy + dh, dw, bar); ctx.fillStyle = '#3f86e0'; ctx.fillRect(dx, dy + dh, dw * Math.min(1, b.prog / Math.max(1, d.time)), bar);
      } else if (b.type !== 'wall') { // the kingdom's banner on a pole
        const col = WB.Kingdoms.css(b.k), px = dx + dw * 0.82, py = dy + Math.max(0, dh * 0.01);
        ctx.fillStyle = '#3a3a44'; ctx.fillRect(px, py, Math.max(1, z / 12), z * 1.1); ctx.fillStyle = col; ctx.fillRect(px + Math.max(1, z / 12), py, z * 0.55, z * 0.34);
      }
      if (b.hp < b.max) { const bar = Math.max(2, z / 8); ctx.fillStyle = '#c33'; ctx.fillRect(dx, dy - bar - 1, dw, bar); ctx.fillStyle = '#4c4'; ctx.fillRect(dx, dy - bar - 1, dw * Math.max(0, b.hp) / b.max, bar); }
    },

    creature(ctx, c, x0, y0, z, time) {
      const sprites = WB.Sprites.creature, S = WB.Config.SPRITE, sz = z * 2, cx = (c.rx + 0.5 - x0) * z, by = (c.ry + 1 - y0) * z;
      if (c.k) { // ring in the kingdom colour; soldiers get a white edge
        ctx.globalAlpha = 0.7; ctx.fillStyle = WB.Kingdoms.css(c.k); ctx.beginPath(); ctx.ellipse(cx, by - z * 0.1, z * 0.6, z * 0.22, 0, 0, 6.283); ctx.fill();
        if (c.role) { ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, z / 12); ctx.stroke(); }
        ctx.globalAlpha = 1;
      }
      const f = c.moving || c.working ? (Math.floor(time * (c.working ? 3 : 6) + c.id) & 1) : 0;
      ctx.drawImage(sprites[c.type][f][c.face < 0 ? 1 : 0], 0, 0, S, S, cx - sz / 2, by - sz * 0.92, sz, sz);
      if (c.k) { ctx.fillStyle = WB.Kingdoms.css(c.k); ctx.fillRect(cx - sz * 0.45, by - sz * 1.0, sz * 0.26, sz * 0.18); if (c.role) { ctx.fillStyle = '#fff'; ctx.fillRect(cx - sz * 0.45, by - sz * 1.0, sz * 0.26, Math.max(1, sz * 0.04)); } }
      if (c.hp < c.def.hp) { const bar = Math.max(1, z / 8); ctx.fillStyle = '#c33'; ctx.fillRect(cx - z * 0.6, by - sz * 1.08, z * 1.2, bar); ctx.fillStyle = '#4c4'; ctx.fillRect(cx - z * 0.6, by - sz * 1.08, z * 1.2 * Math.max(0, c.hp) / c.def.hp, bar); }
    }
  };
})();
