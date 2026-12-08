/* ui/ui.js - top bar, tool tabs and brush slider. Builds itself from WB.Powers. */
WB.UI = {
  tab: 'terrain', lastTool: {},
  $(id) { return document.getElementById(id); },

  init() {
    const $ = id => this.$(id);
    const sel = $('preset');
    for (const id in WB.Presets) sel.add(new Option(WB.Presets[id].label, id));
    sel.value = WB.State.preset;
    sel.onchange = () => { WB.State.preset = sel.value; };
    $('btn-new').onclick = () => WB.Game.newWorld(sel.value, $('seed').value.trim());

    const dn = $('btn-daynight');
    dn.onclick = () => { WB.State.dayNight = !WB.State.dayNight; dn.textContent = WB.State.dayNight ? 'Day' : 'Always day'; };

    const size = $('brush-size');
    size.min = WB.Config.BRUSH_MIN; size.max = WB.Config.BRUSH_MAX; size.value = WB.State.brush;
    size.oninput = () => { WB.State.brush = +size.value; $('brush-val').textContent = size.value; };
    $('brush-val').textContent = WB.State.brush;

    const tabs = $('tabs');
    for (const t of WB.Powers.tabs) {
      const b = document.createElement('button');
      b.className = 'tab'; b.dataset.id = t.id; b.textContent = t.label;
      b.onclick = () => this.selectTab(t.id);
      tabs.appendChild(b);
    }
    this.selectTab('terrain');
  },

  selectTab(id) {
    this.tab = id;
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.id === id));
    const box = this.$('tools'); box.innerHTML = '';
    const list = WB.Powers.inTab(id);
    for (const p of list) {
      const b = document.createElement('button');
      b.className = 'tool'; b.dataset.id = p.id;
      b.innerHTML = (p.color ? '<span class="sw" style="background:' + p.color + '"></span>' : '<span class="ic">' + p.icon + '</span>') + '<span>' + p.label + '</span>';
      b.onclick = () => this.selectTool(p.id);
      box.appendChild(b);
    }
    this.selectTool(this.lastTool[id] || (list[0] && list[0].id));
  },
  selectTool(id) {
    if (!id) return;
    WB.State.tool = id; this.lastTool[this.tab] = id;
    document.querySelectorAll('.tool').forEach(b => b.classList.toggle('active', b.dataset.id === id));
  },
  setSeed(s) { this.$('seed').value = s; }
};
