/* Namoid Studio - collegamento al pedale sul cavo USB (Web Serial di Electron).
 * Protocollo del firmware (v55q+): righe di testo.
 *   apc                 svuota il corpo della richiesta
 *   apb <base64>        aggiunge al corpo (risposta "APB <byte>")
 *   apx <id> <url>      esegue; risposta "\x02APX <id> <codice> <lunghezza>\n<testo>\n"
 *   baud <velocita'>    cambia velocita' (risposta "BAUD <v>" alla velocita' vecchia)
 * Le altre righe (log del pedale) si ignorano. Una richiesta alla volta (coda). */
'use strict';
(function () {
  const FAST = 921600, SLOW = 115200, CHUNK = 1000;
  const enc = new TextEncoder(), dec = new TextDecoder();

  class Link extends EventTarget {
    constructor() { super(); this.port = null; this.reader = null; this.buf = new Uint8Array(0); this.q = Promise.resolve(); this.id = 1;
      this.waitLine = null; this.waitApx = null; this.state = 'off'; this.baud = SLOW; this.info = ''; this.log = []; }
    setState(s, info) { this.state = s; this.info = info || ''; this.dispatchEvent(new CustomEvent('state', { detail: { state: s, info: this.info } })); }

    async connect(port) {
      if (this.port) await this.close();
      this.port = port;
      this.setState('busy', 'Opening the USB port…');
      try {
        await this.open(SLOW);
        // il pedale potrebbe essere gia' veloce (app riaperta entro 15 s): prova prima a 921600
        let ok = await this.probe(1200);
        if (!ok) { await this.reopen(FAST); ok = await this.probe(1200); if (ok) this.baud = FAST; }
        if (!ok) { await this.reopen(SLOW); ok = await this.probe(2500); }
        if (!ok) throw new Error('The pedal does not answer: is it a Namoid with firmware v55q or later?');
        if (this.baud !== FAST) {
          const w = this.expectLine(l => l.startsWith('BAUD '), 1500);
          await this.write('baud ' + FAST + '\n');
          await w.catch(() => {});
          await new Promise(r => setTimeout(r, 120));
          await this.reopen(FAST);
          if (!await this.probe(2000)) { await this.reopen(SLOW); this.baud = SLOW; if (!await this.probe(2000)) throw new Error('Lost the pedal while speeding up the link'); }
          else this.baud = FAST;
        }
        this.setState('on', 'USB · ' + (this.baud / 1000) + ' kbit/s');
        this.keep = setInterval(() => { if (this.state === 'on' && !this.busy) this.request('/api/state').catch(() => {}); }, 6000);
        return true;
      } catch (e) {
        this.setState('off', e.message || String(e));
        await this.close(true);
        throw e;
      }
    }
    async open(baud) {
      await this.port.open({ baudRate: baud, bufferSize: 1 << 16 });
      this.baud = baud; this.buf = new Uint8Array(0);
      this.readLoop();
    }
    async reopen(baud) { await this.stopRead(); try { await this.port.close(); } catch (e) {} await this.open(baud); }
    async stopRead() { if (this.reader) { try { await this.reader.cancel(); } catch (e) {} try { this.reader.releaseLock(); } catch (e) {} this.reader = null; } }
    async close(quiet) {
      clearInterval(this.keep);
      await this.stopRead();
      if (this.port) { try { await this.port.close(); } catch (e) {} }
      this.port = null;
      if (!quiet) this.setState('off', 'Disconnected');
    }
    async readLoop() {
      const port = this.port;
      while (port && port.readable && this.port === port) {
        let r;
        try { r = port.readable.getReader(); } catch (e) { break; }
        this.reader = r;
        try {
          for (;;) {
            const { value, done } = await r.read();
            if (done) break;
            if (value && value.length) { this.feed(value); }
          }
        } catch (e) {
          if (this.port === port && this.state === 'on') { this.setState('off', 'USB cable unplugged?'); this.failAll('disconnected'); }
        } finally { try { r.releaseLock(); } catch (e) {} }
        if (this.reader !== r) break;
        this.reader = null;
        break;
      }
    }
    feed(chunk) {
      const b = new Uint8Array(this.buf.length + chunk.length); b.set(this.buf); b.set(chunk, this.buf.length); this.buf = b;
      for (;;) {
        if (this.apxHdr) {                                       // corpo di una risposta APX in arrivo
          const need = this.apxHdr.len + 1;
          if (this.buf.length < need) return;
          const txt = dec.decode(this.buf.subarray(0, this.apxHdr.len));
          this.buf = this.buf.slice(need);
          const h = this.apxHdr; this.apxHdr = null;
          if (this.waitApx && this.waitApx.id === h.id) { const w = this.waitApx; this.waitApx = null; clearTimeout(w.t); w.ok({ status: h.code, text: txt }); }
          continue;
        }
        const nl = this.buf.indexOf(10);
        if (nl < 0) { if (this.buf.length > 1 << 20) this.buf = new Uint8Array(0); return; }
        let line = dec.decode(this.buf.subarray(0, nl)).replace(/\r$/, '');
        this.buf = this.buf.slice(nl + 1);
        const sx = line.indexOf('\x02APX ');
        if (sx >= 0) {
          const m = /^APX (\d+) (\d+) (\d+)$/.exec(line.slice(sx + 1));
          if (m) { this.apxHdr = { id: +m[1], code: +m[2], len: +m[3] }; continue; }
        }
        this.log.push(line); if (this.log.length > 400) this.log.splice(0, 100);
        if (this.waitLine && this.waitLine.test(line)) { const w = this.waitLine; this.waitLine = null; clearTimeout(w.t); w.ok(line); }
      }
    }
    expectLine(test, ms) {
      return new Promise((ok, ko) => { this.waitLine = { test, ok, t: setTimeout(() => { if (this.waitLine && this.waitLine.ok === ok) this.waitLine = null; ko(new Error('timeout')); }, ms) }; });
    }
    async write(s) { const w = this.port.writable.getWriter(); try { await w.write(typeof s === 'string' ? enc.encode(s) : s); } finally { w.releaseLock(); } }
    async probe(ms) {
      try { const r = await this.raw('/api/state', null, ms); return r && r.status === 200; } catch (e) { return false; }
    }
    failAll(why) { if (this.waitApx) { const w = this.waitApx; this.waitApx = null; clearTimeout(w.t); w.ko(new Error(why)); } }
    /* una richiesta: corpo (base64 o Uint8Array) a pezzi, poi apx */
    async raw(url, body, ms) {
      if (!this.port || !this.port.writable) throw new Error('not connected');
      const id = this.id++;
      if (body) {
        const b64 = typeof body === 'string' ? body : u8b64(body);
        let w = this.expectLine(l => l.startsWith('APB '), 2000); await this.write('apc\n'); await w;
        for (let i = 0; i < b64.length; i += CHUNK) {
          w = this.expectLine(l => l.startsWith('APB '), 3000);
          await this.write('apb ' + b64.slice(i, i + CHUNK) + '\n');
          const l = await w;
          if (/ERR/.test(l)) throw new Error(l.slice(4));
          this.dispatchEvent(new CustomEvent('progress', { detail: { done: Math.min(b64.length, i + CHUNK), total: b64.length } }));
        }
      }
      const p = new Promise((ok, ko) => { this.waitApx = { id, ok, ko, t: setTimeout(() => { if (this.waitApx && this.waitApx.id === id) this.waitApx = null; ko(new Error('timeout')); }, ms || (body ? 60000 : 9000)) }; });
      await this.write('apx ' + id + ' ' + url + '\n');
      return p;
    }
    request(url, body) {
      const run = async () => { this.busy = true; try { return await this.raw(url, body); } finally { this.busy = false; } };
      const p = this.q.then(run, run);
      this.q = p.catch(() => {});
      return p;
    }
    /* per l'aggiornamento del firmware: il flasher prende la porta */
    async release() { const port = this.port; await this.close(true); this.setState('off', 'Firmware update in progress'); return port; }
  }
  function u8b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  /* modalita' dimostrativa (?demo): risposte registrate dal pedale, senza cavo */
  class Demo extends Link {
    async connect() { const r = await fetch('demo/fixtures.json'); this.fx = await r.json(); this.par = JSON.parse(this.fx['/api/params']); this.setState('on', 'Demo (no pedal)'); return true; }
    async raw(url, body) {
      const [path, q] = String(url).split('?'), qs = new URLSearchParams(q || '');
      if (path === '/api/set') { const k = qs.get('k'), v = +qs.get('v'); const p = this.par.params.find(x => x.k === k); if (p) p.v = v; return { status: 200, text: JSON.stringify({ k, v }) }; }
      if (path === '/api/params') return { status: 200, text: JSON.stringify(this.par) };
      const t = this.fx[path];
      return { status: 200, text: t || '{}' };
    }
    async close() { this.setState('off', 'Demo closed'); }
  }
  window.NamoidLink = /[?&]demo/.test(location.search) ? new Demo() : new Link();
  window.u8b64 = u8b64;
})();
