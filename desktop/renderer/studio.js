/* Namoid Studio - interfaccia da scrivania. Lo stato e le operazioni sono quelli dell'interfaccia dell'app
   (mobile.html, caricata nascosta nella "App view"): qui si disegna una pedaliera da studio sopra lo stesso modello. */
import { ESPLoader, Transport } from './vendor/esptool.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = window.NamoidLink, H = window.studioHost || {};
const frame = $('#mframe');
let M = null, ns = () => ({}), F = {};
let held = null;                      // v1.2: blocco ascoltato senza (B o pulsante tenuto)
let sel = null, tab = 'presets', rq = 0, lastBoard = '', lastEd = '', lastSide = '', dragging = null;

/* colore di ogni famiglia di blocchi */
const FAMC = { drv: 'drv', drv2: 'drv', amp: 'amp', amp2: 'amp', camp: 'camp', camp2: 'camp', mod: 'mod', mod2: 'mod', dly: 'dly', dly2: 'dly', rev: 'rev', rev2: 'rev',
  comp: 'comp', comp2: 'comp', eq: 'eq', eq2: 'eq', filt: 'filt', filt2: 'filt', gate: 'gate', gate2: 'gate', acou: 'acou', acou2: 'acou', ir: 'ir', ir2: 'ir', vol: 'vol', vol2: 'vol', stu: 'stu', stu2: 'stu', inz: 'inz', inz2: 'inz' };
const colOf = b => { let f = b; try { if (F.isStu && F.isStu(b)) f = F.famKey(b); } catch (e) {} return 'var(--c-' + (FAMC[f] || 'vol') + ')'; };

/* ---------------- avvio ---------------- */
function boot() {
  if (M) return;
  M = frame.contentWindow;
  ns = () => (M.__ns ? M.__ns() : {});
  F = M.__nf || {};
  ['pointerdown', 'keydown', 'wheel', 'input'].forEach(t => { try { M.document.addEventListener(t, () => { UND.act = Date.now(); }, true); } catch (e) {} });
  if (/[?&]demo/.test(location.search) && L.state !== 'on') L.connect();
  render();
}
frame.addEventListener('load', boot);
/* v1.3.7: avviso DSP del pedale (sovraccarico, preset oltre il limite) con il consiglio e, se serve, il pulsante del blocco */
function dspWarn(d) {
  let el = $('#sdspw');
  if (!el) { el = document.createElement('div'); el.id = 'sdspw'; document.body.appendChild(el); }
  const cur = (() => { try { const p = ns().PK['blk.size']; return p ? Math.round(p.v) : 0; } catch (e) { return 0; } })();
  const bl = ['32', '64', '128'];
  const lat = (() => { try { return ns().PK['io.lat'] || null; } catch (e) { return null; } })();   /* v1.3.11: margine Extra (firmware v56p+) */
  const mgo = !(d.b >= 0 && d.b !== cur) && d.g >= 0 && lat && lat.max >= d.g && Math.round(lat.v) !== d.g;
  el.innerHTML = '<span>' + esc(d.m || 'Processor overload') + '</span>' + (d.b >= 0 && d.b !== cur ? '<button data-sb>Set Block ' + bl[d.b] + '</button>' : '') +
    (mgo ? '<button data-sg>Set Margin Extra</button>' : '') + '<button data-sx aria-label="Dismiss">\u2715</button>';
  el.classList.add('on');
  const b = el.querySelector('[data-sb]'); if (b) b.onclick = async () => { el.classList.remove('on'); if (await F.setNow('blk.size', d.b)) toast('Block ' + bl[d.b] + ': a bit more latency, more processor'); };
  const g = el.querySelector('[data-sg]'); if (g) g.onclick = async () => { el.classList.remove('on'); if (await F.setNow('io.lat', d.g)) toast('Margin Extra: +0.7 ms of latency at block 32, twice the reserve against peaks'); };
  el.querySelector('[data-sx]').onclick = () => el.classList.remove('on');
  clearTimeout(dspWarn.t); dspWarn.t = setTimeout(() => el.classList.remove('on'), 25000);
}
window.studio = {
  dspWarn,
  onModel() { if (!rq) rq = requestAnimationFrame(() => { rq = 0; render(); }); },
  toast,
  connect,
  saveText: async (name, txt) => { const r = H.saveFile ? await H.saveFile(name, new TextEncoder().encode(txt), [{ name: 'Namoid backup', extensions: ['json'] }]) : null; try { M.nmSaved && M.nmSaved(r ? 1 : 0); } catch (e) {} }
};

L.addEventListener('state', e => {
  const s = e.detail.state;
  $('#cled').className = 'led' + (s === 'on' ? ' on' : s === 'busy' ? ' busy' : '');
  $('#ctext').textContent = s === 'on' ? (e.detail.info || 'Connected') : s === 'busy' ? (e.detail.info || 'Connecting…') : (e.detail.info || 'Not connected');
  $('#bconnect').textContent = s === 'on' ? 'Disconnect' : 'Connect USB';
  $('#welcome').classList.toggle('hid', s === 'on');
  render();
});
L.addEventListener('progress', e => { const p = $('#upbar i'); if (p) p.style.width = Math.round(100 * e.detail.done / e.detail.total) + '%'; });

async function connect() {
  if (L.state === 'on') { await L.close(); return; }
  if (!navigator.serial) return toast('This build has no USB serial support');
  try {
    const port = await navigator.serial.requestPort();
    await L.connect(port);
    toast('Connected to the pedal');
  } catch (e) { if (!/No port selected|cancel/i.test(e.message)) toast(e.message); }
}
$('#bconnect').onclick = connect;
$('#bconnect2').onclick = connect;
if (H.onPickPort) H.onPickPort(list => {
  modal('<h3>Choose the pedal</h3><p class="eng" style="letter-spacing:.06em;text-transform:none">More than one serial port: pick the Namoid (USB cable).</p><div class="plst">' +
    list.map(p => '<button data-p="' + esc(p.portId) + '">' + esc(p.name) + ' <span style="color:var(--dim)">' + esc(p.portName) + '</span></button>').join('') + '</div><div class="erow"><button class="btn" data-c>Cancel</button></div>');
  $('#mbox').querySelectorAll('[data-p]').forEach(b => b.onclick = () => { closeModal(); H.portPicked(b.dataset.p); });
  $('#mbox').querySelector('[data-c]').onclick = () => { closeModal(); H.portPicked(''); };
});

/* ---------------- utilita' ---------------- */
let toT;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toT); toT = setTimeout(() => e.classList.remove('on'), 2800); }
window.studioZoom = z => toast("Zoom " + Math.round(z * 100) + "%  ·  Ctrl − / Ctrl + / Ctrl 0 = adatta");
function modal(h) { $('#mbox').classList.remove('wide'); $('#mbox').innerHTML = h; $('#modal').classList.remove('hid'); }
function closeModal() { $('#modal').classList.add('hid'); }
$('#modal').onclick = e => { if (e.target.id === 'modal') closeModal(); };
const svgI = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="' + d + '"/></svg>';
function openApp(fn) { $('#appview').classList.remove('hid'); try { if (fn) fn(M); } catch (e) {} }
$('#bapp').onclick = () => openApp();
$('#bappx').onclick = () => $('#appview').classList.add('hid');
$('#appview').onclick = e => { if (e.target.id === 'appview') $('#appview').classList.add('hid'); };
$('#badd').onclick = () => openAddPanel();
$('#border').onclick = () => openApp(m => m.openOrder && m.openOrder());
$('#btuner').onclick = () => openApp(m => m.openTuner && m.openTuner());
$('#tap').onclick = () => { try { F.doTap && F.doTap(); } catch (e) {} };
$('#pprev').onclick = () => stepPreset(-1);
$('#pnext').onclick = () => stepPreset(1);
function stepPreset(d) { try { const n = M.nextSlot ? M.nextSlot(d) : -1; F.loadPreset(n); } catch (e) {} }

/* ---------------- disegno ---------------- */
function render() {
  if (!M || !M.__ns) return;
  const s = ns();
  const on = L.state === 'on' && s.connected !== false && s.P && s.P.length;
  trackChange(s, on);
  if (on && s.psCur != null) lastPs = s.psCur;
  renderRack(s, on);
  renderSide(s, on);
  renderBoard(s, on);
  renderEditor(s, on);
  edited(); undoUI(); liveRender();
}

function renderRack(s, on) {
  const PS = s.PS || [], i = s.psCur ?? -1, p = PS[i];
  $('#pnum').textContent = i >= 0 ? String(i + 1).padStart(2, '0') : '--';
  $('#pname').textContent = on ? (p ? p.name : 'Unsaved sound') : 'Namoid';
  $('#psub').textContent = on ? (p ? 'PRESET ' + String(i + 1).padStart(2, '0') : 'CURRENT SETTINGS') : 'CONNECT THE PEDAL';
  const SN = s.SN;
  const snH = 'ABCD'.split('').map((k, j) => '<button class="snap' + (SN && SN.act === j ? ' on' : '') + '" data-s="' + j + '"' + (SN ? '' : ' disabled') + '>' + k + '<small>' + esc(SN && SN.names ? SN.names[j] || '' : '') + '</small></button>').join('');
  if ($('#snaps')._h !== snH) { $('#snaps').innerHTML = snH; $('#snaps')._h = snH; $('#snaps').querySelectorAll('[data-s]').forEach(b => b.onclick = () => F.recallSnap && F.recallSnap(+b.dataset.s)); }
  const t = s.PK && s.PK.tempo;
  $('#bpm').innerHTML = (t && t.v > 0 ? (+t.v).toFixed(1) : '---') + '<small>BPM</small>';
  const S = s.S || {}, pct = (db, lo) => Math.max(0, Math.min(100, (db - lo) / -lo * 100));
  $('#min').style.height = (on && S.in != null ? pct(S.in, -72) : 0) + '%';
  $('#mout').style.height = (on && S.out != null ? pct(S.out, -72) : 0) + '%';
  $('#mc0').style.height = (on && S.c0 != null ? Math.min(100, S.c0 / 6.66) : 0) + '%';
  $('#mc1').style.height = (on && S.c1 != null ? Math.min(100, S.c1 / 6.66) : 0) + '%';
}

