/* powers/powers.js - registry of everything the god can do. Each power is
   { id, label, icon | color, tab, type: 'brush' | 'click', apply(x, y, radius) }.
   brush = repeats while held; click = once per tap. New powers go in their own file.
   Nothing selected (WB.State.tool = null) means one finger drags the map. */
WB.Powers = {
  list: [], byId: {},
  tabs: [
    { id: 'terrain', label: 'Terrain' },
    { id: 'powers', label: 'Powers' },
    { id: 'life', label: 'Life' },
    { id: 'kingdom', label: 'Kingdom' }
  ],
  register(p) { this.list.push(p); this.byId[p.id] = p; },
  inTab(id) { return this.list.filter(p => p.tab === id); },
  use(id, x, y, r) { const p = this.byId[id]; if (p && p.apply) p.apply(Math.floor(x), Math.floor(y), r); }
};
