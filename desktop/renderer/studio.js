/* Namoid Studio - interfaccia da scrivania. Lo stato e le operazioni sono quelli dell'interfaccia dell'app
   (mobile.html, caricata nascosta nella "App view"): qui si disegna una pedaliera da studio sopra lo stesso modello. */
import { ESPLoader, Transport } from './vendor/esptool.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = window.NamoidLink, H = window.studioHost || {};
const frame = $('#mframe');
let M = null, ns = () => ({}), F = {};
let sel = null, tab = 'presets', rq = 0, lastBoard = '', lastEd = '', lastSide = '', dragging = null;

/* colore di ogni famiglia di blocchi */
const FAMC = { drv: 'drv', drv2: 'drv', amp: 'amp', amp2: 'amp', camp: 'camp', camp2: 'camp', mod: 'mod', mod2: 'mod', dly: 'dly', dly2: 'dly', rev: 'rev', rev2: 'rev',
  comp: 'comp', comp2: 'comp', eq: 'eq', eq2: 'eq', filt: 'filt', gate: 'gate', gate2: 'gate', acou: 'acou', acou2: 'acou', ir: 'ir', ir2: 'ir', vol: 'vol', stu: 'stu', stu2: 'stu', inz: 'inz', inz2: 'inz' };
const colOf = b => { let f = b; try { if (F.isStu && F.isStu(b)) f = F.famKey(b); } catch (e) {} return 'var(--c-' + (FAMC[f] || 'vol') + ')'; };

/* ---------------- avvio ---------------- */
function boot() {
  if (M) return;
  M = frame.contentWindow;
  ns = () => (M.__ns ? M.__ns() : {});
  F = M.__nf || {};
  if (/[?&]demo/.test(location.search) && L.state !== 'on') L.connect();
  render();
}
frame.addEventListener('load', boot);
window.studio = {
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
function modal(h) { $('#mbox').innerHTML = h; $('#modal').classList.remove('hid'); }
function closeModal() { $('#modal').classList.add('hid'); }
$('#modal').onclick = e => { if (e.target.id === 'modal') closeModal(); };
const svgI = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="' + d + '"/></svg>';
function openApp(fn) { $('#appview').classList.remove('hid'); try { if (fn) fn(M); } catch (e) {} }
$('#bapp').onclick = () => openApp();
$('#bappx').onclick = () => $('#appview').classList.add('hid');
$('#appview').onclick = e => { if (e.target.id === 'appview') $('#appview').classList.add('hid'); };
$('#badd').onclick = () => openApp(m => m.openAdd && m.openAdd());
$('#border').onclick = () => openApp(m => m.openOrder && m.openOrder());
$('#btuner').onclick = () => openApp(m => m.openTuner && m.openTuner());
$('#tap').onclick = () => { try { F.doTap && F.doTap(); } catch (e) {} };
$('#pprev').onclick = () => stepPreset(-1);
$('#pnext').onclick = () => stepPreset(1);
$('#psave').onclick = () => { const s = ns(); if (!F.savePreset) return; const i = s.psCur >= 0 ? s.psCur : (s.PS || []).findIndex(p => !p); F.savePreset(i < 0 ? 0 : i, false); };
function stepPreset(d) { try { const n = M.nextSlot ? M.nextSlot(d) : -1; F.loadPreset(n); } catch (e) {} }
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || !$('#appview').classList.contains('hid')) return;
  if (e.key === 'ArrowRight' && e.ctrlKey) stepPreset(1);
  if (e.key === 'ArrowLeft' && e.ctrlKey) stepPreset(-1);
  if (e.key === 'Escape') { sel = null; render(); }
});

