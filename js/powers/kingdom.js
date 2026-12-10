/* powers/kingdom.js - god powers that influence kingdoms. Tap inside a border to pick a kingdom.
   Friendship, Spite and War take two taps: first kingdom, then the second one. */
(function () {
  const P = WB.Powers, KS = WB.Kingdoms, toast = m => WB.HUD.toast(m);
  const target = (x, y) => { const K = KS.at(x, y); if (!K) toast('Tap inside a kingdom border.'); return K; };
  const flash = (K, color) => WB.Fx.ring(K.keep.x, K.keep.y, 14, color);
  const single = (id, label, fn) => P.register({ id, label, icon: id, tab: 'kingdom', type: 'click', apply(x, y) { const K = target(x, y); if (K) fn(K); } });
  const pair = (id, label, fn) => P.register({ id, label, icon: id, tab: 'kingdom', type: 'click',
    apply(x, y) {
      const K = target(x, y); if (!K) return;
      const p = P.pending;
      if (!p || p.id !== id || !KS.get(p.a)) { P.pending = { id, a: K.id }; toast(label + ': ' + K.name + ' chosen. Tap a second kingdom.'); return; }
      if (p.a === K.id) { toast('Pick a different kingdom.'); return; }
      const A = KS.get(p.a); P.pending = null; fn(A, K);
    } });

  single('bless', 'Bless', K => {
    K.bless = 120; K.curse = 0; flash(K, '#ffd43b');
    for (const c of WB.Creatures.list) if (c.k === K.id) c.hp = c.def.hp;
    KS.log('The gods blessed ' + K.name + '.', K.id); toast(K.name + ' is blessed.');
  });
  single('curse', 'Curse', K => { K.curse = 120; K.bless = 0; flash(K, '#9a5be0'); KS.log('The gods cursed ' + K.name + '.', K.id); toast(K.name + ' is cursed.'); });
  single('peace', 'Peace', K => {
    const foes = [...K.wars].map(id => KS.get(id)).filter(Boolean);
    foes.forEach(E => { WB.War.peace(K, E); KS.addRel(K.id, E.id, 15); });
    flash(K, '#5cc24a'); toast(foes.length ? K.name + ' is at peace.' : K.name + ' is not at war.');
  });
  single('rage', 'Rage', K => {
    K.rage = 60; flash(K, '#e5432b');
    for (const O of KS.list()) if (O !== K && Math.hypot(O.keep.x - K.keep.x, O.keep.y - K.keep.y) < 90) KS.addRel(K.id, O.id, -30);
    KS.log('The gods drove ' + K.name + ' into a rage.', K.id); toast(K.name + ' is raging.');
  });
  pair('friendship', 'Friendship', (A, B) => { KS.addRel(A.id, B.id, 45); flash(A, '#f27bb0'); flash(B, '#f27bb0'); KS.log('The gods brought ' + A.name + ' and ' + B.name + ' closer.', A.id, B.id); toast('Friendship between ' + A.name + ' and ' + B.name + '.'); });
  pair('spite', 'Spite', (A, B) => { KS.addRel(A.id, B.id, -45); flash(A, '#e5432b'); flash(B, '#e5432b'); KS.log('The gods turned ' + A.name + ' and ' + B.name + ' against each other.', A.id, B.id); toast('Spite between ' + A.name + ' and ' + B.name + '.'); });
  pair('war', 'War', (A, B) => { KS.addRel(A.id, B.id, -60); WB.War.declare(A, B); flash(A, '#e5432b'); flash(B, '#e5432b'); toast(A.name + ' and ' + B.name + ' are at war.'); });
})();
