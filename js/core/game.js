/* core/game.js - startup, new-world flow and the main loop. */
WB.Game = {
  last: 0,
  init() {
    WB.Renderer.init();
    WB.Input.init(WB.Renderer.canvas);
    WB.UI.init();
    WB.HUD.init();
    this.newWorld(WB.State.preset, '');
    requestAnimationFrame(t => this.frame(t));
  },
  newWorld(preset, seedStr) {
    const seed = seedStr || WB.Util.randomSeed();
    WB.State.worldPreset = WB.WorldGen.generate(preset, seed);
    WB.State.seed = seed;
    WB.UI.setSeed(seed);
    WB.Fire.reset(); WB.Volcano.reset(); WB.Creatures.reset(); WB.Kingdoms.reset(); WB.Buildings.reset(); WB.History.clear(); WB.Fx.clear();
    WB.Renderer.newWorld(); WB.Nav.reset();
    WB.Camera.fitWorld();
  },
  frame(now) {
    const dt = Math.min(0.1, (now - this.last) / 1000 || 0);
    this.last = now;
    const sdt = dt * WB.State.speed; // game speed scales the simulation and the day cycle only
    WB.State.time += sdt;
    WB.State.animTime += dt;
    WB.Input.tick(dt);
    WB.Sim.update(sdt);
    WB.Creatures.animate(dt * Math.max(1, WB.State.speed));
    WB.Fx.update(dt);
    WB.Renderer.draw();
    requestAnimationFrame(t => this.frame(t));
  }
};
