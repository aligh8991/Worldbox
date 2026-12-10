/* ui/ui.js - top bar, tool tabs and brush slider. Builds itself from WB.Powers.
   Tap a tool to select it, tap it again to deselect (then one finger drags the map). */
WB.UI = {
  tab: 'terrain', seedEdited: false,
  $(id) { return document.getElementById(id); },

  init() {
    const $ = id => this.$(id);
    const sel = $('preset');
    for (const id in WB.Presets) sel.add(new Option(WB.Presets[id].label, id));
    sel.value = WB.State.preset;
    sel.onchange = () => { WB.State.preset = sel.value; };
    // A typed seed replays that world; otherwise every New world is a fresh random one.
    $('seed').oninput = () => { this.seedEdited = true; };
    $('btn-new').onclick = () => WB.Game.newWorld(sel.value, this.seedEdited ? $('seed').value.trim() : '');
    $('btn-undo').onclick = () => WB.History.undo();
    $('btn-daynight').onclick = () => { WB.State.dayNight = !WB.State.dayNight; this.refreshDayNight(); };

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
    this.refreshDayNight();
    this.selectTab('terrain');
  },

  setPreset(id) { this.$('preset').value = id; WB.State.preset = id; },
  refreshDayNight() {
    const b = this.$('btn-daynight'), on = WB.State.dayNight;
    b.querySelector('img').src = WB.Icons.get(on ? 'moon' : 'sun');
    b.title = on ? 'Day and night cycle on' : 'Always day';
  },

  selectTab(id) {
    this.tab = id;
    WB.State.tool = null; WB.Powers.pending = null; // switching tabs deselects
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.id === id));
    const box = this.$('tools'); box.innerHTML = '';
    for (const p of WB.Powers.inTab(id)) {
      const b = document.createElement('button');
      b.className = 'tool'; b.dataset.id = p.id;
      b.innerHTML = '<img class="ic" alt="" src="' + WB.Icons.forPower(p) + '"><span>' + p.label + '</span>';
      b.onclick = () => this.selectTool(p.id);
      box.appendChild(b);
    }
  },
  selectTool(id) {
    WB.Powers.pending = null;
    WB.State.tool = WB.State.tool === id ? null : id;
    document.querySelectorAll('.tool').forEach(b => b.classList.toggle('active', b.dataset.id === WB.State.tool));
  },
  setSeed(s) { this.$('seed').value = s; this.seedEdited = false; }
};
