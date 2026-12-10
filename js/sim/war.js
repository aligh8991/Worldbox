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
    adjacent(c, K, foes) { // an enemy building next to this unit
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const b = WB.Buildings.at(c.x + dx, c.y + dy);
        if (b && b.k !== K.id && foes.some(E => E.id === b.k)) return b;
      }
      return null;
    },
    damage(b, dmg, byK) { b.hp -= dmg; if (b.hp <= 0) WB.Buildings.destroy(b, byK.id); },

    steerSoldier(c, K) {
      const C = WB.Creatures;
      if (c.role === 'ram' || c.role === 'catapult') return this.steerSiege(c, K);
      const foes = this.enemies(K);
      if (foes.length && K.soldiers >= 3) {
        const b = this.adjacent(c, K, foes);
        if (b) { if (Math.random() < 0.1) this.damage(b, (c.role === 'archer' ? 1.5 : 2.2) * WB.Kingdoms.combatMult(c), K); return true; }
        const E = this.nearestKeep(K, foes);
        if (C.chance(c, 0.25)) C.stepToward(c, E.keep.x, E.keep.y);
        return true;
      }
      if (Math.hypot(c.x - K.keep.x, c.y - K.keep.y) > 8 && C.chance(c, 0.3)) { C.stepToward(c, K.keep.x, K.keep.y); return true; }
      return false;
    },
    steerSiege(c, K) {
      const C = WB.Creatures, foes = this.enemies(K);
      if (!foes.length || K.soldiers < 2) { if (Math.hypot(c.x - K.keep.x, c.y - K.keep.y) > 6 && C.chance(c, 0.5)) C.stepToward(c, K.keep.x, K.keep.y); return true; }
      const E = this.nearestKeep(K, foes);
      if (c.role === 'ram') {
        const b = this.adjacent(c, K, foes);
        if (b) { if (Math.random() < 0.25) this.damage(b, 14, K); return true; }
        if (C.chance(c, 0.5)) C.stepToward(c, E.keep.x, E.keep.y);
        return true;
      }
      let target = null, bd = 1e9;
      for (const b of WB.Buildings.list.values()) {
        if (b.k === K.id || !foes.some(F => F.id === b.k)) continue;
        const d = (b.x - c.x) ** 2 + (b.y - c.y) ** 2; if (d < bd) { bd = d; target = b; }
      }
      if (!target) { if (C.chance(c, 0.5)) C.stepToward(c, E.keep.x, E.keep.y); return true; }
      if (bd > 64) { if (C.chance(c, 0.5)) C.stepToward(c, target.x, target.y); }
      else if (Math.random() < 0.15) this.damage(target, 12, K);
      return true;
    },

    second() { // towers shoot enemies and wolves in range
      for (const K of KS().list()) {
        if (K.soldiers < 1) continue;
        for (const b of K.blds) {
          if (b.type !== 'tower' || !b.done) continue;
          const t = WB.Creatures.nearest({ x: b.x, y: b.y }, 8, o => this.hostileK(K, o));
          if (t && (t.hp -= 5) <= 0) WB.Creatures.kill(t);
        }
      }
    }
  };
})();
