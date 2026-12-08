/* world/worldgen.js - turns (preset, seed) into a filled WB.World. Same input = same world.
   Each seed also bends the preset a little (feature size, sea level), so maps differ. */
(function () {
  const C = WB.Config, T = WB.T, U = WB.Util, N = WB.Noise, clamp = U.clamp;
  const isHigh = t => t === T.MOUNTAIN || t === T.SNOW || t === T.HILL;

  WB.WorldGen = {
    generate(presetId, seedStr, attempt) {
      const seed = U.hashString(String(seedStr));
      if (presetId === 'random') {
        const ids = Object.keys(WB.Presets).filter(k => k !== 'random');
        presetId = ids[(U.rng(seed)() * ids.length) | 0];
      }
      const base = WB.Presets[presetId], jr = U.rng(seed ^ 0xabcdef);
      const p = Object.assign({}, base, { scale: base.scale * (0.8 + jr() * 0.5), sea: base.sea + (jr() - 0.5) * 0.05 });
      const size = C.WORLD_SIZE;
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
      let mountains = 0;
      for (let i = 0; i < tiles.length; i++) if (tiles[i] === T.MOUNTAIN) mountains++;
      if (mountains < 300 && (attempt || 0) < 3) return this.generate(presetId, seedStr + '*', (attempt || 0) + 1); // rare flat world: same seed always retries the same way
      this.placeVolcanoes(p.volcanoes || 0, seed);
      return presetId;
    },

    placeVolcanoes(count, seed) { // on inland mountain tops, spaced apart
      const W = WB.World, size = W.size, r = U.rng(seed ^ 0x51ed), inner = [], loose = [], picks = [];
      for (let y = 6; y < size - 6; y += 2) for (let x = 6; x < size - 6; x += 2) {
        if (W.tiles[y * size + x] !== T.MOUNTAIN) continue;
        loose.push({ x, y }); // any mountain tile, used when no wide range exists
        if (isHigh(W.get(x + 3, y)) && isHigh(W.get(x - 3, y)) && isHigh(W.get(x, y + 3)) && isHigh(W.get(x, y - 3))) inner.push({ x, y });
      }
      const cand = inner.length >= count ? inner : loose;
      for (let i = 0; i < 400 && picks.length < count && cand.length; i++) {
        const c = cand[(r() * cand.length) | 0];
        if (picks.every(p => Math.hypot(p.x - c.x, p.y - c.y) > 45)) picks.push(c);
      }
      for (const p of picks) this.buildVolcano(p.x, p.y, 5 + ((r() * 3) | 0));
    },

    buildVolcano(x, y, R) { // lava crater, mountain cone, hill skirt
      const W = WB.World;
      W.forCircle(x, y, R + 1, (tx, ty) => {
        const wob = ((((tx * 73856093) ^ (ty * 19349663)) & 15) / 16 - 0.5) * 1.4;
        const d = Math.hypot(tx - x, ty - y) + wob;
        if (d < 1.6) W.set(tx, ty, T.LAVA);
        else if (d < R * 0.55) W.set(tx, ty, T.MOUNTAIN);
        else if (d < R && W.get(tx, ty) !== T.LAVA) W.set(tx, ty, T.HILL);
      });
    }
  };
})();
