/* ui/hud.js - game speed buttons, the undo counter and the save slots window. */
WB.HUD = {
  $(id) { return document.getElementById(id); },

  init() {
    const $ = id => this.$(id);
    document.querySelectorAll('[data-icon]').forEach(b => { b.querySelector('img').src = WB.Icons.get(b.dataset.icon); });

    document.querySelectorAll('#speed .hud-btn').forEach(b => { b.onclick = () => this.setSpeed(+b.dataset.speed); });
    this.setSpeed(1);

    WB.History.onChange = n => { $('btn-undo').disabled = n === 0; $('undo-count').textContent = n ? n : ''; };
    WB.History.changed();
    window.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); WB.History.undo(); } });

    $('btn-save').onclick = () => this.openSlots();
    $('btn-kingdoms').onclick = () => WB.Panels.openList();
    $('btn-log').onclick = () => WB.Panels.openLog();
    $('lists-close').onclick = () => this.closeLists();
    $('lists').onclick = e => { if (e.target === $('lists')) this.closeLists(); };
    WB.Panels.init();
    $('slots-close').onclick = () => this.closeSlots();
    $('slots').onclick = e => { if (e.target === $('slots')) this.closeSlots(); };
  },

  setSpeed(n) {
    WB.State.speed = n;
    document.querySelectorAll('#speed .hud-btn').forEach(b => b.classList.toggle('active', +b.dataset.speed === n));
  },

  feed(text, x, y, kid) { // pop-up news; tap one to jump to where it happened
    const box = this.$('feed'); if (!box) return;
    for (const el of box.children) if (el.dataset.t === text) return;
    const el = document.createElement('div'); el.className = 'fitem'; el.dataset.t = text; el.textContent = text;
    if (kid) el.style.borderLeftColor = WB.Kingdoms.css(kid);
    el.onclick = () => { if (x || y) WB.Camera.centerOn(x, y); el.remove(); };
    box.appendChild(el);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => el.remove(), 8000);
  },
  closeLists() { this.$('lists').hidden = true; },
  toast(msg) {
    const t = this.$('toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(this.toastTimer); this.toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
  },

  openSlots(msg) { this.renderSlots(msg || ''); this.$('slots').hidden = false; },
  closeSlots() { this.$('slots').hidden = true; },

  arm(btn, fn) { // first tap asks for confirmation, second tap within 2.5 s does it
    const label = btn.textContent;
    btn.onclick = () => {
      if (btn.dataset.armed) { fn(); return; }
      btn.dataset.armed = '1'; btn.textContent = 'Tap again';
      setTimeout(() => { delete btn.dataset.armed; btn.textContent = label; }, 2500);
    };
  },

  renderSlots(msg) {
    const list = this.$('slot-list'); list.innerHTML = '';
    this.$('slot-msg').textContent = msg;
    for (let n = 1; n <= WB.Save.slots; n++) {
      const m = WB.Save.meta(n), row = document.createElement('div');
      row.className = 'slot';
      const preset = m && WB.Presets[m.preset] ? WB.Presets[m.preset].label : (m ? m.preset : '');
      row.innerHTML = '<div class="thumb">' + (m ? '<img alt="" src="' + m.thumb + '">' : '') + '</div>' +
        '<div class="meta"><b>Slot ' + n + '</b><span>' + (m ? preset + ', seed ' + m.seed + '<br>' + m.creatures + ' creatures<br>' + new Date(m.saved).toLocaleString() : 'Empty') + '</span></div>' +
        '<div class="acts"><button class="s-save">Save</button><button class="s-load">Load</button><button class="s-del">Delete</button></div>';
      const save = row.querySelector('.s-save'), load = row.querySelector('.s-load'), del = row.querySelector('.s-del');
      const doSave = () => { const r = WB.Save.save(n); this.renderSlots(r.ok ? 'Saved to slot ' + n + '.' : r.msg); };
      if (m) this.arm(save, doSave); else save.onclick = doSave;
      if (m) {
        this.arm(load, () => { const r = WB.Save.load(n); if (r.ok) this.closeSlots(); else this.renderSlots(r.msg); });
        this.arm(del, () => { WB.Save.remove(n); this.renderSlots('Slot ' + n + ' deleted.'); });
      } else { load.disabled = true; del.disabled = true; }
      list.appendChild(row);
    }
  }
};