/* ---------------- pedaliera ---------------- */
function knobAngle(p) { const r = (p.v - p.min) / ((p.max - p.min) || 1); return -135 + 270 * Math.max(0, Math.min(1, r)); }
function pedalHTML(b, s) {
  const BLK = s.BLK || {}, B = BLK[b] || { name: b };
  const on = F.isOn ? F.isOn(b) : false;
  let ks = [];
  try { ks = F.bparams(b).filter(p => p.t === 'knob' && !p.n && !/\.(slot|cap)$/.test(p.k)).slice(0, b === 'amp' || b === 'camp' || b === 'camp2' || b === 'amp2' ? 4 : 2); } catch (e) {}
  const mk = ks.map(p => '<span class="mk" style="--a:' + knobAngle(p).toFixed(0) + 'deg" title="' + esc(p.l) + '"></span>').join('');
  let sub = ''; try { sub = M.short ? M.short(b) : ''; } catch (e) {}
  const star = F.isStu && F.isStu(b) ? '<span class="stu">★</span>' : '';
  const amp = /^(amp|amp2|camp|camp2)$/.test(b);
  const lane = '';
  if (!amp && window.PedalSkin) {                               /* pedale disegnato del modello attivo */
    let nm = B.name, kv = [];
    try { const mp = F.modelP(b); if (mp && mp.n) nm = mp.n[Math.round(mp.v)]; } catch (e) {}
    try { kv = F.bparams(b).filter(p => p.t === 'knob' && !p.n && !/\.(slot|cap)$/.test(p.k)).slice(0, 6).map(p => (p.v - p.min) / ((p.max - p.min) || 1)); } catch (e) {}
    let sk = '';
    try { sk = PedalSkin.svg(b.replace(/2$/, ''), nm, { knobs: kv, on, scale: 1.1 }); } catch (e) {}
    if (sk) return '<div class="ped skin' + (on ? '' : ' off') + (sel === b ? ' sel' : '') + '" style="--c:' + colOf(b) + '" data-b="' + b + '" title="' + esc(B.name + ' · ' + nm) + '">' + sk + star +
      '<span class="blab">' + esc(B.name) + '</span><button class="fsw" data-f="' + b + '" title="On / off"></button></div>';
  }
  if (amp) return '<div class="ped amp' + (on || b === 'amp' ? '' : ' off') + (sel === b ? ' sel' : '') + '" style="--c:' + colOf(b) + '" data-b="' + b + '"><div class="face"></div><div class="plate">' + mk + '</div>' +
    '<div class="name">' + esc(B.name) + esc(lane) + '</div><div class="mdl lcd">' + esc(sub) + '</div><div class="grille"></div>' + (b === 'amp' ? '' : '<button class="fsw" data-f="' + b + '" title="On / off"></button>') + '</div>';
  return '<div class="ped' + (on ? '' : ' off') + (sel === b ? ' sel' : '') + '" style="--c:' + colOf(b) + '" data-b="' + b + '"><div class="face"></div>' + star + '<div class="kn">' + mk + '</div><i class="lede"></i>' +
    '<div class="name">' + esc(B.name) + esc(lane) + '</div><div class="mdl lcd">' + esc(sub) + '</div><button class="fsw" data-f="' + b + '" title="On / off"></button></div>';
}
/* v1.2: manopole del pedale girabili direttamente sulla board (trascina in verticale, Shift = fine, rotella) */
let kdrag = null;
const skinParams = b => { try { return F.bparams(b).filter(p => p.t === 'knob' && !p.n && !/\.(slot|cap)$/.test(p.k)).slice(0, 6); } catch (e) { return []; } };
function skinRedraw(ped) {
  const b = ped.dataset.b, sv = ped.querySelector('svg.pskin'); if (!sv || !window.PedalSkin) return;
  let nm = b; try { const mp = F.modelP(b); if (mp && mp.n) nm = mp.n[Math.round(mp.v)]; } catch (e) {}
  const kv = skinParams(b).map(p => (p.v - p.min) / ((p.max - p.min) || 1));
  const t = document.createElement('div'); t.innerHTML = PedalSkin.svg(b.replace(/2$/, ''), nm, { knobs: kv, on: F.isOn(b), scale: 1.1 });
  sv.replaceWith(t.firstChild);
}
function ktip(x, y, txt) {
  let t = $('#ktip'); if (!t) { t = document.createElement('div'); t.id = 'ktip'; document.body.appendChild(t); }
  if (txt == null) { t.remove(); return; }
  t.textContent = txt; t.style.left = (x + 14) + 'px'; t.style.top = (y - 30) + 'px';
}
function skinKnobSet(ped, ki, v) {
  const p = skinParams(ped.dataset.b)[ki]; if (!p) return null;
  const st = p.step > 0 ? p.step : (p.max - p.min) / 200;
  v = Math.max(p.min, Math.min(p.max, Math.round((v - p.min) / st) * st + p.min));
  if (Math.abs(v - p.v) > 1e-9) { F.setv(p.k, +v.toFixed(6)); skinRedraw(ped); }
  return skinParams(ped.dataset.b)[ki];
}
function bindSkinKnobs() {
  const L = $('#lanes'); if (L.__sk) return; L.__sk = 1;
  L.addEventListener('pointerdown', ev => {
    const g = ev.target.closest('.pkn[data-ki]'), ped = g && g.closest('.ped.skin'); if (!ped || ev.button) return;
    ev.stopPropagation(); ev.preventDefault();
    const ki = +g.dataset.ki, p0 = skinParams(ped.dataset.b)[ki]; if (!p0) return;
    const y0 = ev.clientY, v0 = p0.v; let moved = false;
    kdrag = ped.dataset.b;
    ktip(ev.clientX, ev.clientY, p0.l + '  ' + fmtv(p0));
    const mv = e => { const span = p0.max - p0.min, sens = e.shiftKey ? 900 : 180; if (Math.abs(e.clientY - y0) > 2) moved = true; const p = skinKnobSet(ped, ki, v0 + (y0 - e.clientY) / sens * span); if (p) ktip(e.clientX, e.clientY, p.l + '  ' + fmtv(p)); };
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); kdrag = null; ktip(0, 0, null); if (moved) dndJust = Date.now(); lastBoard = ''; lastEd = ''; setTimeout(render, 150); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }, true);
  L.addEventListener('wheel', ev => {
    const g = ev.target.closest('.pkn[data-ki]'), ped = g && g.closest('.ped.skin'); if (!ped || ev.ctrlKey) return;
    ev.preventDefault(); ev.stopPropagation();
    const ki = +g.dataset.ki, p = skinParams(ped.dataset.b)[ki]; if (!p) return;
    const st = p.step > 0 ? p.step : (p.max - p.min) / 100;
    const q = skinKnobSet(ped, ki, p.v + (ev.deltaY < 0 ? 1 : -1) * st * (ev.shiftKey ? 1 : Math.max(1, Math.round((p.max - p.min) / st / 50))));
    if (q) { ktip(ev.clientX, ev.clientY, q.l + '  ' + fmtv(q)); clearTimeout(L.__kt); L.__kt = setTimeout(() => { ktip(0, 0, null); lastEd = ''; render(); }, 900); }
  }, { capture: true, passive: false });
}
function bindPed(e) {
  e.querySelectorAll('.pkn[data-ki]').forEach(g => { const p = skinParams(e.dataset.b)[+g.dataset.ki]; if (p) { const t = document.createElementNS('http://www.w3.org/2000/svg', 'title'); t.textContent = p.l + ': ' + fmtv(p) + ' (drag or scroll)'; g.appendChild(t); } });
  e.onclick = ev => { if (ev.target.closest('.fsw') || Date.now() - dndJust < 300) return; sel = e.dataset.b; lastEd = ''; render(); };
  e.onpointerdown = ev => dndStart(ev, e);
  e.querySelectorAll('.fsw').forEach(f => f.onclick = () => { const b = f.dataset.f, o = F.isOn(b); F.setv(b + '.on', o ? 0 : 1); });
}
function patchBoard(h) {
  const L = $('#lanes'), T = document.createElement('div');
  T.innerHTML = h;
  const nw = [...T.querySelectorAll('.ped')], old = [...L.querySelectorAll('.ped')];
  if (nw.length !== old.length || nw.some((e, i) => e.dataset.b !== old[i].dataset.b)) return false;
  const strip = root => { const c = root.cloneNode(true); c.querySelectorAll('.ped').forEach(e => e.replaceWith(document.createComment('p'))); return c.innerHTML; };
  const cur = document.createElement('div'); cur.innerHTML = lastBoard;
  if (strip(T) !== strip(cur)) return false;                 // e' cambiato altro (cavi, corsie, pulsanti): si ricostruisce
  const ref = [...cur.querySelectorAll('.ped')];
  nw.forEach((e, i) => { if (e.outerHTML !== ref[i].outerHTML) { const c = e.cloneNode(true); old[i].replaceWith(c); bindPed(c); } });
  return true;
}
function renderBoard(s, on) {
  if (kdrag) return;                                         // si sta girando una manopola del pedale
  if (!on) { if (lastBoard) { $('#lanes').innerHTML = ''; $('#cables').innerHTML = ''; lastBoard = ''; } return; }
  let parts = { pre: [], post: [] };
  try { parts = F.chainParts(); } catch (e) {}
  const ddi = F.ddiOn && F.ddiOn();
  const bp = $('#bpaths'), Dp = !ddi && F.dual && F.dual();
  bp.hidden = ddi || !(s.PK && s.PK.paths);
  const bpt = Dp ? 'One path' : 'Split into two paths';
  if (bp.textContent !== bpt) bp.textContent = bpt;
  bp.onclick = () => { try { M.setPaths(Dp ? 0 : 1); } catch (e) {} };
  let h;
  if (ddi) {                                                   /* Dual DI: due canali indipendenti */
    const CH = [['inz', 'gate', 'acou', 'comp', 'eq', 'rev'], ['inz2', 'gate2', 'acou2', 'comp2', 'eq2', 'rev2']];
    $('#chaintitle').textContent = 'Dual DI · two independent channels';
    h = CH.map((c, i) => '<div class="lane"><span class="lab eng">Channel ' + (i + 1) + ' · IN' + (i + 1) + ' → OUT' + (i + 1) + '</span><div class="io" title="IN' + (i + 1) + '"><i></i></div>' +
      c.filter(b => F.hasBlk(b)).map(b => pedalHTML(b, s)).join('') + '<div class="io" title="OUT' + (i + 1) + '"><i></i></div></div>').join('');
  } else if (F.dual && F.dual()) {                             /* due percorsi: comune → split → Path 1 / Path 2 → merge → comune */
    const lo = b => { try { return F.laneOf(b); } catch (e) { return 0; } }, has = b => (s.BLK || {})[b];
    const pre = parts.pre.filter(has), post = parts.post.filter(has);
    $('#chaintitle').textContent = 'Signal chain · two paths';
    const plus = (after, lane, before, t) => '<button class="ladd" data-aa="' + esc(after) + '" data-al="' + lane + '" data-ab="' + esc(before || '') + '" title="' + t + '">' + svgI('M12 5v14M5 12h14') + '</button>';
    const path = n => {
      const lp = pre.filter(b => lo(b) === n), lq = post.filter(b => lo(b) === n);
      let am;
      if (n === 1) am = (F.ampIn ? F.ampIn() : true) ? pedalHTML('amp', s) : '<button class="ghost" data-act="ampon">' + svgI('M12 5v14M5 12h14') + '<span>No NAM amp<br>add it</span></button>';
      else am = F.inChain('amp2') ? pedalHTML('amp2', s) : (has('amp2') ? '<button class="ghost" data-act="amp2on">' + svgI('M12 5v14M5 12h14') + '<span>No amp<br>add Amp 2</span></button>' : '');
      return '<div class="path" style="--pc:' + (n === 1 ? 'var(--c-drv,#e0603c)' : 'var(--c-mod,#4aa3ff)') + '"><span class="plab eng">Path ' + n + '</span>' +
        lp.map(b => pedalHTML(b, s)).join('') + plus(lp.length ? lp[lp.length - 1] : '', n, 'amp', 'Add a block to path ' + n + ' before the amp') + am +
        lq.map(b => pedalHTML(b, s)).join('') + plus(lq.length ? lq[lq.length - 1] : 'amp', n, '', 'Add a block to path ' + n + ' after the amp') + '</div>';
    };
    let pt = ''; try { pt = F.panTxt(); } catch (e) {}
    h = '<div class="lane dual"><div class="io" title="Input"><i></i></div>' + pre.filter(b => !lo(b)).map(b => pedalHTML(b, s)).join('') +
      '<div class="node" title="Split: the same signal goes into both paths">' + svgI('M4 12h6M10 12l8-6M10 12l8 6') + '</div>' +
      '<div class="paths">' + path(1) + path(2) + '</div>' +
      '<button class="node mix" data-act="mix" title="Merge · ' + esc(pt) + ' (click for the mix)">' + svgI('M4 6l8 6-8 6M12 12h8') + '</button>' +
      post.filter(b => !lo(b)).map(b => pedalHTML(b, s)).join('') +
      '<button class="addp" id="addp">' + svgI('M12 5v14M5 12h14') + '<span>Add block</span></button><div class="io" title="Output"><i></i></div></div>';
  } else {
    const seq = parts.pre.concat(['amp']).concat(s.PK && s.PK['amp2.on'] && s.PK['amp2.on'].v > 0.5 ? ['amp2'] : []).concat(parts.post).filter(b => (s.BLK || {})[b]);
    $('#chaintitle').textContent = 'Signal chain · ' + seq.length + ' blocks';
    h = '<div class="lane"><div class="io" title="Input"><i></i></div>' + seq.map(b => pedalHTML(b, s)).join('') +
      '<button class="addp" id="addp">' + svgI('M12 5v14M5 12h14') + '<span>Add block</span></button><div class="io" title="Output"><i></i></div></div>';
  }
  if (h === lastBoard) return;
  /* v1.3.4: stessa catena, cambia solo qualche pedale (una manopola, acceso/spento): si sostituiscono solo quelli.
     Ricostruire tutto il quadro a ogni cambio lo faceva "muovere" come se ci passassero sopra delle finestre. */
  if (lastBoard && patchBoard(h)) { lastBoard = h; return; }
  lastBoard = h;
  $('#lanes').innerHTML = h;
  bindSkinKnobs();
  $('#lanes').querySelectorAll('.pkn[data-ki]').forEach(g => { const ped = g.closest('.ped'), p = ped && skinParams(ped.dataset.b)[+g.dataset.ki]; if (p) { const t = document.createElementNS('http://www.w3.org/2000/svg', 'title'); t.textContent = p.l + ': ' + fmtv(p) + ' (drag or scroll)'; g.appendChild(t); } });
  $('#lanes').querySelectorAll('.ped').forEach(e => { e.onclick = ev => { if (ev.target.closest('.fsw') || Date.now() - dndJust < 300) return; sel = e.dataset.b; lastEd = ''; render(); }; e.onpointerdown = ev => dndStart(ev, e); });
  $('#lanes').querySelectorAll('.fsw').forEach(e => e.onclick = () => { const b = e.dataset.f, o = F.isOn(b); F.setv(b + '.on', o ? 0 : 1); });
  const ap = $('#addp'); if (ap) ap.onclick = () => openAddPanel();
  $('#lanes').querySelectorAll('.ladd').forEach(e => e.onclick = () => openAddPanel({ after: e.dataset.aa, lane: +e.dataset.al, before: e.dataset.ab }));
  $('#lanes').querySelectorAll('[data-act]').forEach(e => e.onclick = () => {
    const a = e.dataset.act;
    if (a === 'ampon') { try { M.addAmp(); } catch (x) {} }
    else if (a === 'amp2on') F.setv('amp2.on', 1);
    else if (a === 'mix') openMix();
  });
  requestAnimationFrame(drawCables);
}
function fitBoard() {                                 // la pedaliera si rimpicciolisce per stare nello spazio libero (mai ingrandita)
  const L = $('#lanes'), B = $('#board'), tb = B.querySelector('.toolbar');
  if (!L.firstChild) { B.style.overflow = ''; return; }
  L.style.zoom = 1;
  const w = Math.max(...[...L.querySelectorAll('.lane')].map(l => { let r = 0; for (const c of l.children) if (!c.classList.contains('lab')) r = Math.max(r, c.offsetLeft + c.offsetWidth); return r; }), 1) + 8;
  const h = L.scrollHeight;
  const aw = B.clientWidth - 56, ah = B.clientHeight - (tb ? tb.offsetHeight + 18 : 0) - 52;
  const z = Math.max(0.5, Math.min(1, aw / w, ah / h));
  L.style.zoom = z < 0.995 ? z.toFixed(3) : 1;
  B.style.overflow = z > 0.5 ? 'hidden' : '';          // entra tutto: niente barre di scorrimento
}
function drawCables() {
  fitBoard();
  const svg = $('#cables'), board = $('#board'), br = board.getBoundingClientRect();
  svg.setAttribute('width', board.scrollWidth); svg.setAttribute('height', board.scrollHeight);
  let d = '';
  const IT = '.io,.ped,.addp,.node,.paths,.ladd,.ghost';
  const link = (A, B) => {
    const a = A.getBoundingClientRect(), b = B.getBoundingClientRect();
    const fa = A.classList.contains('ped') ? .62 : .5, fb = B.classList.contains('ped') ? .62 : .5;
    const y1 = a.top + a.height * fa - br.top + board.scrollTop, y2 = b.top + b.height * fb - br.top + board.scrollTop;
    const x1 = a.right - br.left + board.scrollLeft, x2 = b.left - br.left + board.scrollLeft;
    if (x2 < x1) return;                                // a capo: niente cavo
    const k = Math.max(16, Math.min(60, (x2 - x1) * .5));
    d += 'M' + x1 + ' ' + y1 + ' C' + (x1 + k) + ' ' + (y1 + (y1 === y2 ? 6 : 0)) + ' ' + (x2 - k) + ' ' + (y2 + (y1 === y2 ? 6 : 0)) + ' ' + x2 + ' ' + y2;
  };
  const seq = cont => {                                  // ritorna i primi e gli ultimi elementi di una sequenza (i percorsi paralleli si aprono e si chiudono)
    let heads = null, tails = null;
    for (const c of cont.children) {
      if (!c.matches(IT)) continue;
      let hh, tt;
      if (c.classList.contains('paths')) { hh = []; tt = []; for (const p of c.children) { const r = seq(p); if (r.h) { hh.push(...r.h); tt.push(...r.t); } } if (!hh.length) continue; }
      else { hh = [c]; tt = [c]; }
      if (tails) for (const a of tails) for (const b of hh) link(a, b);
      if (!heads) heads = hh;
      tails = tt;
    }
    return { h: heads, t: tails };
  };
  for (const lane of $('#lanes').querySelectorAll('.lane')) seq(lane);
  svg.innerHTML = '<path d="' + d + '" fill="none" stroke="#000" stroke-width="7" stroke-linecap="round" opacity=".6"/><path d="' + d + '" fill="none" stroke="#2c2f36" stroke-width="4.5" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="1.2" stroke-linecap="round" transform="translate(0,-1)"/>';
}
window.addEventListener('resize', () => requestAnimationFrame(drawCables));
try { let rt = 0; new ResizeObserver(() => { cancelAnimationFrame(rt); rt = requestAnimationFrame(drawCables); }).observe($('#board')); } catch (e) {}
/* maniglia per ridimensionare l'editor (altezza ricordata; doppio clic = automatica) */
(() => {
  const E = $('#editor'), G = $('#egrip');
  const setH = v => { if (v) { E.classList.add('sized'); E.style.height = v + 'px'; } else { E.classList.remove('sized'); E.style.height = ''; } };
  try { setH(+localStorage.getItem('nsEdH') || 0); } catch (e) {}
  G.addEventListener('pointerdown', ev => {
    ev.preventDefault(); G.setPointerCapture(ev.pointerId); G.classList.add('drag');
    const y0 = ev.clientY, h0 = E.getBoundingClientRect().height;
    const mv = e => setH(Math.round(Math.max(90, Math.min(window.innerHeight - 230, h0 + (y0 - e.clientY)))));
    const up = () => { G.removeEventListener('pointermove', mv); G.removeEventListener('pointerup', up); G.classList.remove('drag'); try { localStorage.setItem('nsEdH', parseInt(E.style.height) || 0); } catch (e) {} };
    G.addEventListener('pointermove', mv); G.addEventListener('pointerup', up);
  });
  G.addEventListener('dblclick', () => { setH(0); try { localStorage.removeItem('nsEdH'); } catch (e) {} });
})();

