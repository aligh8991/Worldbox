/* render/renderer.js - draws the world. Tiles are cached per chunk on small off-screen
   canvases (1 px per tile) and scaled up without smoothing for the pixel look. */
WB.Renderer = {
  canvas: null, ctx: null, mm: null, mmCtx: null, mmBase: null, mmBaseCtx: null,
  dpr: 1, w: 0, h: 0, chunkCanvases: [], img: null, lastMM: 0,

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
    this.chunkCanvases = new Array(WB.World.chunks * WB.World.chunks).fill(null);
    this.lastMM = 0;
  },

  renderChunk(cx, cy) {
    const C = WB.Config.CHUNK, W = WB.World, T = WB.T, COL = WB.TILE_COLORS, size = W.size;
    const idx = cy * W.chunks + cx, d = this.img.data;
    let cv = this.chunkCanvases[idx];
    if (!cv) { cv = this.chunkCanvases[idx] = document.createElement('canvas'); cv.width = cv.height = C; }
    for (let ly = 0; ly < C; ly++) {
      for (let lx = 0; lx < C; lx++) {
        const x = cx * C + lx, y = cy * C + ly, o = (ly * C + lx) * 4;
        if (x >= size || y >= size) { d[o + 3] = 0; continue; }
        const t = W.tiles[y * size + x], c = COL[t];
        const hs = ((x * 73856093) ^ (y * 19349663)) & 7; // stable per-tile shade
        let sh = (hs - 3) * 3;
        if (t === T.WATER || t === T.DEEP) sh = (hs - 3) * 2;
        else if (t === T.FIRE) sh = (Math.random() * 70 - 25) | 0;
        d[o] = c[0] + sh; d[o + 1] = c[1] + sh; d[o + 2] = c[2] + sh; d[o + 3] = 255; // clamped array
      }
    }
    cv.getContext('2d').putImageData(this.img, 0, 0);
  },

  draw() {
    const ctx = this.ctx, cam = WB.Camera, W = WB.World, C = WB.Config.CHUNK, S = WB.State, Fx = WB.Fx;
    const z = cam.zoom, w = this.w, h = this.h, dpr = this.dpr;
    const ox = Fx.shake ? (Math.random() - 0.5) * Fx.shake * 10 : 0, oy = Fx.shake ? (Math.random() - 0.5) * Fx.shake * 10 : 0;
    ctx.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0b1b3a';
    ctx.fillRect(-20, -20, w + 40, h + 40);

    const x0 = cam.x - w / 2 / z, y0 = cam.y - h / 2 / z;
    const cx0 = Math.max(0, Math.floor(x0 / C)), cx1 = Math.min(W.chunks - 1, Math.floor((x0 + w / z) / C));
    const cy0 = Math.max(0, Math.floor(y0 / C)), cy1 = Math.min(W.chunks - 1, Math.floor((y0 + h / z) / C));
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const idx = cy * W.chunks + cx;
        if (W.dirty[idx] || !this.chunkCanvases[idx]) { this.renderChunk(cx, cy); W.dirty[idx] = 0; }
        const sx = Math.round((cx * C - x0) * z), sy = Math.round((cy * C - y0) * z);
        const ex = Math.round(((cx + 1) * C - x0) * z), ey = Math.round(((cy + 1) * C - y0) * z);
        ctx.drawImage(this.chunkCanvases[idx], 0, 0, C, C, sx, sy, ex - sx, ey - sy);
      }
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (S.dayNight) { // night tint
      const s = Math.sin(S.time / WB.Config.DAY_LENGTH_S * Math.PI * 2);
      if (s < 0) { ctx.fillStyle = 'rgba(6,12,50,' + (-s * WB.Config.NIGHT_MAX_ALPHA).toFixed(3) + ')'; ctx.fillRect(0, 0, w, h); }
    }
    for (const r of Fx.rings) { // expanding rings
      const p = r.age / 0.6, sx = (r.x + 0.5 - x0) * z, sy = (r.y + 0.5 - y0) * z;
      ctx.globalAlpha = 1 - p; ctx.strokeStyle = r.color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sx, sy, r.r * z * (0.3 + p * 0.9), 0, 6.283); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (Fx.flash > 0) { ctx.fillStyle = 'rgba(255,255,230,' + Fx.flash.toFixed(3) + ')'; ctx.fillRect(0, 0, w, h); }

    const tool = WB.Powers.byId[S.tool];
    if (S.cursor.show && tool && tool.type !== 'pan') { // brush outline
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(S.cursor.x, S.cursor.y, Math.max(3, (S.brush + 0.5) * z), 0, 6.283); ctx.stroke();
    }
    this.drawMinimap(x0, y0);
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
