/* world/world.js - the tile grid. Knows nothing about rendering or UI.
   Every write goes through set() so chunks and the minimap know to redraw. */
WB.World = {
  size: 0, tiles: null, chunks: 0, dirty: null, minimapDirty: true,

  create(size) {
    this.size = size;
    this.tiles = new Uint8Array(size * size);
    this.chunks = Math.ceil(size / WB.Config.CHUNK);
    this.dirty = new Uint8Array(this.chunks * this.chunks).fill(1);
    this.owner = new Uint8Array(size * size); // kingdom id per tile (0 = nobody)
    this.bld = new Uint16Array(size * size);  // building id per tile (0 = none)
    this.minimapDirty = true;
  },
  inBounds(x, y) { return x >= 0 && y >= 0 && x < this.size && y < this.size; },
  get(x, y) { return this.inBounds(x, y) ? this.tiles[y * this.size + x] : -1; },
  set(x, y, t) {
    if (!this.inBounds(x, y)) return;
    const i = y * this.size + x;
    if (this.tiles[i] === t) return;
    if (WB.History) WB.History.note(i, this.tiles[i]);
    this.tiles[i] = t;
    this.touch(x, y);
    this.minimapDirty = true;
    this.navDirty = true;
  },
  setOwner(x, y, k) {
    const i = y * this.size + x;
    if (this.owner[i] !== k) { this.owner[i] = k; this.touch(x, y); }
  },
  touch(x, y) { // flag the chunk for redraw without changing the tile
    const C = WB.Config.CHUNK;
    this.dirty[((y / C) | 0) * this.chunks + ((x / C) | 0)] = 1;
  },
  forCircle(cx, cy, r, fn) { // calls fn(x, y) for every tile within radius r
    const r2 = r * r;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x - cx, dy = y - cy;
        if (dx * dx + dy * dy <= r2) fn(x, y);
      }
    }
  }
};
