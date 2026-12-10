/* core/input.js - touch and mouse. One finger uses the selected power (or drags the map
   with the Move tool), two fingers always pan and pinch-zoom. Mouse: wheel zooms,
   right or middle button drags the map. */
WB.Input = {
  canvas: null, pointers: new Map(), painting: false, panning: false, last: null, pinch: null, holdAcc: 0,

  init(canvas) {
    this.canvas = canvas;
    canvas.addEventListener('pointerdown', e => this.down(e));
    canvas.addEventListener('pointermove', e => this.move(e));
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => canvas.addEventListener(n, e => this.up(e)));
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      const p = this.pos(e);
      WB.Camera.zoomAt(p.x, p.y, Math.exp(-e.deltaY * 0.0015));
    }, { passive: false });

    const mm = document.getElementById('minimap'); // tap or drag the minimap to jump
    const jump = e => { const r = mm.getBoundingClientRect(), s = WB.World.size;
      WB.Camera.centerOn((e.clientX - r.left) / r.width * s, (e.clientY - r.top) / r.height * s); };
    mm.addEventListener('pointerdown', e => { mm.setPointerCapture(e.pointerId); jump(e); });
    mm.addEventListener('pointermove', e => { if (mm.hasPointerCapture(e.pointerId)) jump(e); });
  },

  pos(e) { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; },
  tool() { return WB.Powers.byId[WB.State.tool]; },
  toTile(p) { const w = WB.Camera.toWorld(p.x, p.y); return { x: Math.floor(w.x), y: Math.floor(w.y) }; },
  use(t) { WB.Powers.use(WB.State.tool, t.x, t.y, WB.State.brush); },

  down(e) {
    this.canvas.setPointerCapture(e.pointerId);
    const p = this.pos(e);
    this.pointers.set(e.pointerId, { x: p.x, y: p.y });
    WB.State.cursor = { x: p.x, y: p.y, show: true };
    if (this.pointers.size >= 2) { this.tap = null; WB.History.end(); this.painting = false; this.panning = false; this.startPinch(); return; }
    const t = this.tool();
    if (e.button === 1 || e.button === 2 || !t) { this.panning = true; this.tap = !t && e.button === 0 ? { x: p.x, y: p.y, t: performance.now() } : null; return; }
    this.painting = true; this.holdAcc = 0; WB.History.begin();
    this.last = this.toTile(p);
    this.use(this.last);
  },
  move(e) {
    const p = this.pos(e);
    WB.State.cursor = { x: p.x, y: p.y, show: e.pointerType === 'mouse' || this.pointers.has(e.pointerId) };
    const prev = this.pointers.get(e.pointerId);
    if (!prev) return;
    const dx = p.x - prev.x, dy = p.y - prev.y;
    prev.x = p.x; prev.y = p.y;
    if (this.pointers.size >= 2) { this.updatePinch(); return; }
    if (this.tap && Math.hypot(p.x - this.tap.x, p.y - this.tap.y) > 8) this.tap = null;
    if (this.panning) { WB.Camera.panBy(dx, dy); return; }
    const t = this.tool();
    if (this.painting && t && t.type === 'brush') {
      const cur = this.toTile(p), a = this.last;
      const n = Math.ceil(Math.hypot(cur.x - a.x, cur.y - a.y) / Math.max(1, WB.State.brush * 0.5));
      for (let i = 1; i <= n; i++) this.use({ x: Math.round(a.x + (cur.x - a.x) * i / n), y: Math.round(a.y + (cur.y - a.y) * i / n) });
      this.last = cur;
    }
  },
  up(e) {
    this.pointers.delete(e.pointerId);
    const tap = this.tap; this.tap = null;
    if (this.pointers.size < 2) this.pinch = null;
    if (this.pointers.size === 0) {
      if (tap && performance.now() - tap.t < 450) WB.Panels.tap(tap.x, tap.y);
      if (this.painting) WB.History.end();
      this.painting = false; this.panning = false; this.last = null;
      if (e.pointerType !== 'mouse') WB.State.cursor.show = false;
    }
  },

  pinchInfo() {
    const [a, b] = [...this.pointers.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  },
  startPinch() { this.pinch = this.pinchInfo(); },
  updatePinch() {
    if (!this.pinch) return this.startPinch();
    const n = this.pinchInfo(), o = this.pinch;
    WB.Camera.zoomAt(o.mx, o.my, n.d / o.d);
    WB.Camera.panBy(n.mx - o.mx, n.my - o.my);
    this.pinch = n;
  },

  tick(dt) { // keep applying brushes while a finger is held still
    const t = this.tool();
    if (!this.painting || !this.last || !t || t.type !== 'brush') return;
    this.holdAcc += dt;
    if (this.holdAcc > 0.08) { this.holdAcc = 0; this.use(this.last); }
  }
};
