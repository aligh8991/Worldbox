/* render/buildsprites.js - procedural 16x16 pixel art for buildings and siege engines.
   WB.Sprites.building[type] (transparent background, kingdom banner is added when drawn). */
(function () {
  const S = WB.Config.SPRITE;
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const px = (g, col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w || 1, h || 1); };
  const roof = (g, col, y0, rows) => rows.forEach((r, i) => px(g, col, r[0], y0 + i, r[1]));
  const hip = (g, col) => roof(g, col, 3, [[6, 4], [4, 8], [3, 10], [2, 12], [2, 12]]);
  const tree = (g, cx, cy) => { for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (dx * dx + dy * dy <= 9) px(g, dx + dy < -1 ? '#60b054' : dx + dy > 2 ? '#1c5230' : '#2e7a3a', cx + dx, cy + dy); px(g, '#5a3c23', cx, cy + 4, 1, 2); };
  const wall = g => { px(g, '#9aa0ae', 0, 2, 16, 12); [[0, 6, 16, 1], [0, 10, 16, 1], [5, 2, 1, 4], [11, 6, 1, 4], [5, 10, 1, 4]].forEach(r => px(g, '#7a8090', r[0], r[1], r[2], r[3])); [0, 6, 12].forEach(x => px(g, '#9aa0ae', x, 0, 4, 2)); };
  const B = {};
  B.house = g => { px(g, '#c8b48c', 3, 8, 10, 6); hip(g, '#a8442c'); px(g, '#5a3a22', 7, 11, 2, 3); px(g, '#9bc8ff', 4, 10, 2, 2); px(g, '#9bc8ff', 10, 10, 2, 2); };
  B.keep = g => { px(g, '#9aa0ae', 2, 5, 12, 10); [2, 5, 8, 11].forEach(x => px(g, '#9aa0ae', x, 3, 2, 2)); px(g, '#7a8090', 11, 5, 3, 10); px(g, '#2a2f40', 6, 10, 4, 5); px(g, '#2a2f40', 7, 9, 2, 1); px(g, '#2a2f40', 4, 7, 2, 2); px(g, '#2a2f40', 10, 7, 2, 2); px(g, '#b8bec9', 2, 5, 12, 1); };
  B.stockpile = g => { px(g, '#a8743c', 2, 8, 6, 6); px(g, '#7a5028', 2, 11, 6, 1); px(g, '#7a5028', 5, 8, 1, 6); px(g, '#8b5a33', 8, 10, 6, 4); px(g, '#b88448', 5, 4, 5, 4); px(g, '#7a5028', 7, 4, 1, 4); };
  B.granary = g => { px(g, '#e0c878', 4, 5, 8, 9); [7, 10].forEach(y => px(g, '#c0a858', 4, y, 8, 1)); roof(g, '#a8442c', 2, [[5, 6], [3, 10]]); px(g, '#a8442c', 7, 1, 2, 1); px(g, '#5a3a22', 7, 11, 2, 3); };
  B.woodcutter = g => { px(g, '#8b5a33', 2, 8, 7, 6); px(g, '#5a3a22', 1, 6, 9, 2); px(g, '#3a2a1a', 4, 11, 2, 3); px(g, '#a8743c', 10, 10, 5, 2); px(g, '#a8743c', 10, 12, 5, 2); px(g, '#d8b070', 14, 10, 1, 4); px(g, '#8b5a33', 12, 5, 1, 4); px(g, '#9ba3b4', 11, 5, 3, 2); };
  B.quarry = g => { px(g, '#8a8f9c', 1, 6, 14, 9); px(g, '#5b6172', 4, 8, 8, 5); px(g, '#b0b6c4', 2, 4, 3, 3); px(g, '#b0b6c4', 11, 3, 3, 3); px(g, '#c4c9d6', 6, 5, 2, 2); px(g, '#8b5a33', 9, 7, 1, 4); px(g, '#9ba3b4', 8, 6, 3, 1); };
  B.mine = g => { px(g, '#6b6f7c', 1, 4, 14, 11); px(g, '#8a8f9c', 2, 3, 12, 2); px(g, '#14182a', 5, 8, 6, 7); [[4, 7, 8, 1], [4, 8, 1, 7], [11, 8, 1, 7]].forEach(r => px(g, '#8b5a33', r[0], r[1], r[2], r[3])); px(g, '#c87a3c', 2, 6, 1, 1); px(g, '#c87a3c', 13, 9, 1, 1); };
  B.farm = g => { px(g, '#7a5a30', 1, 2, 14, 13); [3, 6, 9, 12].forEach(y => { px(g, '#e0c050', 2, y, 12, 2); px(g, '#f0d870', 2, y, 12, 1); }); };
  B.mill = g => { px(g, '#d8d0b8', 5, 6, 6, 9); roof(g, '#a8442c', 4, [[5, 6], [4, 8]]); px(g, '#8b5a33', 8, 1, 1, 10); px(g, '#8b5a33', 3, 6, 10, 1); px(g, '#f0e8d0', 9, 1, 2, 4); px(g, '#f0e8d0', 3, 7, 4, 2); px(g, '#5a3a22', 7, 12, 2, 3); };
  B.bakery = g => { px(g, '#d8b888', 3, 8, 10, 6); roof(g, '#b8582c', 5, [[6, 4], [4, 8], [2, 12]]); px(g, '#7a4030', 11, 2, 2, 4); px(g, '#cfd4de', 12, 1, 1, 1); px(g, '#5a3a22', 7, 11, 2, 3); px(g, '#e0a050', 4, 10, 3, 2); };
  B.orchard = g => { tree(g, 5, 7); tree(g, 11, 9); [[3, 5], [6, 8], [10, 7], [12, 10]].forEach(p => px(g, '#e5432b', p[0], p[1])); };
  B.dairy = g => { px(g, '#c84a3a', 2, 7, 12, 7); px(g, '#f0e8e0', 2, 7, 12, 1); roof(g, '#7a3028', 4, [[4, 8], [2, 12], [1, 14]]); px(g, '#f0e8e0', 6, 9, 4, 5); px(g, '#c84a3a', 7, 10, 2, 1); px(g, '#c84a3a', 6, 12, 4, 1); };
  B.hopfarm = g => { px(g, '#6a5230', 1, 12, 14, 3); [3, 7, 11].forEach(x => { px(g, '#8b5a33', x, 2, 1, 11); for (let y = 3; y < 12; y += 2) { px(g, '#5cc24a', x - 1, y); px(g, '#5cc24a', x + 1, y + 1); } }); };
  B.brewery = g => { px(g, '#8b6a4a', 2, 7, 10, 7); roof(g, '#5a3a22', 4, [[4, 8], [2, 12], [1, 12]]); px(g, '#a8743c', 11, 9, 4, 5); px(g, '#5b6172', 11, 10, 4, 1); px(g, '#5b6172', 11, 12, 4, 1); px(g, '#5a3a22', 5, 11, 2, 3); };
  B.inn = g => { px(g, '#d8b888', 2, 7, 12, 7); roof(g, '#3f6fa8', 4, [[4, 8], [2, 12], [1, 14]]); px(g, '#5a3a22', 5, 10, 2, 4); px(g, '#e0a050', 11, 8, 3, 4); px(g, '#fff', 11, 8, 3, 1); px(g, '#e0a050', 14, 9, 1, 2); };
  B.church = g => { px(g, '#e8e8f0', 3, 8, 10, 7); px(g, '#e8e8f0', 6, 3, 4, 5); roof(g, '#8a90a0', 0, [[7, 2], [6, 4]]); px(g, '#ffd43b', 8, 0, 1, 1); px(g, '#5a3a22', 7, 12, 2, 3); px(g, '#9bc8ff', 4, 10, 2, 2); px(g, '#9bc8ff', 10, 10, 2, 2); px(g, '#2a2f40', 7, 5, 2, 2); };
  B.barracks = g => { px(g, '#7a8090', 1, 8, 14, 6); roof(g, '#4a5060', 6, [[0, 16], [0, 16]]); px(g, '#2a2f40', 6, 10, 4, 4); px(g, '#c4c9d6', 3, 9, 1, 4); px(g, '#c4c9d6', 12, 9, 1, 4); px(g, '#8b5a33', 2, 12, 3, 1); px(g, '#8b5a33', 11, 12, 3, 1); };
  B.wall = wall;
  B.wallwood = g => { for (let x = 0; x < 16; x += 3) { px(g, '#8b5a33', x, 3, 2, 12); px(g, '#a8743c', x, 1, 2, 2); px(g, '#6a4423', x + 1, 3, 1, 12); } px(g, '#6a4423', 0, 8, 16, 1); };
  B.gate = g => { wall(g); px(g, '#2a2018', 4, 5, 8, 9); px(g, '#5a3a22', 5, 6, 6, 8); px(g, '#9ba3b4', 5, 8, 6, 1); px(g, '#9ba3b4', 5, 11, 6, 1); px(g, '#9ba3b4', 8, 6, 1, 8); };
  B.tower = g => { px(g, '#a8aebc', 4, 3, 8, 12); px(g, '#8a90a0', 10, 4, 2, 11); [3, 7, 11].forEach(x => px(g, '#a8aebc', x, 1, 2, 2)); px(g, '#7a8090', 3, 3, 10, 1); px(g, '#2a2f40', 7, 6, 2, 3); px(g, '#2a2f40', 7, 11, 2, 4); };
  B.construction = g => { [[1, 1, 14, 1], [1, 14, 14, 1], [1, 1, 1, 14], [14, 1, 1, 14]].forEach(r => px(g, '#b88448', r[0], r[1], r[2], r[3])); for (let i = 0; i < 14; i++) { px(g, '#b88448', 1 + i, 1 + i); px(g, '#b88448', 14 - i, 1 + i); } };

  const building = {};
  for (const k in B) { const c = mk(); B[k](c.getContext('2d')); building[k] = c; }
  WB.Sprites.building = building;

  const CD = {}; // siege engines face right, two wheel frames
  CD.ram = (g, f) => { px(g, '#a8742c', 3, 5, 8, 3); px(g, '#8b5a33', 2, 8, 11, 3); px(g, '#9ba3b4', 12, 7, 3, 5); [3, 9].forEach(x => { px(g, '#5a3a22', x, 11, 3, 3); px(g, '#c8a060', x + 1, 12 + f - 1 + (f ? 0 : 1), 1, 1); }); };
  CD.catapult = (g, f) => { px(g, '#6b4a2a', 2, 11, 11, 2); [3, 10].forEach(x => { px(g, '#5a3a22', x, 12, 3, 3); px(g, '#c8a060', x + 1, 13 + f - 1 + (f ? 0 : 1), 1, 1); }); px(g, '#8b5a33', 4, 5, 1, 7); px(g, '#8b5a33', 10, 5, 1, 7); px(g, '#a8743c', 5, 3 + f, 2, 8); px(g, '#c8a060', 4, 2 + f, 4, 2); px(g, '#8a8f9c', 5, 1 + f, 2, 2); };
  for (const k in CD) {
    WB.Sprites.creature[k] = [0, 1].map(f => {
      const c = mk(); CD[k](c.getContext('2d'), f);
      const fl = mk(), g = fl.getContext('2d'); g.translate(S, 0); g.scale(-1, 1); g.drawImage(c, 0, 0);
      return [c, fl];
    });
  }
})();
