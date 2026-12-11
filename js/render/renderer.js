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
      this.img = this.ctx.createImageData(C.CHUNK, C.CHUNK);
      this.glowImg = this.ctx.createImageData(C.CHUNK, C.CHUNK);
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
    canvasAt(list, i) {
      if (!list[i]) { list[i] = document.createElement('canvas'); list[i].width = list[i].height = WB.Config.CHUNK; }
      return list[i];
    },

    renderChunk(cx, cy) {
      const Cn = WB.Config, C = Cn.CHUNK, W = WB.World, T = WB.T, COL = WB.TILE_COLORS, size = W.size, tiles = W.tiles;
      const idx = cy * W.chunks + cx;
      const cd = this.chunkData[idx] || (this.chunkData[idx] = { frames: [], glow: [], own: [], n: 1, hasGlow: false, hasOwn: false });
      let anim = false, glow = false;
      for (let ly = 0; ly < C; ly++) for (let lx = 0; lx < C; lx++) {
        const x = cx * C + lx, y = cy * C + ly;
        if (x >= size || y >= size) continue;
        const t = tiles[y * size + x];
        if (t <= T.WATER || t === T.LAVA || t === T.FIRE) anim = true;
        if (t === T.LAVA || t === T.FIRE) glow = true;
      }
      cd.n = anim ? Cn.ANIM_FRAMES : 1; cd.hasGlow = glow;
      const d = this.img.data, g = this.glowImg.data;
      for (let f = 0; f < cd.n; f++) {
        if (glow) g.fill(0);
        for (let ly = 0; ly < C; ly++) {
          for (let lx = 0; lx < C; lx++) {
            const x = cx * C + lx, y = cy * C + ly, o = (ly * C + lx) * 4;
            if (x >= size || y >= size) { d[o + 3] = 0; continue; }
            const t = tiles[y * size + x], c = COL[t], hs = ((x * 73856093) ^ (y * 19349663)) & 7;
            let r = c[0], gr = c[1], b = c[2], sh;
            if (t === T.WATER || t === T.DEEP) { // drifting ripples and sparkle
              sh = WAVE[(((x + y * 2) >> 1) + f * 2 + (hs >> 2)) & 7] * (t === T.DEEP ? 0.5 : 1) + (hs - 3);
              if (t === T.WATER && (hs * 7 + f * 3 + x + y) % 29 === 0) sh += 34;
              r += sh; gr += sh; b += sh;
            } else if (t === T.LAVA) { // pulsing glow
              sh = LAVAW[(x * 2 + y + f * 2 + (hs & 3)) & 7];
              r += sh; gr += sh * 0.8; b += sh * 0.15;
            } else if (t === T.FIRE) {
              sh = FIREW[(x * 7 + y * 3 + f * 3 + hs) & 7];
              r += sh; gr += sh; b += sh * 0.3;
            } else { sh = (hs - 3) * 3; r += sh; gr += sh; b += sh; }
            d[o] = r; d[o + 1] = gr; d[o + 2] = b; d[o + 3] = 255; // clamped array
            if (t === T.LAVA || t === T.FIRE) { g[o] = r; g[o + 1] = gr; g[o + 2] = b; g[o + 3] = 255; }
          }
        }
        this.canvasAt(cd.frames, f).getContext('2d').putImageData(this.img, 0, 0);
        if (glow) this.canvasAt(cd.glow, f).getContext('2d').putImageData(this.glowImg, 0, 0);
      }
      // kingdom territory: a tint with a bright outline, one layer per chunk
      const ow = W.owner, od = this.ownImg.data; let any = false;
      for (let ly = 0; ly < C; ly++) for (let lx = 0; lx < C; lx++) {
        const x = cx * C + lx, y = cy * C + ly, o = (ly * C + lx) * 4;
        const k = x < size && y < size ? ow[y * size + x] : 0;
        if (!k) { od[o + 3] = 0; continue; }
        any = true;
        const col = WB.KC.RGB[(k - 1) % WB.KC.RGB.length];
        const edge = x === 0 || ow[y * size + x - 1] !== k || x === size - 1 || ow[y * size + x + 1] !== k || y === 0 || ow[(y - 1) * size + x] !== k || y === size - 1 || ow[(y + 1) * size + x] !== k;
        od[o] = col[0]; od[o + 1] = col[1]; od[o + 2] = col[2]; od[o + 3] = edge ? 170 : 34;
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
          ctx.drawImage(cd.frames[fi], 0, 0, C, C, sx, sy, ex - sx, ey - sy);
          if (cd.hasGlow) glows.push(cd.glow[fi], sx, sy, ex - sx, ey - sy);
          if (cd.hasOwn) owns.push(cd.own[0], sx, sy, ex - sx, ey - sy);
        }
      }

      let detailGlow = null; // close-up sprites replace the flat tiles
      if (z >= Cn.DETAIL_ZOOM) detailGlow = WB.Detail.drawTiles(ctx, x0, y0, z, w, h, frame);
      for (let i = 0; i < owns.length; i += 5) ctx.drawImage(owns[i], 0, 0, C, C, owns[i + 1], owns[i + 2], owns[i + 3], owns[i + 4]);
      WB.Detail.drawBuildings(ctx, x0, y0, z, w, h);
      if (WB.Creatures.list.length) WB.Detail.drawCreatures(ctx, x0, y0, z, w, h, S.animTime);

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
        const gl = detailGlow || glows;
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
