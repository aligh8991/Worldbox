/* sim/economy.js - the Stronghold-style economy, run once per second for every kingdom:
   workers produce, mills and bakeries and breweries convert, people eat and drink,
   taxes arrive, popularity moves toward its target, newcomers arrive or leave. */
(function () {
  const KC = WB.KC, T = WB.T, R = KC.RATE, BD = WB.BUILD;
  const FLOAT = { woodcutter: '#a8743c', quarry: '#cfd4de', mine: '#9ba3b4', farm: '#e0c050', mill: '#f0e8d0', bakery: '#e0a050', orchard: '#e5432b', dairy: '#ffffff', hopfarm: '#5cc24a', brewery: '#e0a050', inn: '#ffd43b' };
  const FOOD = ['wheat', 'flour', 'bread', 'apples', 'dairy', 'hops', 'ale'];

  WB.Economy = {
    season() { return Math.floor(WB.State.time / KC.SEASON_S) % 4; },
    workMult(c) { let m = 1; if (WB.Kingdoms.has(c, 'hardworking')) m *= 1.25; else if (WB.Kingdoms.has(c, 'lazy')) m *= 0.7; return m; },

    census() { // count people per kingdom and group workers by workplace
      const K_ = WB.Kingdoms;
      for (const K of K_.map.values()) { K.pop = 0; K.soldiers = 0; K.siege = 0; K.hungry = 0; K.work = new Map(); }
      for (const c of WB.Creatures.list) {
        if (!c.k || c.dead) continue;
        const K = K_.get(c.k);
        if (!K) { c.k = 0; c.job = 0; continue; }
        if (c.role === 'ram' || c.role === 'catapult') { K.siege++; continue; }
        K.pop++;
        if (c.hunger > 300) K.hungry++;
        if (c.role) { K.soldiers++; continue; }
        if (c.job) {
          if (!WB.Buildings.list.has(c.job)) { c.job = 0; continue; }
          const w = K.work.get(c.job) || { n: 0, m: 0 }; w.n++; w.m += this.workMult(c); K.work.set(c.job, w);
        }
      }
    },

    scan(b) { // what natural resources are near this building
      const W = WB.World, res = { forest: 0, mount: 0, hill: 0, grass: 0 };
      W.forCircle(b.x, b.y, 5, (x, y) => {
        const t = W.get(x, y);
        if (t === T.FOREST) res.forest++; else if (t === T.MOUNTAIN) res.mount++; else if (t === T.HILL) res.hill++; else if (t === T.GRASS) res.grass++;
      });
      if (b.type === 'dairy') { let n = 0; for (const c of WB.Creatures.list) if (c.type === 'cow' && Math.abs(c.x - b.x) < 20 && Math.abs(c.y - b.y) < 20) n++; res.cows = n; }
      return res;
    },
    consume(b, from, to) { // use up one natural tile (a tree, a rock) near the building
      const W = WB.World; let best = null, bd = 99;
      W.forCircle(b.x, b.y, 5, (x, y) => { if (W.get(x, y) === from) { const d = (x - b.x) ** 2 + (y - b.y) ** 2; if (d < bd) { bd = d; best = [x, y]; } } });
      if (best) { W.set(best[0], best[1], to); return true; }
      return false;
    },

    tick(K) {
      const S = K.stock, W = WB.World, sea = this.season(), dwarf = K.race === 'dwarf';
      const mod = (K.bless > 0 ? 1.25 : 1) * (K.curse > 0 ? 0.7 : 1);
      let housing = 6, stockpiles = 0, granaries = 0, inns = 0, churches = 0;
      for (const b of K.blds) {
        if (!b.done) continue;
        if (b.type === 'house') housing += 4; else if (b.type === 'stockpile') stockpiles++; else if (b.type === 'granary') granaries++;
        else if (b.type === 'inn') inns++; else if (b.type === 'church') churches++;
      }
      K.housing = housing;
      for (const b of K.blds.slice()) {
        if (!b.done) { if (++b.prog >= BD[b.type].time) b.done = 1; continue; }
        const t = W.get(b.x, b.y);
        if (t === T.LAVA || t === T.WATER || t === T.DEEP) { WB.Buildings.destroy(b, 0); if (K.dead) return; continue; }
        if (t === T.FIRE && (b.hp -= 8) <= 0) { WB.Buildings.destroy(b, 0); if (K.dead) return; continue; }
        if (b.hp < b.max * 0.5 && (K.age + b.id) % 2 === 0) WB.Fx.smoke(b.x + 0.5, b.y);
        const w = K.work.get(b.id); if (!w) continue;
        const e = w.m * mod;
        if (!b.res || (K.age + b.id) % 15 === 0) b.res = this.scan(b);
        const r = b.res;
        if ((K.age + b.id) % 5 === 0) WB.Fx.float(b.x, b.y, FLOAT[b.type] || '#fff'); // a little pop-up for each delivery
        switch (b.type) {
          case 'woodcutter': if (r.forest > 0) { const q = R.wood * e * (K.race === 'elf' ? 1.25 : 1) * (sea === 3 ? 0.8 : 1); S.wood += q; b.acc += q; if (b.acc >= 10) { b.acc -= 10; this.consume(b, T.FOREST, T.GRASS); } } break;
          case 'quarry': if (r.mount + r.hill > 0) { const q = R.stone * e * (dwarf ? 1.3 : 1); S.stone += q; b.acc += q; if (b.acc >= 15) { b.acc -= 15; if (!this.consume(b, T.MOUNTAIN, T.HILL)) this.consume(b, T.HILL, T.GRASS); } } break;
          case 'mine': if (r.mount > 0) S.iron += R.iron * e * (dwarf ? 1.3 : 1); break;
          case 'farm': if (r.grass >= 4) S.wheat += R.wheat * e * [1, 1.2, 1, 0.25][sea]; break;
          case 'mill': { const q = Math.min(S.wheat, R.flour * 3 * e); S.wheat -= q; S.flour += q; break; }
          case 'bakery': { const q = Math.min(S.flour, R.bread * 3 * e); S.flour -= q; S.bread += q; break; }
          case 'orchard': if (r.grass >= 3) S.apples += R.apples * e * [0.6, 1, 2, 0][sea]; break;
          case 'dairy': if (r.cows > 0) S.dairy += R.dairy * e * Math.min(1, r.cows / 3); break;
          case 'hopfarm': if (r.grass >= 4) S.hops += R.hops * e * [1, 1, 1.3, 0.2][sea]; break;
          case 'brewery': { const q = Math.min(S.hops, R.ale * e); S.hops -= q; S.ale += q; break; }
        }
      }
      if (K.dead) return;
      const capN = KC.CAP_BASE + KC.CAP_STOCK * stockpiles, capF = KC.FOOD_CAP_BASE + KC.FOOD_CAP_GRANARY * granaries;
      S.wood = Math.min(S.wood, capN); S.stone = Math.min(S.stone, capN); S.iron = Math.min(S.iron, capN);
      for (const f of FOOD) S[f] = Math.min(S[f], capF);

      // inns serve ale
      const pop = K.pop, need = pop * 0.01;
      const served = pop && inns && S.ale >= 0.5 ? Math.min(1, inns * 12 / pop) : 0;
      S.ale = Math.max(0, S.ale - need * served);

      // popularity
      const ruler = WB.Kingdoms.person(K.rulerId);
      let target = 50 + (K.race === 'orc' ? 8 : 0) + KC.TAX_POP[K.tax] + (K.ration - 1) * 8 + 10 * served;
      let variety = 0; for (const f of ['bread', 'apples', 'dairy']) if (S[f] >= pop * 0.5 + 2) variety++;
      target += variety * 6 - (variety === 0 ? 12 : 0);
      if (churches) target += 6 + 2 * Math.min(2, churches - 1);
      if (pop > housing) target -= Math.min(15, (pop - housing) * 2);
      if (pop) target -= 30 * K.hungry / pop;
      if (WB.Kingdoms.has(ruler, 'kind')) target += 4;
      if (K.bless > 0) target += 15; if (K.curse > 0) target -= 20; if (K.rage > 0) target -= 10;
      target -= Math.min(12, K.wars.size * 4);
      K.popularity += (target - K.popularity) * 0.05;
      K.popularity = Math.max(0, Math.min(100, K.popularity));
      K.rev = K.popularity <= 3 ? K.rev + 1 : Math.max(0, K.rev - 2);
      if (K.rev >= 12) WB.Kingdoms.overthrow(K);

      // taxes and upkeep
      S.gold += pop * KC.TAX_GOLD[K.tax] * (WB.Kingdoms.has(ruler, 'greedy') ? 1.1 : 1);
      S.gold = Math.max(0, S.gold - K.soldiers * 0.015 - K.siege * 0.03);

      // newcomers and leavers
      const food = S.bread + S.apples + S.dairy;
      if (K.popularity > 58 && pop < housing && food > pop * 2 && Math.random() < 0.12) WB.Kingdoms.immigrant(K);
      if (K.popularity < 22 && pop > 4 && Math.random() < 0.06) WB.Kingdoms.emigrant(K);

      // blessings, curses, rage
      if (K.bless > 0) K.bless--;
      if (K.curse > 0) { K.curse--; if (Math.random() < 0.15) { const v = WB.Creatures.list.find(c => c.k === K.id && !c.dead && Math.random() < 0.1); if (v) v.hp -= 4; } }
      if (K.rage > 0) K.rage--;

      // territory grows with the population
      const rad = Math.min(30, 14 + 1.4 * Math.sqrt(pop));
      if (rad > K.radius + 1) { K.radius = rad; WB.Kingdoms.claim(K); }
      K.alert = pop && K.hungry > pop * 0.3 ? 'Famine' : K.popularity < 25 ? 'Unrest' : K.wars.size ? 'War' : K.rage > 0 ? 'Raging' : K.curse > 0 ? 'Cursed' : '';
      if (K.pop === 0 && K.age > 60 && K.blds.length) WB.Kingdoms.fall(K, 0);
    }
  };
})();