/* ---------------- editor del blocco ---------------- */
function knobSVG(p, col) {
  const r = (p.v - p.min) / ((p.max - p.min) || 1), a0 = -135, a1 = -135 + 270 * Math.max(0, Math.min(1, r));
  const P = (a, R) => { const t = (a - 90) * Math.PI / 180; return [36 + R * Math.cos(t), 36 + R * Math.sin(t)]; };
  const arc = (A, B, R) => { const [x1, y1] = P(A, R), [x2, y2] = P(B, R); return 'M' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' A' + R + ' ' + R + ' 0 ' + (B - A > 180 ? 1 : 0) + ' 1 ' + x2.toFixed(2) + ' ' + y2.toFixed(2); };
  let ticks = '';
  for (let k = 0; k <= 10; k++) { const a = -135 + 27 * k, [x1, y1] = P(a, 33), [x2, y2] = P(a, 30.5); ticks += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#5b606b" stroke-width="1.2"/>'; }
  const zero = p.min < 0 && p.max > 0 ? -135 + 270 * (-p.min / (p.max - p.min)) : a0;
  const va = Math.min(zero, a1), vb = Math.max(zero, a1);
  const [px, py] = P(a1, 17), [qx, qy] = P(a1, 6);
  return '<svg class="knob" viewBox="0 0 72 72" tabindex="0" data-k="' + esc(p.k) + '">' +
    '<defs><radialGradient id="kg" cx="40%" cy="32%" r="75%"><stop offset="0" stop-color="#4a4e57"/><stop offset=".55" stop-color="#202227"/><stop offset="1" stop-color="#0c0d0f"/></radialGradient>' +
    '<radialGradient id="kr" cx="50%" cy="50%" r="50%"><stop offset=".78" stop-color="#000" stop-opacity=".0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient></defs>' + ticks +
    '<path d="' + arc(a0, 135, 27) + '" stroke="#0a0b0d" stroke-width="4.5" fill="none" stroke-linecap="round"/>' +
    (vb - va > 0.5 ? '<path d="' + arc(va, vb, 27) + '" stroke="' + col + '" stroke-width="4" fill="none" stroke-linecap="round" style="filter:drop-shadow(0 0 3px ' + col + ')"/>' : '') +
    '<circle cx="36" cy="38" r="21" fill="#000" opacity=".5"/><circle cx="36" cy="36" r="21" fill="url(#kg)" stroke="#000" stroke-width="1"/><circle cx="36" cy="36" r="21" fill="url(#kr)"/>' +
    '<circle cx="36" cy="36" r="15.5" fill="none" stroke="rgba(255,255,255,.06)"/>' +
    '<line x1="' + qx.toFixed(2) + '" y1="' + qy.toFixed(2) + '" x2="' + px.toFixed(2) + '" y2="' + py.toFixed(2) + '" stroke="#f4f4f6" stroke-width="3" stroke-linecap="round"/></svg>';
}
const fmtv = p => { try { const t = String(M.fmt(p, p.v)); return p.u && !p.n && !t.includes(p.u) ? t + ' ' + p.u : t; } catch (e) { return String(p.v); } };
const isTog = p => !p.n && p.min === 0 && p.max === 1 && p.step === 1;
function editorParams(b) {
  let ps = [];
  try { ps = F.bparams(b); } catch (e) {}
  return ps.filter(p => !/\.(on|use|model|lane|cap|slot)$/.test(p.k) && p.t !== 'model' && p.t !== 'route' && p.t !== 'lane' && p.t !== 'on');
}
function renderEditor(s, on) {
  const E = $('#editor');
  if (!on || !sel || !(s.BLK || {})[sel]) { if (!E.classList.contains('hid')) { E.classList.add('hid'); lastEd = ''; requestAnimationFrame(drawCables); } return; }
  if (dragging) return;                                      // durante il trascinamento si aggiorna solo la manopola
  const b = sel, B = s.BLK[b], col = colOf(b), PK = s.PK;
  const on1 = F.onP && F.onP(b), isOn = F.isOn(b);
  let sub = ''; try { sub = M.short(b); } catch (e) {}
  let h = '<div class="eh" style="--c:' + col + '"><span class="sw"></span><div><h2>' + esc(B.name) + '</h2><div class="sub">' + esc(sub) + '</div></div><span class="sp"></span>' +
    (on1 && b !== 'amp' ? '<button class="pwr' + (isOn ? ' on' : '') + '" id="epwr" title="On / off"><svg viewBox="0 0 24 24"><path d="M12 3v8M6.3 6.9a8 8 0 1 0 11.4 0"/></svg></button>' : '') +
    (on1 && b !== 'amp' && (isOn || held === b) ? '<button class="btn' + (held === b ? ' pri' : '') + '" id="ehold" title="Hold (or hold B): hear the chain without this block">Hold: bypass</button>' : '') +
    (() => { const pm = F.prevModel && F.prevModel(b), mp0 = F.modelP && F.modelP(b); return mp0 && mp0.n && pm != null && pm !== Math.round(mp0.v) && mp0.n[pm] ? '<button class="btn" id="eab" title="X: switch between the last two models">A/B · ' + esc(mp0.n[pm]) + '</button>' : ''; })() +
    '<button class="btn" id="eclose">Close</button></div>';
  /* modelli (con gli algoritmi Studio della stessa famiglia, come nell'app) */
  const mp = F.modelP && F.modelP(b);
  if (mp && mp.n) {
    const fam = F.famKey(b), stuFam = s.STU_FAM || [], sp = PK['stu.model'], isS = F.isStu(b);
    let chips = '';
    if ((isS || stuFam.includes(fam)) && sp && sp.n) {
      const nb = isS ? fam : b, np = PK[nb + '.model'], cur = Math.round(mp.v);
      if (np && np.n) chips += np.n.map((n, i) => '<button class="chip' + (!isS && cur === i ? ' on' : '') + '" data-mx="n" data-v="' + i + '">' + esc(n) + '</button>').join('');
      chips += stuFam.map((x, i) => x === fam ? '<button class="chip star' + (isS && cur === i ? ' on' : '') + '" data-mx="s" data-v="' + i + '">' + esc(sp.n[i]) + '</button>' : '').join('');
    } else chips = mp.n.map((n, i) => '<button class="chip' + (Math.round(mp.v) === i ? ' on' : '') + '" data-mk="' + esc(mp.k) + '" data-v="' + i + '">' + esc(n) + '</button>').join('');
    h += '<div class="mdlrow" style="--c:' + col + '">' + chips + '</div>';
  }
  /* v1.3.5: punti di partenza del modello (gli stessi dell'app) */
  const fxl = F.fxpList && F.fxpList(b);
  if (fxl) { const cur = F.fxpCur(b, fxl);
    h += '<div class="mdlrow fxprow" style="--c:' + col + '"><span class="fxpl">Starting points</span>' + fxl.map((x, i) => '<button class="chip' + (i === cur ? ' on' : '') + '" data-fxp="' + i + '">' + esc(x[0]) + '</button>').join('') + '</div>'; }
  /* catture e IR */
  if (b === 'amp' || b === 'amp2') {
    const C = s.CAPS || [], cur = b === 'amp' ? s.capAct : (PK['amp2.cap'] ? Math.round(PK['amp2.cap'].v) : -1);
    h += '<div class="mdlrow" style="--c:' + col + '">' + (C.some(Boolean) ? C.map((c, i) => c ? '<button class="chip' + (i === cur ? ' on' : '') + '" data-cap="' + i + '">' + esc(c.name) + '</button>' : '').join('') : '<span class="emp">No captures yet: drop .nam files on Library.</span>') + '</div>';
  }
  if ((b === 'ir' || b === 'ir2') && PK[b + '.slot'] && !(F.isCabSim && F.isCabSim(b))) {
    const I = s.IRS || [], cur = Math.round(PK[b + '.slot'].v);
    h += '<div class="mdlrow" style="--c:' + col + '">' + (I.some(Boolean) ? I.map((c, i) => c ? '<button class="chip' + (i === cur ? ' on' : '') + '" data-ir="' + i + '">' + esc(c.name) + '</button>' : '').join('') : '<span class="emp">No IRs yet: drop .wav files on Library.</span>') + '</div>';
  }
  const ps = editorParams(b);
  const kn = ps.filter(p => !p.n && !isTog(p)), sw = ps.filter(p => p.n || isTog(p)).map(p => p.n ? p : Object.assign({}, p, { n: ['Off', 'On'] }));
  const lp = PK[b + '.lane'];
  if (lp && lp.n && F.dual && F.dual() && !/^(amp|amp2|inz)$/.test(b)) sw.unshift(Object.assign({}, lp, { l: 'Path' }));
  h += '<div class="knobs" style="--c:' + col + '">' +
    kn.map(p => '<div class="kw"><span class="kl">' + esc(p.l) + '</span>' + knobSVG(p, col) + '<span class="kv lcd" data-kv="' + esc(p.k) + '">' + esc(fmtv(p)) + '</span></div>').join('') +
    sw.map(p => '<div class="sel3"><span class="kl">' + esc(p.l) + '</span><div class="segs">' + p.n.map((n, i) => '<button class="' + (Math.round(p.v) === i ? 'on' : '') + '" data-mk="' + esc(p.k) + '" data-v="' + i + '">' + esc(n) + '</button>').join('') + '</div></div>').join('') +
    (!kn.length && !sw.length ? '<span class="emp">No settings for this block.</span>' : '') + '</div>';
  h += '<div class="erow">' + (b !== 'amp' ? '<button class="btn" id="erm">Remove from the chain</button>' : '') + '<button class="btn" id="ecopy" title="Ctrl+C">Copy settings</button><button class="btn" id="epaste" title="Ctrl+V: also into another preset">Paste settings</button><button class="btn" id="emore">More in App view (expression pedal, routing, switches)</button></div>';
  if (h === lastEd) return;
  lastEd = h;
  $('#ebody').innerHTML = h;
  if (mp && !F.isStu(b) && F.costOf) F.costOf(b).then(d => {          // v1.2: processore previsto per ogni modello (firmware v55t)
    if (!d || sel !== b) return;
    $('#ebody').querySelectorAll('.chip[data-mk="' + b + '.model"][data-v], .chip[data-mx="n"][data-v]').forEach(e => {
      const v = d.m[+e.dataset.v]; if (v == null) return;
      let i = e.querySelector('.cst'); if (!i) { i = document.createElement('i'); e.appendChild(i); }
      i.className = 'cst ' + F.costCls(v, d.cap); i.textContent = v + '%';
      e.title = v > d.cap ? 'Processor ' + v + '%: over the limit (' + d.cap + '%), the pedal would lighten other blocks or refuse' : 'Processor with this model: ' + v + '% (now ' + d.now + '%)';
    });
  });
  const wasHid = E.classList.contains('hid');
  E.classList.remove('hid');
  if (wasHid) requestAnimationFrame(drawCables);
  $('#eclose').onclick = () => { sel = null; render(); };
  const pw = $('#epwr'); if (pw) pw.onclick = () => F.setv(b + '.on', F.isOn(b) ? 0 : 1);
  E.querySelectorAll('[data-mk]').forEach(e => e.onclick = () => { if (e.dataset.mk === b + '.model' && mp) F.noteModel(b, Math.round(mp.v), +e.dataset.v); F.setv(e.dataset.mk, +e.dataset.v); });
  const eh = $('#ehold');
  if (eh) { eh.onpointerdown = ev => { ev.preventDefault(); holdBypass(b, true); eh.classList.add('pri'); const up = () => { window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); holdBypass(b, false); }; window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); }; }
  const eab = $('#eab'); if (eab) eab.onclick = () => { if (F.abSwap) { F.abSwap(b); lastEd = ''; setTimeout(render, 300); } };
  E.querySelectorAll('[data-mx]').forEach(e => e.onclick = async () => { if (e.dataset.mx === 'n' && mp && !F.isStu(b)) F.noteModel(b, Math.round(mp.v), +e.dataset.v); await F.pickModel(b, e.dataset.mx, +e.dataset.v); setTimeout(() => { const n = ns(); if (!F.isOn(b)) { const nb = Object.keys(n.BLK || {}).find(x => F.isOn(x) && x !== b && F.famKey(x) === F.famKey(b) && F.inChain(x)); if (nb) sel = nb; } render(); }, 900); });
  E.querySelectorAll('[data-fxp]').forEach(e => e.onclick = async () => { if (F.applyFxp) { await F.applyFxp(b, +e.dataset.fxp); lastEd = ''; render(); } });
  E.querySelectorAll('[data-cap]').forEach(e => e.onclick = () => { if (b === 'amp') F.selectCap(+e.dataset.cap); else F.setv('amp2.cap', +e.dataset.cap); });
  E.querySelectorAll('[data-ir]').forEach(e => e.onclick = () => F.setv(b + '.slot', +e.dataset.ir));
  const rm = $('#erm'); if (rm) rm.onclick = async () => { if (H.confirm && !await H.confirm('Remove ' + B.name + ' from the chain?', 'It stays available in Add block.', 'Remove')) return; sel = null; F.removeBlock(b); };
  $('#emore').onclick = () => openApp(m => m.openEditor && m.openEditor(b));
  $('#ecopy').onclick = () => copyBlock(b);
  $('#epaste').onclick = () => pasteBlock(b);
  E.querySelectorAll('.knob').forEach(bindKnob);
}

/* manopola: trascina in verticale (Shift = fine), rotella, doppio clic = valore a mano */
function bindKnob(svg) {
  const k = svg.dataset.k;
  const P = () => ns().PK[k];
  const setTo = v => {
    const p = P(); if (!p) return;
    const st = p.step > 0 ? p.step : (p.max - p.min) / 200;
    v = Math.max(p.min, Math.min(p.max, Math.round((v - p.min) / st) * st + p.min));
    if (Math.abs(v - p.v) < 1e-9) return;
    F.setv(k, +v.toFixed(6));
    redrawKnob(svg, P());
  };
  svg.addEventListener('pointerdown', e => {
    svg.setPointerCapture(e.pointerId); dragging = k;
    const p = P(); let y0 = e.clientY, v0 = p.v;
    const mv = ev => { const pp = P(), span = pp.max - pp.min, sens = ev.shiftKey ? 900 : 180; setTo(v0 + (y0 - ev.clientY) / sens * span); };
    const up = () => { svg.removeEventListener('pointermove', mv); svg.removeEventListener('pointerup', up); svg.removeEventListener('pointercancel', up); dragging = null; lastEd = ''; setTimeout(render, 150); };
    svg.addEventListener('pointermove', mv); svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  });
  svg.addEventListener('wheel', e => { e.preventDefault(); const p = P(), st = p.step > 0 ? p.step : (p.max - p.min) / 100; setTo(p.v + (e.deltaY < 0 ? 1 : -1) * st * (e.shiftKey ? 1 : Math.max(1, Math.round((p.max - p.min) / st / 50)))); }, { passive: false });
  svg.addEventListener('dblclick', () => {
    const p = P();
    modal('<h3>' + esc(p.l) + '</h3><input id="kin" type="number" step="' + (p.step || 'any') + '" min="' + p.min + '" max="' + p.max + '" value="' + p.v + '" style="padding:10px;border-radius:9px;border:1px solid var(--line2);background:#0e0f12;color:#fff;font-size:16px"><div class="erow"><button class="btn pri" id="kok">Set</button><button class="btn" id="kno">Cancel</button></div>');
    const i = $('#kin'); i.focus(); i.select();
    const ok = () => { const v = parseFloat(i.value); if (isFinite(v)) setTo(v); closeModal(); };
    $('#kok').onclick = ok; $('#kno').onclick = closeModal; i.onkeydown = ev => { if (ev.key === 'Enter') ok(); if (ev.key === 'Escape') closeModal(); };
  });
  /* 1.3.10: le frecce su una manopola cambiano solo la manopola. Prima arrivavano anche alle scorciatoie della finestra
     (freccia = preset successivo/precedente): tornando al preset lo si ricaricava dal salvato, modifiche perse */
  svg.addEventListener('keydown', e => { const p = P(), st = p.step > 0 ? p.step : (p.max - p.min) / 100; if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { setTo(p.v + st); e.preventDefault(); e.stopPropagation(); } if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { setTo(p.v - st); e.preventDefault(); e.stopPropagation(); } });
}
function redrawKnob(svg, p) {
  const col = getComputedStyle(svg.closest('.knobs')).getPropertyValue('--c') || 'var(--acc)';
  const t = document.createElement('div'); t.innerHTML = knobSVG(p, col.trim() || 'var(--acc)');
  const n = t.firstChild; svg.innerHTML = n.innerHTML;
  const kv = svg.parentNode.querySelector('.kv'); if (kv) kv.textContent = fmtv(p);
}

