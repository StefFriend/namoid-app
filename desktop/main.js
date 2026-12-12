/* Namoid Studio - processo principale (Electron).
   - pagine servite da app://namoid/ (stessa origine per lo Studio e per l'interfaccia dell'app dentro di esso)
   - porta seriale (Web Serial): scelta automatica se c'e' un solo adattatore USB-seriale noto, altrimenti lista
   - finestre di dialogo per salvare/aprire file e per i prompt() dell'interfaccia dell'app */
'use strict';
const { app, BrowserWindow, ipcMain, dialog, protocol, net, shell, Menu, nativeTheme, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const crypto = require('crypto');

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }]);

const KNOWN_VID = ['1a86', '10c4', '0403', '303a', '067b'];   // CH34x, CP210x, FTDI, Espressif, Prolific
let win = null, pendingPortPick = null;

/* Zoom: l'interfaccia e' disegnata per 1480x940; si riduce da sola per stare nello schermo
   (es. 1920x1080 con ridimensionamento Windows 125%) e si regola con Ctrl - / Ctrl + / Ctrl 0 (memorizzato). */
const BASE_W = 1480, BASE_H = 940;
const cfgFile = () => path.join(app.getPath('userData'), 'studio.json');
function loadCfg() { try { return JSON.parse(fs.readFileSync(cfgFile(), 'utf8')); } catch (e) { return {}; } }
function saveCfg(c) { try { fs.writeFileSync(cfgFile(), JSON.stringify(c)); } catch (e) {} }
function fitZoom(wa) { const z = Math.min(1, wa.width / BASE_W, wa.height / BASE_H) * 0.98; return Math.max(0.6, Math.floor(z * 20) / 20); }
function applyZoom(z) {
  z = Math.round(Math.max(0.5, Math.min(1.5, z)) * 100) / 100;
  win.webContents.setZoomFactor(z);
  try { win.setTitleBarOverlay({ color: '#0e0f12', symbolColor: '#c9ccd3', height: Math.round(40 * z) }); } catch (e) {}
  // i tasti della finestra (−, □, ×) non si rimpiccioliscono con lo zoom: la barra lascia loro lo stesso spazio reale
  win.webContents.executeJavaScript(`document.documentElement.style.setProperty('--wcr', '${Math.ceil(160 / z)}px')`).catch(() => {});
  return z;
}

