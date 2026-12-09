/* core/history.js - undo. One action = everything changed between pointer down and pointer up,
   plus whatever its effects do afterwards: fire spread and lava flows are tagged with the action
   that started them, so undo restores those tiles too and stops the effect from spreading further. */
WB.History = {
  rec: null,                 // action being recorded while the pointer is down
  attr: null,                // action a running effect belongs to (set by sim ticks)
  NONE: { live: false },     // sim work that belongs to no undoable action
  stack: [], onChange: null,

  begin() { this.rec = { idx: new Map(), spawned: [], live: true }; },
  note(i, old) {
    const r = this.attr || this.rec;
    if (r && r.live && !r.idx.has(i)) r.idx.set(i, old);
  },
  end() {
    const r = this.rec; this.rec = null;
    if (!r) return;
    if (!r.idx.size && !r.spawned.length) { r.live = false; return; }
    this.stack.push(r);
    if (this.stack.length > WB.Config.HISTORY_MAX) this.stack.shift().live = false;
    this.changed();
  },
  undo() {
    const r = this.stack.pop();
    if (!r) return false;
    r.live = false;
    const W = WB.World, T = WB.T, size = W.size;
    this.rec = null; this.attr = null; // restoring must not be recorded
    WB.Fire.cancel(r); WB.Volcano.cancel(r);
    for (const [i, old] of r.idx) {
      const x = i % size, y = (i / size) | 0;
      if (old === T.FIRE) { W.set(x, y, T.FOREST); WB.Fire.ignite(x, y); } else W.set(x, y, old);
    }
    for (const c of r.spawned) WB.Creatures.remove(c);
    WB.Fx.flashScreen(0.12);
    this.changed();
    return true;
  },
  clear() { for (const r of this.stack) r.live = false; this.stack.length = 0; this.rec = null; this.attr = null; this.changed(); },
  changed() { if (this.onChange) this.onChange(this.stack.length); }
};