/* ---------------- barra laterale ---------------- */
$('#tabs').querySelectorAll('button').forEach(b => b.onclick = () => { tab = b.dataset.t; $('#tabs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); lastSide = ''; render(); });
function renderSide(s, on) {
  let h = '';
  if (tab === 'presets') {
    const PS = s.PS || [], cur = s.psCur ?? -1;
    if (!on) h = '<p class="emp">Connect the pedal to see its presets.</p>';
    else h = '<div class="sect eng">' + PS.filter(Boolean).length + ' presets</div><div class="plist">' + PS.map((p, i) => '<div class="prow' + (i === cur ? ' on' : '') + (p ? '' : ' empty') + '" data-p="' + i + '"><span class="n">' + String(i + 1).padStart(2, '0') + '</span><span class="t">' + esc(p ? p.name : 'empty') + '</span></div>').join('') + '</div>';
  } else if (tab === 'library') {
    const C = s.CAPS || [], I = s.IRS || [];
    h = '<div class="drop" id="drop">Drop <b>.nam</b> captures and <b>.wav</b> IRs here<br><span style="font-size:11.5px">or</span><br><button class="btn" id="lfiles" style="margin-top:6px">Choose files…</button></div>' +
      '<div class="bar" style="margin:10px 0" id="upbar"><i></i></div>' +
      '<div class="sect eng">Amp captures · ' + C.filter(Boolean).length + '</div><div class="libl">' + C.map((c, i) => c ? '<div class="lrow' + (i === s.capAct ? ' on' : '') + '"><span class="t">' + esc(c.name) + '</span><span class="eng" style="font-size:9px">' + [c.full ? 'Full' : '', c.lite ? 'Lite' : ''].filter(Boolean).join('+') + '</span><button class="x" data-dc="' + i + '" title="Delete">✕</button></div>' : '').join('') + '</div>' +
      '<div class="sect eng">Cab IRs · ' + I.filter(Boolean).length + '</div><div class="libl">' + I.map((c, i) => c ? '<div class="lrow"><span class="t">' + esc(c.name) + '</span><button class="x" data-di="' + i + '" title="Delete">✕</button></div>' : '').join('') + '</div>';
  } else if (tab === 'backup') {
    h = '<div class="card2"><b>Back up all presets</b><p>Every preset in one file on the computer.</p><button class="btn pri" id="bkall"' + (on ? '' : ' disabled') + '>Back up…</button></div>' +
      '<div class="card2"><b>Restore</b><p>Writes the presets of a backup file back into the same slots (you confirm first).</p><button class="btn" id="bkres"' + (on ? '' : ' disabled') + '>Restore from file…</button></div>' +
      '<div class="card2"><b>Share one preset</b><p>Save the current preset to a file, or load one into an empty slot.</p><div style="display:flex;gap:6px"><button class="btn" id="bk1"' + (on ? '' : ' disabled') + '>Export current…</button><button class="btn" id="bki"' + (on ? '' : ' disabled') + '>Import…</button></div></div>';
  } else if (tab === 'pc') {
    h = libHTML(on);
  } else if (tab === 'sets') {
    h = setsHTML(on);
  } else {
    const a = updAvail();
    h = (a.fw ? '<div class="card2 hl"><b>Firmware ' + esc(a.fw.v) + ' is available</b><p>Downloaded from the Namoid releases and checked before writing.</p><button class="btn pri" id="fwupd">Download and install</button></div>' : '') +
      '<div class="card2"><b>Update the firmware</b><p>Choose a Namoid firmware file (namoid_vXX.bin). It is written only into the Namoid app area of the pedal (0xA0000); presets, captures and settings stay.</p><button class="btn pri" id="fwgo">Choose firmware…</button><div class="bar"><i id="fwbar"></i></div><p id="fwmsg"></p></div>' +
      '<div class="card2"><p>Firmware in the pedal: <b id="fwver">' + esc(s.S && s.S.fw ? s.S.fw : (on ? '?' : '—')) + '</b>' + (a.latestFw ? '<br>Latest published: <b>' + esc(a.latestFw.v) + '</b>' : '') + '</p><button class="btn" id="updchk">Check for updates</button></div>';
  }
  const SB = $('#sbody');
  if (h === lastSide) return;
  lastSide = h; SB.innerHTML = h;
  SB.querySelectorAll('[data-p]').forEach(e => { e.onclick = () => F.loadPreset(+e.dataset.p); e.oncontextmenu = ev => { ev.preventDefault(); presetMenu(+e.dataset.p); }; });
  const dr = $('#drop');
  if (dr) {
    dr.ondragover = e => { e.preventDefault(); dr.classList.add('over'); };
    dr.ondragleave = () => dr.classList.remove('over');
    dr.ondrop = async e => { e.preventDefault(); dr.classList.remove('over'); const fs = [...e.dataTransfer.files].map(f => ({ name: f.name, file: f })); await importFiles(fs); };
    $('#lfiles').onclick = async () => { const fs = await H.openFile([{ name: 'Captures and IRs', extensions: ['nam', 'wav'] }], true); await importFiles(fs.map(f => ({ name: f.name, data: f.data }))); };
  }
  SB.querySelectorAll('[data-dc]').forEach(e => e.onclick = () => delLib('cap', +e.dataset.dc));
  SB.querySelectorAll('[data-di]').forEach(e => e.onclick = () => delLib('ir', +e.dataset.di));
  const bk = $('#bkall'); if (bk) bk.onclick = () => M.document.getElementById('pbk').click();
  const br = $('#bkres'); if (br) br.onclick = () => feedInput('prsf', [{ name: 'Namoid backup', extensions: ['json'] }]);
  const b1 = $('#bk1'); if (b1) b1.onclick = exportOne;
  const bi = $('#bki'); if (bi) bi.onclick = importOne;
  const fw = $('#fwgo'); if (fw) fw.onclick = flashFirmware;
  const fu = $('#fwupd'); if (fu) fu.onclick = () => $('#bupd').click();
  const uc = $('#updchk'); if (uc) uc.onclick = () => updCheck(true);
  if (tab === 'pc') libBind(SB);
  if (tab === 'sets') setsBind(SB);
}
async function presetMenu(i) {
  const s = ns(), p = (s.PS || [])[i];
  modal('<h3>Preset ' + String(i + 1).padStart(2, '0') + (p ? ' · ' + esc(p.name) : ' (empty)') + '</h3><div class="plst">' +
    (p ? '<button data-a="load">Load</button><button data-a="cmp">Compare with another preset…</button><button data-a="lib">Save to the PC library</button>' + (SET.d ? '<button data-a="set">Add to setlist "' + esc(SET.d.name) + '"</button>' : '') : '') + '<button data-a="save">Save the current sound here</button><button data-a="new">Start an empty chain here</button>' + (p ? '<button data-a="del" style="color:var(--bad)">Delete</button>' : '') + '</div><div class="erow"><button class="btn" data-a="x">Cancel</button></div>');
  $('#mbox').querySelectorAll('[data-a]').forEach(b => b.onclick = async () => {
    closeModal(); const a = b.dataset.a;
    if (a === 'load') F.loadPreset(i);
    if (a === 'cmp') compareFlow(i);
    if (a === 'lib') { try { const x = await presetJSON(i); const r = await H.lib.write('Presets/' + fname(x.name) + '.namoid.json', new TextEncoder().encode(x.txt), false); toast('Saved to the library: ' + r); LB.loaded = false; } catch (e) { toast(e.message); } }
    if (a === 'set' && SET.d) { SET.d.items.push({ slot: i, name: p.name, song: '', note: '' }); await setSave(); toast('Added to ' + SET.d.name); lastSide = ''; render(); }
    if (a === 'save') doSave(i, false);
    if (a === 'new') F.newPreset(i);
    if (a === 'del' && await H.confirm('Delete preset ' + (i + 1) + ' "' + p.name + '"?', 'This cannot be undone.', 'Delete')) { try { await F.getj('/api/pdel?s=' + i); F.reload(); M.loadPresetsList && M.loadPresetsList(); } catch (e) {} setTimeout(() => F.reload(), 300); }
  });
}
async function importFiles(list) {
  for (const f of list) {
    const nm = f.name || 'file';
    try {
      if (/\.nam$/i.test(nm)) { toast('Sending ' + nm + '…'); const txt = f.file ? await f.file.text() : new TextDecoder().decode(f.data); await F.importNam(txt, nm); toast(nm + ' stored'); }
      else if (/\.wav$/i.test(nm)) { toast('Sending ' + nm + '…'); const ab = f.file ? await f.file.arrayBuffer() : new Uint8Array(f.data).buffer; await F.importIr(ab, nm); toast(nm + ' stored'); }
      else toast(nm + ': only .nam and .wav');
    } catch (e) { toast(nm + ': ' + e.message); }
  }
  try { await F.loadCaps(); await F.loadIrs(); } catch (e) {}
  const p = $('#upbar i'); if (p) p.style.width = '0';
  lastSide = ''; render();
}
async function delLib(kind, i) {
  const s = ns(), it = (kind === 'cap' ? s.CAPS : s.IRS)[i];
  if (!it || !await H.confirm('Delete "' + it.name + '" from the pedal?', '', 'Delete')) return;
  try { const d = await F.getj((kind === 'cap' ? '/api/capdel?s=' : '/api/irdel?s=') + i); if (d.err) toast(d.err); } catch (e) {}
  try { await F.loadCaps(); await F.loadIrs(); } catch (e) {}
  lastSide = ''; render();
}
/* un file scelto qui va all'<input type=file> dell'interfaccia dell'app */
async function feedInput(id, filters) {
  const fs = await H.openFile(filters, false); if (!fs.length) return;
  const inp = M.document.getElementById(id); if (!inp) return;
  const dt = new M.DataTransfer(); dt.items.add(new M.File([fs[0].data], fs[0].name)); inp.files = dt.files;
  inp.dispatchEvent(new M.Event('change', { bubbles: true }));
}
async function exportOne() {
  const s = ns(), i = s.psCur; if (i == null || i < 0 || !(s.PS || [])[i]) return toast('Save the sound as a preset first');
  try { const d = await F.getj('/api/pexport?s=' + i); if (!d.d) return toast(d.err || 'Not exported');
    const txt = JSON.stringify({ app: 'Namoid', kind: 'presets', v: 1, date: new Date().toISOString(), slots: [{ i, name: d.name, d: d.d }] });
    const r = await H.saveFile((d.name || 'preset').replace(/[^\w\- ]+/g, '_') + '.namoid.json', new TextEncoder().encode(txt), [{ name: 'Namoid preset', extensions: ['json'] }]);
    if (r) toast('Preset saved');
  } catch (e) { toast(e.message); }
}
async function importOne() {
  const fs = await H.openFile([{ name: 'Namoid preset or backup', extensions: ['json'] }], false); if (!fs.length) return;
  let b; try { b = JSON.parse(new TextDecoder().decode(fs[0].data)); } catch (e) { return toast("That file isn't a Namoid preset"); }
  const sl = b && b.kind === 'presets' && Array.isArray(b.slots) ? b.slots.filter(x => x && typeof x.d === 'string') : [];
  if (!sl.length) return toast("That file isn't a Namoid preset");
  const s = ns(); let free = (s.PS || []).findIndex(p => !p);
  let ok = 0;
  for (const x of sl) {
    if (free < 0) { toast('No empty slot left'); break; }
    try { const u8 = Uint8Array.from(atob(x.d), c => c.charCodeAt(0)); const r = await L.request('/api/pimport?s=' + free, u8); if (r.status < 400) ok++; } catch (e) {}
    free = (s.PS || []).findIndex((p, j) => !p && j > free);
  }
  toast(ok + ' preset' + (ok === 1 ? '' : 's') + ' imported into empty slots');
  setTimeout(() => F.reload(), 300);
  try { const d = await F.getj('/api/presets'); M.eval && M.eval('PS = ' + JSON.stringify(d.slots) + '; refresh()'); } catch (e) {}
}

/* ---------------- firmware ---------------- */
function checkImage(u8) {
  if (u8.length < 0x200 || u8[0] !== 0xE9) return 'Not an ESP32 firmware image';
  const dv = new DataView(u8.buffer, u8.byteOffset);
  if (dv.getUint32(0x20, true) !== 0xABCD5432) return 'Firmware description missing';
  const td = new TextDecoder(), z = a => { const e = a.indexOf(0); return td.decode(e >= 0 ? a.subarray(0, e) : a); };
  const ver = z(u8.subarray(0x30, 0x50)), proj = z(u8.subarray(0x50, 0x70));
  if (proj !== 'namoid') return 'This is not a Namoid firmware (project "' + proj + '")';
  if (u8.length > 0x300000) return 'File too large for the Namoid area';
  return { ver };
}
async function flashFirmware() {
  const fs = await H.openFile([{ name: 'Namoid firmware', extensions: ['bin'] }], false); if (!fs.length) return;
  return flashData(new Uint8Array(fs[0].data), fs[0].name);
}
async function flashData(u8, fname0) {
  const chk = checkImage(u8);
  if (typeof chk === 'string') return toast(chk);
  if (!await H.confirm('Write firmware ' + chk.ver + ' to the pedal?', fname0 + ' · ' + Math.round(u8.length / 1024) + ' KB, written at 0xA0000 (Namoid area only). Do not unplug the cable until it finishes. Presets, captures and settings stay.', 'Write firmware')) return;
  const msg = t => { const m = $('#fwmsg'); if (m) m.textContent = t; };
  const bar = v => { const b = $('#fwbar'); if (b) b.style.width = v + '%'; };
  let port = L.port;
  try {
    if (L.state === 'on') port = await L.release();
    if (!port) port = await navigator.serial.requestPort();
    msg('Entering the bootloader…');
    const transport = new Transport(port, true);
    const term = { clean() {}, writeLine(d) { console.log(d); }, write(d) {} };
    const esp = new ESPLoader({ transport, baudrate: 921600, romBaudrate: 115200, terminal: term });
    const chip = await esp.main();
    if (!/ESP32-S3/i.test(chip)) throw new Error('unexpected chip ' + chip + ': nothing written');
    /* v1.3, come il Flasher: 1) la partizione dell'app Namoid e' dove ci si aspetta e il file ci sta */
    msg('Checking the partition table…');
    const pt = await esp.readFlash(0x8000, 0xC00), pdv = new DataView(pt.buffer, pt.byteOffset);
    let part = null;
    for (let o = 0; o + 32 <= pt.length; o += 32) {
      if (pt[o] !== 0xAA || pt[o + 1] !== 0x50) break;
      const lab = new TextDecoder().decode(pt.subarray(o + 12, o + 28)).replace(/\0.*$/, '');
      if (pt[o + 2] === 0 && pdv.getUint32(o + 4, true) === 0xA0000) part = { label: lab, size: pdv.getUint32(o + 8, true) };
    }
    if (!part) throw new Error('no app partition at 0xA0000 on this pedal: nothing written');
    if (u8.length > part.size) throw new Error('the firmware (' + Math.round(u8.length / 1024) + ' KB) does not fit the ' + part.label + ' partition (' + Math.round(part.size / 1024) + ' KB): nothing written');
    /* 2) copia di riserva del firmware attuale (la sua lunghezza si ricava dai segmenti dell'immagine) */
    msg('Saving a copy of the current firmware…');
    let curLen = 0;
    try {
      const h = await esp.readFlash(0xA0000, 24);
      if (h[0] === 0xE9) {
        let off = 24;
        for (let sg = 0; sg < h[1] && sg < 32; sg++) { const sh = await esp.readFlash(0xA0000 + off, 8); off += 8 + new DataView(sh.buffer, sh.byteOffset).getUint32(4, true); if (off > part.size) { off = 0; break; } }
        if (off) curLen = ((off + 1 + 15) & ~15) + (h[23] ? 32 : 0);
      }
    } catch (e) { curLen = 0; }
    let bkFile = '';
    if (curLen > 0 && curLen <= part.size) {
      const cur = await esp.readFlash(0xA0000, curLen, (pk, got, tot) => { bar(Math.round(40 * got / tot)); msg('Saving a copy of the current firmware… ' + Math.round(100 * got / tot) + '%'); });
      let cv = '';
      try { if (new DataView(cur.buffer, cur.byteOffset).getUint32(0x20, true) === 0xABCD5432) { const e0 = cur.subarray(0x30, 0x50), z = e0.indexOf(0); cv = new TextDecoder().decode(z >= 0 ? e0.subarray(0, z) : e0); } } catch (e) {}
      const stamp = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 16);
      bkFile = await H.fwBackup('namoid_' + (cv || 'previous') + '_backup_' + stamp + '.bin', cur);
    } else if (!await H.confirm('The current firmware could not be read for a backup copy.', 'Write the new firmware anyway?', 'Write without backup')) throw new Error('cancelled: nothing written');
    /* 3) scrittura (solo l'area Namoid, mai tutta la memoria) e verifica con l'MD5 calcolato dal pedale */
    msg('Writing to ' + chip + '…');
    const want = await H.md5(u8);
    await esp.writeFlash({ fileArray: [{ data: u8, address: 0xA0000 }], flashMode: 'keep', flashFreq: 'keep', flashSize: 'keep', eraseAll: false, compress: true,
      reportProgress: (i, w, t) => { bar(40 + Math.round(55 * w / t)); msg('Writing… ' + Math.round(100 * w / t) + '%'); } });
    msg('Verifying…');
    const got = (await esp.flashMd5sum(0xA0000, u8.length)).toLowerCase();
    if (got !== want) throw new Error('verification failed: the pedal holds different data (MD5 ' + got.slice(0, 8) + '…, expected ' + want.slice(0, 8) + '…). Try again' + (bkFile ? '; the previous firmware is saved in ' + bkFile : ''));
    if (bkFile) setTimeout(() => toast('Previous firmware saved in Library › Firmware backups'), 4500);
    msg('Restarting the pedal…');
    await esp.after('hard_reset');
    try { await transport.disconnect(); } catch (e) {}
    bar(100); msg('Done: firmware ' + chk.ver + ' installed and verified.');
    toast('Firmware ' + chk.ver + ' installed');
    setTimeout(async () => { try { await L.connect(port); } catch (e) {} }, 3500);
  } catch (e) {
    msg('Error: ' + (e.message || e)); toast('Firmware update failed: ' + (e.message || e));
  }
}

/* =====================================================================================
   1. TRASCINARE I PEDALI: nuovo ordine e passaggio tra Path 1 / Path 2 / parte comune
   ===================================================================================== */
let dnd = null, dndJust = 0;
const NODRAG = ['amp', 'amp2', 'inz'];
function dropTargets(b) {
  const T = [], blk = el => el.classList.contains('ped') ? el.dataset.b : el.classList.contains('ghost') ? (el.dataset.act === 'amp2on' ? 'amp2' : 'amp') : '';
  const isIt = c => c.matches('.io,.ped,.addp,.node,.paths,.ladd,.ghost');
  const push = (x, top, bot, t) => { if (t.after === b || t.before === b) return; T.push(Object.assign({ x, top, bot, kind: 'slot' }, t)); };
  const scan = (cont, lane) => {
    const its = [...cont.children].filter(isIt);
    let ampSeen = false;
    if (lane && its[0] && its[0].classList.contains('ped')) { const r = its[0].getBoundingClientRect(); push(r.left - 13, r.top, r.bottom, { after: '', before: its[0].dataset.b, lane, zone: 'pre' }); }
    for (let i = 0; i < its.length; i++) {
      const A = its[i], B = its[i + 1];
      if (blk(A) === 'amp' || blk(A) === 'amp2' || A.classList.contains('mix')) ampSeen = true;
      if (A.classList.contains('ladd')) { const r = A.getBoundingClientRect(); push((r.left + r.right) / 2, r.top - 40, r.bottom + 40, { after: A.dataset.aa, before: A.dataset.ab, lane, zone: A.dataset.ab ? 'pre' : 'post' }); continue; }
      if (!B || B.classList.contains('ladd') || A.classList.contains('paths') || B.classList.contains('paths')) continue;
      let after = blk(A), before = blk(B);
      if (A.classList.contains('mix')) after = 'amp';
      if (after === 'amp2') after = 'amp';
      if (before === 'amp2') before = '';
      if (!after && !before && !B.classList.contains('node')) continue;
      if (!after && !before && A.classList.contains('io') && B.classList.contains('addp')) continue;
      const ra = A.getBoundingClientRect(), rb = B.getBoundingClientRect();
      push((ra.right + rb.left) / 2, Math.min(ra.top, rb.top), Math.max(ra.bottom, rb.bottom), { after, before, lane, zone: ampSeen ? 'post' : 'pre' });
    }
  };
  for (const ln of $('#lanes').querySelectorAll('.lane')) {
    scan(ln, 0);
    ln.querySelectorAll('.path').forEach((p, i) => scan(p, i + 1));
  }
  return T;
}
function dndStart(e, el) {
  const b = el.dataset.b;
  if (e.button !== 0 || e.target.closest('.fsw') || NODRAG.includes(b) || (F.ddiOn && F.ddiOn())) return;
  dnd = { b, el, x0: e.clientX, y0: e.clientY, on: false, tg: null };
}
window.addEventListener('pointermove', e => {
  if (!dnd) return;
  if (!dnd.on) {
    if (Math.hypot(e.clientX - dnd.x0, e.clientY - dnd.y0) < 7) return;
    dnd.on = true; dnd.T = dropTargets(dnd.b);
    const g = dnd.el.cloneNode(true); g.className += ' dragghost'; g.style.zoom = $('#lanes').style.zoom || 1; document.body.appendChild(g); dnd.g = g;
    dnd.el.classList.add('dragsrc');
    const ind = document.createElement('div'); ind.id = 'dropind'; document.body.appendChild(ind); dnd.ind = ind;
    const tip = document.createElement('div'); tip.id = 'droptip'; document.body.appendChild(tip); dnd.tip = tip;
  }
  dnd.g.style.left = e.clientX + 'px'; dnd.g.style.top = e.clientY + 'px';
  let best = null, bd = 1e9;
  for (const t of dnd.T) { if (e.clientY < t.top - 50 || e.clientY > t.bot + 50) continue; const d = Math.abs(e.clientX - t.x); if (d < bd) { bd = d; best = t; } }
  dnd.tg = best && bd < 110 ? best : null;
  if (dnd.tg) { const t = dnd.tg; Object.assign(dnd.ind.style, { display: 'block', left: (t.x - 3) + 'px', top: t.top + 'px', height: (t.bot - t.top) + 'px' }); }
  else dnd.ind.style.display = 'none';
  const BLK = ns().BLK || {}, nm = (BLK[dnd.b] || {}).name || dnd.b;
  dnd.tip.textContent = dnd.tg ? nm + ' → ' + whereTxt(dnd.tg) : nm + ': drop it between two blocks';
  dnd.tip.style.left = (e.clientX + 16) + 'px'; dnd.tip.style.top = (e.clientY + 18) + 'px';
});
window.addEventListener('pointerup', () => {
  if (!dnd) return;
  const d = dnd; dnd = null;
  if (!d.on) return;
  dndJust = Date.now();
  d.g.remove(); d.ind.remove(); d.tip.remove(); d.el.classList.remove('dragsrc');
  if (d.tg && M.dropOn) { const t = Object.assign({}, d.tg); delete t.x; delete t.top; delete t.bot; M.dropOn(d.b, t, false); }
});
function whereTxt(t) {
  const BLK = ns().BLK || {}, n = k => (BLK[k] || {}).name || k;
  const lane = t.lane ? 'Path ' + t.lane + ' · ' : (F.dual && F.dual() ? 'Both paths · ' : '');
  if (t.before === 'amp') return lane + 'just before the amp';
  if (t.after === 'amp') return lane + (t.lane ? 'just after the amp' : (F.dual && F.dual() ? 'after the merge' : 'just after the amp'));
  if (t.after) return lane + 'after ' + n(t.after);
  if (t.before) return lane + 'before ' + n(t.before);
  return lane + 'at the start';
}

/* =====================================================================================
   2. ANNULLA / RIPRISTINA: si registrano le modifiche fatte da chi usa lo Studio o App view
   ===================================================================================== */
const UND = { u: [], r: [], base: null, sig: '', ctx: '', pre: -2, last: 0, act: 0, busy: false, settle: 0 };
const markAct = () => { UND.act = Date.now(); };
['pointerdown', 'keydown', 'wheel', 'input'].forEach(t => document.addEventListener(t, markAct, true));
function takeSnap(s) {
  const v = {};
  for (const p of s.P || []) { if (p.t === 'glob' && p.k !== 'paths' && p.k !== 'ddi') continue; if (p.k === 'tempo') continue; v[p.k] = p.v; }
  return { v, ord: (s.ORD || []).join(',') };
}
function trackChange(s, on) {
  if (!on) { UND.base = null; UND.ctx = ''; return; }
  const ctx = (s.psCur ?? -1) + '|' + (s.SN ? s.SN.act : '');
  const cur = takeSnap(s), sig = JSON.stringify(cur);
  if (ctx !== UND.ctx || !UND.base) {
    const pre = s.psCur ?? -1;
    if (pre !== UND.pre) { UND.u = []; UND.r = []; UND.pre = pre; presetLoaded(pre); }
    UND.ctx = ctx; UND.base = cur; UND.sig = sig; UND.settle = Date.now() + 2500; undoUI(); return;
  }
  if (sig === UND.sig) return;
  const now = Date.now();
  if (!UND.busy && now > UND.settle && now - UND.act < 4000) {
    if (now - UND.last > 1000) { UND.u.push(UND.base); if (UND.u.length > 100) UND.u.shift(); UND.r = []; }
    UND.last = now;
  } else if (now <= UND.settle && !UND.u.length) presetLoaded(s.psCur ?? -1);
  UND.base = cur; UND.sig = sig; undoUI();
}
async function applySnap(t) {
  const s = ns(), cur = takeSnap(s);
  UND.busy = true;
  try {
    const first = Object.keys(t.v).filter(k => (/\.(model|use|on|par)$/.test(k) || k === 'paths' || k === 'ddi') && k in cur.v && cur.v[k] !== t.v[k]);
    const rank = k => /\.model$/.test(k) ? 0 : /\.use$/.test(k) ? 1 : (k === 'paths' || k === 'ddi' || /\.par$/.test(k)) ? 2 : 3;
    first.sort((a, b) => rank(a) - rank(b));
    if (t.ord && t.ord !== cur.ord) { const d = await F.getj('/api/order?o=' + F.noAmp2(t.ord.split(',')).join(',')); if (d && d.err) toast(d.err); }
    for (const k of first) await F.setNow(k, t.v[k]);
    if (first.length || t.ord !== cur.ord) await F.reload();
    const s1 = ns();
    for (const [k, v] of Object.entries(t.v)) { if (first.includes(k)) continue; const p = s1.PK[k]; if (p && Math.abs(p.v - v) > 1e-9) await F.setNow(k, v); }
    await F.reload();
  } catch (e) { toast('Not restored: ' + (e.message || e)); }
  UND.settle = Date.now() + 1200; UND.busy = false;
  UND.base = takeSnap(ns()); UND.sig = JSON.stringify(UND.base); lastEd = ''; render(); undoUI();
}
async function undo() { if (UND.busy || !UND.u.length) return; const t = UND.u.pop(); UND.r.push(takeSnap(ns())); toast('Undo'); await applySnap(t); }
async function redo() { if (UND.busy || !UND.r.length) return; const t = UND.r.pop(); UND.u.push(takeSnap(ns())); toast('Redo'); await applySnap(t); }
function undoUI() { const u = $('#bundo'), r = $('#bredo'); if (u) { u.disabled = !UND.u.length || UND.busy; r.disabled = !UND.r.length || UND.busy; } edited(); }
$('#bundo').onclick = undo; $('#bredo').onclick = redo;

/* ---------- confronto tra preset: istantanea di ogni preset quando lo carichi ---------- */
let pcache = {}; try { pcache = JSON.parse(localStorage.getItem('nsPresetCache') || '{}'); } catch (e) {}
const pcSave = () => { try { localStorage.setItem('nsPresetCache', JSON.stringify(pcache)); } catch (e) {} };
function presetLoaded(i) {
  clearTimeout(UND.capT);
  if (i == null || i < 0) return;
  UND.capT = setTimeout(() => { const s = ns(), p = (s.PS || [])[i]; if (s.psCur !== i || UND.u.length || !p) return; pcache[i] = { name: p.name, t: Date.now(), v: takeSnap(s).v, ord: (s.ORD || []).join(',') }; pcSave(); edited(); }, 2600);
}
function edited() {                                           // "EDITED" sul display se il suono non e' piu' quello salvato
  const s = ns(), i = s.psCur ?? -1, c = pcache[i], p = (s.PS || [])[i], el = $('#psub');
  if (!el || !p || L.state !== 'on') return;
  const d = c && c.name === p.name ? diffSnaps(c, takeSnap(s)).length : (UND.u.length ? 1 : 0);
  el.textContent = 'PRESET ' + String(i + 1).padStart(2, '0') + (d ? ' · EDITED' : '');
  $('#plcd').classList.toggle('edited', !!d);
}
function diffSnaps(a, b) {
  const s = ns(), PK = s.PK || {}, BLK = s.BLK || {}, out = [];
  const onv = (snap, blk) => { const k = blk + '.on'; return k in snap.v ? snap.v[k] > 0.5 : true; };
  const keys = new Set([...Object.keys(a.v || {}), ...Object.keys(b.v || {})]);
  for (const k of keys) {
    const x = (a.v || {})[k], y = (b.v || {})[k];
    if (x === undefined || y === undefined || Math.abs(x - y) < 1e-6) continue;
    const blk = k.split('.')[0], suf = k.slice(blk.length + 1);
    if (BLK[blk] && suf !== 'on' && !onv(a, blk) && !onv(b, blk)) continue;
    const p = PK[k] || { k, l: suf || k, min: 0, max: 1 };
    const f = v => { if (suf === 'on') return v > 0.5 ? 'On' : 'Off'; return fmtv(Object.assign({}, p, { v })); };
    out.push({ blk: BLK[blk] ? BLK[blk].name : (blk === 'paths' || blk === 'ddi' ? 'Setup' : blk), l: suf === 'on' ? 'On / off' : (p.l || suf), from: f(x), to: f(y) });
  }
  if (a.ord && b.ord && F.noAmp2 && F.noAmp2(a.ord.split(',')).join() !== F.noAmp2(b.ord.split(',')).join()) out.push({ blk: 'Chain', l: 'Order of the blocks', from: 'before', to: 'changed' });
  return out.sort((p, q) => p.blk.localeCompare(q.blk));
}
function diffHTML(d, ha, hb) {
  if (!d.length) return '<p class="emp">No differences.</p>';
  let h = '<table class="dtab"><tr><th>Block</th><th>Setting</th><th>' + esc(ha) + '</th><th>' + esc(hb) + '</th></tr>', last = '';
  for (const x of d) { h += '<tr><td>' + (x.blk !== last ? esc(x.blk) : '') + '</td><td>' + esc(x.l) + '</td><td>' + esc(x.from) + '</td><td><b>' + esc(x.to) + '</b></td></tr>'; last = x.blk; }
  return h + '</table>';
}
async function saveFlow() {
  const s = ns(); if (!F.savePreset || L.state !== 'on') return;
  let i = s.psCur >= 0 ? s.psCur : (s.PS || []).findIndex(p => !p); if (i < 0) i = 0;
  const p = (s.PS || [])[i], c = pcache[i];
  if (p && c && c.name === p.name) {
    const d = diffSnaps(c, takeSnap(s));
    modal('<h3>Save preset ' + String(i + 1).padStart(2, '0') + ' · ' + esc(p.name) + '</h3><p class="eng" style="text-transform:none;letter-spacing:.02em">' + (d.length ? d.length + ' change' + (d.length === 1 ? '' : 's') + ' from the saved version:' : 'Nothing changed since it was loaded.') + '</p>' +
      '<div class="dwrap">' + diffHTML(d, 'Saved', 'Now') + '</div><div class="erow"><button class="btn pri" id="svok">Save</button><button class="btn" id="svas">Save as…</button><button class="btn" id="svno">Cancel</button></div>');
    $('#svok').onclick = () => { closeModal(); doSave(i, true); };
    $('#svas').onclick = () => { closeModal(); doSave(i, false); };
    $('#svno').onclick = closeModal;
  } else doSave(i, false);
}
async function doSave(i, keep) {
  await F.savePreset(i, keep);
  setTimeout(() => { const s = ns(), p = (s.PS || [])[i]; if (p && s.psCur === i) { pcache[i] = { name: p.name, t: Date.now(), v: takeSnap(s).v, ord: (s.ORD || []).join(',') }; pcSave(); UND.u = []; UND.r = []; undoUI(); } }, 1500);
}
$('#psave').onclick = saveFlow;
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function readPreset(i) {                              // carica un preset per un attimo per leggerlo
  F.loadPreset(i, true);                                    // 1.3.11: la conferma per le modifiche non salvate si chiede prima, una volta
  for (let k = 0; k < 40; k++) { await sleep(150); if (ns().psCur === i) break; }
  await sleep(2200);
  const s = ns(), p = (s.PS || [])[i];
  if (p && s.psCur === i) { pcache[i] = { name: p.name, t: Date.now(), v: takeSnap(s).v, ord: (s.ORD || []).join(',') }; pcSave(); }
}
async function compareFlow(i) {
  const s = ns(), PS = s.PS || [];
  modal('<h3>Compare ' + String(i + 1).padStart(2, '0') + ' · ' + esc(PS[i].name) + ' with…</h3><div class="plst" style="max-height:52vh;overflow:auto">' +
    PS.map((p, j) => p && j !== i ? '<button data-j="' + j + '">' + String(j + 1).padStart(2, '0') + ' · ' + esc(p.name) + (pcache[j] && pcache[j].name === p.name ? '' : ' <span style="color:var(--dim)">(not read yet)</span>') + '</button>' : '').join('') + '</div><div class="erow"><button class="btn" data-c>Cancel</button></div>');
  $('#mbox').querySelector('[data-c]').onclick = closeModal;
  $('#mbox').querySelectorAll('[data-j]').forEach(b => b.onclick = () => showCompare(i, +b.dataset.j));
}
async function showCompare(i, j) {
  const s = ns(), PS = s.PS || [], ok = k => pcache[k] && PS[k] && pcache[k].name === PS[k].name;
  const miss = [i, j].filter(k => !ok(k));
  if (miss.length) {
    modal('<h3>Read the presets first</h3><p>To compare them the Studio has to load ' + miss.map(k => '<b>' + String(k + 1).padStart(2, '0') + ' ' + esc(PS[k].name) + '</b>').join(' and ') + ' for a moment, then it goes back to the current sound' + (UND.u.length ? ' (<b>your unsaved changes would be lost</b>)' : '') + '. Turn the volume down: the sound switches briefly.</p><div class="erow"><button class="btn pri" id="rdok">Read and compare</button><button class="btn" id="rdno">Cancel</button></div>');
    $('#rdno').onclick = closeModal;
    $('#rdok').onclick = async () => {
      const st = ns().S;
      if (st && st.dt && !confirm('The current preset has unsaved changes: reading other presets loads them and the changes are lost. Continue?')) { closeModal(); return; }
      const back = ns().psCur; modal('<h3>Reading…</h3><p>Loading the presets one at a time.</p>');
      for (const k of miss) await readPreset(k);
      if (back >= 0 && back !== ns().psCur) { F.loadPreset(back, true); await sleep(1500); }
      showCompare(i, j);
    };
    return;
  }
  const d = diffSnaps(pcache[i], pcache[j]);
  modal('<h3>' + String(i + 1).padStart(2, '0') + ' ' + esc(PS[i].name) + '  ↔  ' + String(j + 1).padStart(2, '0') + ' ' + esc(PS[j].name) + '</h3><p class="eng" style="text-transform:none;letter-spacing:.02em">' + d.length + ' difference' + (d.length === 1 ? '' : 's') + ' (blocks that are off in both are skipped)</p><div class="dwrap">' + diffHTML(d, PS[i].name, PS[j].name) + '</div><div class="erow"><button class="btn" id="cmpx">Close</button></div>');
  $('#cmpx').onclick = closeModal;
}

/* =====================================================================================
   3. AGGIUNGI BLOCCO e MIX nello Studio (senza App view)
   ===================================================================================== */
function endPos() {                                       // "Add block" in fondo alla catena
  let parts = { post: [] }; try { parts = F.chainParts(); } catch (e) {}
  const D = F.dual && F.dual(), post = parts.post.filter(b => !D || !F.laneOf(b));
  return { after: post.length ? post[post.length - 1] : 'amp', lane: 0, before: '' };
}
function openAddPanel(pos) {
  if (L.state !== 'on' || !M.__addList) return;
  pos = pos || endPos();
  const cats = M.__addList(pos.lane || 0), s = ns(), BLK = s.BLK || {};
  const where = whereTxt(Object.assign({ kind: 'slot' }, pos));
  modal('<h3>Add block <span class="eng" style="margin-left:8px;text-transform:none;letter-spacing:.02em">' + esc(where) + '</span></h3><div class="addgrid">' +
    cats.map(c => '<div class="acat"><span class="eng">' + esc(c.n) + '</span>' + c.items.map(x => '<button class="aitem" style="--c:' + colOf(x.fam || x.b) + '" data-ab="' + esc(x.b) + '"' + (x.free ? '' : ' disabled') + '><b>' + esc(x.name) + '</b><span>' + esc(x.free ? x.d : 'Already in the chain') + '</span></button>').join('') + '</div>').join('') +
    '</div><p class="eng" style="text-transform:none;letter-spacing:.02em;margin-top:10px">★ studio quality: a richer algorithm, and the way to have one more of a type (a second reverb, a third delay). At most two in a preset; each block also offers them among its models. DSP now ' + esc(s.S && s.S.dsp != null ? s.S.dsp + '%' : '–') + '.</p><div class="erow"><button class="btn" data-c>Cancel</button></div>');
  $('#mbox').classList.add('wide');
  $('#mbox').querySelector('[data-c]').onclick = closeModal;
  try { M.paintAddDsp && M.paintAddDsp($('#mbox'), '.aitem'); } catch (e) {}     // v1.3.3: grigio se il processore non lo regge
  let adding = false;   /* v1.3.7: un clic solo (un doppio clic non deve aggiungerne due) */
  $('#mbox').querySelectorAll('[data-ab]').forEach(e => e.onclick = async () => {
    if (e.disabled || adding) return;
    adding = true;
    const b = e.dataset.ab, it = cats.reduce((a, c) => a.concat(c.items), []).find(x => x.b === b); closeModal(); toast('Adding ' + ((it && it.name) || (BLK[b] || {}).name || b) + '…');
    const nb = await M.__doAdd(pos.after, pos.lane, pos.before, b);
    sel = nb || b; lastEd = ''; render();
  });
}
function openMix() {
  const s = ns(), PK = s.PK || {};
  if (!PK['amp.pmix']) return openApp(m => m.openEditor && m.openEditor('amp', 'route'));
  const sl = (k, l, a, z) => { const p = PK[k]; if (!p) return ''; return '<div class="msl"><div class="h"><span>' + esc(l) + '</span><b data-mv="' + k + '">' + esc(fmtv(p)) + '</b></div><input type="range" data-mr="' + k + '" min="' + p.min + '" max="' + p.max + '" step="' + (p.step || 1) + '" value="' + p.v + '"><div class="s"><span>' + esc(a) + '</span><span>' + esc(z) + '</span></div></div>'; };
  const pm = Math.round(PK['amp.pmix'].v);
  modal('<h3>Mix of the two paths</h3>' + sl('amp.pmix', 'Balance', 'Only path 1', 'Only path 2') + sl('amp.pan1', 'Path 1 position', 'Left', 'Right') + sl('amp.pan2', 'Path 2 position', 'Left', 'Right') +
    '<div class="segs" style="margin-top:10px;--c:var(--amber)">' + [[0, 'Path 1 only'], [50, 'Both'], [100, 'Path 2 only']].map(([v, n]) => '<button data-pm="' + v + '" class="' + (pm === v ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' +
    '<p class="eng" style="text-transform:none;letter-spacing:.02em">Instant, without reloading the amps. Save it in a snapshot to switch paths from a footswitch.</p><div class="erow"><button class="btn" data-c>Close</button></div>');
  $('#mbox').querySelector('[data-c]').onclick = closeModal;
  $('#mbox').querySelectorAll('[data-mr]').forEach(r => r.oninput = () => { const k = r.dataset.mr; F.setv(k, +r.value); const p = ns().PK[k]; $('#mbox').querySelector('[data-mv="' + k + '"]').textContent = fmtv(p); });
  $('#mbox').querySelectorAll('[data-pm]').forEach(b => b.onclick = () => { F.setv('amp.pmix', +b.dataset.pm); setTimeout(openMix, 120); });
}

/* =====================================================================================
   4. COPIA / INCOLLA le impostazioni di un blocco (anche tra preset)
   ===================================================================================== */
const famBase = b => /^stu2?$/.test(b) ? 'stu' : b === 'camp2' ? 'camp' : b.replace(/2$/, '');
function copyBlock(b) {
  if (!b) return toast('Select a block first');
  const s = ns(), vals = {};
  for (const p of F.bparams(b)) { const suf = p.k.slice(b.length + 1); if (/^(on|lane|use|fs)$/.test(suf) || p.t === 'route' || p.t === 'lane') continue; vals[suf] = p.v; }
  const clip = { fam: famBase(b), b, name: (s.BLK[b] || {}).name || b, sub: (() => { try { return M.short(b); } catch (e) { return ''; } })(), vals };
  try { localStorage.setItem('nsClip', JSON.stringify(clip)); } catch (e) {}
  toast('Copied: ' + clip.name + (clip.sub ? ' · ' + clip.sub : ''));
}
async function pasteBlock(b) {
  if (!b) return toast('Select a block first');
  let clip = null; try { clip = JSON.parse(localStorage.getItem('nsClip') || 'null'); } catch (e) {}
  if (!clip) return toast('Nothing copied yet: select a block and press Ctrl+C');
  const BLK = ns().BLK || {};
  if (clip.fam !== famBase(b)) return toast(clip.name + ' settings fit only a ' + clip.name + ' block');
  UND.act = Date.now();
  if ('model' in clip.vals && ns().PK[b + '.model']) { await F.setNow(b + '.model', clip.vals.model); await F.reload(); }
  for (const [suf, v] of Object.entries(clip.vals)) { if (suf === 'model') continue; const p = ns().PK[b + '.' + suf]; if (p && Math.abs(p.v - v) > 1e-9) await F.setNow(b + '.' + suf, v); }
  await F.reload(); UND.act = Date.now();
  toast('Pasted into ' + ((BLK[b] || {}).name || b)); lastEd = ''; render();
}

/* =====================================================================================
   5. SCORCIATOIE DA TASTIERA
   ===================================================================================== */
const KEYS = [['1 – 4', 'Snapshot A – D'], ['← / →', 'Previous / next preset (in Live: previous / next song)'], ['T', 'Tap tempo'], ['Space', 'Selected block on / off'], ['B (hold)', 'Hear the chain without the selected block'], ['X', 'A/B: switch the selected block between its last two models'],
  ['Delete', 'Remove the selected block'], ['A', 'Add a block'], ['Ctrl+S', 'Save the preset (shows what changed)'], ['Ctrl+Z / Ctrl+Y', 'Undo / redo'],
  ['Ctrl+C / Ctrl+V', 'Copy / paste the settings of the selected block'], ['L', 'Live view'], ['U', 'Tuner'], ['Esc', 'Close the editor or a window'], ['Ctrl − / + / 0', 'Zoom'], ['F1 or ?', 'This list']];
function showKeys() { modal('<h3>Keyboard shortcuts</h3><table class="dtab">' + KEYS.map(([k, d]) => '<tr><td><b>' + esc(k) + '</b></td><td>' + esc(d) + '</td></tr>').join('') + '</table><div class="erow"><button class="btn" data-c>Close</button></div>'); $('#mbox').querySelector('[data-c]').onclick = closeModal; }
async function removeSel() {
  const b = sel, BLK = ns().BLK || {}; if (!b || b === 'amp') return;
  if (H.confirm && !await H.confirm('Remove ' + ((BLK[b] || {}).name || b) + ' from the chain?', 'Ctrl+Z brings it back.', 'Remove')) return;
  sel = null; F.removeBlock(b);
}
document.addEventListener('keydown', e => {
  if (e.defaultPrevented || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || !$('#appview').classList.contains('hid')) return;
  const live = !$('#live').classList.contains('hid'), mod = !$('#modal').classList.contains('hid');
  if (e.key === 'Escape') { if (mod) closeModal(); else if (live) liveClose(); else { sel = null; render(); } return; }
  if (mod) return;
  const k = e.key.toLowerCase(), on = L.state === 'on';
  if (e.ctrlKey && !e.altKey) {
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
    else if (k === 's') { e.preventDefault(); saveFlow(); }
    else if (k === 'c' && sel && !String(window.getSelection())) { e.preventDefault(); copyBlock(sel); }
    else if (k === 'v' && sel) { e.preventDefault(); pasteBlock(sel); }
    else if (e.key === 'ArrowRight') stepPreset(1);
    else if (e.key === 'ArrowLeft') stepPreset(-1);
    return;
  }
  if (e.altKey || e.metaKey) return;
  if (e.key === 'F1' || e.key === '?') { e.preventDefault(); return showKeys(); }
  if (!on) return;
  if (/^[1-4]$/.test(e.key)) { F.recallSnap && F.recallSnap(+e.key - 1); return; }
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); return live ? liveStep(1) : stepPreset(1); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); return live ? liveStep(-1) : stepPreset(-1); }
  if (k === 't') { F.doTap && F.doTap(); flashTap(); return; }
  if (k === 'u') { return live ? liveTuner() : openApp(m => m.openTuner && m.openTuner()); }
  if (k === 'l') { return live ? liveClose() : liveOpen(null); }
  if (live) return;
  if (k === 'a') return openAddPanel();
  if (k === 'b' && sel) { e.preventDefault(); if (!e.repeat && sel !== 'amp' && F.onP && F.onP(sel)) holdBypass(sel, true); return; }
  if (k === 'x' && sel) { e.preventDefault(); if (F.abSwap && F.prevModel(sel) != null) { F.abSwap(sel); lastEd = ''; setTimeout(render, 300); } else toast('Pick another model first: X then switches between the two'); return; }
  if (e.key === ' ' && sel) { e.preventDefault(); if (F.onP && F.onP(sel) && sel !== 'amp') F.setv(sel + '.on', F.isOn(sel) ? 0 : 1); return; }
  if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); removeSel(); }
});
/* v1.2: ascolto senza il blocco finche' si tiene premuto (pulsante o tasto B) */
function holdBypass(b, down) {
  if (down) { if (held || !F.isOn(b)) return; held = b; F.setv(b + '.on', 0); }
  else if (held) { const h = held; held = null; F.setv(h + '.on', 1); lastEd = ''; setTimeout(render, 200); }
}
document.addEventListener('keyup', e => { if (e.key.toLowerCase() === 'b' && held) holdBypass(held, false); });
window.addEventListener('blur', () => { if (held) holdBypass(held, false); });
function flashTap() { const t = $('#tap'); t.classList.add('hit'); setTimeout(() => t.classList.remove('hit'), 120); }
$('#bkeys').onclick = showKeys;

