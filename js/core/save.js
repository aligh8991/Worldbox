/* core/save.js - 3 manual save slots in the browser's localStorage (no autosave).
   Tiles are run-length encoded; creatures, fires, lava, kingdoms and buildings are small arrays. */
(function () {
  const VERSION = 2, SLOTS = 3, KEY = n => 'wb.save.' + n, META = n => 'wb.meta.' + n;
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = str => { const s = atob(str), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  const rle = t => {
    const out = [];
    for (let i = 0, n; i < t.length; i += n) { n = 1; while (i + n < t.length && t[i + n] === t[i] && n < 255) n++; out.push(t[i], n); }
    return Uint8Array.from(out);
  };
  const unrle = (u8, total) => {
    const t = new Uint8Array(total); let p = 0;
    for (let i = 0; i + 1 < u8.length && p < total; i += 2) { t.fill(u8[i], p, Math.min(total, p + u8[i + 1])); p += u8[i + 1]; }
    return t;
  };

  WB.Save = {
    slots: SLOTS,
    meta(n) { try { return JSON.parse(localStorage.getItem(META(n))); } catch (e) { return null; } },

    save(n) {
      const W = WB.World, S = WB.State, cam = WB.Camera;
      try {
        WB.Renderer.freshMinimap();
        const meta = { saved: Date.now(), preset: S.worldPreset, seed: S.seed, creatures: WB.Creatures.list.length, thumb: WB.Renderer.mmBase.toDataURL('image/png') };
        const data = { v: VERSION, size: W.size, preset: S.worldPreset, seed: S.seed, time: S.time, dayNight: S.dayNight,
          cam: { x: cam.x, y: cam.y, zoom: cam.zoom }, tiles: b64(rle(W.tiles)),
          creatures: WB.Creatures.list.map(c => [c.type, c.x, c.y, Math.round(c.hp * 10) / 10, c.age, Math.round(c.hunger), c.cd, c.face, c.id, c.name, c.traits, c.k, c.role, c.job]),
          fires: [...WB.Fire.fires].map(([i, f]) => [i, f.life]),
          cooling: [...WB.Volcano.cooling].map(([i, c]) => [i, c.left]),
          kingdoms: WB.Kingdoms.serialize() };
        localStorage.setItem(KEY(n), JSON.stringify(data));
        localStorage.setItem(META(n), JSON.stringify(meta));
        return { ok: true };
      } catch (e) { return { ok: false, msg: 'Could not save: browser storage is full or blocked.' }; }
    },

    load(n) {
      let d;
      try { d = JSON.parse(localStorage.getItem(KEY(n))); } catch (e) { d = null; }
      if (!d) return { ok: false, msg: 'Nothing to load in that slot.' };
      if ((d.v !== 1 && d.v !== 2) || d.size !== WB.Config.WORLD_SIZE) return { ok: false, msg: 'That save does not match this version of the game.' };
      const W = WB.World, T = WB.T, S = WB.State;
      W.create(d.size);
      W.tiles.set(unrle(unb64(d.tiles), d.size * d.size));
      WB.Nav.reset();
      WB.Fire.reset(); WB.Volcano.reset(); WB.Creatures.reset(); WB.History.clear(); WB.Fx.clear(); WB.Panels.close();
      WB.Kingdoms.restore(d.kingdoms || null);
      WB.Renderer.newWorld();
      for (const [i, life] of d.fires) if (W.tiles[i] === T.FIRE) WB.Fire.fires.set(i, { life, act: null });
      for (let i = 0; i < W.tiles.length; i++) if (W.tiles[i] === T.FIRE && !WB.Fire.fires.has(i)) W.tiles[i] = T.BURNT;
      for (const [i, left] of d.cooling) if (W.tiles[i] === T.LAVA) WB.Volcano.cooling.set(i, { left, act: null });
      WB.Creatures.restore(d.creatures);
      S.time = d.time; S.dayNight = d.dayNight; S.seed = d.seed; S.worldPreset = d.preset;
      WB.UI.setSeed(d.seed); WB.UI.setPreset(d.preset); WB.UI.refreshDayNight();
      WB.Camera.zoom = d.cam.zoom; WB.Camera.centerOn(d.cam.x, d.cam.y);
      return { ok: true };
    },

    remove(n) { try { localStorage.removeItem(KEY(n)); localStorage.removeItem(META(n)); } catch (e) { /* ignore */ } }
  };
})();
