/* powers/disasters.js - weather and disasters. */
(function () {
  const T = WB.T, W = WB.World, P = WB.Powers, F = WB.Fire, Fx = WB.Fx;
  const isWater = t => t === T.DEEP || t === T.WATER;
  const dist = (dx, dy) => Math.sqrt(dx * dx + dy * dy);

  P.register({ id: 'lightning', label: 'Lightning', icon: 'lightning', tab: 'powers', type: 'click',
    apply(x, y) {
      Fx.flashScreen(0.45); Fx.ring(x, y, 3, '#fff8c0');
      const t = W.get(x, y);
      if (isWater(t)) return;
      if (!F.ignite(x, y) && (t === T.SAND || t === T.DESERT || t === T.HILL)) W.set(x, y, T.BURNT);
      W.forCircle(x, y, 2, (tx, ty) => { if (Math.random() < 0.7) F.ignite(tx, ty); });
    } });

  P.register({ id: 'fire', label: 'Fire', icon: 'fire', tab: 'powers', type: 'brush',
    apply(x, y, r) { W.forCircle(x, y, r, (tx, ty) => { if (Math.random() < 0.25) F.ignite(tx, ty); }); } });

  P.register({ id: 'rain', label: 'Rain', icon: 'rain', tab: 'powers', type: 'brush',
    apply(x, y, r) {
      Fx.rainAt(x, y, r);
      W.forCircle(x, y, r, (tx, ty) => {
        const t = W.get(tx, ty), q = Math.random();
        if (t === T.FIRE) F.extinguish(tx, ty);
        else if (t === T.BURNT && q < 0.5) W.set(tx, ty, T.GRASS);
        else if (t === T.GRASS && q < 0.02) W.set(tx, ty, T.FOREST);
        else if (t === T.LAVA && q < 0.3) W.set(tx, ty, T.HILL);
        else if (t === T.DESERT && q < 0.03) W.set(tx, ty, T.GRASS);
      });
    } });

  P.register({ id: 'flood', label: 'Flood', icon: 'flood', tab: 'powers', type: 'brush',
    apply(x, y, r) { // water creeps onto land that touches water
      const add = [];
      W.forCircle(x, y, r, (tx, ty) => {
        const t = W.get(tx, ty);
        if (t < 0 || isWater(t) || t === T.MOUNTAIN || t === T.SNOW) return;
        if ((isWater(W.get(tx + 1, ty)) || isWater(W.get(tx - 1, ty)) || isWater(W.get(tx, ty + 1)) || isWater(W.get(tx, ty - 1))) && Math.random() < 0.35) add.push(tx, ty);
      });
      for (let i = 0; i < add.length; i += 2) W.set(add[i], add[i + 1], T.WATER);
    } });

  P.register({ id: 'meteor', label: 'Meteor', icon: 'meteor', tab: 'powers', type: 'click',
    apply(x, y, r) {
      const R = 4 + r * 0.9;
      Fx.flashScreen(0.6); Fx.quake(0.6); Fx.ring(x, y, R * 1.4, '#ff8a2a');
      W.forCircle(x, y, Math.ceil(R * 1.25), (tx, ty) => {
        const d = dist(tx - x, ty - y);
        if (d < R * 0.4) W.set(tx, ty, T.LAVA);
        else if (d < R * 0.8) { if (!isWater(W.get(tx, ty))) W.set(tx, ty, T.BURNT); }
        else if (Math.random() < 0.8) F.ignite(tx, ty);
      });
    } });

  P.register({ id: 'quake', label: 'Quake', icon: 'quake', tab: 'powers', type: 'click',
    apply(x, y, r) {
      const R = 5 + r * 1.6;
      Fx.quake(0.8); Fx.ring(x, y, R, '#b08050');
      W.forCircle(x, y, R, (tx, ty) => { if (Math.random() < 0.08) P.shiftLevel(tx, ty, -1); });
      for (let k = 0; k < 4; k++) { // cracks
        let a = Math.random() * 6.283, cx = x, cy = y;
        for (let s = 0; s < R * 2; s++) {
          a += (Math.random() - 0.5) * 0.6; cx += Math.cos(a); cy += Math.sin(a);
          P.shiftLevel(Math.round(cx), Math.round(cy), -2);
        }
      }
    } });
  P.register({ id: 'erupt', label: 'Erupt', icon: 'erupt', tab: 'powers', type: 'click',
    apply(x, y) { WB.Volcano.erupt(x, y); } });
})();