/* =====================================================================================
   6. LIBRERIA SUL PC: catture, IR e preset in cartelle, con ricerca e note
   ===================================================================================== */
const LB = { root: '', list: [], notes: {}, q: '', dir: '', open: new Set(['Captures', 'IRs', 'Presets', 'Setlists']), pick: '', loaded: false };
const KIND = { nam: 'NAM', ir: 'IR', preset: 'PRESET', set: 'SET', other: 'FILE' };
async function libLoad() {
  if (!H.lib) return;
  try { LB.root = await H.lib.root(); LB.list = await H.lib.list(); LB.notes = await H.lib.notes(); LB.loaded = true; } catch (e) { toast('Library: ' + e.message); }
  lastSide = ''; render();
}
function libHTML(on) {
  if (!H.lib) return '<p class="emp">Not available in this build.</p>';
  if (!LB.loaded) { libLoad(); return '<p class="emp">Opening the library…</p>'; }
  const q = LB.q.trim().toLowerCase();
  const match = x => !q || x.name.toLowerCase().includes(q) || String(LB.notes[x.rel] || '').toLowerCase().includes(q);
  let rows = '';
  if (q) rows = LB.list.filter(x => !x.dir && match(x)).map(x => fileRow(x, 0, true)).join('') || '<p class="emp">Nothing found.</p>';
  else {
    const kids = d => LB.list.filter(x => (x.rel.includes('/') ? x.rel.slice(0, x.rel.lastIndexOf('/')) : '') === d);
    const tree = (d, depth) => kids(d).map(x => x.dir
      ? '<div class="lrow ldir' + (LB.dir === x.rel ? ' on' : '') + '" data-ld="' + esc(x.rel) + '" style="padding-left:' + (6 + depth * 14) + 'px"><span class="tw">' + (LB.open.has(x.rel) ? '▾' : '▸') + '</span><span class="t">' + esc(x.name) + '</span><span class="eng" style="font-size:9px">' + LB.list.filter(y => !y.dir && y.rel.startsWith(x.rel + '/')).length + '</span></div>' + (LB.open.has(x.rel) ? tree(x.rel, depth + 1) : '')
      : fileRow(x, depth, false)).join('');
    rows = tree('', 0);
  }
  const pk = LB.list.find(x => x.rel === LB.pick);
  let det = '';
  if (pk) {
    const sendL = pk.kind === 'nam' ? 'Send to the pedal' : pk.kind === 'ir' ? 'Send to the pedal' : pk.kind === 'preset' ? 'Load into an empty slot' : pk.kind === 'set' ? 'Open in Setlists' : '';
    det = '<div class="card2 ldet"><b>' + esc(pk.name) + '</b><p>' + esc(KIND[pk.kind] || '') + ' · ' + Math.max(1, Math.round(pk.size / 1024)) + ' KB · ' + new Date(pk.mtime).toLocaleDateString() + '</p>' +
      '<textarea id="lnote" placeholder="Notes (searchable): gear, settings, songs…">' + esc(LB.notes[pk.rel] || '') + '</textarea>' +
      '<div class="lbtns">' + (sendL ? '<button class="btn pri" id="lsend"' + (on || pk.kind === 'set' ? '' : ' disabled') + '>' + sendL + '</button>' : '') + (pk.kind === 'preset' ? '<button class="btn" id="lslot"' + (on ? '' : ' disabled') + '>Into slot…</button>' : '') +
      '<button class="btn" id="lren">Rename</button><button class="btn" id="lmv">Move…</button><button class="btn" id="lrev">Show in folder</button><button class="btn" id="ldel">Delete</button></div></div>';
  }
  return '<div class="lroot"><span title="' + esc(LB.root) + '">📁 ' + esc(LB.root.split(/[\\/]/).filter(Boolean).slice(-2).join(' › ')) + '</span><button class="x" id="lchg" title="Choose another folder">…</button></div>' +
    '<input id="lq" class="srch" placeholder="Search names and notes" value="' + esc(LB.q) + '">' +
    '<div class="lbtns"><button class="btn" id="ladd">Add files…</button><button class="btn" id="lnew">New folder</button><button class="btn" id="lcur"' + (on ? '' : ' disabled') + ' title="Save the current preset into the selected folder">Save preset here</button><button class="btn" id="lall"' + (on ? '' : ' disabled') + ' title="Every preset of the pedal, one file each">Back up all presets</button></div>' +
    '<div class="drop sm" id="ldrop">Drop .nam, .wav or preset files here' + (LB.dir ? ' → <b>' + esc(LB.dir) + '</b>' : '') + '</div>' +
    '<div class="libl ltree">' + rows + '</div>' + det;
}
function fileRow(x, depth, flat) {
  const n = LB.notes[x.rel];
  return '<div class="lrow lfile' + (LB.pick === x.rel ? ' on' : '') + '" data-lf="' + esc(x.rel) + '" style="padding-left:' + (flat ? 6 : 20 + depth * 14) + 'px" title="' + esc(x.rel + (n ? '\n' + n : '')) + '"><span class="kb k-' + x.kind + '">' + (KIND[x.kind] || '') + '</span><span class="t">' + esc(x.name.replace(/\.(nam|wav|setlist\.json|namoid\.json|json)$/i, '')) + (flat ? ' <span style="color:var(--dim)">' + esc(x.rel.slice(0, x.rel.lastIndexOf('/'))) + '</span>' : '') + '</span>' + (n ? '<span class="nn">✎</span>' : '') + '</div>';
}
function libBind(SB) {
  const q = $('#lq'); if (!q) return;
  q.oninput = () => { LB.q = q.value; const pos = q.selectionStart; lastSide = ''; render(); const q2 = $('#lq'); q2.focus(); q2.setSelectionRange(pos, pos); };
  $('#lchg').onclick = async () => { const r = await H.lib.chooseRoot(); if (r) { LB.dir = ''; LB.pick = ''; libLoad(); } };
  const tgtDir = () => LB.dir || (LB.pick && LB.pick.includes('/') ? LB.pick.slice(0, LB.pick.lastIndexOf('/')) : '');
  $('#ladd').onclick = async () => { const r = await H.lib.addFiles(tgtDir() || 'Captures', null); if (r.length) { toast(r.length + ' file(s) added'); libLoad(); } };
  $('#lnew').onclick = async () => { const n = H.promptSync('New folder name:', 'New folder'); if (!n) return; try { const r = await H.lib.mkdir((tgtDir() ? tgtDir() + '/' : '') + n.replace(/[\\/:*?"<>|]/g, '_')); LB.dir = r; LB.open.add(r); libLoad(); } catch (e) { toast(e.message); } };
  $('#lcur').onclick = () => saveCurToLib(tgtDir() || 'Presets');
  $('#lall').onclick = backupToLib;
  const dr = $('#ldrop');
  dr.ondragover = e => { e.preventDefault(); dr.classList.add('over'); };
  dr.ondragleave = () => dr.classList.remove('over');
  dr.ondrop = async e => { e.preventDefault(); dr.classList.remove('over'); const fs = []; for (const f of e.dataTransfer.files) fs.push({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) });
    const r = await H.lib.addFiles(tgtDir() || (fs[0] && /\.wav$/i.test(fs[0].name) ? 'IRs' : /\.json$/i.test((fs[0] || {}).name || '') ? 'Presets' : 'Captures'), fs); toast(r.length + ' file(s) added'); libLoad(); };
  SB.querySelectorAll('[data-ld]').forEach(e => e.onclick = () => { const r = e.dataset.ld; if (LB.dir === r && LB.open.has(r)) LB.open.delete(r); else LB.open.add(r); LB.dir = r; LB.pick = ''; lastSide = ''; render(); });
  SB.querySelectorAll('[data-lf]').forEach(e => { e.onclick = () => { LB.pick = e.dataset.lf; LB.dir = ''; lastSide = ''; render(); }; e.ondblclick = () => { LB.pick = e.dataset.lf; libSend(); }; });
  const pk = LB.list.find(x => x.rel === LB.pick); if (!pk) return;
  $('#lnote').onchange = async () => { const v = $('#lnote').value.trim(); if (v) LB.notes[pk.rel] = v; else delete LB.notes[pk.rel]; await H.lib.setNotes(LB.notes); toast('Note saved'); };
  const sd = $('#lsend'); if (sd) sd.onclick = libSend;
  const ls = $('#lslot'); if (ls) ls.onclick = () => pickSlot('Load "' + pk.name + '" into which slot?', i => libPresetTo(pk, i));
  $('#lren').onclick = async () => { const n = H.promptSync('New name:', pk.name); if (!n || n === pk.name) return; try { const r = await H.lib.rename(pk.rel, n); if (LB.notes[pk.rel]) { LB.notes[r] = LB.notes[pk.rel]; delete LB.notes[pk.rel]; await H.lib.setNotes(LB.notes); } LB.pick = r; libLoad(); } catch (e) { toast(e.message); } };
  $('#lmv').onclick = () => { const dirs = [''].concat(LB.list.filter(x => x.dir).map(x => x.rel));
    modal('<h3>Move "' + esc(pk.name) + '" to…</h3><div class="plst" style="max-height:50vh;overflow:auto">' + dirs.map(d => '<button data-d="' + esc(d) + '">' + esc(d || '(library root)') + '</button>').join('') + '</div><div class="erow"><button class="btn" data-c>Cancel</button></div>');
    $('#mbox').querySelector('[data-c]').onclick = closeModal;
    $('#mbox').querySelectorAll('[data-d]').forEach(b => b.onclick = async () => { closeModal(); try { const r = await H.lib.move(pk.rel, b.dataset.d); if (LB.notes[pk.rel]) { LB.notes[r] = LB.notes[pk.rel]; delete LB.notes[pk.rel]; await H.lib.setNotes(LB.notes); } LB.pick = r; libLoad(); } catch (e) { toast(e.message); } }); };
  $('#lrev').onclick = () => H.lib.reveal(pk.rel);
  $('#ldel').onclick = async () => { if (!await H.confirm('Move "' + pk.name + '" to the Recycle Bin?', 'You can restore it from the Recycle Bin.', 'Delete')) return; await H.lib.trash(pk.rel); delete LB.notes[pk.rel]; await H.lib.setNotes(LB.notes); LB.pick = ''; libLoad(); };
}
async function libSend() {
  const pk = LB.list.find(x => x.rel === LB.pick); if (!pk) return;
  if (pk.kind === 'set') { await setOpenFile(pk.rel); tab = 'sets'; $('#tabs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.t === 'sets')); lastSide = ''; return render(); }
  if (L.state !== 'on') return toast('Connect the pedal first');
  const data = new Uint8Array(await H.lib.read(pk.rel));
  if (pk.kind === 'nam' || pk.kind === 'ir') return importFiles([{ name: pk.name, data }]);
  if (pk.kind === 'preset') { const free = (ns().PS || []).findIndex(p => !p); if (free < 0) return toast('No empty slot: use "Into slot…"'); return libPresetTo(pk, free, data); }
}
async function libPresetTo(pk, slot, data) {
  data = data || new Uint8Array(await H.lib.read(pk.rel));
  let b; try { b = JSON.parse(new TextDecoder().decode(data)); } catch (e) { return toast("That file isn't a Namoid preset"); }
  const x = b && b.kind === 'presets' && Array.isArray(b.slots) ? b.slots.find(y => y && typeof y.d === 'string') : null;
  if (!x) return toast("That file isn't a Namoid preset");
  const PS = ns().PS || [];
  if (PS[slot] && !await H.confirm('Replace preset ' + (slot + 1) + ' "' + PS[slot].name + '"?', 'It is overwritten by "' + (x.name || pk.name) + '".', 'Replace')) return;
  try { const u8 = Uint8Array.from(atob(x.d), c => c.charCodeAt(0)); const r = await L.request('/api/pimport?s=' + slot, u8); if (r.status >= 400) return toast('Not loaded (' + r.status + ')'); } catch (e) { return toast(e.message); }
  delete pcache[slot]; pcSave();
  toast('"' + (x.name || pk.name) + '" is now preset ' + (slot + 1));
  try { const d = await F.getj('/api/presets'); M.eval && M.eval('PS = ' + JSON.stringify(d.slots) + '; refresh()'); } catch (e) {}
  setTimeout(() => F.reload(), 300);
}
function pickSlot(title, cb) {
  const PS = ns().PS || [];
  modal('<h3>' + esc(title) + '</h3><div class="slotgrid">' + PS.map((p, i) => '<button data-i="' + i + '" class="' + (p ? '' : 'emp') + '"><b>' + String(i + 1).padStart(2, '0') + '</b>' + esc(p ? p.name : 'empty') + '</button>').join('') + '</div><div class="erow"><button class="btn" data-c>Cancel</button></div>');
  $('#mbox').classList.add('wide');
  $('#mbox').querySelector('[data-c]').onclick = closeModal;
  $('#mbox').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { closeModal(); cb(+b.dataset.i); });
}
const fname = n => String(n || 'preset').replace(/[\\/:*?"<>|]+/g, '_').trim() || 'preset';
async function presetJSON(i) {
  const d = await F.getj('/api/pexport?s=' + i); if (!d.d) throw new Error(d.err || 'Not exported');
  return { name: d.name, txt: JSON.stringify({ app: 'Namoid', kind: 'presets', v: 1, date: new Date().toISOString(), slots: [{ i, name: d.name, d: d.d }] }) };
}
async function saveCurToLib(dir) {
  const s = ns(), i = s.psCur; if (i == null || i < 0 || !(s.PS || [])[i]) return toast('Save the sound as a preset on the pedal first');
  if (UND.u.length && !await H.confirm('The current sound has unsaved changes', 'The library gets the preset as stored in the pedal. Save it on the pedal first (Ctrl+S) to include the changes.', 'Continue')) return;
  try { const p = await presetJSON(i); const r = await H.lib.write(dir + '/' + fname(p.name) + '.namoid.json', new TextEncoder().encode(p.txt), false); LB.pick = r; toast('Saved to the library: ' + r); libLoad(); } catch (e) { toast(e.message); }
}
async function backupToLib() {
  const PS = ns().PS || [], dir = 'Presets/Backup ' + new Date().toISOString().slice(0, 16).replace('T', ' ').replace(':', '.');
  let n = 0; toast('Backing up…');
  for (let i = 0; i < PS.length; i++) { if (!PS[i]) continue; try { const p = await presetJSON(i); await H.lib.write(dir + '/' + String(i + 1).padStart(2, '0') + ' ' + fname(p.name) + '.namoid.json', new TextEncoder().encode(p.txt), true); n++; } catch (e) {} }
  toast(n + ' presets saved in ' + dir); LB.open.add('Presets'); LB.open.add(dir); LB.dir = dir; libLoad();
}

/* =====================================================================================
   7. SCALETTE (setlist) e VISTA LIVE
   ===================================================================================== */
const SET = { rel: '', d: null };
async function setOpenFile(rel) { try { SET.d = JSON.parse(new TextDecoder().decode(new Uint8Array(await H.lib.read(rel)))); SET.rel = rel; if (!Array.isArray(SET.d.items)) SET.d.items = []; } catch (e) { toast('Not a setlist'); SET.rel = ''; SET.d = null; } }
async function setSave() { if (!SET.d) return; SET.rel = await H.lib.write(SET.rel, new TextEncoder().encode(JSON.stringify(SET.d, null, 1)), true); }
function setsHTML(on) {
  if (!H.lib) return '<p class="emp">Not available in this build.</p>';
  if (!LB.loaded) { libLoad(); return '<p class="emp">Opening…</p>'; }
  const PS = ns().PS || [];
  if (!SET.d) {
    const L2 = LB.list.filter(x => x.kind === 'set');
    return '<div class="lbtns"><button class="btn pri" id="snew">New setlist</button><button class="btn" id="slive"' + (on ? '' : ' disabled') + '>Live view (all presets)</button></div>' +
      '<div class="sect eng">Setlists · ' + L2.length + '</div><div class="libl">' + (L2.map(x => '<div class="lrow" data-so="' + esc(x.rel) + '"><span class="t">' + esc(x.name.replace(/\.setlist\.json$/i, '')) + '</span></div>').join('') || '<p class="emp">No setlists yet. They are saved in the library folder (Setlists).</p>') + '</div>';
  }
  const it = SET.d.items;
  return '<div class="lbtns"><button class="btn" id="sback">‹ All setlists</button><button class="btn pri" id="splay"' + (on && it.length ? '' : ' disabled') + '>▶ Play live</button></div>' +
    '<div class="sect eng">' + esc(SET.d.name || 'Setlist') + ' · ' + it.length + ' songs</div>' +
    '<div class="libl setl">' + it.map((x, k) => { const p = PS[x.slot], bad = !p || (x.name && p.name !== x.name);
      return '<div class="lrow srow' + (bad ? ' bad' : '') + '" title="' + (bad ? 'Slot ' + (x.slot + 1) + ' now holds ' + esc(p ? p.name : 'nothing') : '') + '"><span class="n">' + (k + 1) + '</span><span class="t"><b>' + esc(x.song || x.name || '') + '</b><small>' + String(x.slot + 1).padStart(2, '0') + ' ' + esc(p ? p.name : '(empty slot)') + (x.note ? ' · ' + esc(x.note) : '') + '</small></span>' +
        '<button class="x" data-su="' + k + '" title="Up">↑</button><button class="x" data-sd="' + k + '" title="Down">↓</button><button class="x" data-se="' + k + '" title="Song name and note">✎</button><button class="x" data-sx="' + k + '" title="Remove">✕</button></div>'; }).join('') + '</div>' +
    '<div class="lbtns"><button class="btn" id="sadd"' + (on ? '' : ' disabled') + '>Add current preset</button><button class="btn" id="sadd2"' + (on ? '' : ' disabled') + '>Add a preset…</button><button class="btn" id="sren">Rename</button><button class="btn" id="sdel">Delete</button></div>';
}
function setsBind(SB) {
  const g = id => SB.querySelector('#' + id);
  if (g('snew')) g('snew').onclick = async () => { const n = H.promptSync('Name of the setlist:', 'Gig ' + new Date().toLocaleDateString()); if (!n) return; SET.d = { app: 'Namoid', kind: 'setlist', name: n, items: [] }; SET.rel = 'Setlists/' + fname(n) + '.setlist.json'; SET.rel = await H.lib.write(SET.rel, new TextEncoder().encode(JSON.stringify(SET.d, null, 1)), false); libLoad(); };
  if (g('slive')) g('slive').onclick = () => liveOpen(null);
  SB.querySelectorAll('[data-so]').forEach(e => e.onclick = async () => { await setOpenFile(e.dataset.so); lastSide = ''; render(); });
  if (!SET.d) return;
  const it = SET.d.items, ch = async () => { await setSave(); lastSide = ''; render(); };
  g('sback').onclick = () => { SET.d = null; SET.rel = ''; lastSide = ''; render(); };
  g('splay').onclick = () => liveOpen(SET.d);
  g('sadd').onclick = () => { const s = ns(), i = s.psCur, p = (s.PS || [])[i]; if (!p) return toast('Load a stored preset first'); it.push({ slot: i, name: p.name, song: '', note: '' }); ch(); };
  g('sadd2').onclick = () => pickSlot('Add which preset?', i => { const p = (ns().PS || [])[i]; if (!p) return toast('That slot is empty'); it.push({ slot: i, name: p.name, song: '', note: '' }); ch(); });
  g('sren').onclick = async () => { const n = H.promptSync('Name of the setlist:', SET.d.name); if (!n) return; SET.d.name = n; await setSave(); try { const r = await H.lib.rename(SET.rel, fname(n) + '.setlist.json'); SET.rel = r; } catch (e) {} libLoad(); };
  g('sdel').onclick = async () => { if (!await H.confirm('Move the setlist "' + SET.d.name + '" to the Recycle Bin?', '', 'Delete')) return; await H.lib.trash(SET.rel); SET.d = null; SET.rel = ''; libLoad(); };
  SB.querySelectorAll('[data-su]').forEach(e => e.onclick = () => { const k = +e.dataset.su; if (k > 0) { [it[k - 1], it[k]] = [it[k], it[k - 1]]; ch(); } });
  SB.querySelectorAll('[data-sd]').forEach(e => e.onclick = () => { const k = +e.dataset.sd; if (k < it.length - 1) { [it[k + 1], it[k]] = [it[k], it[k + 1]]; ch(); } });
  SB.querySelectorAll('[data-sx]').forEach(e => e.onclick = () => { it.splice(+e.dataset.sx, 1); ch(); });
  SB.querySelectorAll('[data-se]').forEach(e => e.onclick = () => { const x = it[+e.dataset.se]; const s1 = H.promptSync('Song title (empty = preset name):', x.song || ''); if (s1 === null) return; const n1 = H.promptSync('Note shown in Live view (e.g. capo 2, drop D):', x.note || ''); if (n1 === null) return; x.song = s1.trim(); x.note = n1.trim(); ch(); });
}
const LV = { set: null, idx: 0, tun: false, tt: 0 };
function liveOpen(set) {
  if (L.state !== 'on') return toast('Connect the pedal first');
  LV.set = set && set.items && set.items.length ? set : null; LV.idx = 0;
  $('#live').classList.remove('hid');
  if (LV.set) F.loadPreset(LV.set.items[0].slot);
  liveRender();
}
function liveClose() { if (LV.tun) liveTuner(); $('#live').classList.add('hid'); }
function liveStep(d) {
  if (LV.set) { const n = LV.set.items.length; LV.idx = Math.max(0, Math.min(n - 1, LV.idx + d)); F.loadPreset(LV.set.items[LV.idx].slot); }
  else stepPreset(d);
  setTimeout(liveRender, 50);
}
async function liveTuner() {
  LV.tun = !LV.tun; clearInterval(LV.tt);
  $('#lvtuner').classList.toggle('on', LV.tun);
  if (LV.tun) { try { await F.getj('/api/tuner?on=1'); } catch (e) {} LV.tt = setInterval(async () => { if (!LV.tun) return; try { tunShow(await F.getj('/api/tuner')); } catch (e) {} }, 160); }
  else { try { await F.getj('/api/tuner?on=0'); } catch (e) {} $('#lvnote').textContent = ''; }
}
function tunShow(t) {
  const el = $('#lvnote'), nd = $('#lvneedle');
  if (!t || !t.ok) { el.textContent = '–'; el.style.color = 'var(--dim)'; nd.style.transform = 'rotate(0deg)'; $('#lvcents').textContent = 'Play a string'; return; }
  const c = Math.max(-50, Math.min(50, t.c)), col = Math.abs(t.c) < 2 ? 'var(--ok)' : Math.abs(t.c) < 10 ? 'var(--amber)' : 'var(--bad)';
  el.textContent = t.name + (t.oct ?? ''); el.style.color = col; nd.style.transform = 'rotate(' + (c / 50 * 60).toFixed(1) + 'deg)'; nd.style.background = col;
  $('#lvcents').textContent = (c > 0 ? '+' : '') + t.c.toFixed(1) + ' cents';
}
function liveRender() {
  if ($('#live').classList.contains('hid')) return;
  const s = ns(), PS = s.PS || [], i = s.psCur ?? -1, p = PS[i], SN = s.SN;
  const it = LV.set ? LV.set.items[LV.idx] : null;
  $('#lvset').textContent = LV.set ? LV.set.name : 'All presets';
  $('#lvpos').textContent = LV.set ? (LV.idx + 1) + ' / ' + LV.set.items.length : (i >= 0 ? 'Preset ' + (i + 1) : '');
  $('#lvnum').textContent = i >= 0 ? String(i + 1).padStart(2, '0') : '--';
  $('#lvname').textContent = it && it.song ? it.song : (p ? p.name : 'Unsaved sound');
  $('#lvsub').textContent = (it && it.song && p ? p.name : '') + (it && it.note ? (it.song && p ? ' · ' : '') + it.note : '');
  const nx = LV.set ? LV.set.items[LV.idx + 1] : null, pv = LV.set ? LV.set.items[LV.idx - 1] : null;
  $('#lvprev').innerHTML = pv ? '<small>PREVIOUS ←</small>' + esc(pv.song || pv.name) : '';
  $('#lvnext').innerHTML = nx ? '<small>NEXT →</small>' + esc(nx.song || nx.name) : (LV.set ? '<small>END OF THE SET</small>' : '');
  const sh = 'ABCD'.split('').map((k, j) => '<button class="lvs' + (SN && SN.act === j ? ' on' : '') + '" data-ls="' + j + '">' + k + '<small>' + esc(SN && SN.names ? SN.names[j] || '' : '') + '</small></button>').join('');
  if ($('#lvsnaps')._h !== sh) { $('#lvsnaps').innerHTML = sh; $('#lvsnaps')._h = sh; $('#lvsnaps').querySelectorAll('[data-ls]').forEach(b => b.onclick = () => F.recallSnap && F.recallSnap(+b.dataset.ls)); }
  const t = s.PK && s.PK.tempo; $('#lvbpm').textContent = t && t.v > 0 ? (+t.v).toFixed(0) : '---';
}
$('#lvx').onclick = liveClose;
$('#lvtap').onclick = () => { F.doTap && F.doTap(); };
$('#lvtuner').onclick = liveTuner;
$('#lvprevb').onclick = () => liveStep(-1);
$('#lvnextb').onclick = () => liveStep(1);
$('#blive').onclick = () => liveOpen(SET.d);

/* =====================================================================================
   8. AGGIORNAMENTI (Studio e firmware) e RICONNESSIONE
   ===================================================================================== */
const UPD = { r: null, at: 0 };
const fwKey = v => { const m = /v?(\d+)([a-z]*)/i.exec(String(v || '')); return m ? [+m[1], m[2].toLowerCase()] : [0, '']; };
const fwCmp = (a, b) => { const x = fwKey(a), y = fwKey(b); return x[0] - y[0] || x[1].length - y[1].length || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0); };
async function updCheck(manual) {
  if (!H.upd) return;
  try { UPD.r = await H.upd.check(); UPD.at = Date.now(); } catch (e) { if (manual) toast('Could not check: ' + e.message); return; }
  updUI();
  if (manual) { const a = updAvail(); toast(a.studio || a.fw ? 'Updates available' : 'Everything is up to date'); }
}
function updAvail() {
  const r = UPD.r || {}, s = ns(), cur = s.S && s.S.fw;
  const fws = (r.firmware || []).slice().sort((a, b) => fwCmp(b.v, a.v));
  return { studio: r.studio && r.studio.newer ? r.studio : null, fw: cur && fws[0] && fwCmp(fws[0].v, cur) > 0 ? fws[0] : null, latestFw: fws[0] || null };
}
function updUI() {
  const a = updAvail(), b = $('#bupd');
  const t = a.studio && a.fw ? 'Updates available' : a.studio ? 'Studio ' + a.studio.v + ' available' : a.fw ? 'Firmware ' + a.fw.v + ' available' : '';
  b.hidden = !t; b.textContent = t;
}
$('#bupd').onclick = () => {
  const a = updAvail(), r = UPD.r || {};
  modal('<h3>Updates</h3>' +
    (a.studio ? '<div class="card2"><b>Namoid Studio ' + esc(a.studio.v) + '</b><p>You have ' + esc(r.app) + '. ' + (r.portable ? 'This is the portable version: download the new one and replace the file.' : 'The installer is downloaded, checked and started; the Studio closes and reopens updated.') + '</p><button class="btn pri" id="ustu">' + (r.portable ? 'Open the download page' : 'Download and install') + '</button></div>' : '') +
    (a.fw ? '<div class="card2"><b>Firmware ' + esc(a.fw.v) + '</b><p>The pedal has ' + esc(ns().S.fw) + '. It is written only into the Namoid area, like a manual update: presets, captures and settings stay.</p><button class="btn pri" id="ufw">Download and install</button></div>' : '') +
    '<div class="erow"><button class="btn" data-c>Close</button></div>');
  $('#mbox').querySelector('[data-c]').onclick = closeModal;
  const us = $('#ustu'); if (us) us.onclick = async () => {
    if (r.portable) return H.openExternal(a.studio.page);
    us.disabled = true; us.textContent = 'Downloading…';
    try { const d = await H.upd.download(a.studio.url, a.studio.name, a.studio.digest); us.textContent = 'Starting the installer…'; await H.upd.install(d.file); }
    catch (e) { us.disabled = false; us.textContent = 'Download and install'; toast(e.message); }
  };
  const uf = $('#ufw'); if (uf) uf.onclick = async () => {
    uf.disabled = true; uf.textContent = 'Downloading…';
    try { const d = await H.upd.download(a.fw.url, a.fw.name, a.fw.digest); closeModal(); tab = 'firmware'; $('#tabs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.t === 'firmware')); lastSide = ''; render(); flashData(new Uint8Array(d.data), a.fw.name); }
    catch (e) { uf.disabled = false; uf.textContent = 'Download and install'; toast(e.message); }
  };
};
setTimeout(() => updCheck(false), 4000);
setInterval(() => updCheck(false), 6 * 3600 * 1000);

let lastPs = -1;
L.addEventListener('lost', () => { toast('Connection lost: reconnecting…'); });
L.addEventListener('reconnected', () => {
  const want = lastPs;
  setTimeout(async () => {
    try { await F.reload(); } catch (e) {}
    const s = ns();
    if (want >= 0 && s.psCur !== want && (s.PS || [])[want]) { F.loadPreset(want); toast('Reconnected · back to preset ' + (want + 1)); }
    else toast('Reconnected');
  }, 1500);
});

setInterval(() => { if (L.state === 'on' && M && M.__ns) render(); }, 1000);
if (frame.contentWindow && frame.contentWindow.__nf) boot();

/* Ctrl + rotellina = zoom dell'intera finestra */
(() => { let acc = 0, t = 0;
  window.addEventListener('wheel', e => {
    if (!e.ctrlKey) return;
    e.preventDefault(); e.stopPropagation();
    const now = Date.now(); if (now - t > 400) acc = 0; t = now;
    acc += e.deltaY; if (Math.abs(acc) < 40) return;
    const h = window.studioHost || (window.parent && window.parent.studioHost);
    if (h && h.zoomStep) h.zoomStep(acc < 0 ? 1 : -1);
    acc = 0;
  }, { capture: true, passive: false });
})();

/* ===================== v1.3: pareggio dei livelli di tutti i preset (via audio USB) =====================
   Il pedale riceve dal PC un segnale di chitarra di prova (reamp), ogni preset lo suona e il pedale ne misura la
   sonorita' d'ingresso e d'uscita (pesata K, prima del volume). Il livello di ogni preset si porta alla mediana.
   Durante la misura le uscite del pedale sono a -60 dB (il volume torna com'era alla fine). */
async function namoidSink() {
  const devs = await navigator.mediaDevices.enumerateDevices();
  const d = devs.find(x => x.kind === 'audiooutput' && /namoid|audita/i.test(x.label));
  return d ? d.deviceId : null;
}
async function playToPedal(sig, sink) {
  const ac = new AudioContext({ sampleRate: 48000 });
  try {
    await ac.setSinkId(sink);
    const b = ac.createBuffer(2, sig.length, 48000); b.copyToChannel(sig, 0); b.copyToChannel(sig, 1);
    const src = ac.createBufferSource(); src.buffer = b; src.connect(ac.destination);
    const done = new Promise(r => src.onended = r);
    src.start(); await done;
  } finally { await ac.close(); }
}
const pv = k => { const p = (ns().PK || {})[k]; return p ? p.v : null; };
const setK = async (k, v) => F.getj('/api/set?k=' + encodeURIComponent(k) + '&v=' + v);
function levDlg() {
  modal('<h3>Match preset levels</h3><p>Every stored preset plays a test guitar part sent from the PC through the USB audio; the pedal measures how loud each one is and sets its <b>Preset level</b> so they all sound equally loud.</p>' +
    '<ul class="small"><li>The pedal must be connected with USB and show up in Windows as <b>Namoid Audio</b>.</li><li>Set the Windows volume of <b>Namoid Audio</b> to <b>100</b> (Sound settings), otherwise drives and amps get a weaker signal.</li><li>During the measurement the pedal outputs are turned down to −60 dB; the volume comes back afterwards.</li><li>About 8 seconds per preset. The presets are saved with their new level.</li></ul>' +
    '<div id="levst" class="small" style="min-height:1.4em"></div><div id="levres"></div><div class="erow"><button class="btn" data-c>Close</button><button class="btn pri" id="levgo">Start</button></div>');
  const box = $('#mbox');
  box.querySelector('[data-c]').onclick = () => { levStop = true; closeModal(); };
  box.querySelector('#levgo').onclick = () => levRun().catch(e => { $('#levst').textContent = 'Stopped: ' + e.message; });
}
let levStop = false;
async function levRun() {
  const st = t => { const e = $('#levst'); if (e) e.innerHTML = t; };
  const go = $('#levgo'); if (go) go.disabled = true;
  levStop = false;
  if (L.state !== 'on') throw new Error('connect the pedal first');
  if (!F.lvSignal) throw new Error('this Studio build cannot make the test signal');
  const sink = await namoidSink();
  if (!sink) throw new Error('Namoid Audio not found among the Windows audio outputs: connect the USB cable and check the pedal USB audio is on');
  const lm = await F.getj('/api/lmeter').catch(() => null);
  if (!lm || lm.run == null) throw new Error('the pedal firmware does not measure loudness yet: update it to v56a or later');
  const ps = await F.getj('/api/presets'), slots = ps.slots || [], cur = ps.cur;
  const list = slots.map((n, i) => n ? { i, name: typeof n === 'string' ? n : (n.n || n.name || ('Preset ' + (i + 1))) } : null).filter(Boolean);
  if (!list.length) throw new Error('no stored presets');
  const sig = F.lvSignal(), expIn = 10 * Math.log10(F.kPow(sig));
  const keep = { vol: pv('out.vol'), reamp: pv('usb.reamp'), ret: pv('usb.ret'), src: pv('usb.src') };
  const res = [];
  try {
    await setK('out.vol', -60); await setK('usb.ret', 0); await setK('usb.src', 0); await setK('usb.reamp', 1);
    for (const [n, p] of list.entries()) {
      if (levStop) throw new Error('cancelled');
      st('Measuring <b>' + esc(p.name) + '</b> (' + (n + 1) + ' of ' + list.length + ')…');
      await F.getj('/api/pload?s=' + p.i); await sleep(2500);
      await F.getj('/api/lmeter?start=1');
      await playToPedal(sig, sink); await sleep(300);
      const d = await F.getj('/api/lmeter?stop=1');
      if (n === 0 && d.in < expIn - 3) throw new Error('the test signal arrives ' + (expIn - d.in).toFixed(0) + ' dB too weak: set the Windows volume of Namoid Audio to 100 and try again');
      res.push({ ...p, gain: d.out > -100 ? d.gain : null, lvl0: pv('p.lvl') ?? 0 });
    }
    const g = res.filter(r => r.gain != null).map(r => r.gain).sort((a, b) => a - b);
    if (!g.length) throw new Error('nothing measured (Dual DI presets are skipped)');
    const target = g.length % 2 ? g[(g.length - 1) / 2] : 0.5 * (g[g.length / 2 - 1] + g[g.length / 2]);
    for (const r of res) {
      if (levStop) throw new Error('cancelled');
      if (r.gain == null) continue;
      r.lvl = Math.max(-24, Math.min(12, Math.round((target - r.gain) * 2) / 2));
      st('Saving <b>' + esc(r.name) + '</b>…');
      await F.getj('/api/pload?s=' + r.i); await sleep(1200);
      await setK('p.lvl', r.lvl); await sleep(200);
      await F.getj('/api/psave?s=' + r.i + '&n=' + encodeURIComponent(r.name.slice(0, 15)));
    }
    st('Done: all presets now play about as loud as each other.');
  } finally {
    try { await setK('usb.reamp', keep.reamp ?? 0); await setK('usb.ret', keep.ret ?? 50); await setK('usb.src', keep.src ?? 0); } catch (e) {}
    try { if (cur != null && cur >= 0) { await F.getj('/api/pload?s=' + cur); await sleep(800); } } catch (e) {}
    try { if (keep.vol != null) await setK('out.vol', keep.vol); } catch (e) {}
    const box = $('#levres');
    if (box && res.length) box.innerHTML = '<table class="dtab"><tr><td><b>Preset</b></td><td><b>Measured</b></td><td><b>Level</b></td></tr>' + res.map(r => '<tr><td>' + esc(r.name) + '</td><td>' + (r.gain == null ? '–' : (r.gain >= 0 ? '+' : '') + r.gain.toFixed(1) + ' dB') + '</td><td>' + (r.lvl == null ? 'unchanged' : (r.lvl0 ?? 0).toFixed(1) + ' → <b>' + r.lvl.toFixed(1) + ' dB</b>') + '</td></tr>').join('') + '</table>';
    if (go) go.disabled = false;
    try { await M.reload(); } catch (e) {}
  }
}
$('#blev').onclick = levDlg;
