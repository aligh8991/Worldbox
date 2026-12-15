/* sim/nav.js - flow-field pathfinding on a coarse grid (4x4 tiles per cell).
   A field holds the travel cost from every cell to one target; each unit just steps to its
   cheapest neighbouring cell, so a whole army shares one route (spread over a few lanes).
   Enemy walls cost extra, gates less, so routes go through gates and weak points and the units
   that are blocked know which wall to attack. Own walls are free for their own kingdom. */
(function () {
  const CELL = 4, COSTS = [0, 10, 5, 14], N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  let popV = 0, popI = 0;

  WB.Nav = {
    n: 0, walk: null, kind: null, own: null, fields: new Map(), built: 0, dirty: true,

    reset() {
      this.n = Math.ceil(WB.World.size / CELL);
      const m = this.n * this.n;
      this.walk = new Uint8Array(m); this.kind = new Uint8Array(m); this.own = new Uint8Array(m);
      this.fields.clear(); this.dirty = true;
    },
    rebuild() {
      const W = WB.World, T = WB.T, n = this.n, size = W.size, walk = this.walk, B = WB.Buildings;
      for (let cy = 0; cy < n; cy++) for (let cx = 0; cx < n; cx++) {
        let ok = 0;
        for (let j = 0; j < CELL; j++) {
          const y = cy * CELL + j; if (y >= size) continue;
          for (let i = 0; i < CELL; i++) {
            const x = cx * CELL + i; if (x >= size) continue;
            const t = W.tiles[y * size + x];
            if (t !== T.DEEP && t !== T.WATER && t !== T.LAVA && t !== T.MOUNTAIN) ok++;
          }
        }
        walk[cy * n + cx] = ok >= 8 ? 1 : 0;
      }
      this.kind.fill(0); this.own.fill(0);
      for (const b of B.list.values()) {
        if (!B.solid(b)) continue;
        const code = b.type === 'gate' ? 2 : b.type === 'wall' ? 1 : 3, fp = B.footprint(b.type, b.x, b.y);
        for (let i = 0; i < fp.length; i += 2) {
          const ci = (fp[i + 1] >> 2) * n + (fp[i] >> 2);
          if (!this.kind[ci] || code > this.kind[ci]) { this.kind[ci] = code; this.own[ci] = b.k; }
        }
      }
      this.fields.clear(); this.dirty = false; this.built = performance.now();
    },

    field(tx, ty, kid) { // cost to reach the target cell, for a unit of kingdom kid
      const n = this.n, cx = Math.max(0, Math.min(n - 1, tx >> 2)), cy = Math.max(0, Math.min(n - 1, ty >> 2));
      const key = cx + ',' + cy + ',' + kid, now = performance.now(), cached = this.fields.get(key);
      if (cached && now - cached.t < 20000) return cached.d;
      const d = new Float32Array(n * n).fill(1e9), hv = [], hi = [], walk = this.walk, kind = this.kind, own = this.own;
      const push = (v, i) => { let k = hv.length; hv.push(v); hi.push(i); while (k > 0) { const p = (k - 1) >> 1; if (hv[p] <= v) break; hv[k] = hv[p]; hi[k] = hi[p]; k = p; } hv[k] = v; hi[k] = i; };
      const pop = () => {
        popV = hv[0]; popI = hi[0];
        const v = hv.pop(), i = hi.pop(), len = hv.length;
        if (len) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= len) break; if (c + 1 < len && hv[c + 1] < hv[c]) c++; if (hv[c] >= v) break; hv[k] = hv[c]; hi[k] = hi[c]; k = c; } hv[k] = v; hi[k] = i; }
      };
      d[cy * n + cx] = 0; push(0, cy * n + cx);
      while (hv.length) {
        pop(); const v = popV, i = popI;
        if (v > d[i]) continue;
        const x = i % n, y = (i / n) | 0;
        for (let q = 0; q < 8; q++) {
          const nx = x + N8[q][0], ny = y + N8[q][1];
          if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
          const j = ny * n + nx;
          if (!walk[j]) continue;
          const k = kind[j], nv = v + (N8[q][0] && N8[q][1] ? 1.4 : 1) * (1 + (k && own[j] !== kid ? COSTS[k] : 0));
          if (nv < d[j]) { d[j] = nv; push(nv, j); }
        }
      }
      if (this.fields.size > 14) this.fields.delete(this.fields.keys().next().value);
      this.fields.set(key, { d, t: now });
      return d;
    },

    /* One step toward (tx, ty). Returns { moved, blocker } - blocker is a solid enemy building in the way. */
    advance(c, tx, ty, kid) {
      if (this.dirty && performance.now() - this.built > 2000) this.rebuild();
      const f = this.field(tx, ty, kid), n = this.n, cx = c.x >> 2, cy = c.y >> 2;
      let best = -1, bd = f[cy * n + cx];
      for (let q = 0; q < 8; q++) {
        const nx = cx + N8[q][0], ny = cy + N8[q][1];
        if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
        const dv = f[ny * n + nx];
        if (dv < bd) { bd = dv; best = ny * n + nx; }
      }
      let wx = tx, wy = ty;
      if (best >= 0) { const lane = (c.id % 5) - 2; wx = (best % n) * CELL + 2 + lane; wy = ((best / n) | 0) * CELL + 2 - lane; }
      const C = WB.Creatures, vx = wx - c.x, vy = wy - c.y, len = Math.hypot(vx, vy) || 1, dx = Math.sign(vx), dy = Math.sign(vy);
      const tries = N8.map(q => ({ q, s: (q[0] * vx + q[1] * vy) / (len * Math.hypot(q[0], q[1])) })).filter(o => o.s > 0.2).sort((a, b) => b.s - a.s); // forward-ish directions, best first
      for (const o of tries) if (C.move(c, o.q[0], o.q[1])) { c.stuck = 0; return { moved: true }; }
      const B = WB.Buildings, b = B.at(c.x + dx, c.y + dy) || B.at(c.x + dx, c.y) || B.at(c.x, c.y + dy);
      if (b && B.solid(b) && b.k !== c.k) return { moved: false, blocker: b };
      if (++c.stuck > 6) { c.stuck = 0; const q = N8[(Math.random() * 8) | 0]; C.move(c, q[0], q[1]); } // sidestep when jammed
      return { moved: false };
    }
  };
})();
