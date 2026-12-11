/* sim/sim.js - fixed-rate simulation clock. Systems (fire now; creatures, economy later)
   call WB.Sim.register(fn) and get fn(dtSeconds) once per tick. */
WB.Sim = {
  systems: [], acc: 0,
  register(fn) { this.systems.push(fn); },
  update(dt) {
    const step = 1 / WB.Config.TICK_HZ;
    this.acc += dt;
    let n = 0;
    while (this.acc >= step && n < 12) { this.acc -= step; n++; for (const s of this.systems) s(step); }
    if (n === 12) this.acc = 0; // fell behind, drop the backlog
  }
};
