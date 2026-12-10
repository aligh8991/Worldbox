/* powers/life.js - spawn tools for every creature type (built from config/creatures.js) and Smite. */
(function () {
  const P = WB.Powers, C = WB.Creatures;
  for (const id in WB.CreatureTypes) {
    if (WB.CreatureTypes[id].hidden) continue;
    P.register({ id: 'spawn_' + id, label: WB.CreatureTypes[id].label, creature: id, tab: 'life', type: 'click',
      apply(x, y, r) { // a few creatures scattered inside the brush circle, on tiles they can stand on
        const n = Math.max(1, Math.round(r / 2));
        for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) {
          const a = Math.random() * 6.283, dist = Math.sqrt(Math.random()) * r;
          if (C.spawn(id, Math.round(x + Math.cos(a) * dist), Math.round(y + Math.sin(a) * dist), true)) break;
        }
      } });
  }
  P.register({ id: 'smite', label: 'Smite', icon: 'smite', tab: 'life', type: 'brush', apply(x, y, r) { C.killInCircle(x, y, r); } });
})();