function createWindow() {
  const wa = screen.getPrimaryDisplay().workAreaSize;
  const cfg = loadCfg();
  let zoom = cfg.zoom || fitZoom(wa);
  win = new BrowserWindow({
    width: Math.min(Math.round(BASE_W * zoom) + 8, wa.width), height: Math.min(Math.round(BASE_H * zoom) + 8, wa.height),
    minWidth: 800, minHeight: 520,
    backgroundColor: '#0b0c0e', title: 'Namoid Studio', show: false,
    titleBarStyle: 'hidden', titleBarOverlay: { color: '#0e0f12', symbolColor: '#c9ccd3', height: 40 },
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: false }
  });
  Menu.setApplicationMenu(null);
  const ses = win.webContents.session;
  ses.setPermissionCheckHandler((wc, perm) => perm === 'serial' || perm === 'clipboard-sanitized-write' || perm === 'media' || perm === 'speaker-selection');   // v1.3: elenco delle uscite audio (nomi) e scelta della scheda del pedale
  ses.setDevicePermissionHandler(d => d.deviceType === 'serial');
  ses.on('select-serial-port', (event, ports, wc, callback) => {
    event.preventDefault();
    const list = ports.map(p => ({ portId: p.portId, name: p.displayName || p.portName || 'Serial port', portName: p.portName || '', vid: (p.vendorId || '').toString().toLowerCase(), pid: p.productId || '' }));
    const known = list.filter(p => KNOWN_VID.some(v => p.vid.includes(v)));
    if (known.length === 1) return callback(known[0].portId);
    if (!list.length) return callback('');
    pendingPortPick = callback;
    win.webContents.send('pick-port', known.length ? known : list);
  });
  ipcMain.removeAllListeners('port-picked');
  ipcMain.on('port-picked', (e, id) => { const cb = pendingPortPick; pendingPortPick = null; if (cb) cb(id || ''); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.loadURL('app://namoid/index.html' + (process.env.NAMOID_DEMO ? '?demo' : ''));
  if (process.env.NAMOID_SHOT) {                      // prove: fotografia della finestra e uscita
    win.webContents.on('console-message', (e, lvl, msg, line, src) => console.log('[r]', msg, src ? '@' + String(src).split('/').pop() + ':' + line : ''));
    setTimeout(async () => {
      if (process.env.NAMOID_JS) await win.webContents.executeJavaScript(process.env.NAMOID_JS).catch(e => console.log('js err', e));
      setTimeout(async () => { const img = await win.webContents.capturePage(); fs.writeFileSync(process.env.NAMOID_SHOT, img.toPNG()); app.quit(); }, 1800);
    }, 5000);
  }
  win.webContents.on('did-finish-load', () => applyZoom(zoom));
  const zoomStep = d => {                              // d = +1 / -1, oppure 0 = adatta allo schermo
    zoom = applyZoom(d ? zoom + 0.05 * d : fitZoom(screen.getDisplayMatching(win.getBounds()).workAreaSize));
    const c = loadCfg(); if (d) c.zoom = zoom; else delete c.zoom; saveCfg(c);
    win.webContents.executeJavaScript(`window.studioZoom && window.studioZoom(${zoom})`).catch(() => {});
  };
  ipcMain.removeAllListeners('zoom-step');
  ipcMain.on('zoom-step', (e, d) => zoomStep(d > 0 ? 1 : d < 0 ? -1 : 0));
  win.webContents.on('before-input-event', (e, inp) => {
    if (inp.type !== 'keyDown' || !inp.control || inp.alt) return;
    let d = null;
    if (inp.key === '-' || inp.code === 'NumpadSubtract') d = -1;
    else if (inp.key === '+' || inp.key === '=' || inp.code === 'NumpadAdd') d = 1;
    else if (inp.key === '0' || inp.code === 'Numpad0') d = 0;
    if (d === null) return;
    e.preventDefault(); zoomStep(d);
  });
  win.once('ready-to-show', () => win.show());
}

app.whenReady().then(() => {
  nativeTheme.themeSource = 'dark';                  // anche l'interfaccia dell'app (tema automatico) va in scuro
  const root = path.join(__dirname, 'renderer');
  protocol.handle('app', req => {
    const u = new URL(req.url);
    let p = decodeURIComponent(u.pathname).replace(/^\/+/, '');
    if (!p) p = 'index.html';
    let f = path.normalize(path.join(root, p));
    if (!f.startsWith(root)) return new Response('forbidden', { status: 403 });
    return net.fetch(pathToFileURL(f).toString());
  });
  createWindow();
});
app.on('window-all-closed', () => app.quit());

/* file */
ipcMain.handle('save-file', async (e, { name, data, filters }) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: name, filters: filters || [] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, Buffer.from(data));
  return r.filePath;
});
ipcMain.handle('open-file', async (e, { filters, multi }) => {
  const r = await dialog.showOpenDialog(win, { filters: filters || [], properties: multi ? ['openFile', 'multiSelections'] : ['openFile'] });
  if (r.canceled) return [];
  return r.filePaths.map(f => ({ name: path.basename(f), data: fs.readFileSync(f) }));
});
ipcMain.handle('confirm', async (e, { message, detail, ok }) => {
  const r = await dialog.showMessageBox(win, { type: 'question', buttons: [ok || 'OK', 'Cancel'], defaultId: 0, cancelId: 1, message, detail: detail || '' });
  return r.response === 0;
});
/* prompt() sincrono per l'interfaccia dell'app (Electron non lo implementa): finestrella modale */
ipcMain.on('prompt-sync', (event, { message, def }) => {
  const pw = new BrowserWindow({ parent: win, modal: true, width: 440, height: 190, resizable: false, minimizable: false, maximizable: false,
    frame: false, backgroundColor: '#15171b', show: false, webPreferences: { contextIsolation: false, nodeIntegration: true } });
  const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;font:14px 'Segoe UI',sans-serif;background:#15171b;color:#e8e9ec;padding:18px 20px">
  <div style="margin-bottom:10px">${esc(message)}</div><input id="v" style="width:100%;box-sizing:border-box;padding:9px 10px;border-radius:8px;border:1px solid #3a3f48;background:#0e0f12;color:#fff;font-size:15px" value="${esc(def)}">
  <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button id="c" style="padding:8px 16px;border-radius:8px;border:1px solid #3a3f48;background:#22252b;color:#ddd">Cancel</button><button id="o" style="padding:8px 16px;border-radius:8px;border:0;background:#e8a33a;color:#111;font-weight:600">OK</button></div>
  <script>const {ipcRenderer}=require('electron');const v=document.getElementById('v');v.focus();v.select();
  const done=x=>ipcRenderer.send('prompt-done',x);document.getElementById('o').onclick=()=>done(v.value);document.getElementById('c').onclick=()=>done(null);
  v.onkeydown=e=>{if(e.key==='Enter')done(v.value);if(e.key==='Escape')done(null);};</script>`;
  let answered = false;
  const finish = v => { if (answered) return; answered = true; event.returnValue = v; ipcMain.removeListener('prompt-done', onDone); if (!pw.isDestroyed()) pw.destroy(); };
  const onDone = (e, v) => finish(v);
  ipcMain.on('prompt-done', onDone);
  pw.on('closed', () => finish(null));
  pw.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  pw.once('ready-to-show', () => pw.show());
});
ipcMain.handle('open-external', (e, url) => shell.openExternal(url));
ipcMain.handle('app-version', () => app.getVersion());
/* v1.3: aggiornamento del firmware come il Flasher: copia di riserva del firmware attuale e MD5 per la verifica */
ipcMain.handle('fw-backup', (e, { name, data }) => {
  const dir = path.join(libEnsure(), 'Firmware backups');
  fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, String(name).replace(/[\\/:*?"<>|]/g, '_'));
  fs.writeFileSync(f, Buffer.from(data));
  return f;
});
ipcMain.handle('md5', (e, data) => crypto.createHash('md5').update(Buffer.from(data)).digest('hex'));
ipcMain.handle('reveal-file', (e, f) => { shell.showItemInFolder(String(f)); return true; });

/* ---------------- libreria sul PC (catture, IR, preset, scalette) ---------------- */
const LIB_SUB = ['Captures', 'IRs', 'Presets', 'Setlists'];
function libRoot() { const c = loadCfg(); return c.libRoot || path.join(app.getPath('documents'), 'Namoid Library'); }
function libEnsure() { const r = libRoot(); for (const d of LIB_SUB) fs.mkdirSync(path.join(r, d), { recursive: true }); return r; }
function libPath(rel) {                                  // sempre dentro la cartella della libreria
  const r = path.resolve(libRoot()), f = path.resolve(r, String(rel || ''));
  if (f !== r && !f.startsWith(r + path.sep)) throw new Error('Outside the library folder');
  return f;
}
const relOf = f => path.relative(path.resolve(libRoot()), f).split(path.sep).join('/');
const kindOf = n => /\.nam$/i.test(n) ? 'nam' : /\.wav$/i.test(n) ? 'ir' : /\.setlist\.json$/i.test(n) ? 'set' : /\.json$/i.test(n) ? 'preset' : 'other';
function uniqueFile(f) {
  if (!fs.existsSync(f)) return f;
  const d = path.dirname(f), b = path.basename(f), m = /^([^.]+)(.*)$/.exec(b) || [b, b, ''];
  for (let i = 2; i < 1000; i++) { const g = path.join(d, m[1] + ' (' + i + ')' + m[2]); if (!fs.existsSync(g)) return g; }
  return path.join(d, Date.now() + '-' + b);
}
ipcMain.handle('lib-root', () => libEnsure());
ipcMain.handle('lib-choose-root', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Folder for the Namoid library', properties: ['openDirectory', 'createDirectory'], defaultPath: libRoot() });
  if (r.canceled || !r.filePaths[0]) return null;
  const c = loadCfg(); c.libRoot = r.filePaths[0]; saveCfg(c); return libEnsure();
});
ipcMain.handle('lib-list', () => {
  const root = libEnsure(), out = [];
  const walk = (d, rel, depth) => {
    if (depth > 6 || out.length > 5000) return;
    let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
    es.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
    for (const e of es) {
      if (e.name.startsWith('.') || e.name === 'library.json') continue;
      const r = rel ? rel + '/' + e.name : e.name, f = path.join(d, e.name);
      if (e.isDirectory()) { out.push({ rel: r, name: e.name, dir: true }); walk(f, r, depth + 1); }
      else if (e.isFile()) { let st; try { st = fs.statSync(f); } catch (x) { continue; } out.push({ rel: r, name: e.name, dir: false, size: st.size, mtime: st.mtimeMs, kind: kindOf(e.name) }); }
    }
  };
  walk(root, '', 0);
  return out;
});
ipcMain.handle('lib-read', (e, rel) => fs.readFileSync(libPath(rel)));
ipcMain.handle('lib-write', (e, { rel, data, overwrite }) => {
  let f = libPath(rel); fs.mkdirSync(path.dirname(f), { recursive: true });
  if (!overwrite) f = uniqueFile(f);
  fs.writeFileSync(f, Buffer.from(data)); return relOf(f);
});
ipcMain.handle('lib-mkdir', (e, rel) => { const f = uniqueFile(libPath(rel)); fs.mkdirSync(f, { recursive: true }); return relOf(f); });
ipcMain.handle('lib-rename', (e, { rel, name }) => {
  if (!name || /[\\/:*?"<>|]/.test(name)) throw new Error('Invalid name');
  const f = libPath(rel), g = path.join(path.dirname(f), name);
  libPath(relOf(g)); if (fs.existsSync(g)) throw new Error('A file with that name already exists');
  fs.renameSync(f, g); return relOf(g);
});
ipcMain.handle('lib-move', (e, { rel, dir }) => { const f = libPath(rel), g = uniqueFile(path.join(libPath(dir), path.basename(f))); fs.renameSync(f, g); return relOf(g); });
ipcMain.handle('lib-trash', async (e, rel) => { const f = libPath(rel); if (f === path.resolve(libRoot())) throw new Error('Not the library itself'); await shell.trashItem(f); return true; });
ipcMain.handle('lib-reveal', (e, rel) => { shell.showItemInFolder(libPath(rel)); return true; });
ipcMain.handle('lib-add-files', async (e, { dir, files }) => {        // files = [{name, data}] (trascinati) oppure null = scegli
  let list = files;
  if (!list) {
    const r = await dialog.showOpenDialog(win, { title: 'Add files to the library', filters: [{ name: 'Captures, IRs, presets', extensions: ['nam', 'wav', 'json'] }], properties: ['openFile', 'multiSelections'] });
    if (r.canceled) return [];
    list = r.filePaths.map(f => ({ name: path.basename(f), data: fs.readFileSync(f) }));
  }
  const out = [];
  for (const x of list) { const name = path.basename(String(x.name || 'file')); if (!/\.(nam|wav|json)$/i.test(name)) continue; const f = uniqueFile(path.join(libPath(dir), name)); fs.writeFileSync(f, Buffer.from(x.data)); out.push(relOf(f)); }
  return out;
});
const notesFile = () => path.join(libEnsure(), 'library.json');
ipcMain.handle('lib-notes-get', () => { try { return JSON.parse(fs.readFileSync(notesFile(), 'utf8')); } catch (e) { return {}; } });
ipcMain.handle('lib-notes-set', (e, obj) => { fs.writeFileSync(notesFile(), JSON.stringify(obj || {}, null, 1)); return true; });

/* ---------------- aggiornamenti (release pubbliche su GitHub) ---------------- */
const REPO = 'StefFriend/namoid-app', DL = 'https://github.com/' + REPO + '/releases/download/';
async function ghRelease(tag) {
  const r = await net.fetch('https://api.github.com/repos/' + REPO + '/releases/tags/' + tag, { headers: { 'User-Agent': 'NamoidStudio', Accept: 'application/vnd.github+json' } });
  return r.ok ? r.json() : null;
}
const verCmp = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
ipcMain.handle('upd-check', async () => {
  const out = { app: app.getVersion(), portable: !!process.env.PORTABLE_EXECUTABLE_FILE };
  try {
    const r = await ghRelease('studio');
    const a = r && r.assets.filter(x => /^NamoidStudio-Setup-\d+\.\d+\.\d+\.exe$/.test(x.name)).sort((p, q) => verCmp(q.name.match(/(\d+\.\d+\.\d+)/)[1], p.name.match(/(\d+\.\d+\.\d+)/)[1]))[0];
    if (a) { const v = a.name.match(/(\d+\.\d+\.\d+)/)[1]; out.studio = { v, newer: verCmp(v, app.getVersion()) > 0, url: a.browser_download_url, name: a.name, size: a.size, digest: a.digest || '', page: r.html_url }; }
  } catch (e) { out.err = e.message; }
  try {
    const r = await ghRelease('firmware');
    const bins = r ? r.assets.filter(x => /^namoid_v\d+[a-z]*\.bin$/i.test(x.name)) : [];
    if (bins.length) out.firmware = bins.map(a => ({ v: a.name.match(/_(v\d+[a-z]*)\.bin$/i)[1], url: a.browser_download_url, name: a.name, size: a.size, digest: a.digest || '' }));
  } catch (e) {}
  return out;
});
ipcMain.handle('upd-download', async (e, { url, name, digest }) => {
  if (!String(url).startsWith(DL)) throw new Error('Not a Namoid download');
  const r = await net.fetch(url, { headers: { 'User-Agent': 'NamoidStudio' } });
  if (!r.ok) throw new Error('Download failed (' + r.status + ')');
  const buf = Buffer.from(await r.arrayBuffer());
  if (/^sha256:/.test(digest || '')) { const h = crypto.createHash('sha256').update(buf).digest('hex'); if ('sha256:' + h !== digest) throw new Error('The download is damaged (checksum)'); }
  if (/\.exe$/i.test(name)) { const f = path.join(app.getPath('temp'), path.basename(name)); fs.writeFileSync(f, buf); return { file: f }; }
  return { data: buf };
});
ipcMain.handle('upd-install', async (e, file) => {
  const f = path.resolve(String(file));
  if (path.dirname(f) !== path.resolve(app.getPath('temp')) || !/^NamoidStudio-Setup-[\d.]+\.exe$/.test(path.basename(f))) throw new Error('Not the Namoid installer');
  const err = await shell.openPath(f); if (err) throw new Error(err);
  setTimeout(() => app.quit(), 1200); return true;
});
