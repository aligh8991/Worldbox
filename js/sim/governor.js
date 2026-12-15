/* sim/governor.js - the AI that runs each kingdom (every 4 seconds): sets taxes and rations,
   hands out jobs, recruits soldiers, picks the next building, grows the castle walls in stages
   (palisade, stone walls and gates, towers), and decides on war and peace. */
(function () {
  const KC = WB.KC, BD = WB.BUILD, T = WB.T;
  const INSIDE = ['house', 'church', 'barracks', 'stockpile', 'granary', 'inn', 'bakery', 'mill', 'brewery'];
  const count = (K, t) => K.blds.filter(b => b.type === t).length;
  const can = (K, t) => { const c = BD[t].cost; for (const r in c) if (K.stock[r] < c[r]) return false; return true; };
  const pay = (K, t) => { const c = BD[t].cost; for (const r in c) K.stock[r] -= c[r]; };
  const near = (x, y, r, types) => { let n = 0; const W = WB.World; W.forCircle(x, y, r, (tx, ty) => { if (types.indexOf(W.get(tx, ty)) >= 0) n++; }); return n; };
  const dwarfMult = K => K.race === 'dwarf' ? 1.5 : 1;

  WB.Governor = {
    ring(K) { // the wall circle around the keep, 4-connected so nobody can slip through a diagonal gap
      const out = [], seen = new Set(); let prev = null;
      for (let a = 0; a <= 720; a++) {
        const t = a / 720 * 6.2832, x = Math.round(K.keep.x + KC.RING * Math.cos(t)), y = Math.round(K.keep.y + KC.RING * Math.sin(t));
        const add = (px, py) => { const key = py * 10000 + px; if (!seen.has(key)) { seen.add(key); out.push({ x: px, y: py }); } };
        if (prev && prev.x !== x && prev.y !== y) add(x, prev.y);
        add(x, y); prev = { x, y };
      }
      return out;
    },

    fits(type, x, y) {
      switch (type) {
        case 'woodcutter': return near(x, y, 4, [T.FOREST]) >= 4;
        case 'quarry': return near(x, y, 3, [T.MOUNTAIN, T.HILL]) >= 3;
        case 'mine': return near(x, y, 3, [T.MOUNTAIN]) >= 2;
        case 'farm': case 'hopfarm': return near(x, y, 2, [T.GRASS]) >= 11;
        case 'orchard': case 'dairy': return near(x, y, 2, [T.GRASS]) >= 10;
        default: return true;
      }
    },
    site(K, type) { // nearest valid tile to the keep for this kind of building
      const B = WB.Buildings, inside = INSIDE.indexOf(type) >= 0, maxR = inside ? KC.RING - 2 : Math.floor(K.radius) - 2;
      let best = null, bs = 1e9;
      for (let dy = -maxR; dy <= maxR; dy++) for (let dx = -maxR; dx <= maxR; dx++) {
        const d = Math.hypot(dx, dy);
        if (d < 5 || d > maxR || (!inside && d > KC.RING - 1.2 && d < KC.RING + 1.2)) continue;
        const x = K.keep.x + dx, y = K.keep.y + dy;
        if (inside && ((x + y) & 1)) continue; // leave walking gaps
        if (!B.free(type, x, y, K.id, 1) || !this.fits(type, x, y)) continue;
        const s = d + Math.random() * 3;
        if (s < bs) { bs = s; best = { x, y }; }
      }
      return best;
    },

    decide(K) {
      const S = K.stock, ruler = WB.Kingdoms.person(K.rulerId), pop = K.pop, has = WB.Kingdoms.has.bind(WB.Kingdoms);
      if (K.taxCd > 0) K.taxCd--;
      else {
        const top = Math.max(1, Math.min(3, 2 + (has(ruler, 'greedy') ? 1 : has(ruler, 'kind') ? -1 : 0)));
        if (K.popularity > 72 && K.tax < top) { K.tax++; K.taxCd = 5; }
        else if (K.popularity < 38 && K.tax > 0) { K.tax--; K.taxCd = 5; }
      }
      const food = S.bread + S.apples + S.dairy;
      K.ration = food > pop * 12 ? 2 : food < pop * 3 ? 0 : 1;
      K.doing = K.wars.size ? 'At war' : 'Growing';
      this.jobs(K); this.recruit(K); this.walls(K); this.build(K); this.diplomacy(K);
    },

    jobs(K) {
      const idle = WB.Creatures.list.filter(c => c.k === K.id && !c.dead && !c.role && !c.job && c.age >= c.def.breedAge * 0.4);
      if (!idle.length) return;
      for (const t of ['farm', 'mill', 'bakery', 'orchard', 'dairy', 'woodcutter', 'hopfarm', 'brewery', 'inn', 'quarry', 'mine']) {
        for (const b of K.blds) {
          if (b.type !== t || !b.done) continue;
          const w = K.work.get(b.id); let free = BD[t].slots - (w ? w.n : 0);
          while (free > 0 && idle.length) {
            let bi = 0, bd = 1e9;
            idle.forEach((c, i) => { const d = Math.abs(c.x - b.x) + Math.abs(c.y - b.y); if (d < bd) { bd = d; bi = i; } });
            idle.splice(bi, 1)[0].job = b.id; free--;
          }
        }
      }
    },

    recruit(K) {
      const barracks = K.blds.find(b => b.type === 'barracks' && b.done);
      if (!barracks) return;
      const S = K.stock, war = K.wars.size > 0 || K.rage > 0, C = WB.Creatures;
      if (K.soldiers < Math.floor(K.pop * (war ? 0.35 : 0.16)) && S.gold >= 6) {
        const c = C.list.find(o => o.k === K.id && !o.dead && !o.role && o.id !== K.rulerId && o.age >= o.def.breedAge * 0.4);
        if (c) {
          if (S.iron >= 1 && Math.random() < (K.race === 'elf' ? 0.35 : 0.65)) { S.iron -= 1; S.gold -= 6; c.role = 'swordsman'; }
          else if (S.wood >= 2) { S.wood -= 2; S.gold -= 5; c.role = 'archer'; }
          if (c.role) c.job = 0;
        }
      }
      if (war && K.pop >= 24) {
        const rams = C.list.filter(o => o.k === K.id && o.role === 'ram').length, cats = C.list.filter(o => o.k === K.id && o.role === 'catapult').length;
        let u = null;
        if (rams < 2 && S.wood >= 6 && S.gold >= 10) { u = C.spawn('ram', barracks.x, barracks.y, true, true); if (u) { S.wood -= 6; S.gold -= 10; u.role = 'ram'; } }
        else if (cats < 1 && rams >= 1 && S.wood >= 8 && S.stone >= 4 && S.gold >= 14) { u = C.spawn('catapult', barracks.x, barracks.y, true, true); if (u) { S.wood -= 8; S.stone -= 4; S.gold -= 14; u.role = 'catapult'; } }
        if (u) u.k = K.id;
      }
    },

    build(K) {
      if (K.blds.filter(b => !b.done).length >= 2) return;
      const S = K.stock, pop = K.pop, n = t => count(K, t), want = [], war = K.wars.size > 0;
      if (K.housing < pop + 4) want.push('house');
      if (n('woodcutter') < 1 + Math.floor(pop / 12)) want.push('woodcutter');
      if (n('farm') < 1 + Math.floor(pop / 8)) want.push('farm');
      if (n('farm') >= 2 && !n('mill')) want.push('mill');
      if (n('mill') && !n('bakery')) want.push('bakery');
      if (pop >= 12 && n('orchard') < 1 + Math.floor(pop / 30)) want.push('orchard');
      if (pop >= 14 && !n('dairy') && WB.Creatures.list.filter(c => c.type === 'cow' && Math.abs(c.x - K.keep.x) < 25 && Math.abs(c.y - K.keep.y) < 25).length >= 2) want.push('dairy');
      if (pop >= 12 && !n('hopfarm')) want.push('hopfarm');
      if (n('hopfarm') && !n('brewery')) want.push('brewery');
      if (n('brewery') && !n('inn')) want.push('inn');
      if (pop >= 12 && !n('quarry')) want.push('quarry');
      if (pop >= 25 && !n('mine')) want.push('mine');
      if (pop >= 25 && !n('church')) want.push('church');
      if ((pop >= 14 || war) && !n('barracks')) want.push('barracks');
      if (pop >= 12 && !n('stockpile') || (S.wood > (KC.CAP_BASE + KC.CAP_STOCK * n('stockpile')) * 0.85 && n('stockpile') < 3)) want.push('stockpile');
      if (pop >= 15 && n('granary') < 1 + Math.floor(pop / 50)) want.push('granary');
      if (K.noSite.quarry && S.stone < 40 && S.gold >= 30) { S.stone += 10; S.gold -= 30; } // no rock nearby: buy stone from merchants
      for (const t of want) {
        if (!can(K, t) || (K.noSite[t] && WB.Kingdoms.sec - K.noSite[t] < 30)) continue;
        const s = this.site(K, t);
        if (!s) { K.noSite[t] = WB.Kingdoms.sec; continue; }
        if (WB.Buildings.place(K, t, s.x, s.y, false)) { pay(K, t); K.doing = 'Building a ' + BD[t].label.toLowerCase(); return; }
      }
    },

    walls(K) { // castle stages: 1 wooden palisade, 2 stone walls and gates, 3 towers
      const S = K.stock, B = WB.Buildings, pop = K.pop, f = K.wars.size ? 0.6 : 1, m = dwarfMult(K), log = WB.Kingdoms.log.bind(WB.Kingdoms);
      if (K.stage === 0) {
        if (pop >= 12 * f && S.wood >= 25) { K.stage = 1; K.ring = this.ring(K); log(K.name + ' began building a wooden palisade.', K.id); }
        return;
      }
      if (!K.ring) K.ring = this.ring(K);
      let placed = 0, missing = 0, up = 0;
      for (const t of K.ring) {
        const b = B.at(t.x, t.y);
        if (!b) {
          if (!B.free('wall', t.x, t.y, K.id)) continue; // water, lava, someone else's land: nothing to build
          const stone = K.stage >= 2;
          if (placed < 6 && S[stone ? 'stone' : 'wood'] >= 1) { B.place(K, 'wall', t.x, t.y, true, stone ? 'stone' : 'wood'); S[stone ? 'stone' : 'wood'] -= 1; placed++; } else missing++;
        } else if (K.stage >= 2 && b.type === 'wall' && b.mat === 'wood') {
          if (up < 6 && S.stone >= 1) { b.mat = 'stone'; b.max = 200 * m; b.hp = Math.min(b.max, b.hp + 140 * m); S.stone -= 1; up++; } else missing++;
        }
      }
      if (K.stage === 1) { if (!missing && pop >= 28 * f && S.stone >= 40) { K.stage = 2; log(K.name + ' began building stone walls and gates.', K.id); } return; }
      if (!K.gates && S.wood >= 4) {
        for (const g of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
          let best = null, bd = 1e9;
          for (const t of K.ring) { const d = (t.x - K.keep.x - g[0] * KC.RING) ** 2 + (t.y - K.keep.y - g[1] * KC.RING) ** 2; if (d < bd) { bd = d; best = t; } }
          const b = B.at(best.x, best.y);
          if (b && b.type === 'wall') { b.type = 'gate'; b.max = 120 * m; b.hp = b.max; b.mat = 'stone'; }
          else if (!b) B.place(K, 'gate', best.x, best.y, true, 'stone');
        }
        K.gates = true; S.wood = Math.max(0, S.wood - 16);
      }
      if (K.stage === 2) { if (!missing && K.gates && pop >= 42 * f && S.stone >= 60) { K.stage = 3; log(K.name + ' began raising towers.', K.id); } return; }
      for (let i = 0; i < K.ring.length; i += 12) {
        const t = K.ring[i], b = B.at(t.x, t.y);
        if (b && b.type === 'wall' && S.stone >= 10) { b.type = 'tower'; b.max = 250 * m; b.hp = b.max; b.mat = 'stone'; S.stone -= 10; break; }
      }
    },

    diplomacy(K) {
      const KS = WB.Kingdoms;
      for (const O of KS.list()) {
        if (O === K) continue;
        const d = Math.hypot(O.keep.x - K.keep.x, O.keep.y - K.keep.y), r = KS.relation(K.id, O.id);
        if (K.wars.has(O.id)) { const dur = KS.sec - (K.warT[O.id] || 0); if (r > -25 || dur > 600 || (K.soldiers === 0 && O.soldiers === 0 && dur > 90)) WB.War.peace(K, O); }
        else if (d < 110 && r <= -60 && K.soldiers >= 4 && K.soldiers >= O.soldiers * 0.6) WB.War.declare(K, O);
      }
    }
  };
})();
