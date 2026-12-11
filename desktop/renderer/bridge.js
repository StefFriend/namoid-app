/* Namoid Studio: la stessa interfaccia dell'app Android, dentro lo Studio. Qui si finge il "NamoidBridge" di Android:
   le richieste vanno al collegamento USB della finestra principale (parent.NamoidLink). */
'use strict';
(function () {
  const P = window.parent;
  const L = () => P.NamoidLink;                     // può non esistere ancora: l'iframe a volte carica prima di serial.js
  window.NAMOID_USB = true;
  window.prompt = (m, d) => { try { return P.studioHost.promptSync(String(m || ''), d == null ? '' : String(d)); } catch (e) { return null; } };
  const st = (s, t) => { try { window.nmStatus && window.nmStatus(s, t); } catch (e) {} };
  const map = { on: 2, busy: 1, off: 0 };
  const hook = () => { const l = L(); if (!l) { setTimeout(hook, 20); return; } l.addEventListener('state', e => st(map[e.detail.state] ?? 0, e.detail.info || '')); };
  hook();
  const link = () => new Promise(res => { const t = () => L() ? res(L()) : setTimeout(t, 20); t(); });
  window.NamoidBridge = {
    request(id, url, b64) {
      link().then(l => l.request(String(url), b64 || null)).then(r => window.nmResp(id, r.status, r.text), e => window.nmFail(id, e.message || 'error'));
    },
    ready() { link().then(l => st(map[l.state] ?? 0, l.info || 'Connect the pedal with the USB cable')); },
    connect() { P.studio && P.studio.connect(); },
    theme() {},
    saveFile(name, txt) { P.studio && P.studio.saveText(name, txt); },
    t3kApi(id) { setTimeout(() => window.t3kResp && window.t3kResp(id, 0, '{"error":"TONE3000 is available in the phone app"}'), 0); },
    t3kLoggedIn() { return false; },
    t3kOpen() { P.studio && P.studio.toast('TONE3000 is available in the phone app. Here you can drag .nam files onto the Library.'); },
    t3kLogout() {}, t3kDownload() {}
  };
})();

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
