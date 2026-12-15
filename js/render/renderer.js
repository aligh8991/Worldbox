/* render/renderer.js - draws the world. Tiles are cached per chunk on small off-screen
   canvases (1 px per tile) and scaled up without smoothing for the pixel look.
   Chunks with water, lava or fire keep 4 animation frames; lava and fire also get a glow
   layer that is drawn over the night tint. */
(function () {
  const WAVE = [-6, -3, 0, 4, 8, 4, 0, -3];
  const LAVAW = [-34, -14, 10, 30, 42, 30, 10, -14];
  const FIREW = [-25, 0, 25, 45, 20, -10, 35, 5];

  WB.Renderer = {
    canvas: null, ctx: null, mm: null, mmCtx: null, mmBase: null, mmBaseCtx: null,
    dpr: 1, w: 0, h: 0, chunkData: [], img: null, glowImg: null, lastMM: 0,

    init() {
      const C = WB.Config;
      this.canvas = document.getElementById('game');
      this.ctx = this.canvas.getContext('2d');
      this.mm = document.getElementById('minimap');
      this.mmCtx = this.mm.getContext('2d');
      this.mmBase = document.createElement('canvas');
      this.mmBase.width = this.mmBase.height = C.MINIMAP_SIZE;
      this.mmBaseCtx = this.mmBase.getContext('2d');
      this.img = this.ctx.createImageData(C.CHUNK * 2, C.CHUNK * 2);       // terrain is drawn at 2x2 pixels per tile
      this.glowImg = this.ctx.createImageData(C.CHUNK * 2, C.CHUNK * 2);
      this.ownImg = this.ctx.createImageData(C.CHUNK, C.CHUNK);
      window.addEventListener('resize', () => this.resize());
      this.resize();
    },
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, WB.Config.MAX_DPR);
      this.w = window.innerWidth; this.h = window.innerHeight;
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      WB.Camera.resize(this.w, this.h);
    },
    newWorld() {
      this.chunkData = new Array(WB.World.chunks * WB.World.chunks).fill(null);
      this.lastMM = 0;
    },
    canvasAt(list, i, size) {
      if (!list[i]) { list[i] = document.createElement('canvas'); list[i].width = list[i].height = size || WB.Config.CHUNK; }
      return list[i];
    },

    /* Terrain at 2x2 pixels per tile: tile borders are ragged and blended, slopes are lit from the
       north-west, grass has soft patches, coasts get foam, water/lava/fire animate in 4 frames. */
    renderChunk(cx, cy) {
      const Cn = WB.Config, C = Cn.CHUNK, P = C * 2, W = WB.World, T = WB.T, COL = WB.TILE_COLORS, size = W.size, tiles = W.tiles;
      const idx = cy * W.chunks + cx;
      const cd = this.chunkData[idx] || (this.chunkData[idx] = { frames: [], glow: [], own: [], n: 1, hasGlow: false, hasOwn: false });
      const base = this.img.data, g = this.glowImg.data, anim = [];
      let glow = false;
      const at = (x, y, fb) => (x < 0 || y < 0 || x >= size || y >= size) ? fb : tiles[y * size + x];
      const hash = (a, b) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) & 255; };
      const put = (o, r, gr, b) => { base[o] = r; base[o + 1] = gr; base[o + 2] = b; base[o + 3] = 255; };
      const water = (o, tt, f, hs, wx, wy, foam) => {
        const c = COL[tt];
        let sh = WAVE[(((wx + wy * 2) >> 2) + f * 2 + (hs >> 6)) & 7] * (tt === T.DEEP ? 0.5 : 1) + ((hs & 7) - 3);
        if (tt === T.WATER) { if (foam && ((hs + f * 3) & 3) < 2) sh += 42; else if ((hs * 7 + f * 3 + wx + wy) % 53 === 0) sh += 30; }
        put(o, c[0] + sh, c[1] + sh, c[2] + sh);
      };
      const lava = (o, f, hs, wx, wy) => { const sh = LAVAW[((wx >> 1) * 2 + (wy >> 1) + f * 2 + (hs & 3)) & 7]; put(o, 150 + sh, 44 + sh * 0.8, 14 + sh * 0.15); };
      const fire = (o, f, hs, wx, wy) => { const sh = FIREW[(wx * 7 + wy * 3 + f * 3 + hs) & 7]; put(o, 255, 130 + sh, 30 + sh * 0.3); };
      const H = [0, 1, 2.2, 3, 3.3, 4.5, 6.5, 7.5, 2.8, 3, 2.9, 3];
      const isLand = t => t >= T.SAND && t !== T.DEEP;

      for (let ly = 0; ly < C; ly++) for (let lx = 0; lx < C; lx++) {
        const x = cx * C + lx, y = cy * C + ly;
        if (x >= size || y >= size) { for (let s = 0; s < 4; s++) base[(((ly * 2 + (s >> 1)) * P) + lx * 2 + (s & 1)) * 4 + 3] = 0; continue; }
        const t = tiles[y * size + x];
        const tW = at(x - 1, y, t), tE = at(x + 1, y, t), tN = at(x, y - 1, t), tS = at(x, y + 1, t);
        const tNW = at(x - 1, y - 1, t), tNE = at(x + 1, y - 1, t), tSW = at(x - 1, y + 1, t), tSE = at(x + 1, y + 1, t);
        const lit = (H[tN] + H[tW]) - (H[tS] + H[tE]);
        const coast = t === T.WATER && (isLand(tN) || isLand(tS) || isLand(tE) || isLand(tW));
        const wet = t === T.SAND && (tN <= 1 || tS <= 1 || tE <= 1 || tW <= 1);
        for (let s = 0; s < 4; s++) {
          const sx = s & 1, sy = s >> 1, wx = x * 2 + sx, wy = y * 2 + sy, hs = hash(wx, wy);
          const o = (((ly * 2 + sy) * P) + lx * 2 + sx) * 4;
          const nx = sx ? tE : tW, ny = sy ? tS : tN, nd = sx ? (sy ? tSE : tNE) : (sy ? tSW : tNW);
          let tt = t; // ragged borders: sub-pixels beside a different tile sometimes take its type
          if (nx !== t && (hs & 7) < 3) tt = nx; else if (ny !== t && ((hs >> 3) & 7) < 3) tt = ny; else if (nd !== t && ((hs >> 6) & 3) === 0) tt = nd;
          const c0 = COL[tt];
          if (tt === T.WATER || tt === T.DEEP) { water(o, tt, 0, hs, wx, wy, coast); anim.push(o, tt, hs, wx, wy, coast ? 1 : 0); continue; }
          if (tt === T.LAVA) { lava(o, 0, hs, wx, wy); anim.push(o, tt, hs, wx, wy, 0); glow = true; continue; }
          if (tt === T.FIRE) { fire(o, 0, hs, wx, wy); anim.push(o, tt, hs, wx, wy, 0); glow = true; continue; }
          const n = (hs & 7) - 3; let sh = n;
          switch (tt) {
            case T.GRASS: sh = ((((x >> 2) * 7 + (y >> 2) * 13) & 7) - 3) * 2 + n + (hs % 29 === 0 ? 14 : 0); break;
            case T.FOREST: sh = -14 + n * 2 + ((hs & 15) < 3 ? 18 : 0); break;
            case T.HILL: sh = lit * 7 + n * 2 + (((wx + wy) >> 2) & 1) * 4; break;
            case T.MOUNTAIN: sh = lit * 10 + n * 3 + ((((wx * 3 + wy * 5) >> 3) & 3) - 1) * 6 + (hs % 41 === 0 ? 24 : 0); break;
            case T.SNOW: sh = lit * 4 + n + (hs % 37 === 0 ? 12 : 0); break;
            case T.SAND: sh = n * 2 - (wet ? 14 : 0) + ((wx + wy * 3) % 9 === 0 ? -8 : 0); break;
            case T.DESERT: sh = ((((wx + wy * 2) >> 2) & 3) * 4) - 6 + n; break;
            case T.BURNT: sh = n * 2; break;
          }
          put(o, c0[0] + sh, c0[1] + sh, c0[2] + sh * (tt === T.FOREST ? 0.6 : 1));
          if (tt === T.BURNT && hs % 61 === 0) put(o, 230, 90, 20);
        }
      }
      cd.n = anim.length ? Cn.ANIM_FRAMES : 1; cd.hasGlow = glow;
      for (let f = 0; f < cd.n; f++) {
        if (glow) g.fill(0);
        for (let i = 0; i < anim.length; i += 6) {
          const o = anim[i], tt = anim[i + 1], hs = anim[i + 2], wx = anim[i + 3], wy = anim[i + 4];
          if (tt === T.LAVA) lava(o, f, hs, wx, wy); else if (tt === T.FIRE) fire(o, f, hs, wx, wy); else water(o, tt, f, hs, wx, wy, anim[i + 5]);
          if (tt === T.LAVA || tt === T.FIRE) { g[o] = base[o]; g[o + 1] = base[o + 1]; g[o + 2] = base[o + 2]; g[o + 3] = 255; }
        }
        this.canvasAt(cd.frames, f, P).getContext('2d').putImageData(this.img, 0, 0);
        if (glow) this.canvasAt(cd.glow, f, P).getContext('2d').putImageData(this.glowImg, 0, 0);
      }
      // kingdom territory: a tint with a bright outline, one layer per chunk (1 pixel per tile)
      const ow = W.owner, od = this.ownImg.data; let any = false;
      for (let ly = 0; ly < C; ly++) for (let lx = 0; lx < C; lx++) {
        const x = cx * C + lx, y = cy * C + ly, o = (ly * C + lx) * 4;
        const k = x < size && y < size ? ow[y * size + x] : 0;
        if (!k) { od[o + 3] = 0; continue; }
        any = true;
        const col = WB.KC.RGB[(k - 1) % WB.KC.RGB.length];
        const edge = x === 0 || ow[y * size + x - 1] !== k || x === size - 1 || ow[y * size + x + 1] !== k || y === 0 || ow[(y - 1) * size + x] !== k || y === size - 1 || ow[(y + 1) * size + x] !== k;
        od[o] = col[0]; od[o + 1] = col[1]; od[o + 2] = col[2]; od[o + 3] = edge ? 130 : 30;
      }
      cd.hasOwn = any;
      if (any) this.canvasAt(cd.own, 0).getContext('2d').putImageData(this.ownImg, 0, 0);
    },

    draw() {
      const ctx = this.ctx, cam = WB.Camera, W = WB.World, Cn = WB.Config, C = Cn.CHUNK, S = WB.State, Fx = WB.Fx;
      const z = cam.zoom, w = this.w, h = this.h, dpr = this.dpr;
      const ox = Fx.shake ? (Math.random() - 0.5) * Fx.shake * 10 : 0, oy = Fx.shake ? (Math.random() - 0.5) * Fx.shake * 10 : 0;
      ctx.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#0b1b3a';
      ctx.fillRect(-20, -20, w + 40, h + 40);

      const x0 = cam.x - w / 2 / z, y0 = cam.y - h / 2 / z;
      const cx0 = Math.max(0, Math.floor(x0 / C)), cx1 = Math.min(W.chunks - 1, Math.floor((x0 + w / z) / C));
      const cy0 = Math.max(0, Math.floor(y0 / C)), cy1 = Math.min(W.chunks - 1, Math.floor((y0 + h / z) / C));
      const frame = Math.floor(S.animTime * Cn.ANIM_FPS) % Cn.ANIM_FRAMES, glows = [], owns = [];
      for (let cy = cy0; cy <= cy1; cy++) {
        for (let cx = cx0; cx <= cx1; cx++) {
          const idx = cy * W.chunks + cx;
          if (W.dirty[idx] || !this.chunkData[idx]) { this.renderChunk(cx, cy); W.dirty[idx] = 0; }
          const cd = this.chunkData[idx], fi = frame % cd.n;
          const sx = Math.round((cx * C - x0) * z), sy = Math.round((cy * C - y0) * z);
          const ex = Math.round(((cx + 1) * C - x0) * z), ey = Math.round(((cy + 1) * C - y0) * z);
          ctx.drawImage(cd.frames[fi], 0, 0, C * 2, C * 2, sx, sy, ex - sx, ey - sy);
          if (cd.hasGlow) glows.push(cd.glow[fi], sx, sy, ex - sx, ey - sy);
          if (cd.hasOwn) owns.push(cd.own[0], sx, sy, ex - sx, ey - sy);
        }
      }

      for (let i = 0; i < owns.length; i += 5) ctx.drawImage(owns[i], 0, 0, C, C, owns[i + 1], owns[i + 2], owns[i + 3], owns[i + 4]);
      WB.Objects.draw(ctx, x0, y0, z, w, h, S.animTime); // trees, buildings and creatures, sorted back to front

      for (const p of Fx.parts) { // sparks and smoke
        ctx.globalAlpha = Math.max(0, 1 - p.t / p.life); ctx.fillStyle = p.c;
        const s = Math.max(2, z * (p.big ? 0.35 : 0.16)); ctx.fillRect((p.x - x0) * z, (p.y - y0) * z, s, s);
      }
      if (z >= 4) for (const fl of Fx.floats) { // pop-ups above busy workplaces
        ctx.globalAlpha = Math.max(0, 1.3 - fl.t); const s = Math.max(3, z * 0.2), px = (fl.x - x0) * z, py = (fl.y - y0) * z;
        ctx.fillStyle = '#12182b'; ctx.fillRect(px - 1, py - 1, s + 2, s + 2); ctx.fillStyle = fl.c; ctx.fillRect(px, py, s, s);
      }
      ctx.globalAlpha = 1;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      let night = 0;
      if (S.dayNight) { const s = Math.sin(S.time / Cn.DAY_LENGTH_S * Math.PI * 2); if (s < 0) night = -s * Cn.NIGHT_MAX_ALPHA; }
      if (night > 0) {
        ctx.fillStyle = 'rgba(6,12,50,' + night.toFixed(3) + ')'; ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = Math.min(1, night * 2.4); // lava and fire glow through the dark
        const gl = glows;
        for (let i = 0; i < gl.length; i += 5) ctx.drawImage(gl[i], 0, 0, gl[i].width, gl[i].height, gl[i + 1], gl[i + 2], gl[i + 3], gl[i + 4]);
        ctx.globalAlpha = 1;
      }
      for (const r of Fx.rings) {
        const p = r.age / 0.6, sx = (r.x + 0.5 - x0) * z, sy = (r.y + 0.5 - y0) * z;
        ctx.globalAlpha = 1 - p; ctx.strokeStyle = r.color; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(sx, sy, r.r * z * (0.3 + p * 0.9), 0, 6.283); ctx.stroke();
      }
      ctx.globalAlpha = 1;

      this.drawLabels(x0, y0, z);
      if (Fx.rain) this.drawRain(Fx.rain, x0, y0, z);
      if (Fx.flash > 0) { ctx.fillStyle = 'rgba(255,255,230,' + Fx.flash.toFixed(3) + ')'; ctx.fillRect(0, 0, w, h); }
      if (S.cursor.show && S.tool) { // brush outline
        ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(S.cursor.x, S.cursor.y, Math.max(3, (S.brush + 0.5) * z), 0, 6.283); ctx.stroke();
      }
      this.drawMinimap(x0, y0);
    },

    drawLabels(x0, y0, z) { // kingdom name, popularity bar, war sword and alert above every keep
      const ctx = this.ctx, w = this.w, h = this.h, size = z >= 8 ? 13 : 11;
      ctx.font = 'bold ' + size + 'px ui-monospace, Menlo, Consolas, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineJoin = 'round';
      for (const K of WB.Kingdoms.map.values()) {
        const sx = (K.keep.x + 0.5 - x0) * z, sy = (K.keep.y - y0) * z - Math.max(8, z * 2.2);
        if (sx < -120 || sx > w + 120 || sy < -20 || sy > h + 60) continue;
        const tw = (ctx.measureText(K.name) || {}).width || K.name.length * size * 0.6;
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,12,28,.92)'; ctx.strokeText(K.name, sx, sy);
        ctx.fillStyle = '#fff'; ctx.fillText(K.name, sx, sy);
        ctx.fillStyle = '#12182b'; ctx.fillRect(sx - tw / 2 - 1, sy + 2, tw + 2, 8);
        ctx.fillStyle = WB.Kingdoms.css(K.id); ctx.fillRect(sx - tw / 2, sy + 3, tw, 3);
        const p = K.popularity / 100; ctx.fillStyle = p > 0.6 ? '#5cc24a' : p > 0.3 ? '#ffd43b' : '#e5432b'; ctx.fillRect(sx - tw / 2, sy + 7, tw * p, 2);
        if (K.wars.size) { const img = WB.Icons.img('war'); if (img.complete) ctx.drawImage(img, sx - tw / 2 - 17, sy - size, 15, 15); }
        if (K.alert) { ctx.font = 'bold 10px ui-monospace, Menlo, Consolas, monospace'; ctx.textBaseline = 'top'; ctx.lineWidth = 3; ctx.strokeText(K.alert, sx, sy + 12); ctx.fillStyle = K.alert === 'War' || K.alert === 'Famine' || K.alert === 'Unrest' ? '#ff6a4a' : '#ffd43b'; ctx.fillText(K.alert, sx, sy + 12); ctx.textBaseline = 'bottom'; ctx.font = 'bold ' + size + 'px ui-monospace, Menlo, Consolas, monospace'; }
      }
      ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
    },

    drawRain(R, x0, y0, z) { // falling streaks and ripples inside the brush circle
      const ctx = this.ctx, sx = (R.x + 0.5 - x0) * z, sy = (R.y + 0.5 - y0) * z, rad = Math.max(8, (R.r + 0.5) * z);
      const n = Math.min(80, 14 + R.r * 6), pt = () => { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * rad; return [sx + Math.cos(a) * d, sy + Math.sin(a) * d]; };
      ctx.save();
      ctx.beginPath(); ctx.arc(sx, sy, rad, 0, 6.283); ctx.clip();
      ctx.fillStyle = 'rgba(20,40,90,0.22)'; ctx.fillRect(sx - rad, sy - rad, rad * 2, rad * 2);
      ctx.strokeStyle = 'rgba(190,215,255,0.9)'; ctx.lineWidth = 1.5; ctx.beginPath();
      for (let i = 0; i < n; i++) { const [px, py] = pt(); ctx.moveTo(px, py); ctx.lineTo(px - 2, py + 7 + Math.random() * 5); }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(220,235,255,0.6)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 0; i < n / 3; i++) { const [px, py] = pt(); ctx.moveTo(px + 4, py); ctx.ellipse(px, py, 2 + Math.random() * 3, 1 + Math.random() * 1.5, 0, 0, 6.283); }
      ctx.stroke();
      ctx.restore();
    },

    freshMinimap() { // rebuild the minimap image now (used for save thumbnails)
      const cam = WB.Camera;
      this.lastMM = 0; WB.World.minimapDirty = true;
      this.drawMinimap(cam.x - this.w / 2 / cam.zoom, cam.y - this.h / 2 / cam.zoom);
    },

    drawMinimap(x0, y0) {
      const W = WB.World, M = WB.Config.MINIMAP_SIZE, now = performance.now();
      if ((W.minimapDirty && now - this.lastMM > 400) || !this.lastMM) {
        const id = this.mmBaseCtx.createImageData(M, M), d = id.data, step = W.size / M;
        for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
          const c = WB.TILE_COLORS[W.tiles[((j * step) | 0) * W.size + ((i * step) | 0)]], o = (j * M + i) * 4;
          d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
        }
        this.mmBaseCtx.putImageData(id, 0, 0);
        W.minimapDirty = false; this.lastMM = now;
      }
      const s = M / W.size, z = WB.Camera.zoom;
      this.mmCtx.drawImage(this.mmBase, 0, 0);
      this.mmCtx.strokeStyle = '#fff'; this.mmCtx.lineWidth = 2;
      this.mmCtx.strokeRect(x0 * s, y0 * s, (this.w / z) * s, (this.h / z) * s);
    }
  };
})();
