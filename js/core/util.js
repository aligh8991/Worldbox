/* core/util.js - math helpers, seeded random numbers and value noise. */
WB.Util = {
  clamp(v, a, b) { return v < a ? a : v > b ? b : v; },
  hashString(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  },
  rng(seed) { // mulberry32
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },
  randomSeed() { return Math.random().toString(36).slice(2, 8); }
};

WB.Noise = {
  create(seed) { // returns noise2(x, y) in [0, 1]
    const r = WB.Util.rng(seed), P = new Uint8Array(512), V = new Float32Array(256);
    for (let i = 0; i < 256; i++) { P[i] = i; V[i] = r(); }
    for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0, t = P[i]; P[i] = P[j]; P[j] = t; }
    for (let i = 0; i < 256; i++) P[i + 256] = P[i];
    const fade = t => t * t * (3 - 2 * t);
    return function (x, y) {
      const xi = Math.floor(x), yi = Math.floor(y), X = xi & 255, Y = yi & 255;
      const u = fade(x - xi), v = fade(y - yi);
      const a = V[P[P[X] + Y]], b = V[P[P[X + 1] + Y]], c = V[P[P[X] + Y + 1]], d = V[P[P[X + 1] + Y + 1]];
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
  },
  fbm(n, x, y, octaves) { // layered noise, normalised to [0, 1]
    let sum = 0, amp = 1, freq = 1, total = 0;
    for (let i = 0; i < octaves; i++) {
      sum += n(x * freq + i * 17.3, y * freq + i * 9.1) * amp;
      total += amp; amp *= 0.5; freq *= 2;
    }
    return sum / total;
  }
};
