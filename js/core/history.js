/* core/history.js - undo. One action = everything changed between pointer down and pointer up.
   Restores terrain and removes creatures spawned in that action. Ongoing fire and lava are not rewound. */
WB.History = {
  rec: null, stack: [],
  begin() { this.rec = { idx: new Map(), spawned: [] }; },
  note(i, old) { if (!this.rec.idx.has(i)) this.rec.idx.set(i, old); },
  end() {
    const r = this.rec; this.rec = null;
    if (!r || (!r.idx.size && !r.spawned.length)) return;
    this.stack.push(r);
    if (this.stack.length > WB.Config.HISTORY_MAX) this.stack.shift();
  },
  undo() {
    const r = this.stack.pop();
    if (!r) return false;
    const W = WB.World, T = WB.T, size = W.size;
    this.rec = null; // restoring must not be recorded
    for (const [i, old] of r.idx) {
      const x = i % size, y = (i / size) | 0;
      if (old === T.FIRE) { W.set(x, y, T.FOREST); WB.Fire.ignite(x, y); } else W.set(x, y, old);
    }
    for (const c of r.spawned) WB.Creatures.remove(c);
    return true;
  },
  clear() { this.stack.length = 0; this.rec = null; }
};