/* ---------------- disegno ---------------- */
function render() {
  if (!M || !M.__ns) return;
  const s = ns();
  const on = L.state === 'on' && s.connected !== false && s.P && s.P.length;
  renderRack(s, on);
  renderSide(s, on);
  renderBoard(s, on);
  renderEditor(s, on);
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
  if (amp) return '<div class="ped amp' + (on || b === 'amp' ? '' : ' off') + (sel === b ? ' sel' : '') + '" style="--c:' + colOf(b) + '" data-b="' + b + '"><div class="face"></div><div class="plate">' + mk + '</div>' +
    '<div class="name">' + esc(B.name) + esc(lane) + '</div><div class="mdl lcd">' + esc(sub) + '</div><div class="grille"></div>' + (b === 'amp' ? '' : '<button class="fsw" data-f="' + b + '" title="On / off"></button>') + '</div>';
  return '<div class="ped' + (on ? '' : ' off') + (sel === b ? ' sel' : '') + '" style="--c:' + colOf(b) + '" data-b="' + b + '"><div class="face"></div>' + star + '<div class="kn">' + mk + '</div><i class="lede"></i>' +
    '<div class="name">' + esc(B.name) + esc(lane) + '</div><div class="mdl lcd">' + esc(sub) + '</div><button class="fsw" data-f="' + b + '" title="On / off"></button></div>';
}
function renderBoard(s, on) {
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
  lastBoard = h;
  $('#lanes').innerHTML = h;
  $('#lanes').querySelectorAll('.ped').forEach(e => e.onclick = ev => { if (ev.target.closest('.fsw')) return; sel = e.dataset.b; lastEd = ''; render(); });
  $('#lanes').querySelectorAll('.fsw').forEach(e => e.onclick = () => { const b = e.dataset.f, o = F.isOn(b); F.setv(b + '.on', o ? 0 : 1); });
  const ap = $('#addp'); if (ap) ap.onclick = () => openApp(m => m.openAdd && m.openAdd());
  $('#lanes').querySelectorAll('.ladd').forEach(e => e.onclick = () => openApp(m => m.openAdd && m.openAdd(e.dataset.aa, +e.dataset.al, e.dataset.ab)));
  $('#lanes').querySelectorAll('[data-act]').forEach(e => e.onclick = () => {
    const a = e.dataset.act;
    if (a === 'ampon') { try { M.addAmp(); } catch (x) {} }
    else if (a === 'amp2on') F.setv('amp2.on', 1);
    else if (a === 'mix') openApp(m => m.openEditor && m.openEditor('amp', 'route'));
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
  h += '<div class="erow">' + (b !== 'amp' ? '<button class="btn" id="erm">Remove from the chain</button>' : '') + '<button class="btn" id="emore">More in App view (expression pedal, routing, switches)</button></div>';
  if (h === lastEd) return;
  lastEd = h;
  $('#ebody').innerHTML = h;
  const wasHid = E.classList.contains('hid');
  E.classList.remove('hid');
  if (wasHid) requestAnimationFrame(drawCables);
  $('#eclose').onclick = () => { sel = null; render(); };
  const pw = $('#epwr'); if (pw) pw.onclick = () => F.setv(b + '.on', F.isOn(b) ? 0 : 1);
  E.querySelectorAll('[data-mk]').forEach(e => e.onclick = () => F.setv(e.dataset.mk, +e.dataset.v));
  E.querySelectorAll('[data-mx]').forEach(e => e.onclick = async () => { await F.pickModel(b, e.dataset.mx, +e.dataset.v); setTimeout(() => { const n = ns(); if (!F.isOn(b)) { const nb = Object.keys(n.BLK || {}).find(x => F.isOn(x) && x !== b && F.famKey(x) === F.famKey(b) && F.inChain(x)); if (nb) sel = nb; } render(); }, 900); });
  E.querySelectorAll('[data-cap]').forEach(e => e.onclick = () => { if (b === 'amp') F.selectCap(+e.dataset.cap); else F.setv('amp2.cap', +e.dataset.cap); });
  E.querySelectorAll('[data-ir]').forEach(e => e.onclick = () => F.setv(b + '.slot', +e.dataset.ir));
  const rm = $('#erm'); if (rm) rm.onclick = async () => { if (H.confirm && !await H.confirm('Remove ' + B.name + ' from the chain?', 'It stays available in Add block.', 'Remove')) return; sel = null; F.removeBlock(b); };
  $('#emore').onclick = () => openApp(m => m.openEditor && m.openEditor(b));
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
  svg.addEventListener('keydown', e => { const p = P(), st = p.step > 0 ? p.step : (p.max - p.min) / 100; if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { setTo(p.v + st); e.preventDefault(); } if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { setTo(p.v - st); e.preventDefault(); } });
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
  } else {
    h = '<div class="card2"><b>Update the firmware</b><p>Choose a Namoid firmware file (namoid_vXX.bin). It is written only into the Namoid app area of the pedal (0xA0000); presets, captures and settings stay.</p><button class="btn pri" id="fwgo">Choose firmware…</button><div class="bar"><i id="fwbar"></i></div><p id="fwmsg"></p></div>' +
      '<div class="card2"><p>Firmware in the pedal: <b id="fwver">' + esc(s.S && s.S.fw ? s.S.fw : (on ? '?' : '—')) + '</b></p></div>';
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
}
async function presetMenu(i) {
  const s = ns(), p = (s.PS || [])[i];
  modal('<h3>Preset ' + String(i + 1).padStart(2, '0') + (p ? ' · ' + esc(p.name) : ' (empty)') + '</h3><div class="plst">' +
    (p ? '<button data-a="load">Load</button>' : '') + '<button data-a="save">Save the current sound here</button><button data-a="new">Start an empty chain here</button>' + (p ? '<button data-a="del" style="color:var(--bad)">Delete</button>' : '') + '</div><div class="erow"><button class="btn" data-a="x">Cancel</button></div>');
  $('#mbox').querySelectorAll('[data-a]').forEach(b => b.onclick = async () => {
    closeModal(); const a = b.dataset.a;
    if (a === 'load') F.loadPreset(i);
    if (a === 'save') F.savePreset(i, false);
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
  const u8 = new Uint8Array(fs[0].data), chk = checkImage(u8);
  if (typeof chk === 'string') return toast(chk);
  if (!await H.confirm('Write firmware ' + chk.ver + ' to the pedal?', fs[0].name + ' · ' + Math.round(u8.length / 1024) + ' KB, written at 0xA0000 (Namoid area only). Do not unplug the cable until it finishes. Presets, captures and settings stay.', 'Write firmware')) return;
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
    msg('Writing to ' + chip + '…');
    await esp.writeFlash({ fileArray: [{ data: u8, address: 0xA0000 }], flashMode: 'keep', flashFreq: 'keep', flashSize: 'keep', eraseAll: false, compress: true,
      reportProgress: (i, w, t) => { bar(Math.round(100 * w / t)); msg('Writing… ' + Math.round(100 * w / t) + '%'); } });
    msg('Restarting the pedal…');
    await esp.after('hard_reset');
    try { await transport.disconnect(); } catch (e) {}
    bar(100); msg('Done: firmware ' + chk.ver + ' installed.');
    toast('Firmware ' + chk.ver + ' installed');
    setTimeout(async () => { try { await L.connect(port); } catch (e) {} }, 3500);
  } catch (e) {
    msg('Error: ' + (e.message || e)); toast('Firmware update failed: ' + (e.message || e));
  }
}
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
