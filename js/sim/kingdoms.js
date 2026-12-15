/* sim/kingdoms.js - the kingdom registry: founding by villagers, territory, rulers, overthrows,
   relations between kingdoms, the event log, and the once-per-second kingdom clock.
   Economy lives in economy.js, AI decisions in governor.js, war in war.js. */
(function () {
  const KC = WB.KC;
  const pick = a => a[(Math.random() * a.length) | 0];
  const clampN = (v, a, b) => v < a ? a : v > b ? b : v;
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let nextK = 1;

  WB.Kingdoms = {
    map: new Map(), rel: new Map(), events: [], ticks: 0, sec: 0,

    reset() { this.map.clear(); this.rel.clear(); this.events.length = 0; this.ticks = 0; this.sec = 0; nextK = 1; },
    get(id) { return this.map.get(id); },
    list() { return [...this.map.values()]; },
    at(x, y) { const W = WB.World; if (!W.inBounds(x, y)) return null; const o = W.owner[y * W.size + x]; return o ? this.map.get(o) || null : null; },
    css(id) { return KC.COLORS[(id - 1) % KC.COLORS.length]; },
    log(text, a, b, x, y) { // x, y = where it happened (tapping the pop-up jumps there)
      const K = this.map.get(a) || this.map.get(b);
      if (x === undefined && K) { x = K.keep.x; y = K.keep.y; }
      this.events.unshift({ t: WB.State.time, text, a: a || 0, b: b || 0, x: x || 0, y: y || 0 });
      if (this.events.length > 80) this.events.pop();
      if (WB.HUD && WB.HUD.feed) WB.HUD.feed(text, x, y, a || b);
    },
    person(id) { for (const c of WB.Creatures.list) if (c.id === id) return c; return null; },

    /* ---- people ---- */
    initPerson(c) {
      c.name = pick(KC.NAMES[c.type]);
      const g = KC.TRAIT_GROUPS.slice(); c.traits = [];
      for (let i = 0; i < 2; i++) c.traits.push(pick(g.splice((Math.random() * g.length) | 0, 1)[0]));
    },
    has(c, t) { return !!(c && c.traits && c.traits.indexOf(t) >= 0); },
    combatMult(c) {
      let m = c.role ? 1.3 : 0.8;
      if (this.has(c, 'brave')) m *= 1.25; else if (this.has(c, 'coward')) m *= 0.75;
      const K = this.map.get(c.k);
      if (K && K.race === 'orc') m *= 1.2;
      if (c.role === 'archer' && c.type === 'elf') m *= 1.3;
      return m;
    },

    /* ---- relations (-100 hate .. +100 love) ---- */
    key(a, b) { return a < b ? a * 1000 + b : b * 1000 + a; },
    relation(a, b) {
      const k = this.key(a, b);
      if (!this.rel.has(k)) {
        const A = this.map.get(a), B = this.map.get(b); let v = 0;
        if (A && B) v = A.race === B.race ? 15 : (A.race === 'orc' || B.race === 'orc') ? -25 : 0;
        this.rel.set(k, v);
      }
      return this.rel.get(k);
    },
    addRel(a, b, d) { const v = this.relation(a, b); this.rel.set(this.key(a, b), clampN(v + d, -100, 100)); },

    /* ---- founding ---- */
    keepSite(cx, cy) {
      const W = WB.World, B = WB.Buildings;
      for (let r = 0; r <= 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = cx + dx, y = cy + dy;
        if (x < 14 || y < 14 || x > W.size - 15 || y > W.size - 15 || !B.free('keep', x, y, 0, 2)) continue;
        let ok = true;
        for (const k of this.map.values()) if (Math.hypot(k.keep.x - x, k.keep.y - y) < KC.FOUND_GAP) { ok = false; break; }
        if (ok) return { x, y };
      }
      return null;
    },
    scanFounding() {
      if (this.map.size >= KC.MAX) return;
      const loose = WB.Creatures.list.filter(c => !c.dead && !c.k && !c.fleeTo && !c.role && c.def.diet === 'both' && c.hp > 0).slice(0, 220);
      for (const p of loose) {
        if (p.k) continue;
        const group = loose.filter(o => !o.k && o.type === p.type && Math.hypot(o.x - p.x, o.y - p.y) <= KC.FOUND_RADIUS);
        if (group.length < KC.FOUND_MIN) { p.stay = Math.max(0, (p.stay || 0) - 1); continue; }
        p.stay = (p.stay || 0) + 1;
        if (p.stay < KC.FOUND_SECONDS) continue;
        const cx = Math.round(group.reduce((s, o) => s + o.x, 0) / group.length), cy = Math.round(group.reduce((s, o) => s + o.y, 0) / group.length);
        const site = this.keepSite(cx, cy);
        if (site) { this.found(group, site); if (this.map.size >= KC.MAX) return; } else p.stay = 0;
      }
    },
    found(members, site) {
      const id = nextK++, race = members[0].type;
      let name; do { name = pick(KC.KN_A) + pick(KC.KN_B); } while (this.list().some(k => k.name === name));
      const K = { id, name, race, keep: site, stage: 0, radius: 20, rulerId: 0, stock: Object.assign({}, KC.START), tax: 1, ration: 1,
        popularity: 50, age: 0, rev: 0, bless: 0, curse: 0, rage: 0, wars: new Set(), warT: {}, taxCd: 0, blds: [], ring: null, gates: false, noSite: {}, doing: 'Settling in', alert: '', atk: {}, breach: {}, breachT: {}, gap: {},
        pop: 0, soldiers: 0, siege: 0, hungry: 0, housing: 8, work: new Map(), dead: false };
      this.map.set(id, K);
      WB.Buildings.place(K, 'keep', site.x, site.y, true);
      this.claim(K);
      WB.World.forCircle(site.x, site.y, 10, (tx, ty) => { if (WB.World.get(tx, ty) === WB.T.FOREST) WB.World.set(tx, ty, WB.T.GRASS); }); // a clearing for the town
      for (const m of members) { m.k = id; m.job = 0; m.stay = 0; }
      const ruler = pick(members); K.rulerId = ruler.id;
      let placed = 0;
      for (let r = 6; r < 11 && placed < 2; r++) for (let a = 0; a < 8 && placed < 2; a++) {
        if (WB.Buildings.place(K, 'house', Math.round(site.x + r * Math.cos(a * 0.785)), Math.round(site.y + r * Math.sin(a * 0.785)), true)) placed++;
      }
      this.log(ruler.name + ' founded the ' + WB.Kingdoms.raceName(race) + ' kingdom of ' + name + '.', id);
      return K;
    },
    raceName(r) { return r === 'human' ? 'human' : r === 'elf' ? 'elven' : r === 'orc' ? 'orcish' : 'dwarven'; },

    claim(K) {
      const W = WB.World, R = Math.floor(K.radius), cx = K.keep.x, cy = K.keep.y;
      for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) {
        if (!W.inBounds(x, y) || (x - cx) * (x - cx) + (y - cy) * (y - cy) > R * R) continue;
        if (!W.owner[y * W.size + x]) W.setOwner(x, y, K.id);
      }
    },
    release(K) {
      const W = WB.World;
      for (let y = K.keep.y - 52; y <= K.keep.y + 52; y++) for (let x = K.keep.x - 52; x <= K.keep.x + 52; x++)
        if (W.inBounds(x, y) && W.owner[y * W.size + x] === K.id) W.setOwner(x, y, 0);
    },

    /* ---- rulers and overthrow ---- */
    newRuler(K) {
      let best = null, bs = -1;
      for (const c of WB.Creatures.list) {
        if (c.k !== K.id || c.dead || c.role || c.age < c.def.breedAge) continue;
        const s = Math.random() + (this.has(c, 'kind') ? 0.3 : 0) + (this.has(c, 'brave') ? 0.2 : 0);
        if (s > bs) { bs = s; best = c; }
      }
      if (!best) { K.rulerId = 0; return null; }
      K.rulerId = best.id; return best;
    },
    overthrow(K) {
      const old = this.person(K.rulerId), fate = (Math.random() * 3) | 0, C = WB.Creatures;
      const who = old ? old.name : 'The ruler';
      if (fate === 1 && old) { C.kill(old); this.log('The people of ' + K.name + ' overthrew and executed ' + who + '.', K.id); }
      else if (fate === 2 && old) {
        const crowd = C.list.filter(c => c.k === K.id && !c.role && c !== old && !c.dead).slice(0, 5);
        const a = Math.random() * 6.283, tx = clampN(Math.round(K.keep.x + 55 * Math.cos(a)), 12, WB.World.size - 13), ty = clampN(Math.round(K.keep.y + 55 * Math.sin(a)), 12, WB.World.size - 13);
        for (const c of crowd.concat([old])) { c.k = 0; c.job = 0; c.fleeTo = { x: tx, y: ty }; }
        this.log('The people of ' + K.name + ' overthrew ' + who + ', who fled with followers to found a rival village.', K.id);
      } else this.log('The people of ' + K.name + ' overthrew ' + who + ', who was exiled to a life as a commoner.', K.id);
      const nr = this.newRuler(K);
      if (nr) this.log(nr.name + ' became the new ruler of ' + K.name + '.', K.id);
      K.popularity = 45; K.rev = 0; K.tax = Math.min(K.tax, 1);
    },
    fall(K, by) {
      if (K.dead) return;
      K.dead = true;
      for (const b of K.blds.slice()) WB.Buildings.destroy(b, 0);
      this.release(K);
      for (const c of WB.Creatures.list) if (c.k === K.id) { c.k = 0; c.job = 0; c.role = c.role === 'ram' || c.role === 'catapult' ? 'x' : null; if (c.role === 'x') WB.Creatures.kill(c); }
      for (const O of this.map.values()) O.wars.delete(K.id);
      this.map.delete(K.id);
      const E = by && this.map.get(by);
      if (E) { E.stock.gold += 40; this.log(E.name + ' destroyed ' + K.name + '.', E.id, K.id); } else this.log(K.name + ' fell.', 0);
    },

    /* ---- citizens joining and leaving ---- */
    immigrant(K) {
      const a = Math.random() * 6.283, x = Math.round(K.keep.x + 4 * Math.cos(a)), y = Math.round(K.keep.y + 4 * Math.sin(a));
      const c = WB.Creatures.spawn(K.race, x, y, true, true);
      if (c) c.k = K.id;
    },
    emigrant(K) {
      const c = WB.Creatures.list.find(o => o.k === K.id && !o.role && o.id !== K.rulerId);
      if (!c) return;
      const a = Math.random() * 6.283;
      c.k = 0; c.job = 0; c.fleeTo = { x: clampN(Math.round(K.keep.x + 45 * Math.cos(a)), 12, WB.World.size - 13), y: clampN(Math.round(K.keep.y + 45 * Math.sin(a)), 12, WB.World.size - 13) };
    },
    hungerRate(c) { const K = this.map.get(c.k); return K ? KC.RATION[K.ration] : 1; },
    feed(c) { // citizens eat from their kingdom's stores
      const K = this.map.get(c.k); if (!K) return;
      const s = K.stock; let best = null, bv = 0.99;
      for (const f of ['bread', 'apples', 'dairy']) if (s[f] > bv) { bv = s[f]; best = f; }
      if (!best) return;
      s[best] -= 1; c.hunger = Math.max(0, c.hunger - KC.FOOD_VALUE[best]);
    },
    canBreed(c) { const K = this.map.get(c.k); return !!K && K.pop < K.housing && K.stock.bread + K.stock.apples + K.stock.dairy > K.pop * 1.5; },
    onDeath(c) {
      const K = this.map.get(c.k);
      if (K && K.rulerId === c.id && !K.dead) { const nr = this.newRuler(K); this.log((c.name || 'The ruler') + ' of ' + K.name + ' died' + (nr ? '; ' + nr.name + ' succeeded.' : '.'), K.id); }
    },

    /* what a citizen does when nothing urgent is happening: walk to work, stay near home */
    travel(c, x, y) { // short hops walk straight, longer trips follow a flow field around obstacles
      if (Math.hypot(c.x - x, c.y - y) > 10) WB.Nav.advance(c, x, y, c.k); else WB.Creatures.stepToward(c, x, y);
    },
    explore(c, K, radius) { // idle people walk somewhere, rest a while, then go somewhere else
      const C = WB.Creatures;
      if (c.rest > 0) { c.rest--; return true; }
      if (!c.goal) {
        if (Math.random() > 0.04) return false; // stand and jitter a little first
        for (let i = 0; i < 8; i++) {
          const a = Math.random() * 6.283, d = 10 + Math.random() * radius;
          const gx = Math.round(c.x + Math.cos(a) * d), gy = Math.round(c.y + Math.sin(a) * d);
          if (C.passable(c.def, gx, gy, c) && (!K || Math.hypot(gx - K.keep.x, gy - K.keep.y) < K.radius + 6)) { c.goal = { x: gx, y: gy, t: 0 }; break; }
        }
        return false;
      }
      const g = c.goal; g.t++;
      if (Math.hypot(c.x - g.x, c.y - g.y) < 3 || g.t > 1200) { c.goal = null; c.rest = 30 + ((Math.random() * 90) | 0); return true; }
      if (C.chance(c, 0.1)) this.travel(c, g.x, g.y);
      return true;
    },
    steer(c) {
      const C = WB.Creatures;
      if (c.fleeTo) {
        if (Math.hypot(c.x - c.fleeTo.x, c.y - c.fleeTo.y) < 3) { c.fleeTo = null; return false; }
        if (C.chance(c, 0.1)) this.travel(c, c.fleeTo.x, c.fleeTo.y);
        return true;
      }
      if (!c.k) { // loose villagers drift toward others of their race (so settlements can form), or roam far looking for them
        const o = C.nearest(c, 40, x => x.type === c.type && !x.k && !x.dead && !x.fleeTo);
        if (!o) return this.explore(c, null, 140);
        if (C.lastD > 9) { if (C.chance(c, 0.15)) this.travel(c, o.x, o.y); }
        else if (Math.random() < 0.05) { const d = [[1, 0], [-1, 0], [0, 1], [0, -1]][(Math.random() * 4) | 0]; C.move(c, d[0], d[1]); }
        return true;
      }
      const K = this.map.get(c.k); if (!K) return false;
      if (c.role) return WB.War.steerSoldier(c, K);
      const b = c.job && WB.Buildings.list.get(c.job);
      if (!b) { c.working = false; return this.explore(c, K, 40); }
      if (Math.hypot(c.x - b.x, c.y - b.y) > 5) { c.working = false; if (C.chance(c, 0.1)) this.travel(c, b.x, b.y); return true; }
      c.working = true; // standing at the workplace: drawn as busy
      return false;
    },

    /* ---- clock: once per simulated second ---- */
    tick() { if (++this.ticks % WB.Config.TICK_HZ === 0) this.second(); },
    second() {
      const H = WB.History; H.attr = H.NONE; this.sec++;
      WB.Economy.census();
      this.scanFounding();
      for (const K of this.list()) {
        if (K.dead) continue;
        K.age++;
        WB.Economy.tick(K);
        if (!K.dead && (this.sec + K.id) % 4 === 0) WB.Governor.decide(K);
      }
      WB.War.second();
      const L = this.list();
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
        const A = L[i], B = L[j], d = Math.hypot(A.keep.x - B.keep.x, A.keep.y - B.keep.y), r = this.relation(A.id, B.id);
        let delta = d < 70 ? -0.05 : -r * 0.002;
        if (d < 70 && A.race === B.race) delta *= 0.6;
        if (A.wars.has(B.id)) delta -= 0.1;
        if (r >= 60) delta += 0.05;
        this.addRel(A.id, B.id, delta);
      }
      H.attr = null;
    },

    /* ---- saving ---- */
    serialize() {
      return {
        next: nextK,
        k: this.list().map(K => ({ id: K.id, name: K.name, race: K.race, keep: K.keep, stage: K.stage, radius: K.radius, rulerId: K.rulerId, stock: K.stock, tax: K.tax, ration: K.ration,
          popularity: K.popularity, age: K.age, rev: K.rev, bless: K.bless, curse: K.curse, rage: K.rage, wars: [...K.wars], warT: K.warT, gates: K.gates })),
        b: [...WB.Buildings.list.values()].map(b => [b.id, b.type, b.k, b.x, b.y, Math.round(b.hp), b.max, b.done, b.prog, b.mat]),
        nb: WB.Buildings.nextId,
        rel: [...this.rel], ev: this.events.slice(0, 40)
      };
    },
    restore(d) {
      this.reset(); WB.Buildings.reset();
      if (!d) return;
      nextK = d.next;
      for (const o of d.k) { const K = Object.assign({}, o, { wars: new Set(o.wars), blds: [], ring: null, noSite: {}, doing: 'Growing', alert: '', atk: {}, breach: {}, breachT: {}, gap: {}, taxCd: 0, pop: 0, soldiers: 0, siege: 0, hungry: 0, housing: 8, work: new Map(), dead: false }); this.map.set(K.id, K); }
      const W = WB.World;
      for (const r of d.b) {
        const K = this.map.get(r[2]); if (!K) continue;
        const b = { id: r[0], type: r[1], k: r[2], x: r[3], y: r[4], hp: r[5], max: r[6], done: r[7], prog: r[8], acc: 0, res: null, cows: 0, mat: r[9] };
        WB.Buildings.list.set(b.id, b); K.blds.push(b);
        const fp = WB.Buildings.footprint(b.type, b.x, b.y);
        for (let i = 0; i < fp.length; i += 2) W.bld[fp[i + 1] * W.size + fp[i]] = b.id;
      }
      WB.Buildings.nextId = d.nb;
      for (const K of this.map.values()) { this.claim(K); if (K.stage > 0) K.ring = WB.Governor.ring(K); }
      for (const [k, v] of d.rel) this.rel.set(k, v);
      this.events = d.ev || [];
    }
  };
  WB.Sim.register(() => WB.Kingdoms.tick());
})();
