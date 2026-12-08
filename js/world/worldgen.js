/* world/worldgen.js - turns (preset, seed) into a filled WB.World. Same input = same world. */
(function () {
  const C = WB.Config, T = WB.T, U = WB.Util, N = WB.Noise, clamp = U.clamp;

  WB.WorldGen = {
    generate(presetId, seedStr) {
      const seed = U.hashString(String(seedStr));
      if (presetId === 'random') {
        const ids = Object.keys(WB.Presets).filter(k => k !== 'random');
        presetId = ids[(U.rng(seed)() * ids.length) | 0];
      }
      const p = WB.Presets[presetId], size = C.WORLD_SIZE;
      WB.World.create(size);
      const tiles = WB.World.tiles;
      const nH = N.create(seed), nM = N.create(seed ^ 0x9e3779b9);

      for (let y = 0; y < size; y++) {
        const ny = y / size, polar = Math.abs(ny - 0.5) * 2;
        for (let x = 0; x < size; x++) {
          const nx = x / size;
          let h = N.fbm(nH, x / p.scale, y / p.scale, p.oct);
          h = clamp((h - 0.5) * p.contrast + 0.5, 0, 1);
          if (p.radial) {
            const d = Math.hypot(nx - 0.5, ny - 0.5);
            h = h * 0.6 + (1 - clamp((d - 0.12) / 0.38, 0, 1)) * 0.4;
          }
          const edge = Math.min(nx, 1 - nx, ny, 1 - ny); // keep the border as ocean
          if (edge < 0.07) h -= (0.07 - edge) / 0.07 * 0.35;

          const elev = (h - p.sea) * p.relief;
          let t;
          if (h < p.sea - 0.2) t = T.DEEP;
          else if (h < p.sea) t = T.WATER;
          else if (elev < 0.035) t = T.SAND;
          else if (polar > 0.9 || elev > 0.4) t = T.SNOW;
          else if (elev > 0.28) t = T.MOUNTAIN;
          else if (elev > 0.19) t = T.HILL;
          else {
            const m = N.fbm(nM, x / 60, y / 60, 4);
            if (m < 0.4 && polar < 0.65) t = T.DESERT;
            else if (m > 0.52 && polar < 0.8) t = T.FOREST;
            else t = T.GRASS;
          }
          tiles[y * size + x] = t;
        }
      }
      return presetId;
    }
  };
})();
