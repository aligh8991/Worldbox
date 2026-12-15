/* render/buildsprites.js - procedural pixel art for buildings, trees, rocks and siege engines.
   Buildings are drawn at 16 art pixels per tile: WB.Sprites.building[type] is (w*16) x ((h+ext)*16),
   anchored at the bottom of its footprint. The kingdom banner is added when drawn. */
(function () {
  const U = 16, S = WB.Config.SPRITE, BD = WB.BUILD, rnd = WB.Util.rng(9917);
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const px = (g, c, x, y, w, h) => R(g, c, x, y, w || 1, h || 1);
  const adj = (hex, d) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, v + d)); return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')'; };
  const disc = (g, c, cx, cy, r) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) R(g, c, cx + x, cy + y, 1, 1); };

  /* ---- building blocks ---- */
  const stone = (g, x, y, w, h, base, lite, dark) => {
    R(g, base, x, y, w, h); R(g, lite, x, y, w, 2); R(g, dark, x + w - 3, y, 3, h); R(g, dark, x, y + h - 2, w, 2);
    for (let r = 7; r < h - 2; r += 7) { R(g, dark, x, y + r, w - 3, 1); for (let c = ((r / 7) & 1) * 6; c < w - 3; c += 12) R(g, dark, x + c, y + r - 7, 1, 7); }
  };
  const crenel = (g, x, y, w, base) => { for (let i = 0; i + 5 <= w; i += 8) { R(g, base || '#a8aebc', x + i, y, 5, 6); R(g, '#d6dae4', x + i, y, 5, 1); R(g, '#6e7482', x + i + 4, y, 1, 6); } };
  const roof = (g, x, y, w, h, base) => {
    const lite = adj(base, 28), dark = adj(base, -34);
    for (let i = 0; i < h; i++) {
      const wd = Math.round(w * (0.3 + 0.7 * i / Math.max(1, h - 1))), ox = x + ((w - wd) >> 1);
      R(g, base, ox, y + i, wd, 1); if (i % 3 === 2) R(g, dark, ox, y + i, wd, 1);
      R(g, lite, ox, y + i, 2, 1); R(g, dark, ox + wd - 2, y + i, 2, 1);
    }
    R(g, dark, x - 1, y + h, w + 2, 2); // eave shadow
  };
  const win = (g, x, y, w, h) => { R(g, '#4a3220', x - 1, y - 1, w + 2, h + 2); R(g, '#9ccdf2', x, y, w, h); R(g, '#e8f4ff', x, y, 1, 2); R(g, '#4a3220', x + (w >> 1), y, 1, h); R(g, '#4a3220', x, y + (h >> 1), w, 1); };
  const door = (g, x, y, w, h, col) => { R(g, '#2a180c', x - 1, y - 1, w + 2, h + 1); R(g, col || '#6a4426', x, y, w, h); R(g, adj(col || '#6a4426', -30), x + (w >> 1), y, 1, h); px(g, '#d8b060', x + w - 3, y + (h >> 1)); };
  const barrel = (g, x, y) => { R(g, '#8b5a33', x, y, 8, 10); R(g, '#a8743c', x + 1, y, 2, 10); R(g, '#5b6172', x, y + 2, 8, 1); R(g, '#5b6172', x, y + 7, 8, 1); R(g, '#c8905a', x + 1, y - 1, 6, 1); };
  const crate = (g, x, y, s) => { R(g, '#a8743c', x, y, s, s); R(g, '#d8a060', x, y, s, 1); R(g, '#6a4423', x, y + s - 1, s, 1); R(g, '#6a4423', x + s - 1, y, 1, s); for (let i = 1; i < s - 1; i++) { px(g, '#7a5028', x + i, y + i); px(g, '#7a5028', x + s - 1 - i, y + i); } };

  // a generic house-like hall: foundation, timber walls, gabled roof, windows, door, chimney
  const hall = (g, W, H, o) => {
    const rh = o.rh || Math.round(H * 0.42), top = rh - 3, bottom = H - 2;
    R(g, '#6c6f7c', 2, bottom - 5, W - 4, 5); R(g, '#8a8f9c', 2, bottom - 5, W - 4, 1);
    R(g, o.wall, 3, top, W - 6, bottom - 5 - top); R(g, adj(o.wall, -26), W - 8, top, 5, bottom - 5 - top); R(g, adj(o.wall, 22), 3, top, W - 6, 1);
    for (const x of [3, (W >> 1) - 1, W - 6]) R(g, '#6a4a2c', x, top, 2, bottom - 5 - top);
    R(g, '#6a4a2c', 3, top + ((bottom - 5 - top) >> 1), W - 6, 2);
    if (o.chim) { const cx = Math.round(W * o.chim); R(g, '#7a4a3a', cx, 1, 6, rh); R(g, '#5a3326', cx - 1, 0, 8, 2); }
    roof(g, 0, 0, W, rh, o.roof);
    const n = o.win === undefined ? 2 : o.win, gap = (W - 12) / Math.max(1, n);
    for (let i = 0; i < n; i++) { const wx = Math.round(7 + i * gap + gap / 2 - 3); if (Math.abs(wx + 3 - (W >> 1)) > 5 || n === 1) win(g, wx, bottom - 19, 6, 8); }
    if (o.door !== 0) door(g, (W >> 1) - 3, bottom - 16, 7, 11, o.doorCol);
  };

  const B = {};
  B.house = (g, W, H) => hall(g, W, H, { wall: '#dccaa3', roof: '#b5513a', win: 2, chim: 0.68 });
  B.bakery = (g, W, H) => { hall(g, W, H, { wall: '#e2cfa4', roof: '#a8442c', win: 1, chim: 0.7 }); R(g, '#5a3a22', W - 8, H - 24, 1, 6); disc(g, '#e0a050', W - 6, H - 17, 3); px(g, '#f6d890', W - 7, H - 18); };
  B.inn = (g, W, H) => { hall(g, W, H, { wall: '#dcc096', roof: '#3f6fa8', win: 3, rh: 20 }); R(g, '#3a2a1a', W - 10, H - 30, 1, 8); R(g, '#3a2a1a', W - 10, H - 30, 7, 1); R(g, '#e0a050', W - 8, H - 28, 5, 6); R(g, '#fff', W - 8, H - 28, 5, 1); px(g, '#e0a050', W - 3, H - 26, 1, 3); };
  B.brewery = (g, W, H) => { hall(g, W, H, { wall: '#8b6a4a', roof: '#5a3a22', win: 1, chim: 0.78 }); barrel(g, 4, H - 16); barrel(g, W - 12, H - 16); R(g, '#c8803a', W - 22, H - 26, 7, 8); R(g, '#e8a850', W - 22, H - 26, 7, 2); };
  B.dairy = (g, W, H) => { hall(g, W, H, { wall: '#c84a3a', roof: '#7a3028', win: 0, door: 0, rh: 20 }); R(g, '#f0e8e0', 14, H - 28, 20, 24); R(g, '#c84a3a', 16, H - 26, 16, 20); for (let i = 0; i < 14; i++) { px(g, '#f0e8e0', 17 + i, H - 25 + Math.round(i * 1.3)); px(g, '#f0e8e0', 30 - i, H - 25 + Math.round(i * 1.3)); } R(g, '#f0e8e0', 14, H - 28, 20, 1); };
  B.barracks = (g, W, H) => { hall(g, W, H, { wall: '#7a8090', roof: '#4a5060', win: 2, rh: 24, door: 0 }); door(g, (W >> 1) - 5, H - 24, 10, 18, '#3a3a44'); for (const x of [6, W - 12]) { R(g, '#8b5a33', x, H - 32, 1, 24); px(g, '#c4c9d6', x, H - 34, 1, 3); disc(g, '#b5513a', x + 5, H - 20, 3); disc(g, '#e8e8f0', x + 5, H - 20, 1); } };
  B.church = (g, W, H) => {
    const y0 = 40; R(g, '#6c6f7c', 2, H - 5, W - 4, 5); R(g, '#ece8e0', 3, y0 + 10, W - 6, H - y0 - 15); R(g, '#c8c4bc', W - 8, y0 + 10, 5, H - y0 - 15); roof(g, 0, y0 - 2, W, 14, '#6a707e');
    stone(g, 17, 12, 14, 36, '#e6e2da', '#ffffff', '#b8b4ac'); R(g, '#2a2f40', 21, 18, 6, 10); R(g, '#2a2f40', 22, 15, 4, 3);
    for (let i = 0; i < 12; i++) R(g, '#6a707e', 24 - Math.round(i / 2), i, 1 + Math.round(i / 1), 1) ; px(g, '#ffd43b', 24, 0, 1, 4); px(g, '#ffd43b', 23, 1, 3, 1);
    win(g, 8, H - 34, 5, 9); win(g, W - 13, H - 34, 5, 9); door(g, (W >> 1) - 4, H - 20, 8, 15, '#5a3a22');
  };
  B.keep = (g, W, H) => {
    stone(g, 10, 34, 60, H - 36, '#9aa0ae', '#c4c9d6', '#6e7482'); crenel(g, 10, 28, 60);
    for (const x of [0, 64]) { stone(g, x, 18, 16, H - 20, '#a8aebc', '#d0d5e0', '#6e7482'); crenel(g, x, 12, 16); R(g, '#2a2f40', x + 6, 34, 4, 10); R(g, '#2a2f40', x + 6, 62, 4, 10); }
    stone(g, 24, 4, 32, 32, '#b0b6c4', '#dde1ea', '#747a88'); crenel(g, 24, -2 + 4, 32); R(g, '#2a2f40', 38, 14, 4, 10);
    R(g, '#3a3a44', 39, 0, 1, 6);
    R(g, '#1c1a22', 30, H - 34, 20, 32); for (let i = 0; i < 10; i++) R(g, '#1c1a22', 32 + i, H - 38 + Math.round(Math.abs(i - 5) * 0.8), 1, 5);
    R(g, '#5a3a22', 32, H - 32, 16, 30); for (let i = 0; i < 16; i += 4) R(g, '#3a2412', 32 + i, H - 32, 1, 30); R(g, '#9ba3b4', 32, H - 24, 16, 1); R(g, '#9ba3b4', 32, H - 12, 16, 1);
    R(g, '#2a2f40', 18, 56, 4, 10); R(g, '#2a2f40', 58, 56, 4, 10); R(g, '#2a2f40', 30, 50, 3, 8); R(g, '#2a2f40', 47, 50, 3, 8);
  };
  B.tower = (g, W, H) => { stone(g, 2, 12, 12, H - 14, '#a8aebc', '#d0d5e0', '#6e7482'); crenel(g, 1, 6, 14); R(g, '#2a2f40', 7, 20, 2, 7); R(g, '#2a2f40', 7, 34, 2, 6); R(g, '#3a3a44', 8, 0, 1, 7); };
  B.gate = (g, W, H) => { stone(g, 0, 14, 5, H - 16, '#a8aebc', '#d0d5e0', '#6e7482'); stone(g, 11, 14, 5, H - 16, '#a8aebc', '#d0d5e0', '#6e7482'); stone(g, 0, 8, 16, 9, '#b0b6c4', '#dde1ea', '#747a88'); crenel(g, 0, 3, 16); R(g, '#5a3a22', 5, 22, 6, H - 24); R(g, '#9ba3b4', 5, 28, 6, 1); R(g, '#9ba3b4', 5, 38, 6, 1); R(g, '#3a2412', 8, 22, 1, H - 24); };
  const wallStone = (g, W, H) => { stone(g, 0, 10, 16, H - 12, '#9aa0ae', '#c4c9d6', '#6e7482'); for (const x of [0, 6, 12]) { R(g, '#9aa0ae', x, 5, 4, 5); R(g, '#d6dae4', x, 5, 4, 1); } };
  B.wall = wallStone;
  B.wallwood = (g, W, H) => { for (let x = 0; x < 16; x += 4) { R(g, '#8b5a33', x, 6, 3, H - 8); R(g, '#a8743c', x, 6, 1, H - 8); R(g, '#a8743c', x, 3, 3, 3); R(g, '#c8905a', x + 1, 2, 1, 1); R(g, '#5a3a22', x + 3, 6, 1, H - 8); } R(g, '#5a3a22', 0, H - 14, 16, 2); };
  B.mill = (g, W, H, f) => {
    for (let y = 30; y < H - 2; y++) { const half = 6 + Math.round((y - 30) / (H - 32) * 4); R(g, '#d8d0b8', 16 - half, y, half * 2, 1); R(g, '#b8b098', 16 + half - 4, y, 4, 1); R(g, '#f0e8d4', 16 - half, y, 2, 1); }
    roof(g, 6, 20, 20, 12, '#7a4a3a'); R(g, '#5a3a22', 13, H - 14, 6, 12); win(g, 13, 44, 6, 7);
    R(g, '#5a3a22', 14, 22, 4, 6);
    const blade = (dx, dy, len) => { for (let i = 3; i < len; i++) { px(g, '#7a5a38', 16 + dx * i, 26 + dy * i, 2, 2); if (i > 6) px(g, '#f0e8d0', 16 + dx * i + dy, 26 + dy * i - dx, 1, 1); } };
    if (f) { for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) blade(dx, dy, 18); } else { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) blade(dx, dy, 22); }
    disc(g, '#3a2a1a', 16, 26, 3);
  };
  B.granary = (g, W, H) => { for (let y = 14; y < H - 2; y++) { R(g, '#e0c878', 5, y, 22, 1); R(g, '#f0dc98', 5, y, 3, 1); R(g, '#b89c58', 22, y, 5, 1); } for (const y of [22, 32]) R(g, '#8a7440', 5, y, 22, 1); for (let i = 0; i < 12; i++) { const wd = 6 + i * 2; R(g, i % 3 === 2 ? '#8a3a28' : '#b5513a', 16 - (wd >> 1) - 1, 2 + i, wd + 2, 1); } door(g, 13, H - 16, 7, 13, '#5a3a22'); };
  B.stockpile = (g, W, H) => { crate(g, 3, H - 18, 12); crate(g, 15, H - 14, 10); crate(g, 7, H - 30, 10); for (let i = 0; i < 3; i++) { R(g, '#8b5a33', 18, H - 26 + i * 4, 12, 3); disc(g, '#d8b070', 30, H - 25 + i * 4, 1); } R(g, '#cdb88a', 2, H - 8, 6, 5); };
  B.woodcutter = (g, W, H) => { R(g, '#8b5a33', 3, 24, 16, H - 28); R(g, '#a8743c', 3, 24, 16, 1); for (let x = 6; x < 18; x += 5) R(g, '#6a4423', x, 24, 1, H - 28); roof(g, 0, 12, 22, 12, '#5a3a22'); door(g, 8, H - 20, 6, 12, '#3a2a1a'); for (let r = 0; r < 3; r++) for (let c = 0; c <= 2 - r; c++) { disc(g, '#a8743c', 25 + c * 4 + r * 2, H - 6 - r * 4, 2); px(g, '#d8b070', 25 + c * 4 + r * 2, H - 6 - r * 4); } R(g, '#6a4423', 5, H - 8, 7, 6); R(g, '#8b5a33', 5, H - 8, 7, 1); R(g, '#8b5a33', 9, H - 16, 1, 8); R(g, '#c4c9d6', 8, H - 17, 4, 3); };
  B.quarry = (g, W, H) => { for (let y = 20; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { const dx = (x - 24) / 22, dy = (y - 40) / 20; if (dx * dx + dy * dy < 1) R(g, dx * dx + dy * dy < 0.45 ? '#4a4f5c' : '#7a7f8c', x, y, 1, 1); } for (const [x, y, r] of [[8, 28, 5], [36, 26, 6], [22, 52, 5], [40, 48, 4]]) { disc(g, '#9aa0ae', x, y, r); disc(g, '#c4c9d6', x - 1, y - 1, Math.max(1, r - 3)); } R(g, '#8b5a33', 18, 4, 2, 30); R(g, '#8b5a33', 18, 4, 14, 2); R(g, '#8b5a33', 30, 4, 1, 10); R(g, '#6a4423', 34, H - 20, 10, 6); disc(g, '#3a3a44', 36, H - 13, 2); disc(g, '#3a3a44', 42, H - 13, 2); };
  B.mine = (g, W, H) => { for (let y = 12; y < H - 2; y++) { const half = 6 + Math.round((y - 12) / (H - 14) * 18); for (let x = 24 - half; x < 24 + half; x++) R(g, x < 24 - half / 3 ? '#8a8f9c' : x < 24 + half / 2 ? '#6b6f7c' : '#4e5260', x, y, 1, 1); } R(g, '#14182a', 15, 34, 18, H - 36); R(g, '#8b5a33', 13, 32, 22, 3); R(g, '#8b5a33', 13, 32, 3, H - 32); R(g, '#8b5a33', 32, 32, 3, H - 32); R(g, '#9ba3b4', 18, H - 6, 12, 1); R(g, '#6a4423', 20, H - 16, 9, 6); R(g, '#3a3a44', 22, H - 22, 5, 6); disc(g, '#c87a3c', 24, H - 24, 2); };
  B.farm = (g, W, H) => { R(g, '#7a5a30', 1, 2, W - 2, H - 4); for (let y = 6; y < H - 6; y += 7) { R(g, '#d8b848', 3, y, W - 14, 4); R(g, '#f0d870', 3, y, W - 14, 1); for (let x = 4; x < W - 12; x += 3) px(g, '#b89430', x, y + 3); } R(g, '#6a4423', W - 8, H - 24, 1, 16); R(g, '#6a4423', W - 12, H - 20, 9, 1); R(g, '#c8a060', W - 10, H - 28, 5, 3); R(g, '#8b5a33', W - 12, H - 25, 9, 2); R(g, '#5a3a22', 1, 2, W - 2, 1); R(g, '#5a3a22', 1, H - 3, W - 2, 1); };
  const fruitTree = (g, cx, cy) => { R(g, '#5a3c22', cx - 1, cy + 4, 3, 9); disc(g, '#3e8a3e', cx, cy, 8); disc(g, '#5cae50', cx - 2, cy - 2, 5); for (const [dx, dy] of [[-4, 2], [3, -1], [0, 4], [5, 3], [-2, -4]]) px(g, '#e5432b', cx + dx, cy + dy, 2, 2); };
  B.orchard = (g, W, H) => { for (let y = 14; y < H - 2; y++) for (let x = 2; x < W - 2; x++) if (rnd() < 0.5) R(g, rnd() < 0.5 ? '#5cae50' : '#4e9a44', x, y, 1, 1); fruitTree(g, 12, 30); fruitTree(g, 36, 28); fruitTree(g, 14, 50); fruitTree(g, 36, 48); };
  B.hopfarm = (g, W, H) => { R(g, '#6a5230', 1, H - 14, W - 2, 12); for (const x of [6, 18, 30, 42]) { R(g, '#8b5a33', x, 6, 2, H - 14); for (let y = 8; y < H - 16; y += 3) { px(g, '#5cc24a', x - 2, y, 2, 2); px(g, '#7edc66', x + 2, y + 1, 2, 2); } } for (const y of [10, 22]) R(g, '#7a5a38', 6, y, 38, 1); };
  // trees, rocks, bushes
  const objects = { tree: [], rock: [], bush: [] };
  const broad = (c1, c2, c3) => {
    const c = mk(32, 40), g = c.getContext('2d');
    for (let y = 32; y < 39; y++) for (let x = 5; x < 27; x++) if (((x - 16) / 11) ** 2 + ((y - 35) / 3.4) ** 2 < 1) R(g, 'rgba(0,0,0,.24)', x, y, 1, 1);
    R(g, '#5a3c22', 14, 22, 5, 13); R(g, '#7a5530', 14, 22, 2, 13); R(g, '#3a2412', 18, 22, 1, 13); R(g, '#5a3c22', 12, 33, 9, 2);
    const inside = (x, y) => [[16, 14, 11], [8, 20, 7], [24, 20, 7], [16, 7, 7]].some(d => (x - d[0]) ** 2 + (y - d[1]) ** 2 <= d[2] * d[2]);
    for (let y = 0; y < 30; y++) for (let x = 0; x < 32; x++) {
      if (!inside(x, y)) continue;
      const v = -((x - 14) * 0.6 + (y - 12) * 0.9) / 14; let col = v > 0.35 ? c1 : v > -0.25 ? c2 : c3;
      const r = rnd(); if (r < 0.1) col = adj(col, -22); else if (r > 0.93) col = adj(col, 24);
      R(g, col, x, y, 1, 1);
    }
    return c;
  };
  const pine = () => {
    const c = mk(32, 40), g = c.getContext('2d');
    for (let y = 33; y < 39; y++) for (let x = 7; x < 25; x++) if (((x - 16) / 9) ** 2 + ((y - 36) / 2.6) ** 2 < 1) R(g, 'rgba(0,0,0,.24)', x, y, 1, 1);
    R(g, '#5a3c22', 14, 28, 4, 8);
    for (let t = 0; t < 3; t++) for (let i = 0; i < 14; i++) { const y = 1 + t * 9 + i, half = 2 + Math.round(i * (0.55 + t * 0.12)); for (let x = -half; x <= half; x++) R(g, x < -half / 3 ? '#4f9a58' : x < half / 3 ? '#2f7a3e' : '#1f5a2c', 16 + x, y, 1, 1); if (i % 4 === 3) R(g, '#1a4a26', 16 - half, y, half * 2 + 1, 1); }
    return c;
  };
  objects.tree = [broad('#79c25e', '#4f9a40', '#2f6e2e'), broad('#6fb858', '#468e3a', '#2a6628'), broad('#f0b040', '#d0782a', '#9a4a20'), pine()];
  const rock = (b, l, d) => { const c = mk(16, 12), g = c.getContext('2d'); for (let y = 0; y < 12; y++) for (let x = 0; x < 16; x++) if (((x - 8) / 7.5) ** 2 + ((y - 7) / 4.6) ** 2 < 1) R(g, x + y < 12 ? l : x > 9 ? d : b, x, y, 1, 1); R(g, 'rgba(0,0,0,.2)', 2, 10, 12, 2); return c; };
  objects.rock = [rock('#8a8f9c', '#b0b6c4', '#5e6370'), rock('#7a7f8c', '#a0a6b4', '#4e5360')];
  const bush = () => { const c = mk(16, 12), g = c.getContext('2d'); disc(g, '#3e8a3e', 8, 6, 5); disc(g, '#5cae50', 6, 4, 3); for (const [x, y] of [[4, 7], [9, 5], [11, 8], [7, 8]]) px(g, '#e5432b', x, y); R(g, 'rgba(0,0,0,.2)', 3, 10, 10, 2); return c; };
  objects.bush = [bush()];

  const building = {};
  for (const k in B) {
    const d = BD[k] || BD[k.replace('wallwood', 'wall')]; if (!d) continue;
    const W = d.w * U, H = (d.h + d.ext) * U, c = mk(W, H); B[k](c.getContext('2d'), W, H, 0); building[k] = c;
  }
  const m2 = mk(32, 80); B.mill(m2.getContext('2d'), 32, 80, 1); building.mill2 = m2;
  WB.Sprites.building = building; WB.Sprites.objects = objects;

  // siege engines (face right, two wheel frames) join the creature atlas
  const CD = {};
  CD.ram = (g, f) => { px(g, '#a8742c', 3, 5, 8, 3); px(g, '#8b5a33', 2, 8, 11, 3); px(g, '#9ba3b4', 12, 7, 3, 5); [3, 9].forEach(x => { px(g, '#5a3a22', x, 11, 3, 3); px(g, '#c8a060', x + 1, 12 + f - 1 + (f ? 0 : 1), 1, 1); }); };
  CD.catapult = (g, f) => { px(g, '#6b4a2a', 2, 11, 11, 2); [3, 10].forEach(x => { px(g, '#5a3a22', x, 12, 3, 3); px(g, '#c8a060', x + 1, 13 + f - 1 + (f ? 0 : 1), 1, 1); }); px(g, '#8b5a33', 4, 5, 1, 7); px(g, '#8b5a33', 10, 5, 1, 7); px(g, '#a8743c', 5, 3 + f, 2, 8); px(g, '#c8a060', 4, 2 + f, 4, 2); px(g, '#8a8f9c', 5, 1 + f, 2, 2); };
  for (const k in CD) {
    WB.Sprites.creature[k] = [0, 1].map(f => {
      const c = mk(S, S); CD[k](c.getContext('2d'), f);
      const fl = mk(S, S), g = fl.getContext('2d'); g.translate(S, 0); g.scale(-1, 1); g.drawImage(c, 0, 0);
      return [c, fl];
    });
  }
})();
