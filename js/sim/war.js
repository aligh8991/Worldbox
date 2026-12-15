/* sim/war.js - war and peace between kingdoms, who counts as an enemy, how soldiers and siege
   engines behave (soldiers march on the enemy keep and hack at walls that block them,
   rams smash buildings, catapults shell them from range) and tower fire. */
(function () {
  const KS = () => WB.Kingdoms;

  WB.War = {
    declare(a, b) {
      if (a.wars.has(b.id)) return;
      a.wars.add(b.id); b.wars.add(a.id);
      a.warT[b.id] = b.warT[a.id] = KS().sec;
      KS().log(a.name + ' declared war on ' + b.name + '.', a.id, b.id);
    },
    peace(a, b) {
      if (!a.wars.has(b.id)) return;
      a.wars.delete(b.id); b.wars.delete(a.id);
      KS().rel.set(KS().key(a.id, b.id), Math.max(KS().relation(a.id, b.id), -20));
      KS().log('Peace between ' + a.name + ' and ' + b.name + '.', a.id, b.id);
    },
    hostile(c, o) { // are these two creatures enemies because of war or rage?
      if (!o.k || !c.k || o.k === c.k) return false;
      const A = KS().get(c.k), B = KS().get(o.k);
      return !!(A && B && (A.wars.has(o.k) || A.rage > 0 || B.rage > 0));
    },
    hostileK(K, o) { return o.type === 'wolf' || (!!o.k && o.k !== K.id && (K.wars.has(o.k) || K.rage > 0 || (KS().get(o.k) || {}).rage > 0)); },
    enemies(K) {
      const out = [];
      for (const E of KS().list()) if (E !== K && (K.wars.has(E.id) || (K.rage > 0 && Math.hypot(E.keep.x - K.keep.x, E.keep.y - K.keep.y) < 90))) out.push(E);
      return out;
    },
    nearestKeep(K, list) {
      let best = list[0], bd = 1e9;
      for (const E of list) { const d = Math.hypot(E.keep.x - K.keep.x, E.keep.y - K.keep.y); if (d < bd) { bd = d; best = E; } }
      return best;
    },
    adjacent(c, K, foes) { // an enemy building next to this unit (the chosen breach point first)
      let first = null;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const b = WB.Buildings.at(c.x + dx, c.y + dy);
        if (b && b.k !== K.id && foes.some(E => E.id === b.k)) { if (b.id === K.breach[b.k]) return b; if (!first) first = b; }
      }
      return first;
    },
    target(c, K, E) { // where this soldier heads: the keep once inside, a fresh gap in the wall, or the breach point
      if (Math.hypot(c.x - E.keep.x, c.y - E.keep.y) < WB.KC.RING - 1) return E.keep;
      const gap = K.gap[E.id];
      if (gap && KS().sec - gap.t < 120) return gap;
      return WB.Buildings.list.get(K.breach[E.id]) || E.keep;
    },
    damage(b, dmg, byK) {
      b.hp -= dmg; WB.Fx.spark(b.x + 0.5, b.y + 0.5, '#ffd43b', 2);
      const V = KS().get(b.k), key = 'a' + b.k + (b.type === 'keep' ? 'k' : ''), now = KS().sec;
      if (V && (!byK.atk[key] || now - byK.atk[key] > 45)) {
        byK.atk[key] = now;
        KS().log(byK.name + ' is attacking ' + V.name + (b.type === 'keep' ? "'s keep!" : "'s " + WB.BUILD[b.type].label.toLowerCase() + '.'), byK.id, V.id, b.x, b.y);
      }
      if (b.hp <= 0) { if (b.type === 'wall' || b.type === 'gate' || b.type === 'tower') byK.gap[b.k] = { x: b.x, y: b.y, t: now }; WB.Buildings.destroy(b, byK.id); }
    },

    strike(c, K, b) { if (Math.random() < 0.55) this.damage(b, (c.role === 'archer' ? 1.5 : 2.2) * WB.Kingdoms.combatMult(c), K); },

    steerSoldier(c, K) {
      const C = WB.Creatures;
      if (c.role === 'ram' || c.role === 'catapult') return this.steerSiege(c, K);
      const foes = this.enemies(K);
      if (foes.length && K.soldiers >= 3) { // march on the nearest enemy keep along the shared flow field
        const E = this.nearestKeep(K, foes);
        if (C.chance(c, 0.35)) {
          const r = WB.Nav.advance(c, E.keep.x, E.keep.y, K.id);
          if (r.blocker && foes.some(F => F.id === r.blocker.k)) this.strike(c, K, r.blocker);
          else if (!r.moved) { const b = this.adjacent(c, K, foes); if (b) this.strike(c, K, b); }
        }
        return true;
      }
      return WB.Kingdoms.explore(c, K, 14); // peacetime: patrol near home
    },
    steerSiege(c, K) {
      const C = WB.Creatures, foes = this.enemies(K);
      if (!foes.length || K.soldiers < 2) { WB.Kingdoms.explore(c, K, 8); return true; }
      const E = this.nearestKeep(K, foes);
      if (c.role === 'ram') {
        if (C.chance(c, 0.5)) {
          const r = WB.Nav.advance(c, E.keep.x, E.keep.y, K.id), b = r.blocker || (r.moved ? null : this.adjacent(c, K, foes));
          if (b && foes.some(F => F.id === b.k) && Math.random() < 0.5) this.damage(b, 14, K);
        }
        return true;
      }
      let target = null, bd = 1e9;
      for (const b of WB.Buildings.list.values()) {
        if (b.k === K.id || !foes.some(F => F.id === b.k)) continue;
        const d = (b.x - c.x) ** 2 + (b.y - c.y) ** 2; if (d < bd) { bd = d; target = b; }
      }
      if (!target) { if (C.chance(c, 0.5)) WB.Nav.advance(c, E.keep.x, E.keep.y, K.id); return true; }
      if (bd > 100) { if (C.chance(c, 0.5)) WB.Nav.advance(c, target.x, target.y, K.id); }
      else if (Math.random() < 0.15) this.damage(target, 12, K);
      return true;
    },

    second() {
      for (const K of KS().list()) for (const id of K.wars) { // pick the weakest wall or gate nearest the attackers as the breach point
        const E = KS().get(id); if (!E) continue;
        if (WB.Buildings.list.has(K.breach[id]) && KS().sec - (K.breachT[id] || 0) < 90) continue;
        let best = null, bd = 1e9;
        for (const b of E.blds) {
          if (b.type !== 'wall' && b.type !== 'gate') continue;
          const d = Math.hypot(b.x - K.keep.x, b.y - K.keep.y) - (b.type === 'gate' ? 6 : 0) + b.hp / 40;
          if (d < bd) { bd = d; best = b; }
        }
        if (best) { K.breach[id] = best.id; K.breachT[id] = KS().sec; }
      }
      // towers shoot enemies and wolves in range
      for (const K of KS().list()) {
        if (K.soldiers < 1) continue;
        for (const b of K.blds) {
          if (b.type !== 'tower' || !b.done) continue;
          const t = WB.Creatures.nearest({ x: b.x, y: b.y }, 8, o => this.hostileK(K, o));
          if (t) { WB.Fx.spark(t.x + 0.5, t.y + 0.5, '#fff', 3); if ((t.hp -= 5) <= 0) WB.Creatures.kill(t); }
        }
      }
    }
  };
})();
