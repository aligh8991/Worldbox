/* powers/powers.js - registry of everything the god can do. Each power is
   { id, label, icon | color, tab, type: 'brush' | 'click' | 'pan', apply(x, y, radius) }.
   brush = repeats while held; click = once per tap. New powers go in their own file. */
WB.Powers = {
  list: [], byId: {},
  tabs: [
    { id: 'terrain', label: 'Terrain' },
    { id: 'powers', label: 'Powers' },
    { id: 'move', label: 'Move' }
  ],
  register(p) { this.list.push(p); this.byId[p.id] = p; },
  inTab(id) { return this.list.filter(p => p.tab === id); },
  use(id, x, y, r) { const p = this.byId[id]; if (p && p.apply) p.apply(Math.floor(x), Math.floor(y), r); }
};
WB.Powers.register({ id: 'pan', label: 'Drag map', icon: '✋', tab: 'move', type: 'pan' });
