/* ui/panels.js - the inspect sheet (kingdom, character, building), the kingdom list and the history log.
   With no tool selected, tap a keep for its kingdom, a creature for its character sheet. */
(function () {
  const KC = WB.KC, $ = id => document.getElementById(id);
  const day = t => Math.floor(t / WB.Config.DAY_LENGTH_S);
  const bar = (v, max, col) => '<div class="bar"><i style="width:' + Math.max(0, Math.min(100, v / max * 100)) + '%;background:' + col + '"></i></div>';
  const kv = (k, v) => '<div class="kv"><span>' + k + '</span><b>' + v + '</b></div>';
  const swatch = id => '<span class="swatch" style="background:' + WB.Kingdoms.css(id) + '"></span>';
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  WB.Panels = {
    cur: null,
    init() { $('sheet-close').onclick = () => this.close(); setInterval(() => this.refresh(), 500); },

    tap(sx, sy) {
      const w = WB.Camera.toWorld(sx, sy), reach = Math.max(1.2, 16 / WB.Camera.zoom);
      const pick = (r) => { let best = null, bd = r; for (const c of WB.Creatures.list) { if (c.dead) continue; const d = Math.hypot(c.rx + 0.5 - w.x, c.ry + 0.5 - w.y); if (d < bd) { bd = d; best = c; } } return best; };
      const near = pick(reach * 0.6);
      if (near) { this.show('person', near); return; }
      for (const K of WB.Kingdoms.map.values()) if (Math.hypot(K.keep.x + 0.5 - w.x, K.keep.y + 0.5 - w.y) <= reach + 1.5) { this.show('kingdom', K); return; }
      const best = pick(reach);
      if (best) { this.show('person', best); return; }
      const b = WB.Buildings.at(Math.floor(w.x), Math.floor(w.y));
      if (b) { this.show('building', b); return; }
      this.close();
    },
    show(type, ref) { this.cur = { type, ref }; $('sheet').hidden = false; this.refresh(); },
    close() { this.cur = null; $('sheet').hidden = true; },

    refresh() {
      if (!this.cur || $('sheet').hidden) return;
      const { type, ref } = this.cur;
      if ((type === 'kingdom' && !WB.Kingdoms.map.has(ref.id)) || (type === 'person' && ref.dead) || (type === 'building' && !WB.Buildings.list.has(ref.id))) { this.close(); return; }
      const out = type === 'kingdom' ? this.kingdom(ref) : type === 'person' ? this.person(ref) : this.building(ref);
      $('sheet-title').innerHTML = out.title; $('sheet-body').innerHTML = out.body;
    },

    kingdom(K) {
      const KS = WB.Kingdoms, ruler = KS.person(K.rulerId), S = K.stock, p = Math.round(K.popularity);
      const f = n => Math.floor(S[n]);
      const rels = KS.list().filter(o => o !== K).map(o => ({ o, r: Math.round(KS.relation(K.id, o.id)) })).sort((a, b) => Math.abs(b.r) - Math.abs(a.r)).slice(0, 6);
      const ev = KS.events.filter(e => e.a === K.id || e.b === K.id).slice(0, 3);
      const body =
        kv('Now', K.alert ? '<span style="color:#ff6a4a">' + K.alert + '</span>' : K.doing) +
        kv('Ruler', ruler ? ruler.name + (ruler.traits ? ' (' + ruler.traits.join(', ') + ')' : '') : 'none') +
        kv('Age', day(K.age * 1) + ' days') + kv('Season', KC.SEASONS[WB.Economy.season()]) + kv('Castle stage', K.stage) +
        kv('Population', K.pop + ' of ' + K.housing + ' housing') + kv('Soldiers', K.soldiers + (K.siege ? ' + ' + K.siege + ' siege engines' : '')) +
        kv('Popularity', p + '%') + bar(p, 100, p > 60 ? '#5cc24a' : p > 30 ? '#ffd43b' : '#e5432b') +
        kv('Tax / rations', KC.TAX_NAMES[K.tax] + ' / ' + KC.RATION_NAMES[K.ration]) +
        (K.bless > 0 ? kv('Blessed', K.bless + 's') : '') + (K.curse > 0 ? kv('Cursed', K.curse + 's') : '') + (K.rage > 0 ? kv('Raging', K.rage + 's') : '') +
        '<div class="grid">' + ['wood', 'stone', 'iron', 'wheat', 'flour', 'bread', 'apples', 'dairy', 'hops', 'ale', 'gold'].map(n => '<span>' + cap(n) + ' <b>' + f(n) + '</b></span>').join('') + '</div>' +
        '<div class="sub">Relations</div>' + (rels.length ? rels.map(x => '<div class="kv"><span>' + swatch(x.o.id) + x.o.name + '</span><b>' + x.r + (K.wars.has(x.o.id) ? ' war' : x.r >= 60 ? ' ally' : '') + '</b></div>').join('') : '<div class="dim">No other kingdoms yet.</div>') +
        '<div class="sub">Recent</div>' + (ev.length ? ev.map(e => '<div class="dim">' + e.text + '</div>').join('') : '<div class="dim">Quiet times.</div>');
      return { title: swatch(K.id) + K.name + ' <span class="dim">' + cap(K.race) + ' kingdom</span>', body };
    },
    person(c) {
      const K = WB.Kingdoms.get(c.k), def = c.def, secs = c.age / WB.Config.TICK_HZ, job = c.job && WB.Buildings.list.get(c.job);
      const action = c.role === 'ram' || c.role === 'catapult' ? 'Siege engine' : c.role ? cap(c.role) : job ? 'Works at the ' + WB.BUILD[job.type].label.toLowerCase() : c.fleeTo ? 'Looking for a new home' : c.k ? 'Idle' : 'Wandering';
      const body = kv('Type', def.label) + (c.traits ? kv('Traits', c.traits.join(', ')) : '') + kv('Age', day(secs) + ' days') +
        kv('Health', Math.ceil(c.hp) + ' / ' + def.hp) + bar(c.hp, def.hp, '#5cc24a') +
        (def.diet === 'none' ? '' : kv('Hunger', Math.round(c.hunger)) + bar(c.hunger, 400, c.hunger > 300 ? '#e5432b' : '#ffd43b')) +
        (K ? kv('Kingdom', K.name) + kv('Role', action) : kv('Status', action)) + (K && K.rulerId === c.id ? kv('Position', 'Ruler') : '');
      return { title: (c.name || def.label) + ' <span class="dim">' + def.label + '</span>', body };
    },
    building(b) {
      const K = WB.Kingdoms.get(b.k), def = WB.BUILD[b.type], w = K && K.work.get(b.id);
      const body = kv('Kingdom', K ? K.name : 'none') + kv('Status', b.done ? 'Working' : 'Under construction ' + Math.floor(b.prog / def.time * 100) + '%') +
        kv('Health', Math.ceil(b.hp) + ' / ' + Math.round(b.max)) + bar(b.hp, b.max, '#5cc24a') + (def.slots ? kv('Workers', (w ? w.n : 0) + ' of ' + def.slots) : '');
      return { title: def.label, body };
    },

    openList() {
      const L = WB.Kingdoms.list().sort((a, b) => b.pop - a.pop);
      $('lists-title').textContent = 'Kingdoms (' + L.length + ')';
      $('lists-body').innerHTML = L.length ? L.map(K => '<div class="krow" data-id="' + K.id + '">' + swatch(K.id) + '<div class="kname"><b>' + K.name + '</b><span class="dim">' + cap(K.race) + (K.wars.size ? ', at war' : '') + '</span></div><div class="kstat">Pop ' + K.pop + '<br>Pop. ' + Math.round(K.popularity) + '%<br>Gold ' + Math.floor(K.stock.gold) + '</div></div>').join('') : '<div class="dim">No kingdoms yet. Villagers found one when six of the same race settle together.</div>';
      $('lists-body').querySelectorAll('.krow').forEach(r => { r.onclick = () => { const K = WB.Kingdoms.get(+r.dataset.id); if (K) { WB.Camera.centerOn(K.keep.x, K.keep.y); WB.HUD.closeLists(); this.show('kingdom', K); } }; });
      $('lists').hidden = false;
    },
    openLog() {
      const ev = WB.Kingdoms.events;
      $('lists-title').textContent = 'History';
      $('lists-body').innerHTML = ev.length ? ev.map(e => '<div class="evrow" data-x="' + e.x + '" data-y="' + e.y + '"><span class="dim">Day ' + (day(e.t) + 1) + '</span> ' + e.text + '</div>').join('') : '<div class="dim">Nothing has happened yet.</div>';
      $('lists-body').querySelectorAll('.evrow').forEach(r => { r.onclick = () => { if (+r.dataset.x || +r.dataset.y) { WB.Camera.centerOn(+r.dataset.x, +r.dataset.y); WB.HUD.closeLists(); } }; });
      $('lists').hidden = false;
    }
  };
})();
