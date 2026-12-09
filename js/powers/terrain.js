/* powers/terrain.js - paint brushes plus raise/lower. */
(function () {
  const T = WB.T, W = WB.World, P = WB.Powers, rgb = id => 'rgb(' + WB.TILE_COLORS[id].join(',') + ')';

  function paint(id, label, tile, density) {
    P.register({ id, label, tile: tile, tab: 'terrain', type: 'brush',
      apply(x, y, r) { W.forCircle(x, y, r, (tx, ty) => { if (!density || Math.random() < density) W.set(tx, ty, tile); }); } });
  }
  paint('deep', 'Deep', T.DEEP); paint('water', 'Water', T.WATER); paint('sand', 'Sand', T.SAND);
  paint('grass', 'Grass', T.GRASS); paint('forest', 'Forest', T.FOREST, 0.5);
  paint('hill', 'Hill', T.HILL); paint('mountain', 'Mountain', T.MOUNTAIN); paint('snow', 'Snow', T.SNOW);
  paint('desert', 'Desert', T.DESERT); paint('lava', 'Lava', T.LAVA);

  // Land height ladder used by raise, lower and earthquakes.
  const LADDER = [T.DEEP, T.WATER, T.SAND, T.GRASS, T.HILL, T.MOUNTAIN];
  const LEVEL = { [T.DEEP]: 0, [T.WATER]: 1, [T.SAND]: 2, [T.DESERT]: 2, [T.GRASS]: 3, [T.FOREST]: 3,
    [T.BURNT]: 3, [T.FIRE]: 3, [T.HILL]: 4, [T.LAVA]: 4, [T.MOUNTAIN]: 5, [T.SNOW]: 5 };

  P.shiftLevel = function (x, y, d) {
    if (!W.inBounds(x, y)) return;
    const l = LEVEL[W.get(x, y)], n = Math.max(0, Math.min(5, l + d));
    if (n !== l) W.set(x, y, LADDER[n]);
  };
  const shiftBrush = d => (x, y, r) => W.forCircle(x, y, r, (tx, ty) => { if (Math.random() < 0.12) P.shiftLevel(tx, ty, d); });
  P.register({ id: 'raise', label: 'Raise', icon: 'raise', tab: 'terrain', type: 'brush', apply: shiftBrush(1) });
  P.register({ id: 'lower', label: 'Lower', icon: 'lower', tab: 'terrain', type: 'brush', apply: shiftBrush(-1) });
  P.register({ id: 'volcano', label: 'Volcano', icon: 'volcano', tab: 'terrain', type: 'click',
    apply(x, y, r) { WB.WorldGen.buildVolcano(x, y, 4 + Math.round(r * 0.4)); } });
})();
