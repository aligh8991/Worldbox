/* core/game.js - startup, new-world flow and the main loop. */
WB.Game = {
  last: 0,
  init() {
    WB.Renderer.init();
    WB.Input.init(WB.Renderer.canvas);
    WB.UI.init();
    this.newWorld(WB.State.preset, '');
    requestAnimationFrame(t => this.frame(t));
  },
  newWorld(preset, seedStr) {
    const seed = seedStr || WB.Util.randomSeed();
    WB.WorldGen.generate(preset, seed);
    WB.State.seed = seed;
    WB.UI.setSeed(seed);
    WB.Fire.reset(); WB.Volcano.reset(); WB.Creatures.reset(); WB.History.clear(); WB.Fx.clear();
    WB.Renderer.newWorld();
    WB.Camera.fitWorld();
  },
  frame(now) {
    const dt = Math.min(0.1, (now - this.last) / 1000 || 0);
    this.last = now;
    WB.State.time += dt;
    WB.Input.tick(dt);
    WB.Sim.update(dt);
    WB.Creatures.animate(dt);
    WB.Fx.update(dt);
    WB.Renderer.draw();
    requestAnimationFrame(t => this.frame(t));
  }
};
