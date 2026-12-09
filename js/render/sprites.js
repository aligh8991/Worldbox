/* render/sprites.js - procedural 16x16 pixel art, built once at load (no image files).
   WB.Sprites.tile[type][variant][frame] and WB.Sprites.creature[type][frame][flipped]. */
(function () {
  const S = WB.Config.SPRITE, T = WB.T, COL = WB.TILE_COLORS, cl = v => v < 0 ? 0 : v > 255 ? 255 : v | 0;
  const rgb = (c, d) => 'rgb(' + cl(c[0] + d) + ',' + cl(c[1] + d) + ',' + cl(c[2] + d) + ')';
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const px = (g, col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w || 1, h || 1); };
  const speckle = (g, base, r, amp) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) px(g, rgb(base, (r() - 0.5) * amp), x, y); };
  const ri = (r, n) => (r() * n) | 0;

  /* ---------- terrain ---------- */
  const DRAW = {};
  DRAW[T.GRASS] = (g, r) => {
    speckle(g, COL[T.GRASS], r, 14);
    for (let i = 0; i < 4; i++) { const x = 2 + ri(r, 12), y = 3 + ri(r, 10); px(g, 'rgb(62,132,52)', x, y, 1, 2); px(g, 'rgb(140,205,95)', x - 1, y + 1); px(g, 'rgb(140,205,95)', x + 1, y + 1); }
    const fl = r(), fx = 2 + ri(r, 12), fy = 2 + ri(r, 12);
    if (fl < 0.3) px(g, fl < 0.15 ? '#ffe36b' : '#fff', fx, fy);
  };
  const tree = (g, cx, cy) => {
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      if (dx * dx + dy * dy > 9) continue;
      const s = dx + dy; px(g, s < -1 ? 'rgb(96,176,84)' : s > 2 ? 'rgb(28,82,44)' : 'rgb(46,120,58)', cx + dx, cy + dy);
    }
    px(g, 'rgb(90,60,35)', cx, cy + 4, 1, 2);
  };
  DRAW[T.FOREST] = (g, r) => { speckle(g, COL[T.FOREST], r, 10); tree(g, 4 + ri(r, 2), 6 + ri(r, 2)); tree(g, 11 + ri(r, 2), 8 + ri(r, 3)); };
  DRAW[T.HILL] = (g, r) => {
    speckle(g, COL[T.HILL], r, 12);
    const cx = 7 + ri(r, 3), cy = 9;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = (x - cx) / 6, dy = (y - cy) / 4;
      if (dx * dx + dy * dy > 1) continue;
      px(g, rgb(COL[T.HILL], (-dx * 0.6 - dy * 0.9) * 36 + 6), x, y);
    }
  };
  DRAW[T.MOUNTAIN] = (g, r) => {
    speckle(g, COL[T.MOUNTAIN], r, 12);
    const ax = 7 + ri(r, 3), top = 1 + ri(r, 2);
    for (let y = top; y < 14; y++) {
      const half = (y - top) * 0.62 + 0.5;
      for (let x = Math.ceil(ax - half); x <= Math.floor(ax + half); x++) {
        const left = x < ax, snow = y < top + 4;
        px(g, snow ? (left ? 'rgb(246,248,252)' : 'rgb(196,204,222)') : (left ? 'rgb(168,168,176)' : 'rgb(84,84,96)'), x, y);
      }
    }
  };
  DRAW[T.SNOW] = (g, r) => {
    speckle(g, COL[T.SNOW], r, 8);
    for (let i = 0; i < 5; i++) px(g, 'rgb(196,214,236)', ri(r, 16), ri(r, 16), 2, 1);
    for (let i = 0; i < 3; i++) px(g, '#fff', ri(r, 16), ri(r, 16));
  };
  DRAW[T.SAND] = (g, r) => {
    speckle(g, COL[T.SAND], r, 12);
    for (let i = 0; i < 6; i++) px(g, 'rgb(196,174,100)', ri(r, 16), ri(r, 16));
    const y = 4 + ri(r, 8); for (let x = 2; x < 9; x++) px(g, 'rgb(238,222,156)', x, y);
  };
  DRAW[T.DESERT] = (g, r) => {
    speckle(g, COL[T.DESERT], r, 10);
    const ph = r() * 6;
    for (let row = 0; row < 2; row++) for (let x = 0; x < S; x++) { const y = 4 + row * 6 + Math.round(2 * Math.sin(x * 0.5 + ph)); px(g, 'rgb(204,158,74)', x, y); px(g, 'rgb(246,212,134)', x, y - 1); }
  };
  const waves = (g, r, f, base, light, spark, dim) => {
    speckle(g, base, r, 8);
    for (let row = 0; row < 3; row++) {
      const off = ri(r, 16), y = 2 + row * 5;
      for (let k = 0; k < 4; k++) { px(g, light, (off + f * 4 + k) % S, y); px(g, dim, (off + f * 4 + k + 1) % S, y + 1); }
    }
    const sk = ri(r, 4), sx = ri(r, 16), sy = ri(r, 16);
    if (sk === f) px(g, spark, sx, sy);
  };
  DRAW[T.WATER] = (g, r, f) => waves(g, r, f, COL[T.WATER], 'rgb(150,200,245)', '#fff', 'rgb(70,128,214)');
  DRAW[T.DEEP] = (g, r, f) => waves(g, r, f, COL[T.DEEP], 'rgb(52,104,180)', 'rgb(150,190,240)', 'rgb(36,80,160)');
  DRAW[T.LAVA] = (g, r, f) => {
    speckle(g, [150, 40, 14], r, 16);
    for (let i = 0; i < 4; i++) {
      const x = ri(r, 12), y = ri(r, 12), ph = (f + i) & 3;
      px(g, 'rgb(236,96,22)', x, y, 3 + (ph === 1 ? 1 : 0), 2 + (ph === 2 ? 1 : 0));
      if (ph === 0) px(g, 'rgb(255,214,80)', x + 1, y);
    }
    for (let i = 0; i < 3; i++) px(g, 'rgb(70,16,8)', ri(r, 14), ri(r, 14), 2, 1);
  };
  DRAW[T.BURNT] = (g, r) => {
    speckle(g, COL[T.BURNT], r, 12);
    for (let i = 0; i < 6; i++) px(g, 'rgb(112,102,96)', ri(r, 16), ri(r, 16));
    px(g, 'rgb(230,90,20)', ri(r, 16), ri(r, 16));
  };
  const flame = (g, cx, h) => {
    for (let y = 0; y < h; y++) {
      const hw = Math.max(0, Math.round((1 - y / h) * 2.4)), yy = 14 - y;
      px(g, 'rgb(255,110,20)', cx - hw, yy, hw * 2 + 1, 1);
      if (y > 1 && y < h - 1) px(g, 'rgb(255,210,60)', cx - Math.max(0, hw - 1), yy, Math.max(1, hw * 2 - 1), 1);
      if (y < 3) px(g, 'rgb(255,245,170)', cx, yy, 1, 1);
    }
  };
  DRAW[T.FIRE] = (g, r, f) => {
    speckle(g, [74, 36, 16], r, 10);
    flame(g, 4 + ri(r, 2), 7 + (f % 2) * 2 + ri(r, 2));
    flame(g, 11 + ri(r, 2), 6 + ((f + 1) % 2) * 2);
    flame(g, 8, 8 + ((f >> 1) & 1) * 2);
  };

  const ANIMATED = [T.WATER, T.DEEP, T.LAVA, T.FIRE], tile = [];
  for (const k in DRAW) {
    const t = +k; tile[t] = [];
    for (let v = 0; v < 4; v++) {
      tile[t][v] = [];
      const nf = ANIMATED.indexOf(t) >= 0 ? WB.Config.ANIM_FRAMES : 1;
      for (let f = 0; f < nf; f++) { const c = mk(); DRAW[t](c.getContext('2d'), WB.Util.rng(t * 977 + v * 131 + 7), f); tile[t][v][f] = c; }
    }
  }

  /* ---------- creatures (drawn facing right, 2 walk frames) ---------- */
  const CD = {};
  CD.sheep = (g, f) => { px(g, '#e8e8ec', 3, 6, 9, 6); px(g, '#fff', 4, 5, 7, 2); px(g, '#d0d0d8', 3, 11, 9, 1); px(g, '#3a3a40', 12, 7, 3, 3); px(g, '#fff', 13, 8);
    [4, 7, 9, 11].forEach((x, i) => px(g, '#3a3a40', x + (i % 2 ? -f : f), 12, 1, 2)); };
  CD.cow = (g, f) => { px(g, '#f4f0e8', 2, 5, 10, 6); px(g, '#222', 4, 6, 2, 2); px(g, '#222', 8, 8, 3, 2); px(g, '#f4f0e8', 11, 4, 4, 5); px(g, '#e8a0a0', 13, 7, 2, 2);
    px(g, '#222', 12, 4); px(g, '#d8d0c0', 11, 3); px(g, '#d8d0c0', 14, 3); px(g, '#222', 1, 5, 1, 3);
    [3, 6, 9].forEach((x, i) => px(g, '#4a3a30', x + (i % 2 ? -f : f), 11, 1, 3)); };
  CD.wolf = (g, f) => { px(g, '#6e7380', 3, 7, 9, 4); px(g, '#8a909c', 3, 7, 9, 1); px(g, '#a8aeb8', 4, 10, 7, 1); px(g, '#6e7380', 11, 6, 4, 4);
    px(g, '#8a909c', 12, 5); px(g, '#8a909c', 14, 5); px(g, '#d8d8dc', 15, 8); px(g, '#ffcc33', 13, 7); px(g, '#555a66', 0, 6, 3, 2);
    [4, 6, 9, 11].forEach((x, i) => px(g, '#4a4e5a', x + (i % 2 ? -f : f), 11, 1, 3)); };
  CD.fish = (g, f) => { px(g, '#f08a2a', 4, 6, 7, 4); px(g, '#ffb35c', 5, 6, 5, 1); px(g, '#f08a2a', 3, 7, 1, 2); px(g, '#e06a10', 1, 5 + f, 2, 2); px(g, '#e06a10', 1, 9 - f, 2, 2); px(g, '#e06a10', 2, 7, 1, 2); px(g, '#fff', 9, 7); px(g, '#111', 10, 7); };
  const person = (g, f, o) => {
    px(g, o.legs, 6 + f, 11, 2, 3); px(g, o.legs, 9 - f, 11, 2, 3); px(g, o.tunic, 5, 6, 6, 5);
    px(g, o.skin, 4, 7, 1, 3); px(g, o.skin, 11, 7, 1, 3); px(g, o.skin, 6, 2, 4, 4); px(g, o.hair, 6, 2, 4, 2); px(g, '#111', 9, 4);
    if (o.extra) o.extra(g);
  };
  CD.human = (g, f) => person(g, f, { skin: '#e8b890', hair: '#5a3a1a', tunic: '#3a62c8', legs: '#4a3a2a' });
  CD.elf = (g, f) => person(g, f, { skin: '#f0d0b0', hair: '#e8e0a0', tunic: '#3c9a50', legs: '#3a4a2a', extra: g => { px(g, '#f0d0b0', 5, 3); px(g, '#f0d0b0', 10, 3); } });
  CD.orc = (g, f) => person(g, f, { skin: '#5a9a3c', hair: '#222', tunic: '#7a4a2a', legs: '#3a2a1a', extra: g => { px(g, '#7a4a2a', 4, 6, 8, 5); px(g, '#fff', 8, 6); px(g, '#fff', 10, 6); px(g, '#e22', 9, 4); } });
  CD.dwarf = (g, f) => person(g, f, { skin: '#e0a888', hair: '#c8641e', tunic: '#8a5030', legs: '#4a3020', extra: g => { px(g, '#c8641e', 6, 5, 4, 3); px(g, '#9aa0aa', 6, 1, 4, 2); } });

  const creature = {};
  for (const k in CD) {
    creature[k] = [0, 1].map(f => {
      const c = mk(); CD[k](c.getContext('2d'), f);
      const fl = mk(), g = fl.getContext('2d'); g.translate(S, 0); g.scale(-1, 1); g.drawImage(c, 0, 0);
      return [c, fl];
    });
  }
  WB.Sprites = { tile, creature };
})();
