/* sim/creatures.js - animals and villagers. Each tick a creature checks, in order: dying, lava/fire
   nearby (flee), things it fears, foes (fight), food (hunt or graze), a mate (breed), then wanders.
   Stats live in config/creatures.js. A spatial grid keeps neighbour searches cheap. */
(function () {
  const T = WB.T, CELL = 8;
  const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const sign = Math.sign;
  let nextId = 1;

  WB.Creatures = {
    list: [], cells: [], used: [], gw: 0, counts: {}, lastD: 0,

    reset() { this.list = []; this.counts = {}; nextId = 1; },

    passable(def, x, y, c) {
      const t = WB.World.get(x, y);
      if (t < 0) return false;
      if (def.water) return t === T.DEEP || t === T.WATER;
      if (t === T.DEEP || t === T.WATER || t === T.LAVA || t === T.FIRE) return false;
      if (t === T.MOUNTAIN && !def.mountain) return false;
      const b = WB.Buildings.at(x, y); // walls, gates, towers and keeps only let their own kingdom through
      return !(b && WB.Buildings.solid(b) && !(c && c.k === b.k));
    },

    spawn(type, x, y, adult, birth) {
      const def = WB.CreatureTypes[type];
      if (!def || this.list.length >= WB.Config.CREATURE_MAX || (this.counts[type] || 0) >= def.cap || !this.passable(def, x, y)) return null;
      const c = { id: nextId++, type, def, x, y, rx: x, ry: y, hp: def.hp, hunger: 0, cd: 0, face: 1, moving: false, dir: 0, dead: false, name: '', traits: null, k: 0, role: null, job: 0, fleeTo: null, stay: 0,
        age: adult ? def.breedAge + ((Math.random() * def.breedAge * 0.5) | 0) : 0 };
      this.list.push(c);
      if (def.diet === 'both') WB.Kingdoms.initPerson(c);
      this.counts[type] = (this.counts[type] || 0) + 1;
      if (!birth && WB.History.rec) WB.History.rec.spawned.push(c);
      return c;
    },
    restore(rows) { // rebuild creatures from a saved game (older saves have shorter rows)
      for (const r of rows) {
        const def = WB.CreatureTypes[r[0]]; if (!def) continue;
        const id = r[8] || nextId; if (id >= nextId) nextId = id + 1;
        this.list.push({ id, type: r[0], def, x: r[1], y: r[2], rx: r[1], ry: r[2], hp: r[3], age: r[4], hunger: r[5], cd: r[6], face: r[7], moving: false, dir: 0, dead: false,
          name: r[9] || '', traits: r[10] || null, k: r[11] || 0, role: r[12] || null, job: r[13] || 0, fleeTo: null, stay: 0 });
        this.counts[r[0]] = (this.counts[r[0]] || 0) + 1;
      }
    },
    kill(c) { if (!c.dead) { c.dead = true; this.counts[c.type]--; if (c.k) WB.Kingdoms.onDeath(c); } },
    remove(c) { this.kill(c); const i = this.list.indexOf(c); if (i >= 0) this.list.splice(i, 1); },
    killInCircle(x, y, r) {
      const r2 = r * r;
      for (const c of this.list) { const dx = c.x - x, dy = c.y - y; if (dx * dx + dy * dy <= r2) this.kill(c); }
      this.list = this.list.filter(c => !c.dead);
    },
    animate(dt) { // smooth on-screen movement between tile steps
      const k = Math.min(1, dt * 12);
      for (const c of this.list) { c.rx += (c.x - c.rx) * k; c.ry += (c.y - c.ry) * k; }
    },

    /* ---------- simulation ---------- */
    buildCells() { // spatial grid for neighbour searches; only the cells in use are cleared
      this.gw = Math.ceil(WB.World.size / CELL);
      if (this.cells.length !== this.gw * this.gw) { this.cells = Array.from({ length: this.gw * this.gw }, () => []); this.used = []; }
      for (const i of this.used) this.cells[i].length = 0;
      this.used.length = 0;
      for (const c of this.list) if (!c.dead) { const i = (c.y >> 3) * this.gw + (c.x >> 3), a = this.cells[i]; if (!a.length) this.used.push(i); a.push(c); }
    },
    nearest(c, r, pred) {
      const gw = this.gw, x0 = Math.max(0, (c.x - r) >> 3), x1 = Math.min(gw - 1, (c.x + r) >> 3);
      const y0 = Math.max(0, (c.y - r) >> 3), y1 = Math.min(gw - 1, (c.y + r) >> 3);
      let best = null, bd = r * r + 1;
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) for (const o of this.cells[cy * gw + cx]) {
        if (o === c || o.dead || !pred(o)) continue;
        const dx = o.x - c.x, dy = o.y - c.y, d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = o; }
      }
      this.lastD = bd;
      return best;
    },
    crowded(c) {
      const gw = this.gw, cx = c.x >> 3, cy = c.y >> 3; let n = 0;
      for (let y = Math.max(0, cy - 1); y <= Math.min(gw - 1, cy + 1); y++) for (let x = Math.max(0, cx - 1); x <= Math.min(gw - 1, cx + 1); x++)
        for (const o of this.cells[y * gw + x]) if (o.type === c.type) n++;
      return n > 14;
    },
    hazard(x, y) { // nearest lava or fire within 3 tiles
      const W = WB.World; let best = null, bd = 99;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const t = W.get(x + dx, y + dy), d = dx * dx + dy * dy;
        if ((t === T.LAVA || t === T.FIRE) && d < bd) { bd = d; best = { x: x + dx, y: y + dy }; }
      }
      return best;
    },

    move(c, dx, dy) {
      if (!dx && !dy) return false;
      const nx = c.x + dx, ny = c.y + dy;
      if (!this.passable(c.def, nx, ny, c)) return false;
      c.x = nx; c.y = ny; c.moving = true;
      if (dx) c.face = dx;
      return true;
    },
    stepToward(c, tx, ty) { const dx = sign(tx - c.x), dy = sign(ty - c.y); return this.move(c, dx, dy) || this.move(c, dx, 0) || this.move(c, 0, dy); },
    stepAway(c, tx, ty) {
      let dx = -sign(tx - c.x), dy = -sign(ty - c.y);
      if (!dx && !dy) dx = 1;
      if (this.move(c, dx, dy) || this.move(c, dx, 0) || this.move(c, 0, dy)) return true;
      const d = DIRS8[(Math.random() * 8) | 0];
      return this.move(c, d[0], d[1]);
    },
    chance(c, bonus) { return Math.random() < Math.min(1, c.def.speed + bonus); },

    engage(c, o, hunt) { // chase, then bite or strike when adjacent
      const dx = o.x - c.x, dy = o.y - c.y;
      if (dx * dx + dy * dy <= (c.role === 'archer' ? 25 : 2)) {
        if (Math.random() < 0.15) {
          o.hp -= c.def.dmg * (0.5 + Math.random()) * (c.k ? WB.Kingdoms.combatMult(c) : 1);
          WB.Fx.spark(o.x + 0.5, o.y + 0.5, c.k ? '#ffd43b' : '#e5432b', 3);
          if (o.hp <= 0) { WB.Fx.spark(o.x + 0.5, o.y + 0.5, '#e5432b', 10); this.kill(o); if (hunt || c.def.diet === 'meat') c.hunger = Math.max(0, c.hunger - 200); }
        }
      } else if (this.chance(c, 0.3) && !this.stepToward(c, o.x, o.y) && c.k) WB.Kingdoms.steer(c); // blocked by a wall: hack at it
    },

    breed(c, m) {
      if (this.crowded(c)) return;
      const d = DIRS8[(Math.random() * 8) | 0];
      const kid = this.spawn(c.type, c.x + d[0], c.y + d[1], false, true);
      if (kid) { if (c.k) kid.k = c.k; c.cd = m.cd = 250; c.hunger += 20; m.hunger += 20; }
    },

    think(c) {
      const W = WB.World, def = c.def;
      c.age++; c.hunger += c.k ? 0.25 * WB.Kingdoms.hungerRate(c) : 0.25; if (c.cd > 0) c.cd--;
      if (def.siege) c.hunger = 0;
      c.moving = false;
      const t = W.get(c.x, c.y);
      if (def.water) { if (t !== T.WATER && t !== T.DEEP) c.hp -= 2; }
      else if (t === T.LAVA || t === T.FIRE) c.hp = 0;
      else if (t === T.DEEP || t === T.WATER) c.hp -= 3; // drowning
      if (c.hunger > 400) c.hp -= 0.5; // starving
      else if (c.hp < def.hp && c.hunger < 100 && (c.age & 7) === 0) c.hp = Math.min(def.hp, c.hp + 0.5);
      if (c.age > def.maxAge || c.hp <= 0) { this.kill(c); return; }
      if (c.k && c.hunger > 150) WB.Kingdoms.feed(c); // citizens eat from their kingdom's stores

      if (!def.water) { const hz = this.hazard(c.x, c.y); if (hz) { if (this.chance(c, 0.5)) this.stepAway(c, hz.x, hz.y); return; } }
      if (def.siege) { if (c.k) WB.Kingdoms.steer(c); return; }
      if (def.fear.length) { const f = this.nearest(c, 5, o => def.fear.includes(o.type)); if (f) { if (this.chance(c, 0.4)) this.stepAway(c, f.x, f.y); return; } }
      if (c.k) { // citizens: soldiers fight wolves and enemy kingdoms, civilians fight wolves and flee soldiers
        const h = this.nearest(c, 7, o => o.type === 'wolf' || WB.War.hostile(c, o));
        if (h) {
          if (!c.role && h.type !== 'wolf') { if (this.chance(c, 0.4)) this.stepAway(c, h.x, h.y); return; }
          const ignore = c.role && h.type !== 'wolf' && !h.role && (h.x - c.x) ** 2 + (h.y - c.y) ** 2 > 9; // soldiers keep pressing the siege
          if (!ignore) { this.engage(c, h, false); return; }
        }
      } else if (def.foes.length) { const f = this.nearest(c, 6, o => def.foes.includes(o.type)); if (f) { this.engage(c, f, false); return; } }
      if (c.hunger > 100 && !c.k) {
        // villagers forage first and only hunt when really hungry; predators hunt as soon as they are hungry
        if (def.prey.length && c.hunger > (def.diet === 'both' ? 200 : 100)) { const p = this.nearest(c, 10, o => def.prey.includes(o.type)); if (p) { this.engage(c, p, true); return; } }
        if ((def.diet === 'grass' || def.diet === 'both') && (t === T.GRASS || t === T.FOREST)) { c.hunger = def.diet === 'grass' ? 0 : c.hunger - 2; return; }
      }
      if (c.cd <= 0 && c.hunger < 80 && c.age >= def.breedAge && (this.counts[c.type] || 0) < def.cap && (!c.k || WB.Kingdoms.canBreed(c))) {
        const m = this.nearest(c, 6, o => o.type === c.type && o.cd <= 0 && o.age >= def.breedAge && o.hunger < 80);
        if (m) {
          if (this.lastD <= 4) { this.breed(c, m); return; }
          if (this.chance(c, 0)) { this.stepToward(c, m.x, m.y); return; }
        }
      }
      if ((c.k || c.fleeTo || def.diet === 'both') && WB.Kingdoms.steer(c)) return;
      if (Math.random() < def.speed) { // wander
        if (Math.random() < 0.25) c.dir = (Math.random() * 8) | 0;
        const d = DIRS8[c.dir];
        if (!this.move(c, d[0], d[1])) c.dir = (Math.random() * 8) | 0;
      }
    },

    tick() {
      const L = this.list;
      if (!L.length) return;
      this.buildCells();
      for (let i = 0; i < L.length; i++) if (!L[i].dead) this.think(L[i]);
      this.list = L.filter(c => !c.dead);
    }
  };
  WB.Sim.register(() => WB.Creatures.tick());
})();
