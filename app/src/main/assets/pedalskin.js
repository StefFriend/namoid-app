/* Namoid · pedali disegnati (SVG), uno stile originale per modello.
   PedalSkin.svg(fam, model, opt) -> stringa SVG
     fam   famiglia del blocco: drv, mod, dly, rev, filt, comp, eq, gate, vol, acou, inz, stu, ir, camp, amp
     model nome del modello come lo mostra il firmware ("TS 808", "Cloud", ...)
     opt   { knobs: [0..1, ...], on: bool, mini: bool, label: string }
   Ogni scheda: forma, finitura, colori, manopole, disposizione, grafica, carattere, spia. I disegni sono originali:
   nessuno riproduce un pedale o un marchio esistente. */
(function () {
  'use strict';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------------- schede ---------------- */
  /* sh: forma   std | tall | wide | big | mini | wedge | arch | chamfer | slab
     fin: finitura paint | hammer | brushed | sparkle | wood | matte | chrome | split | crackle | anod
     c: colore principale, c2: secondo colore, ink: inchiostro, kn: manopole chicken | skirt | cream | alu | dome | jewel | flat | bar
     lay: disposizione row | tri | grid | arc   deco: grafica   font: grotesk | script | stencil | slab | cond | serif | mono | wide
     lamp: jewel | led | bar | none   lc: colore della spia */
  const S = {
    /* ---------- drive ---------- */
    'drv:Boost':        { sh: 'mini', fin: 'brushed', c: '#c9ccd2', c2: '#8c9099', ink: '#1b1d22', kn: 'dome', deco: 'pinstripe', font: 'wide', lamp: 'led', lc: '#ff3b2f' },
    'drv:TS 808':       { sh: 'wedge', fin: 'paint', c: '#7a1f33', c2: '#4a0f1e', ink: '#f2d8a7', kn: 'cream', lay: 'tri', deco: 'chevron', font: 'serif', lamp: 'jewel', lc: '#ff5a3c' },
    'drv:Klon':         { sh: 'std', fin: 'crackle', c: '#2d4a3e', c2: '#172821', ink: '#e8e0c8', kn: 'alu', lay: 'row', deco: 'laurel', font: 'script', lamp: 'led', lc: '#ffb020' },
    'drv:RAT':          { sh: 'slab', fin: 'hammer', c: '#5d6670', c2: '#3a4048', ink: '#ffd23f', kn: 'skirt', lay: 'row', deco: 'hazard', font: 'stencil', lamp: 'led', lc: '#ffd23f' },
    'drv:Big Muff':     { sh: 'big', fin: 'paint', c: '#1f3b6e', c2: '#0f1f3d', ink: '#ffcf6b', kn: 'chicken', lay: 'row', deco: 'rays', font: 'slab', lamp: 'jewel', lc: '#ffcf6b' },
    'drv:Fuzz Face':    { sh: 'arch', fin: 'sparkle', c: '#6b2c8f', c2: '#3b1552', ink: '#f6e7ff', kn: 'jewel', lay: 'row', deco: 'stars', font: 'script', lamp: 'none', lc: '#ff6bd5' },
    'drv:Treble Boost': { sh: 'mini', fin: 'anod', c: '#d9a43a', c2: '#9b6d1c', ink: '#2a1c06', kn: 'flat', deco: 'bolt', font: 'cond', lamp: 'led', lc: '#ff3b2f' },
    'drv:Blues Driver': { sh: 'std', fin: 'wood', c: '#9a6a3c', c2: '#5e3b1d', ink: '#fbecd2', kn: 'cream', lay: 'row', deco: 'frame', font: 'serif', lamp: 'jewel', lc: '#4fc3ff' },
    'drv:DS-1':         { sh: 'chamfer', fin: 'matte', c: '#20262e', c2: '#101418', ink: '#ff7a1a', kn: 'bar', lay: 'row', deco: 'grid', font: 'mono', lamp: 'led', lc: '#ff7a1a' },
    'drv:Octave Fuzz':  { sh: 'tall', fin: 'paint', c: '#0f7c79', c2: '#07403e', ink: '#e7fffd', kn: 'chicken', lay: 'tri', deco: 'circles', font: 'wide', lamp: 'jewel', lc: '#ff4b4b' },
    'drv:Ge Fuzz':      { sh: 'arch', fin: 'hammer', c: '#7a5a2a', c2: '#4b3615', ink: '#ffe9b8', kn: 'skirt', lay: 'row', deco: 'waves', font: 'slab', lamp: 'none', lc: '#ff6b2b' },
    'drv:OCD':          { sh: 'std', fin: 'split', c: '#e8e4da', c2: '#b0242e', ink: '#1a1a1a', kn: 'dome', lay: 'tri', deco: 'stripe', font: 'cond', lamp: 'led', lc: '#ff2a2a' },
    'drv:Bluesbreaker': { sh: 'wedge', fin: 'paint', c: '#2f6db5', c2: '#163a66', ink: '#ffffff', kn: 'alu', lay: 'row', deco: 'pinstripe', font: 'script', lamp: 'jewel', lc: '#ffe066' },
    'drv:Zendrive':     { sh: 'tall', fin: 'brushed', c: '#d7c7a3', c2: '#9c8a62', ink: '#3a2a10', kn: 'cream', lay: 'grid', deco: 'circles', font: 'serif', lamp: 'led', lc: '#7dff6b' },
    'drv:HM-2':         { sh: 'slab', fin: 'crackle', c: '#141414', c2: '#2a2a2a', ink: '#e7e7e7', kn: 'skirt', lay: 'grid', deco: 'spikes', font: 'stencil', lamp: 'led', lc: '#ff1e1e' },
    'drv:Fuzz Factory': { sh: 'big', fin: 'sparkle', c: '#b5552a', c2: '#6b2b10', ink: '#fff2c4', kn: 'jewel', lay: 'arc', deco: 'circuit', font: 'mono', lamp: 'jewel', lc: '#ffd23f' },
    /* v56b (disegni originali) */
    'drv:Timmy':        { sh: 'mini', fin: 'hammer', c: '#5f7a63', c2: '#2f4233', ink: '#f1f5ef', kn: 'cream', lay: 'row', deco: 'stripe', font: 'cond', lamp: 'led', lc: '#facc15' },
    'drv:FZ-1 Fuzz':    { sh: 'wedge', fin: 'crackle', c: '#7c4a1e', c2: '#3b220c', ink: '#fde68a', kn: 'cream', lay: 'row', deco: 'circuit', font: 'stencil', lamp: 'jewel', lc: '#f59e0b' },
    'mod:Barberpole':   { sh: 'tall', fin: 'split', c: '#dc2626', c2: '#f5f5f4', ink: '#111827', kn: 'dome', lay: 'arc', deco: 'curve', font: 'cond', lamp: 'led', lc: '#60a5fa' },
    'stu:TZ Flanger':   { sh: 'slab', fin: 'brushed', c: '#52525b', c2: '#18181b', ink: '#e4e4e7', kn: 'alu', lay: 'grid', deco: 'width', font: 'mono', lamp: 'bar', lc: '#a3e635' },
    'filt:Stutter':     { sh: 'std', fin: 'matte', c: '#111827', c2: '#030712', ink: '#f472b6', kn: 'flat', lay: 'grid', deco: 'pixels', font: 'mono', lamp: 'bar', lc: '#f472b6' },
    'eq:Tilt EQ':       { sh: 'mini', fin: 'anod', c: '#334155', c2: '#0f172a', ink: '#e2e8f0', kn: 'bar', lay: 'row', deco: 'curve', font: 'cond', lamp: 'led', lc: '#38bdf8' },
    'eq:Enhancer':      { sh: 'std', fin: 'sparkle', c: '#b45309', c2: '#451a03', ink: '#fffbeb', kn: 'jewel', lay: 'grid', deco: 'swell', font: 'cond', lamp: 'jewel', lc: '#fde047' },
    /* v56a (disegni originali) */
    'drv:Metal Zone':   { sh: 'wedge', fin: 'brushed', c: '#3a3d42', c2: '#c2410c', ink: '#ffedd5', kn: 'skirt', lay: 'grid', deco: 'spikes', font: 'stencil', lamp: 'led', lc: '#ff6a00' },
    'drv:Bass Driver':  { sh: 'wide', fin: 'hammer', c: '#1e3a5f', c2: '#0f1f33', ink: '#e0f2fe', kn: 'alu', lay: 'grid', deco: 'stripe', font: 'cond', lamp: 'led', lc: '#38bdf8' },
    /* ---------- modulazione ---------- */
    'mod:Tremolo':      { sh: 'std', fin: 'wood', c: '#6e4426', c2: '#3c2412', ink: '#f6e2c3', kn: 'chicken', lay: 'row', deco: 'waves', font: 'script', lamp: 'jewel', lc: '#ff7a2b' },
    'mod:Small Clone':  { sh: 'tall', fin: 'paint', c: '#2ab7a9', c2: '#127166', ink: '#062b27', kn: 'dome', lay: 'tri', deco: 'bubbles', font: 'wide', lamp: 'led', lc: '#ff4b4b' },
    'mod:Small Stone':  { sh: 'mini', fin: 'anod', c: '#e8743b', c2: '#a23f12', ink: '#2a0f02', kn: 'flat', lay: 'row', deco: 'rings', font: 'cond', lamp: 'led', lc: '#5cff8a' },
    'mod:Pattern Trem': { sh: 'wide', fin: 'matte', c: '#24283a', c2: '#12141f', ink: '#9be7ff', kn: 'bar', lay: 'row', deco: 'steps', font: 'mono', lamp: 'bar', lc: '#4fd1ff' },
    'mod:Quadrature':   { sh: 'wide', fin: 'brushed', c: '#b8c2cc', c2: '#78838f', ink: '#141a20', kn: 'alu', lay: 'row', deco: 'lissajous', font: 'wide', lamp: 'bar', lc: '#ff4fd8' },
    /* ---------- delay ---------- */
    'dly:Memory Man':   { sh: 'big', fin: 'hammer', c: '#3f5f4a', c2: '#22382a', ink: '#f2f0dc', kn: 'chicken', lay: 'grid', deco: 'echoes', font: 'slab', lamp: 'jewel', lc: '#ffb020' },
    'dly:Analog':       { sh: 'std', fin: 'paint', c: '#c98a2b', c2: '#83540f', ink: '#2a1803', kn: 'cream', lay: 'tri', deco: 'echoes', font: 'cond', lamp: 'led', lc: '#ff3b2f' },
    'dly:Crystal':      { sh: 'wide', fin: 'chrome', c: '#dfe8f2', c2: '#8fa3b8', ink: '#1b2633', kn: 'jewel', lay: 'row', deco: 'facets', font: 'wide', lamp: 'bar', lc: '#8fd3ff' },
    /* ---------- riverbero ---------- */
    'rev:Plate':        { sh: 'std', fin: 'brushed', c: '#9aa3ad', c2: '#5d6670', ink: '#10151a', kn: 'alu', lay: 'row', deco: 'frame', font: 'grotesk', lamp: 'led', lc: '#4fd1ff' },
    'rev:Spring':       { sh: 'std', fin: 'paint', c: '#e7ddc4', c2: '#b9a985', ink: '#2c2416', kn: 'chicken', lay: 'row', deco: 'coil', font: 'script', lamp: 'jewel', lc: '#ff4b4b' },
    'rev:Cloud':        { sh: 'wide', fin: 'matte', c: '#dfe6f2', c2: '#9eb0cf', ink: '#24304a', kn: 'dome', lay: 'arc', deco: 'cloud', font: 'serif', lamp: 'bar', lc: '#8fb6ff' },
    'rev:Magneto':      { sh: 'big', fin: 'split', c: '#2e2a26', c2: '#c8a15a', ink: '#f4e7cc', kn: 'skirt', lay: 'grid', deco: 'reels', font: 'slab', lamp: 'bar', lc: '#ffb020' },
    /* ---------- filtro ---------- */
    'filt:Wah':         { sh: 'treadle', fin: 'hammer', c: '#2b2b2b', c2: '#141414', ink: '#e6e6e6', kn: 'none', deco: 'grip', font: 'cond', lamp: 'led', lc: '#ff3b2f' },
    'filt:Freeze':      { sh: 'tall', fin: 'paint', c: '#bfe6ff', c2: '#6fb2e0', ink: '#0b2a44', kn: 'dome', lay: 'tri', deco: 'flake', font: 'wide', lamp: 'led', lc: '#3fa9ff' },
    'filt:Octave':      { sh: 'std', fin: 'anod', c: '#5b3cc4', c2: '#2c1870', ink: '#efe8ff', kn: 'bar', lay: 'row', deco: 'octaves', font: 'mono', lamp: 'led', lc: '#b8ff3f' },
    'filt:Capo':        { sh: 'mini', fin: 'chrome', c: '#cbd5e1', c2: '#64748b', ink: '#0f172a', kn: 'flat', lay: 'row', deco: 'keys', font: 'cond', lamp: 'led', lc: '#22c55e' },
    /* ---------- dinamica ---------- */
    'comp:FET Comp':    { sh: 'wide', fin: 'matte', c: '#1d2a3a', c2: '#0e1520', ink: '#e8eef6', kn: 'skirt', lay: 'grid', deco: 'meter', font: 'grotesk', lamp: 'bar', lc: '#ff3b2f' },
    /* ---------- modulazione (resto) ---------- */
    'mod:Harmonic trem': { sh: 'std', fin: 'paint', c: '#3d2b5c', c2: '#1d1230', ink: '#f0d9ff', kn: 'cream', lay: 'row', deco: 'waves', font: 'serif', lamp: 'jewel', lc: '#ff9f43' },
    'mod:Opto trem':     { sh: 'arch', fin: 'matte', c: '#d6c39a', c2: '#a8925f', ink: '#3a2a0c', kn: 'chicken', lay: 'row', deco: 'circles', font: 'slab', lamp: 'jewel', lc: '#ff4b4b' },
    'mod:Panning':       { sh: 'wide', fin: 'brushed', c: '#4f6b88', c2: '#2a3d52', ink: '#e8f2ff', kn: 'alu', lay: 'row', deco: 'lissajous', font: 'wide', lamp: 'bar', lc: '#4fd1ff' },
    'mod:Chorus CE':     { sh: 'chamfer', fin: 'sparkle', c: '#a83f8f', c2: '#5c1d4e', ink: '#ffe6f6', kn: 'dome', lay: 'row', deco: 'bubbles', font: 'script', lamp: 'led', lc: '#ff4b4b' },
    'mod:Stereo chorus': { sh: 'wide', fin: 'anod', c: '#2f6db5', c2: '#183b66', ink: '#e6f0ff', kn: 'jewel', lay: 'row', deco: 'rings', font: 'wide', lamp: 'bar', lc: '#7fe3ff' },
    'mod:Tri chorus':    { sh: 'tall', fin: 'paint', c: '#e2c14a', c2: '#a5841a', ink: '#2a2208', kn: 'flat', lay: 'tri', deco: 'circles', font: 'cond', lamp: 'led', lc: '#2f6dff' },
    'mod:Vibrato':       { sh: 'mini', fin: 'paint', c: '#6c8f3a', c2: '#3b5219', ink: '#f2ffe0', kn: 'cream', lay: 'row', deco: 'waves', font: 'serif', lamp: 'jewel', lc: '#ff6b2b' },
    'mod:Flanger':       { sh: 'std', fin: 'chrome', c: '#c7ced8', c2: '#7d8794', ink: '#14191f', kn: 'skirt', lay: 'grid', deco: 'rays', font: 'grotesk', lamp: 'led', lc: '#ff3bb0' },
    'mod:Phaser':        { sh: 'arch', fin: 'paint', c: '#1f7a5c', c2: '#0b3d2c', ink: '#e4fff3', kn: 'chicken', lay: 'row', deco: 'rings', font: 'slab', lamp: 'led', lc: '#ff3b2f' },
    'mod:Uni-Vibe':      { sh: 'big', fin: 'wood', c: '#7b4a2a', c2: '#3e2313', ink: '#ffe9cf', kn: 'cream', lay: 'row', deco: 'circles', font: 'script', lamp: 'jewel', lc: '#ffcc33' },
    'mod:Rotary':        { sh: 'big', fin: 'paint', c: '#5a1f1f', c2: '#2c0d0d', ink: '#f6e3c6', kn: 'chicken', lay: 'grid', deco: 'grille', font: 'serif', lamp: 'jewel', lc: '#ffb020' },
    'mod:Ring Mod':      { sh: 'chamfer', fin: 'matte', c: '#2b2f35', c2: '#16191d', ink: '#7dff6b', kn: 'bar', lay: 'row', deco: 'circuit', font: 'mono', lamp: 'led', lc: '#7dff6b' },
    'mod:Square trem':   { sh: 'slab', fin: 'anod', c: '#d64545', c2: '#7a1a1a', ink: '#fff1f1', kn: 'flat', lay: 'row', deco: 'steps', font: 'stencil', lamp: 'led', lc: '#ffffff' },
    'mod:Doubler':       { sh: 'std', fin: 'split', c: '#f0ead8', c2: '#3a3f47', ink: '#1a1a1a', kn: 'alu', lay: 'row', deco: 'echoes', font: 'cond', lamp: 'led', lc: '#4fd1ff' },
    'mod:12-String':     { sh: 'tall', fin: 'wood', c: '#c49a5c', c2: '#7f5a33', ink: '#2a1a08', kn: 'cream', lay: 'row', deco: 'rosette', font: 'serif', lamp: 'led', lc: '#ff7a2b' },
    'mod:Detune':        { sh: 'mini', fin: 'brushed', c: '#7a8aa0', c2: '#4a5566', ink: '#f2f6ff', kn: 'dome', lay: 'row', deco: 'octaves', font: 'wide', lamp: 'led', lc: '#ff4fd8' },
    'mod:Pitch':         { sh: 'std', fin: 'matte', c: '#3b2d6e', c2: '#1d1638', ink: '#d9ccff', kn: 'bar', lay: 'row', deco: 'octaves', font: 'mono', lamp: 'bar', lc: '#b98cff' },
    'mod:Harmonizer':    { sh: 'tall', fin: 'anod', c: '#0f766e', c2: '#073b37', ink: '#ccfbf1', kn: 'jewel', lay: 'tri', deco: 'keys', font: 'cond', lamp: 'jewel', lc: '#5eead4' },
    /* ---------- delay (resto) ---------- */
    'dly:Digital':       { sh: 'std', fin: 'matte', c: '#1f4f6b', c2: '#0e2636', ink: '#d6f2ff', kn: 'bar', lay: 'tri', deco: 'grid', font: 'mono', lamp: 'led', lc: '#4fd1ff' },
    'dly:Tape':          { sh: 'wide', fin: 'hammer', c: '#8a3b2a', c2: '#4a1c12', ink: '#f8e6c9', kn: 'chicken', lay: 'grid', deco: 'reels', font: 'slab', lamp: 'jewel', lc: '#ffb020' },
    'dly:Ping-pong':     { sh: 'wide', fin: 'paint', c: '#e65a8f', c2: '#8f1f4a', ink: '#fff0f6', kn: 'dome', lay: 'row', deco: 'bubbles', font: 'wide', lamp: 'bar', lc: '#fff07a' },
    'dly:Reverse':       { sh: 'std', fin: 'sparkle', c: '#24305e', c2: '#10162e', ink: '#ffd86b', kn: 'jewel', lay: 'row', deco: 'chevron', font: 'serif', lamp: 'led', lc: '#ffd86b' },
    'dly:Multi-tap':     { sh: 'wide', fin: 'brushed', c: '#a7b0a2', c2: '#6a7366', ink: '#162016', kn: 'alu', lay: 'grid', deco: 'steps', font: 'cond', lamp: 'bar', lc: '#7dff6b' },
    'dly:Dual':          { sh: 'wide', fin: 'split', c: '#2b5a7a', c2: '#7a3b2b', ink: '#f2f2f2', kn: 'skirt', lay: 'grid', deco: 'echoes', font: 'grotesk', lamp: 'bar', lc: '#ffb020' },
    'dly:Cassette':      { sh: 'slab', fin: 'matte', c: '#e8dfc8', c2: '#bfb291', ink: '#2c2a26', kn: 'flat', lay: 'grid', deco: 'reels', font: 'mono', lamp: 'led', lc: '#ff3b2f' },
    'dly:Filter Delay':  { sh: 'std', fin: 'anod', c: '#2fa58a', c2: '#125947', ink: '#06231c', kn: 'dome', lay: 'grid', deco: 'waves', font: 'cond', lamp: 'led', lc: '#ff4fd8' },
    'dly:Lo-Fi':         { sh: 'mini', fin: 'crackle', c: '#b99a5b', c2: '#7a6230', ink: '#2a1f0c', kn: 'cream', lay: 'grid', deco: 'grille', font: 'stencil', lamp: 'jewel', lc: '#ff6b2b' },
    'dly:Freeze Echo':   { sh: 'std', fin: 'anod', c: '#2c5d8a', c2: '#132f4a', ink: '#e4f3ff', kn: 'alu', lay: 'grid', deco: 'flake', font: 'wide', lamp: 'led', lc: '#7fd4ff' },
    /* ---------- riverbero (resto) ---------- */
    'rev:Hall':          { sh: 'wide', fin: 'paint', c: '#2d3f73', c2: '#141d3b', ink: '#e8ecff', kn: 'alu', lay: 'row', deco: 'frame', font: 'serif', lamp: 'bar', lc: '#8fb6ff' },
    'rev:Room':          { sh: 'std', fin: 'wood', c: '#8a6a4a', c2: '#4e3a26', ink: '#fbeedc', kn: 'cream', lay: 'row', deco: 'frame', font: 'slab', lamp: 'led', lc: '#ffcf6b' },
    'rev:Dark Plate':    { sh: 'std', fin: 'brushed', c: '#3b4048', c2: '#1d2025', ink: '#d0d6de', kn: 'skirt', lay: 'row', deco: 'pinstripe', font: 'grotesk', lamp: 'led', lc: '#ff4b4b' },
    'rev:Ambience':      { sh: 'mini', fin: 'matte', c: '#9fc7bf', c2: '#5f8f86', ink: '#132a26', kn: 'dome', lay: 'row', deco: 'rings', font: 'wide', lamp: 'led', lc: '#ffffff' },
    'rev:Shimmer':       { sh: 'tall', fin: 'sparkle', c: '#cfc0ff', c2: '#7d6bc4', ink: '#22164a', kn: 'jewel', lay: 'grid', deco: 'stars', font: 'script', lamp: 'bar', lc: '#ffffff' },
    'rev:Freeze':        { sh: 'std', fin: 'chrome', c: '#cfe6f7', c2: '#7fa6c4', ink: '#0d2236', kn: 'alu', lay: 'grid', deco: 'flake', font: 'wide', lamp: 'bar', lc: '#3fa9ff' },
    'rev:Bloom':         { sh: 'arch', fin: 'paint', c: '#d65f8f', c2: '#7a2048', ink: '#fff0f6', kn: 'cream', lay: 'grid', deco: 'flower', font: 'script', lamp: 'jewel', lc: '#fff07a' },
    'rev:Gated':         { sh: 'slab', fin: 'matte', c: '#151515', c2: '#000000', ink: '#ff3bb0', kn: 'bar', lay: 'grid', deco: 'steps', font: 'stencil', lamp: 'bar', lc: '#ff3bb0' },
    'rev:Reverse':       { sh: 'arch', fin: 'sparkle', c: '#4c1d95', c2: '#1e0b45', ink: '#ede9fe', kn: 'dome', lay: 'arc', deco: 'swell', font: 'mono', lamp: 'led', lc: '#c084fc' },
    'rev:Chorale':       { sh: 'arch', fin: 'paint', c: '#f2e6c9', c2: '#c4b083', ink: '#3a2a10', kn: 'cream', lay: 'grid', deco: 'pipes', font: 'serif', lamp: 'jewel', lc: '#ffb020' },
    'rev:Swell':         { sh: 'wide', fin: 'anod', c: '#3e8fc4', c2: '#18466a', ink: '#eaf6ff', kn: 'dome', lay: 'grid', deco: 'swell', font: 'wide', lamp: 'bar', lc: '#ffffff' },
    'rev:Reflections':   { sh: 'wide', fin: 'chrome', c: '#d9dde3', c2: '#8a929c', ink: '#161b22', kn: 'skirt', lay: 'row', deco: 'facets', font: 'grotesk', lamp: 'bar', lc: '#ff7a2b' },
    /* ---------- filtro (resto) ---------- */
    'filt:Auto-wah':     { sh: 'std', fin: 'sparkle', c: '#3a7d2f', c2: '#1a4013', ink: '#efffe0', kn: 'dome', lay: 'row', deco: 'mouth', font: 'script', lamp: 'led', lc: '#ff3b2f' },
    'filt:Env Filter':   { sh: 'tall', fin: 'paint', c: '#e0a020', c2: '#8f5d05', ink: '#2a1a00', kn: 'chicken', lay: 'tri', deco: 'mouth', font: 'slab', lamp: 'led', lc: '#ff3b2f' },
    'filt:Step Filter':  { sh: 'std', fin: 'matte', c: '#2a2340', c2: '#141020', ink: '#ff9fe0', kn: 'bar', lay: 'grid', deco: 'steps', font: 'mono', lamp: 'bar', lc: '#ff4fd8' },
    'filt:Bitcrusher':   { sh: 'chamfer', fin: 'anod', c: '#7dff6b', c2: '#2f9f22', ink: '#082a04', kn: 'flat', lay: 'row', deco: 'pixels', font: 'mono', lamp: 'led', lc: '#ff2a2a' },
    'filt:Lo-Fi':        { sh: 'mini', fin: 'matte', c: '#c9b18a', c2: '#8f7650', ink: '#2c2014', kn: 'cream', lay: 'row', deco: 'grille', font: 'cond', lamp: 'jewel', lc: '#ff7a2b' },
    'filt:Slack':        { sh: 'tall', fin: 'wood', c: '#6a4a2e', c2: '#3a2614', ink: '#f6e6cf', kn: 'chicken', lay: 'grid', deco: 'coil', font: 'serif', lamp: 'led', lc: '#ffcf6b' },
    'filt:Vowel':        { sh: 'arch', fin: 'paint', c: '#ff7a5a', c2: '#a83a1e', ink: '#2a0c04', kn: 'dome', lay: 'grid', deco: 'mouth', font: 'wide', lamp: 'led', lc: '#ffffff' },
    'filt:Synth':        { sh: 'wide', fin: 'matte', c: '#1a1a24', c2: '#0a0a10', ink: '#ff6bd5', kn: 'bar', lay: 'grid', deco: 'keys', font: 'wide', lamp: 'bar', lc: '#ff6bd5' },
    'filt:Feedbacker':   { sh: 'big', fin: 'hammer', c: '#a8321e', c2: '#5a1408', ink: '#ffe7c8', kn: 'skirt', lay: 'grid', deco: 'rays', font: 'stencil', lamp: 'jewel', lc: '#ffd23f' },
    /* ---------- dinamica, EQ, utilita' ---------- */
    'comp:VCA':          { sh: 'std', fin: 'matte', c: '#2f3b4f', c2: '#171d28', ink: '#e2e8f2', kn: 'alu', lay: 'grid', deco: 'meter', font: 'grotesk', lamp: 'led', lc: '#7dff6b' },
    'comp:Opto LA-2A':   { sh: 'wide', fin: 'brushed', c: '#c8ccd2', c2: '#868d96', ink: '#1d2229', kn: 'skirt', lay: 'row', deco: 'meter', font: 'serif', lamp: 'jewel', lc: '#ffb020' },
    'comp:Dyna Comp':    { sh: 'mini', fin: 'paint', c: '#2b8a5a', c2: '#11452b', ink: '#ecfff4', kn: 'cream', lay: 'row', deco: 'stripe', font: 'cond', lamp: 'led', lc: '#ff3b2f' },
    'eq:Parametric':     { sh: 'wide', fin: 'brushed', c: '#4a4f57', c2: '#24272c', ink: '#e8ecf2', kn: 'alu', lay: 'grid', deco: 'curve', font: 'grotesk', lamp: 'led', lc: '#4fd1ff' },
    'eq:Graphic 10':     { sh: 'wide', fin: 'matte', c: '#d8d4c8', c2: '#a8a294', ink: '#1d1c18', kn: 'none', deco: 'faders', font: 'cond', lamp: 'led', lc: '#ff3b2f' },
    'eq:Width':          { sh: 'wide', fin: 'anod', c: '#5b6cc4', c2: '#283476', ink: '#eef0ff', kn: 'dome', lay: 'row', deco: 'width', font: 'wide', lamp: 'bar', lc: '#ffffff' },
    'gate:Gate':         { sh: 'mini', fin: 'matte', c: '#2e3238', c2: '#17191c', ink: '#ffd23f', kn: 'flat', lay: 'row', deco: 'hazard', font: 'stencil', lamp: 'led', lc: '#ffd23f' },
    'gate:Hiss reducer': { sh: 'mini', fin: 'brushed', c: '#6f7b86', c2: '#3c444c', ink: '#f2f6fa', kn: 'dome', lay: 'row', deco: 'waves', font: 'cond', lamp: 'led', lc: '#4fd1ff' },
    'vol:Volume':        { sh: 'treadle', fin: 'hammer', c: '#33363b', c2: '#18191c', ink: '#e6e6e6', kn: 'none', deco: 'grip', font: 'cond', lamp: 'none', lc: '#ff3b2f' },
    'vol:Auto Swell':    { sh: 'std', fin: 'paint', c: '#9a3fd1', c2: '#4e1872', ink: '#f6ebff', kn: 'dome', lay: 'row', deco: 'swell', font: 'script', lamp: 'led', lc: '#ffffff' },
    'inz:Input Z':       { sh: 'mini', fin: 'brushed', c: '#8a939e', c2: '#555d66', ink: '#14181c', kn: 'alu', lay: 'row', deco: 'circuit', font: 'mono', lamp: 'led', lc: '#7dff6b' },
    /* ---------- Studio FX: rack moderni ---------- */
    'stu:Deep Space':    { sh: 'wide', fin: 'sparkle', c: '#0f1a3a', c2: '#050a1c', ink: '#c8d8ff', kn: 'jewel', lay: 'grid', deco: 'stars', font: 'wide', lamp: 'bar', lc: '#8fb6ff' },
    'stu:Echo Verb':     { sh: 'wide', fin: 'matte', c: '#24413a', c2: '#10201c', ink: '#d9fff4', kn: 'bar', lay: 'grid', deco: 'echoes', font: 'wide', lamp: 'bar', lc: '#4fffc8' },
    'stu:Dual Verb':     { sh: 'wide', fin: 'split', c: '#2a2f4a', c2: '#4a2a3f', ink: '#f0e8ff', kn: 'alu', lay: 'grid', deco: 'rings', font: 'grotesk', lamp: 'bar', lc: '#ff9fe0' },
    'stu:Mangled':       { sh: 'big', fin: 'crackle', c: '#4a1414', c2: '#200606', ink: '#ff8a5a', kn: 'skirt', lay: 'grid', deco: 'spikes', font: 'stencil', lamp: 'bar', lc: '#ff5a2a' },
    'stu:Trem Verb':     { sh: 'wide', fin: 'anod', c: '#3f2a6e', c2: '#1d1236', ink: '#e8dcff', kn: 'dome', lay: 'grid', deco: 'waves', font: 'wide', lamp: 'bar', lc: '#b98cff' },
    'stu:Reverse Verb':  { sh: 'wide', fin: 'matte', c: '#331a3a', c2: '#170a1c', ink: '#ffd86b', kn: 'bar', lay: 'grid', deco: 'chevron', font: 'mono', lamp: 'bar', lc: '#ffd86b' },
    'stu:Space Time':    { sh: 'big', fin: 'chrome', c: '#cdd6e2', c2: '#7f8ea2', ink: '#111a26', kn: 'jewel', lay: 'grid', deco: 'lissajous', font: 'wide', lamp: 'bar', lc: '#4fd1ff' },
    'stu:Resonator':     { sh: 'wide', fin: 'brushed', c: '#a88a4a', c2: '#62501f', ink: '#1f1606', kn: 'alu', lay: 'grid', deco: 'coil', font: 'serif', lamp: 'bar', lc: '#ffcf6b' },
    'stu:Multi Tap':     { sh: 'wide', fin: 'matte', c: '#2a3a2a', c2: '#121c12', ink: '#c8ffb8', kn: 'bar', lay: 'grid', deco: 'steps', font: 'mono', lamp: 'bar', lc: '#7dff6b' },
    'stu:Tri Chorus':    { sh: 'wide', fin: 'anod', c: '#1f8a9a', c2: '#0b4650', ink: '#e4fbff', kn: 'dome', lay: 'grid', deco: 'circles', font: 'wide', lamp: 'bar', lc: '#ffffff' },
    'stu:Undulator':     { sh: 'wide', fin: 'paint', c: '#8a2a6a', c2: '#420f30', ink: '#ffe0f2', kn: 'jewel', lay: 'grid', deco: 'waves', font: 'script', lamp: 'bar', lc: '#ff9fe0' },
    'stu:Mod Filter':    { sh: 'wide', fin: 'matte', c: '#3a2a14', c2: '#1c1408', ink: '#ffbf5a', kn: 'bar', lay: 'grid', deco: 'mouth', font: 'mono', lamp: 'bar', lc: '#ffbf5a' },
    'stu:EQ Comp':       { sh: 'wide', fin: 'brushed', c: '#3c4652', c2: '#1e242b', ink: '#e8eef6', kn: 'skirt', lay: 'grid', deco: 'curve', font: 'grotesk', lamp: 'bar', lc: '#7dff6b' },
    'stu:Multiband':     { sh: 'wide', fin: 'matte', c: '#1a2430', c2: '#0b1018', ink: '#9be7ff', kn: 'bar', lay: 'grid', deco: 'faders', font: 'mono', lamp: 'bar', lc: '#4fd1ff' },
    'stu:Sculpt':        { sh: 'wide', fin: 'anod', c: '#c46a2b', c2: '#6a3010', ink: '#fff0e0', kn: 'dome', lay: 'grid', deco: 'curve', font: 'wide', lamp: 'bar', lc: '#ffffff' },
    'stu:Crush Drive':   { sh: 'big', fin: 'hammer', c: '#5a5f1f', c2: '#2c2f0a', ink: '#f2ff8a', kn: 'skirt', lay: 'grid', deco: 'pixels', font: 'stencil', lamp: 'bar', lc: '#f2ff3f' },
    'stu:Tape Sat':      { sh: 'wide', fin: 'wood', c: '#7a5232', c2: '#3c2614', ink: '#ffe6c4', kn: 'cream', lay: 'grid', deco: 'reels', font: 'slab', lamp: 'bar', lc: '#ffb020' },
  };
  /* stile di famiglia per i modelli senza scheda: varianti deterministiche dal nome */
  const FAM = {
    drv: { c: ['#8a2a1c', '#b4561f', '#6e1f3a', '#2a4f7a', '#3d5c2a', '#7a6a1f'], fin: ['paint', 'hammer', 'sparkle', 'matte'], kn: ['chicken', 'skirt', 'cream', 'dome'], deco: ['chevron', 'bolt', 'stripe', 'rays'], font: ['slab', 'cond', 'stencil', 'serif'] },
    mod: { c: ['#2b6fa8', '#2a8f87', '#5b4cc4', '#a83f8f', '#3f7d4f', '#c06a2b'], fin: ['paint', 'anod', 'sparkle', 'brushed'], kn: ['dome', 'jewel', 'flat', 'alu'], deco: ['waves', 'rings', 'bubbles', 'circles'], font: ['wide', 'script', 'cond', 'grotesk'] },
    dly: { c: ['#2f8f6f', '#3c5f8f', '#8f6a2f', '#4f4f8f', '#7a3f3f', '#2f6f7a'], fin: ['hammer', 'paint', 'brushed', 'matte'], kn: ['chicken', 'cream', 'alu', 'skirt'], deco: ['echoes', 'steps', 'grid', 'frame'], font: ['slab', 'wide', 'mono', 'cond'] },
    rev: { c: ['#3b4f8f', '#5f3b8f', '#2f6f8f', '#8f8f9f', '#4f6f5f', '#6f4f3f'], fin: ['matte', 'brushed', 'paint', 'chrome'], kn: ['dome', 'alu', 'jewel', 'flat'], deco: ['cloud', 'rings', 'frame', 'rays'], font: ['serif', 'grotesk', 'wide', 'script'] },
    filt: { c: ['#c43c6f', '#c48a3c', '#3cc4a0', '#6f3cc4', '#3c8ac4', '#8ac43c'], fin: ['anod', 'paint', 'sparkle', 'matte'], kn: ['flat', 'jewel', 'bar', 'dome'], deco: ['waves', 'octaves', 'stripe', 'circuit'], font: ['cond', 'mono', 'wide', 'grotesk'] },
    comp: { c: ['#2a3f55', '#55402a', '#2a5540', '#4a2a55'], fin: ['matte', 'brushed'], kn: ['skirt', 'alu'], deco: ['meter', 'frame'], font: ['grotesk', 'cond'] },
    eq: { c: ['#3a3f47', '#47423a', '#2f4747'], fin: ['brushed', 'matte'], kn: ['bar', 'alu'], deco: ['grid', 'frame'], font: ['mono', 'grotesk'] },
    gate: { c: ['#3a3a3a', '#2f3b33'], fin: ['matte'], kn: ['flat'], deco: ['frame'], font: ['grotesk'] },
    vol: { c: ['#3a3a3a', '#423a2f'], fin: ['hammer'], kn: ['none'], deco: ['grip'], font: ['cond'] },
    acou: { c: ['#a8763f', '#7f5a33', '#c49a5c'], fin: ['wood'], kn: ['cream', 'chicken'], deco: ['rosette', 'frame'], font: ['script', 'serif'] },
    inz: { c: ['#4a4f57'], fin: ['brushed'], kn: ['alu'], deco: ['frame'], font: ['grotesk'] },
    stu: { c: ['#20242c', '#1c2430', '#2a2030'], fin: ['matte', 'brushed'], kn: ['bar', 'alu', 'dome'], deco: ['grid', 'meter', 'facets'], font: ['wide', 'grotesk'] },
    ir: { c: ['#33373e'], fin: ['matte'], kn: ['alu'], deco: ['grille'], font: ['grotesk'] },
  };
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const pick = (a, h, k) => a[(h >>> (k * 3)) % a.length];
  function shade(hex, f) {          /* f > 0 schiarisce, < 0 scurisce */
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = f < 0 ? 0 : 255, p = Math.abs(f);
    const m = v => Math.round(v + (t - v) * p);
    return '#' + ((1 << 24) + (m(r) << 16) + (m(g) << 8) + m(b)).toString(16).slice(1);
  }
  const lum = hex => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
  function skinOf(fam, model) {
    const f = String(fam || '').replace(/2$/, '');
    const k = f + ':' + model;
    if (S[k]) return Object.assign({}, S[k]);
    const F = FAM[f] || FAM.drv, h = hash(k);
    const c = pick(F.c, h, 0), sh = ['std', 'std', 'tall', 'wedge', 'chamfer', 'arch', 'mini', 'slab'][(h >>> 5) % 8];
    return { sh, fin: pick(F.fin, h, 1), c, c2: shade(c, -0.45), ink: lum(c) > 0.55 ? '#16181c' : '#f4f1ea', kn: pick(F.kn, h, 2), lay: ['row', 'tri', 'row', 'grid'][(h >>> 9) % 4], deco: pick(F.deco, h, 3), font: pick(F.font, h, 4), lamp: ['led', 'jewel', 'led'][(h >>> 13) % 3], lc: ['#ff3b2f', '#4fd1ff', '#7dff6b', '#ffb020'][(h >>> 15) % 4] };
  }

  /* ---------------- forme (viewBox 0 0 W H) ---------------- */
  const DIM = { std: [120, 176], tall: [108, 190], wide: [160, 176], big: [158, 196], mini: [96, 160], wedge: [124, 176], arch: [120, 180], chamfer: [120, 176], slab: [128, 170], treadle: [118, 196] };
  function bodyPath(sh, W, H) {
    const r = 10;
    switch (sh) {
      case 'wedge': return `M14 6 H${W - 14} Q${W - 6} 6 ${W - 5} 14 L${W - 2} ${H - 10} Q${W - 2} ${H - 2} ${W - 10} ${H - 2} H10 Q2 ${H - 2} 2 ${H - 10} L5 14 Q6 6 14 6 Z`;
      case 'arch': return `M2 ${H - 10} V58 Q2 4 ${W / 2} 4 Q${W - 2} 4 ${W - 2} 58 V${H - 10} Q${W - 2} ${H - 2} ${W - 10} ${H - 2} H10 Q2 ${H - 2} 2 ${H - 10} Z`;
      case 'chamfer': return `M18 2 H${W - 18} L${W - 2} 18 V${H - 18} L${W - 18} ${H - 2} H18 L2 ${H - 18} V18 Z`;
      case 'slab': return `M6 2 H${W - 6} Q${W - 2} 2 ${W - 2} 6 V${H - 6} Q${W - 2} ${H - 2} ${W - 6} ${H - 2} H6 Q2 ${H - 2} 2 ${H - 6} V6 Q2 2 6 2 Z`;
      case 'treadle': return `M10 2 H${W - 10} Q${W - 2} 2 ${W - 2} 10 V${H - 10} Q${W - 2} ${H - 2} ${W - 10} ${H - 2} H10 Q2 ${H - 2} 2 ${H - 10} V10 Q2 2 10 2 Z`;
      default: return `M${r + 2} 2 H${W - r - 2} Q${W - 2} 2 ${W - 2} ${r + 2} V${H - r - 2} Q${W - 2} ${H - 2} ${W - r - 2} ${H - 2} H${r + 2} Q2 ${H - 2} 2 ${H - r - 2} V${r + 2} Q2 2 ${r + 2} 2 Z`;
    }
  }

  /* ---------------- finiture ---------------- */
  function finishDefs(id, k, W, H) {
    const c = k.c, c2 = k.c2 || shade(c, -0.4);
    let d = `<linearGradient id="${id}g" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${shade(c, 0.12)}"/><stop offset="0.55" stop-color="${c}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
    d += `<linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".18" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>`;
    let over = '';
    switch (k.fin) {
      case 'hammer':
        d += `<pattern id="${id}p" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="2.2" fill="#fff" opacity=".07"/><circle cx="7" cy="6.5" r="2" fill="#000" opacity=".12"/><circle cx="6.5" cy="1.5" r="1.2" fill="#fff" opacity=".05"/></pattern>`;
        over = `url(#${id}p)`; break;
      case 'sparkle':
        d += `<pattern id="${id}p" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r=".7" fill="#fff" opacity=".7"/><circle cx="8" cy="8" r=".5" fill="#fff" opacity=".5"/><circle cx="6" cy="2" r=".4" fill="#fff" opacity=".35"/><circle cx="3" cy="9" r=".45" fill="#fff" opacity=".45"/></pattern>`;
        over = `url(#${id}p)`; break;
      case 'brushed':
        d += `<pattern id="${id}p" width="${W}" height="3" patternUnits="userSpaceOnUse"><rect width="${W}" height="1" fill="#fff" opacity=".09"/><rect y="2" width="${W}" height=".6" fill="#000" opacity=".08"/></pattern>`;
        over = `url(#${id}p)`; break;
      case 'wood':
        d += `<pattern id="${id}p" width="40" height="${H}" patternUnits="userSpaceOnUse"><path d="M3 0 Q9 ${H * 0.3} 4 ${H * 0.6} T6 ${H}" stroke="#000" stroke-opacity=".18" fill="none" stroke-width="1.4"/><path d="M17 0 Q23 ${H * 0.4} 16 ${H * 0.7} T19 ${H}" stroke="#000" stroke-opacity=".13" fill="none"/><path d="M29 0 Q34 ${H * 0.25} 30 ${H * 0.55} T33 ${H}" stroke="#fff" stroke-opacity=".08" fill="none" stroke-width="2"/></pattern>`;
        over = `url(#${id}p)`; break;
      case 'crackle':
        d += `<pattern id="${id}p" width="26" height="22" patternUnits="userSpaceOnUse"><path d="M0 7 L6 9 L11 4 L17 8 L26 6 M6 9 L8 16 L3 22 M17 8 L19 15 L26 17 M8 16 L15 18 L19 15" stroke="#000" stroke-opacity=".35" fill="none" stroke-width=".7"/></pattern>`;
        over = `url(#${id}p)`; break;
      case 'chrome':
        d = `<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdfdfd"/><stop offset=".3" stop-color="${c}"/><stop offset=".48" stop-color="${c2}"/><stop offset=".52" stop-color="#f4f7fb"/><stop offset=".8" stop-color="${c}"/><stop offset="1" stop-color="${c2}"/></linearGradient>` + d.slice(d.indexOf('<linearGradient id="' + id + 'h"'));
        break;
      case 'split':
        d = `<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c, 0.08)}"/><stop offset=".5" stop-color="${c}"/><stop offset=".5" stop-color="${c2}"/><stop offset="1" stop-color="${shade(c2, -0.25)}"/></linearGradient>` + d.slice(d.indexOf('<linearGradient id="' + id + 'h"'));
        break;
      case 'anod':
        d = `<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c2}"/><stop offset=".5" stop-color="${shade(c, 0.1)}"/><stop offset="1" stop-color="${c2}"/></linearGradient>` + d.slice(d.indexOf('<linearGradient id="' + id + 'h"'));
        break;
      case 'matte':
        d = `<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c, 0.05)}"/><stop offset="1" stop-color="${shade(c, -0.12)}"/></linearGradient>` + d.slice(d.indexOf('<linearGradient id="' + id + 'h"'));
        break;
    }
    return { defs: d, over };
  }

  /* ---------------- grafiche (sotto le manopole, nell'area centrale) ---------------- */
  function deco(k, W, H, y0, y1, UID) {
    const ink = k.ink, a = (o) => `stroke="${ink}" stroke-opacity="${o}" fill="none"`, cx = W / 2, cy = (y0 + y1) / 2, h = y1 - y0;
    switch (k.deco) {
      case 'chevron': { let p = ''; for (let i = 0; i < 3; i++) p += `<path d="M${cx - 30} ${y0 + 8 + i * 9} L${cx} ${y0 + 18 + i * 9} L${cx + 30} ${y0 + 8 + i * 9}" ${a(0.35 - i * 0.08)} stroke-width="3"/>`; return p; }
      case 'laurel': { let p = ''; for (let i = 0; i < 6; i++) { const t = i / 5; p += `<ellipse cx="${cx - 26 + t * 6}" cy="${y1 - 6 - t * (h - 12)}" rx="5" ry="2.2" transform="rotate(${-50 + t * 30} ${cx - 26 + t * 6} ${y1 - 6 - t * (h - 12)})" fill="${ink}" opacity=".3"/><ellipse cx="${cx + 26 - t * 6}" cy="${y1 - 6 - t * (h - 12)}" rx="5" ry="2.2" transform="rotate(${50 - t * 30} ${cx + 26 - t * 6} ${y1 - 6 - t * (h - 12)})" fill="${ink}" opacity=".3"/>`; } return p; }
      case 'hazard': { let p = `<clipPath id="hz${UID}"><rect x="8" y="${y1 - 10}" width="${W - 16}" height="8" rx="2"/></clipPath><g clip-path="url(#hz${UID})">`; for (let x = -10; x < W; x += 10) p += `<path d="M${x} ${y1} L${x + 6} ${y1 - 10} L${x + 11} ${y1 - 10} L${x + 5} ${y1} Z" fill="${ink}" opacity=".6"/>`; return p + '</g>'; }
      case 'rays': { let p = ''; for (let i = 0; i < 9; i++) { const an = Math.PI * (0.1 + 0.8 * i / 8); p += `<path d="M${cx} ${y1} L${cx - Math.cos(an) * 60} ${y1 - Math.sin(an) * 40}" ${a(0.18)} stroke-width="5"/>`; } return p; }
      case 'stars': { let p = ''; const pts = [[0.2, 0.3], [0.75, 0.2], [0.55, 0.65], [0.3, 0.8], [0.85, 0.7]]; pts.forEach(([u, v], i) => { const x = 10 + u * (W - 20), y = y0 + v * h, r = 2 + (i % 3); p += `<path d="M${x} ${y - r * 2} L${x + r * 0.6} ${y - r * 0.6} L${x + r * 2} ${y} L${x + r * 0.6} ${y + r * 0.6} L${x} ${y + r * 2} L${x - r * 0.6} ${y + r * 0.6} L${x - r * 2} ${y} L${x - r * 0.6} ${y - r * 0.6} Z" fill="${ink}" opacity=".55"/>`; }); return p; }
      case 'bolt': return `<path d="M${cx + 6} ${y0 + 4} L${cx - 10} ${cy + 2} L${cx} ${cy + 2} L${cx - 6} ${y1 - 4} L${cx + 12} ${cy - 4} L${cx + 2} ${cy - 4} Z" fill="${ink}" opacity=".4"/>`;
      case 'frame': return `<rect x="9" y="${y0}" width="${W - 18}" height="${h}" rx="5" ${a(0.35)} stroke-width="1.2"/><rect x="12" y="${y0 + 3}" width="${W - 24}" height="${h - 6}" rx="3" ${a(0.15)}/>`;
      case 'grid': { let p = ''; for (let x = 12; x < W - 10; x += 8) p += `<path d="M${x} ${y0} V${y1}" ${a(0.12)}/>`; for (let y = y0; y <= y1; y += 8) p += `<path d="M10 ${y} H${W - 10}" ${a(0.12)}/>`; return p; }
      case 'circles': return `<circle cx="${cx}" cy="${cy}" r="${h * 0.45}" ${a(0.25)} stroke-width="1.5"/><circle cx="${cx}" cy="${cy}" r="${h * 0.3}" ${a(0.2)}/><circle cx="${cx}" cy="${cy}" r="${h * 0.15}" ${a(0.15)}/>`;
      case 'waves': { let p = ''; for (let j = 0; j < 3; j++) { let d = `M10 ${y0 + 8 + j * 10}`; for (let x = 10; x < W - 10; x += 12) d += ` q6 ${j % 2 ? 6 : -6} 12 0`; p += `<path d="${d}" ${a(0.3 - j * 0.07)} stroke-width="2"/>`; } return p; }
      case 'stripe': return `<rect x="0" y="${cy - 7}" width="${W}" height="14" fill="${ink}" opacity=".85"/><rect x="0" y="${cy - 10}" width="${W}" height="2" fill="${ink}" opacity=".5"/>`;
      case 'pinstripe': return `<path d="M8 ${y0 + 4} H${W - 8} M8 ${y1 - 4} H${W - 8}" ${a(0.5)} stroke-width="1"/><path d="M8 ${y0 + 7} H${W - 8} M8 ${y1 - 7} H${W - 8}" ${a(0.25)} stroke-width=".6"/>`;
      case 'spikes': { let p = ''; for (let x = 8; x < W - 8; x += 9) p += `<path d="M${x} ${y1} L${x + 4.5} ${y1 - 12 - (x * 7 % 9)} L${x + 9} ${y1} Z" fill="${ink}" opacity=".5"/>`; return p; }
      case 'circuit': return `<path d="M10 ${y0 + 6} H40 V${cy} H70 V${y0 + 10} H${W - 12} M24 ${y1 - 4} V${cy + 6} H58 V${y1 - 8} H${W - 20}" ${a(0.4)} stroke-width="1.4"/><circle cx="40" cy="${cy}" r="2.5" fill="${ink}" opacity=".5"/><circle cx="70" cy="${y0 + 10}" r="2.5" fill="${ink}" opacity=".5"/><circle cx="58" cy="${cy + 6}" r="2.5" fill="${ink}" opacity=".5"/>`;
      case 'bubbles': { let p = ''; [[0.2, 0.7, 7], [0.4, 0.35, 5], [0.62, 0.6, 9], [0.8, 0.25, 4], [0.3, 0.15, 3]].forEach(([u, v, r]) => { p += `<circle cx="${10 + u * (W - 20)}" cy="${y0 + v * h}" r="${r}" ${a(0.4)} stroke-width="1.3"/>`; }); return p; }
      case 'rings': { let p = ''; for (let i = 1; i <= 4; i++) p += `<ellipse cx="${cx}" cy="${cy}" rx="${i * 12}" ry="${i * 5}" ${a(0.32 - i * 0.05)} stroke-width="1.4"/>`; return p; }
      case 'steps': { let d = `M10 ${y1 - 4}`; [6, 14, 4, 18, 9, 16, 3, 12, 20, 7].forEach((v, i) => { d += ` V${y1 - 4 - v} h${(W - 20) / 10}`; }); return `<path d="${d}" ${a(0.45)} stroke-width="1.6"/>`; }
      case 'lissajous': { let d = ''; for (let i = 0; i <= 80; i++) { const t = i / 80 * Math.PI * 2; d += (i ? 'L' : 'M') + (cx + Math.sin(3 * t) * 34).toFixed(1) + ' ' + (cy + Math.sin(2 * t + 0.6) * h * 0.4).toFixed(1); } return `<path d="${d}" ${a(0.45)} stroke-width="1.3"/>`; }
      case 'echoes': { let p = ''; for (let i = 0; i < 5; i++) p += `<path d="M${16 + i * 16} ${cy - 10 + i * 0} q4 -8 8 0 t8 0" ${a(0.55 - i * 0.1)} stroke-width="${2.4 - i * 0.35}"/>`; return p; }
      case 'facets': return `<path d="M${cx} ${y0} L${cx + 26} ${cy} L${cx} ${y1} L${cx - 26} ${cy} Z M${cx} ${y0} V${y1} M${cx - 26} ${cy} H${cx + 26} M${cx - 13} ${(y0 + cy) / 2} L${cx + 13} ${(cy + y1) / 2}" ${a(0.4)} stroke-width="1.2"/>`;
      case 'coil': { let d = `M14 ${cy}`; for (let x = 14; x < W - 14; x += 6) d += ` c2 -9 6 -9 6 0 c0 7 -3 7 -3 0`; return `<path d="${d}" ${a(0.45)} stroke-width="1.3"/>`; }
      case 'cloud': return `<path d="M${cx - 34} ${cy + 8} q-8 0 -8 -8 q0 -10 12 -9 q2 -12 16 -10 q6 -10 18 -4 q12 -4 16 8 q10 1 8 11 q-1 12 -12 12 Z" fill="${ink}" opacity=".16"/><path d="M${cx - 20} ${cy + 14} q-6 0 -6 -6 q0 -7 9 -6 q2 -8 12 -6 q8 -4 12 4 q8 1 6 9 Z" fill="${ink}" opacity=".12"/>`;
      case 'reels': return `<circle cx="${cx - 28}" cy="${cy}" r="14" ${a(0.45)} stroke-width="2"/><circle cx="${cx + 28}" cy="${cy}" r="14" ${a(0.45)} stroke-width="2"/><circle cx="${cx - 28}" cy="${cy}" r="4" fill="${ink}" opacity=".45"/><circle cx="${cx + 28}" cy="${cy}" r="4" fill="${ink}" opacity=".45"/><path d="M${cx - 28} ${cy + 14} H${cx + 28}" ${a(0.4)} stroke-width="1.5"/>`;
      case 'grip': { let p = ''; for (let y = y0; y < y1; y += 6) p += `<path d="M14 ${y} H${W - 14}" stroke="#000" stroke-opacity=".45" stroke-width="2.5"/><path d="M14 ${y + 1.5} H${W - 14}" stroke="#fff" stroke-opacity=".06"/>`; return p; }
      case 'flake': { let p = ''; for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3, x2 = cx + Math.cos(an) * 20, y2 = cy + Math.sin(an) * 20; p += `<path d="M${cx} ${cy} L${x2} ${y2} M${cx + Math.cos(an) * 12} ${cy + Math.sin(an) * 12} l${Math.cos(an + 0.8) * 6} ${Math.sin(an + 0.8) * 6} M${cx + Math.cos(an) * 12} ${cy + Math.sin(an) * 12} l${Math.cos(an - 0.8) * 6} ${Math.sin(an - 0.8) * 6}" ${a(0.5)} stroke-width="1.6"/>`; } return p; }
      case 'octaves': { let p = ''; [0.5, 1, 2].forEach((f, i) => { let d = `M12 ${cy - 10 + i * 10}`; const n = Math.round(4 * f); for (let j = 0; j < n; j++) d += ` q${(W - 24) / n / 2} ${i % 2 ? 7 : -7} ${(W - 24) / n} 0`; p += `<path d="${d}" ${a(0.45 - i * 0.1)} stroke-width="1.5"/>`; }); return p; }
      case 'meter': return `<path d="M${cx - 28} ${y1 - 2} A32 32 0 0 1 ${cx + 28} ${y1 - 2}" ${a(0.45)} stroke-width="1.4"/><path d="M${cx} ${y1 - 2} L${cx + 14} ${y0 + 8}" stroke="${ink}" stroke-opacity=".7" stroke-width="1.5"/>`;
      case 'rosette': return `<circle cx="${cx}" cy="${cy}" r="18" ${a(0.4)} stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="12" fill="#000" opacity=".35"/>`;
      case 'grille': { let p = ''; for (let x = 14; x < W - 12; x += 5) p += `<path d="M${x} ${y0} V${y1}" ${a(0.25)}/>`; return p; }
      case 'flower': { let p = ''; for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4; p += `<ellipse cx="${cx + Math.cos(an) * 12}" cy="${cy + Math.sin(an) * 12}" rx="9" ry="4.5" transform="rotate(${an * 57.3} ${cx + Math.cos(an) * 12} ${cy + Math.sin(an) * 12})" fill="${ink}" opacity=".22"/>`; } return p + `<circle cx="${cx}" cy="${cy}" r="5" fill="${ink}" opacity=".5"/>`; }
      case 'pipes': { let p = ''; const n = 7; for (let i = 0; i < n; i++) { const hh = h * (0.45 + 0.5 * Math.sin((i + 1) / (n + 1) * Math.PI)), x = cx - 30 + i * 10; p += `<rect x="${x - 3}" y="${y1 - hh}" width="6" height="${hh}" rx="3" ${a(0.45)} stroke-width="1.2"/>`; } return p; }
      case 'swell': return `<path d="M10 ${y1 - 2} C${cx - 10} ${y1 - 2} ${cx} ${y0 + 4} ${W - 10} ${y0 + 4}" ${a(0.5)} stroke-width="2"/><path d="M10 ${y1 - 2} H${W - 10}" ${a(0.25)}/>`;
      case 'mouth': return `<path d="M${cx - 28} ${cy} Q${cx} ${cy - 16} ${cx + 28} ${cy} Q${cx} ${cy + 18} ${cx - 28} ${cy} Z" ${a(0.45)} stroke-width="1.8"/><path d="M${cx - 18} ${cy} Q${cx} ${cy + 6} ${cx + 18} ${cy}" ${a(0.35)} stroke-width="1.2"/>`;
      case 'pixels': { let p = ''; for (let i = 0; i < 18; i++) { const x = 12 + ((i * 37) % (W - 30)), y = y0 + ((i * 53) % Math.max(8, h - 8)); p += `<rect x="${x}" y="${y}" width="6" height="6" fill="${ink}" opacity="${0.15 + (i % 4) * 0.1}"/>`; } return p; }
      case 'keys': { let p = `<rect x="12" y="${cy - 10}" width="${W - 24}" height="22" rx="2" fill="${ink}" opacity=".16"/>`; for (let x = 12; x < W - 12; x += 9) p += `<path d="M${x} ${cy - 10} V${cy + 12}" ${a(0.4)}/>`; for (let x = 18; x < W - 14; x += 9) if ((x / 9 | 0) % 7 !== 2 && (x / 9 | 0) % 7 !== 6) p += `<rect x="${x}" y="${cy - 10}" width="5" height="13" fill="${ink}" opacity=".55"/>`; return p; }
      case 'curve': return `<path d="M10 ${cy + 6} C${cx - 30} ${cy + 6} ${cx - 25} ${y0 + 4} ${cx - 10} ${y0 + 4} S${cx + 5} ${y1 - 2} ${cx + 18} ${y1 - 2} S${W - 20} ${cy} ${W - 10} ${cy - 4}" ${a(0.5)} stroke-width="1.8"/><path d="M10 ${cy} H${W - 10}" ${a(0.18)} stroke-dasharray="2 3"/>`;
      case 'faders': { let p = ''; const n = 10, sp = (W - 24) / n, t0 = Math.max(12, y0 - 30), t1 = y1 - 4; for (let i = 0; i < n; i++) { const x = 12 + sp * (i + 0.5), v = 0.5 + 0.35 * Math.sin(i * 1.3 + 0.5); p += `<path d="M${x} ${t0} V${t1}" stroke="#000" stroke-opacity=".5" stroke-width="2"/><rect x="${x - 4}" y="${t0 + (1 - v) * (t1 - t0) - 3}" width="8" height="6" rx="1" fill="${ink}" opacity=".85"/>`; } return p; }
      case 'width': return `<path d="M${cx} ${cy} L10 ${y0 + 2} M${cx} ${cy} L10 ${y1 - 2} M${cx} ${cy} L${W - 10} ${y0 + 2} M${cx} ${cy} L${W - 10} ${y1 - 2}" ${a(0.4)} stroke-width="1.4"/><circle cx="${cx}" cy="${cy}" r="5" fill="${ink}" opacity=".5"/>`;
      default: return '';
    }
  }

  /* ---------------- manopole ---------------- */
  function knob(k, x, y, r, v, i) {
    const an = (-135 + 270 * (v == null ? 0.5 : v)) * Math.PI / 180, sx = Math.sin(an), sy = -Math.cos(an);
    const ptr = (len, w, col) => `<path d="M${x} ${y} L${(x + sx * len).toFixed(1)} ${(y + sy * len).toFixed(1)}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
    const sh = `<circle cx="${x + 1}" cy="${y + 2.2}" r="${r}" fill="#000" opacity=".35"/>`;
    switch (k.kn) {
      case 'chicken': {
        const px = x + sx * r * 1.25, py = y + sy * r * 1.25, bx = -sy * r * 0.42, by = sx * r * 0.42;
        return sh + `<circle cx="${x}" cy="${y}" r="${r * 0.82}" fill="#151515"/><path d="M${(x - sx * r * 0.7 + bx).toFixed(1)} ${(y - sy * r * 0.7 + by).toFixed(1)} L${px.toFixed(1)} ${py.toFixed(1)} L${(x - sx * r * 0.7 - bx).toFixed(1)} ${(y - sy * r * 0.7 - by).toFixed(1)} Z" fill="#1d1d1d" stroke="#000" stroke-width=".6"/>` + ptr(r * 1.1, 1.4, '#e8e8e8');
      }
      case 'skirt': return sh + `<circle cx="${x}" cy="${y}" r="${r}" fill="#9aa0a8"/><circle cx="${x}" cy="${y}" r="${r * 0.98}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-dasharray="1.5 1.5"/><circle cx="${x}" cy="${y}" r="${r * 0.68}" fill="#141414"/><circle cx="${x - r * 0.2}" cy="${y - r * 0.25}" r="${r * 0.3}" fill="#fff" opacity=".08"/>` + ptr(r * 0.95, 1.5, '#fff');
      case 'cream': return sh + `<circle cx="${x}" cy="${y}" r="${r}" fill="#efe4c8"/><circle cx="${x}" cy="${y}" r="${r * 0.72}" fill="#f7efda" stroke="#b9a983" stroke-width=".6"/>` + ptr(r * 0.85, 1.6, '#3a2d16');
      case 'alu': return sh + `<circle cx="${x}" cy="${y}" r="${r}" fill="#c9ced6" stroke="#7d848e" stroke-width="1.2" stroke-dasharray="1 1"/><circle cx="${x}" cy="${y}" r="${r * 0.7}" fill="#e3e7ec"/><circle cx="${x}" cy="${y}" r="${r * 0.7}" fill="none" stroke="#9aa2ad" stroke-width=".5"/>` + ptr(r * 0.85, 1.5, '#2a2f36');
      case 'jewel': return sh + `<circle cx="${x}" cy="${y}" r="${r}" fill="${k.lc || '#f0f'}" opacity=".9"/><circle cx="${x}" cy="${y}" r="${r * 0.75}" fill="#000" opacity=".25"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.35}" r="${r * 0.28}" fill="#fff" opacity=".55"/>` + ptr(r * 0.9, 1.4, '#fff');
      case 'flat': return sh + `<circle cx="${x}" cy="${y}" r="${r}" fill="${shade(k.c2 || k.c, -0.5)}"/><circle cx="${x}" cy="${y}" r="${r * 0.82}" fill="${shade(k.c, -0.2)}" stroke="#000" stroke-opacity=".35"/><circle cx="${(x + sx * r * 0.55).toFixed(1)}" cy="${(y + sy * r * 0.55).toFixed(1)}" r="${r * 0.17}" fill="${k.ink}"/>`;
      case 'bar': return sh + `<circle cx="${x}" cy="${y}" r="${r}" fill="#22252b" stroke="#3a3f47"/><path d="M${(x - sx * r * 0.75).toFixed(1)} ${(y - sy * r * 0.75).toFixed(1)} L${(x + sx * r * 0.75).toFixed(1)} ${(y + sy * r * 0.75).toFixed(1)}" stroke="${k.lc || '#4fd1ff'}" stroke-width="2.4" stroke-linecap="round"/>`;
      case 'none': return '';
      default: return sh + `<circle cx="${x}" cy="${y}" r="${r}" fill="#101010"/><circle cx="${x}" cy="${y}" r="${r * 0.86}" fill="#1e1e1e"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.35}" r="${r * 0.35}" fill="#fff" opacity=".1"/>` + ptr(r * 0.8, 1.5, '#f2f2f2');
    }
  }
  function layout(lay, n, W, y0) {
    const P = [];
    if (n <= 0) return P;
    if (lay === 'tri' && n === 3) return [[W / 2, y0], [W * 0.27, y0 + 30], [W * 0.73, y0 + 30]];
    if (lay === 'grid' && n >= 4) { const cols = n > 4 ? 3 : 2, rows = Math.ceil(n / cols); for (let i = 0; i < n; i++) P.push([W * (0.5 + ((i % cols) - (cols - 1) / 2) * (cols === 3 ? 0.3 : 0.4)), y0 + Math.floor(i / cols) * 30]); return P; }
    if (lay === 'arc' && n >= 3) { for (let i = 0; i < n; i++) { const t = n === 1 ? 0.5 : i / (n - 1); P.push([W * (0.18 + 0.64 * t), y0 + 12 - Math.sin(t * Math.PI) * 12]); } return P; }
    const per = n > 4 ? Math.ceil(n / 2) : n;
    for (let i = 0; i < n; i++) { const row = Math.floor(i / per), j = i % per, m = Math.min(per, n - row * per); P.push([W * ((j + 0.5) / m) * 0.86 + W * 0.07, y0 + row * 30]); }
    return P;
  }
  const FONT = {
    grotesk: "font-family=\"'Space Grotesk','Segoe UI',Arial,sans-serif\" font-weight=\"700\" letter-spacing=\"1\"",
    script: "font-family=\"'Brush Script MT','Segoe Script',Georgia,serif\" font-style=\"italic\" font-weight=\"700\"",
    stencil: "font-family=\"'Stencil','Impact','Arial Black',sans-serif\" font-weight=\"900\" letter-spacing=\"2\"",
    slab: "font-family=\"'Rockwell','Roboto Slab','Courier New',serif\" font-weight=\"800\" letter-spacing=\"1\"",
    cond: "font-family=\"'Bahnschrift Condensed','Arial Narrow','Roboto Condensed',sans-serif\" font-weight=\"700\" letter-spacing=\"1.5\"",
    serif: "font-family=\"Georgia,'Times New Roman',serif\" font-weight=\"700\" font-style=\"italic\"",
    mono: "font-family=\"'Consolas','Roboto Mono',monospace\" font-weight=\"700\" letter-spacing=\"1\"",
    wide: "font-family=\"'Bahnschrift','Segoe UI',Arial,sans-serif\" font-weight=\"600\" letter-spacing=\"3\"",
  };

  function svg(fam, model, opt) {
    opt = opt || {};
    const k = skinOf(fam, model), id = 'pk' + hash(String(fam).replace(/2$/, '') + ':' + model).toString(36);   /* stabile: stesso disegno = stesso codice */
    const [W, H] = DIM[k.sh] || DIM.std;
    const kv = (opt.knobs || []).slice(0, 6), mini = !!opt.mini;
    const { defs, over } = finishDefs(id, k, W, H);
    const body = bodyPath(k.sh, W, H);
    const sc = opt.scale || 0, sz = sc ? ` width="${(W * sc).toFixed(1)}" height="${(H * sc).toFixed(1)}"` : '';
    let o = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"${sz} class="pskin${opt.on === false ? ' off' : ''}" preserveAspectRatio="xMidYMid meet"><defs>${defs}<clipPath id="${id}c"><path d="${body}"/></clipPath></defs>`;
    o += `<path d="${body}" transform="translate(0 2)" fill="#000" opacity=".45"/>`;
    o += `<path d="${body}" fill="url(#${id}g)"/>`;
    o += `<g clip-path="url(#${id}c)">`;
    if (over) o += `<rect width="${W}" height="${H}" fill="${over}"/>`;
    const treadle = k.sh === 'treadle';
    const nk = treadle ? 0 : Math.max(kv.length, mini ? 0 : 2);
    const knobY = 26, rows = nk > 4 ? 2 : (k.lay === 'tri' && nk === 3) || (k.lay === 'grid' && nk >= 4) ? 2 : 1;
    const decoY0 = treadle ? 18 : knobY + rows * 30 + 4, decoY1 = treadle ? H - 40 : H - 72;
    o += deco(k, W, H, decoY0, decoY1, id);
    o += `<rect width="${W}" height="${H}" fill="url(#${id}h)"/>`;
    o += '</g>';
    o += `<path d="${body}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="1.2"/>`;
    o += `<path d="${body}" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width=".8" transform="translate(0 .8)"/>`;
    /* manopole */
    if (nk) {
      const pos = layout(k.lay || 'row', nk, W, knobY + (k.sh === 'arch' ? 12 : 0));
      /* raggio: quanto ci sta nella riga piu' affollata (niente manopole sovrapposte) */
      const lay2 = k.lay || 'row', per = lay2 === 'grid' && nk >= 4 ? (nk > 4 ? 3 : 2) : lay2 === 'tri' && nk === 3 ? 2 : (nk > 4 ? Math.ceil(nk / 2) : nk);
      const r = Math.min(nk > 4 ? 9 : (W >= 150 ? 13 : 11.5), (W * 0.86) / per * 0.36);
      /* data-ki: manopola vera (indice del parametro), girabile nello Studio */
      pos.forEach(([x, y], i) => { o += i < kv.length ? `<g class="pkn" data-ki="${i}">${knob(k, x, y, r, kv[i], i)}<circle cx="${x}" cy="${y}" r="${(r + 3).toFixed(1)}" fill="#000" fill-opacity="0"/></g>` : knob(k, x, y, r, kv[i], i); });
    }
    /* nome */
    const label = opt.label != null ? opt.label : model;
    const L = String(label).toUpperCase(), ly = H - 58, avail = W - 16;
    const fs = Math.min(17, Math.max(10, avail / Math.max(4, L.length) * 1.5));
    const ls = { wide: 3, stencil: 2, cond: 1.5, grotesk: 1, slab: 1, mono: 1 }[k.font] || 0;
    const est = L.length * (fs * 0.62 + ls);                     /* larghezza stimata: se non entra, si stringe */
    const fit = est > avail ? ` textLength="${avail}" lengthAdjust="spacingAndGlyphs"` : '';
    if (!mini) o += `<text x="${W / 2}" y="${ly}" text-anchor="middle" font-size="${fs.toFixed(1)}" fill="${k.ink}" ${FONT[k.font] || FONT.grotesk}${fit}>${esc(L)}</text>`;
    /* spia */
    const on = opt.on !== false;
    const lx = W / 2, lyy = H - 44;
    if (k.lamp === 'jewel') o += `<circle cx="${lx}" cy="${lyy}" r="5" fill="#2a0a06"/><circle cx="${lx}" cy="${lyy}" r="4" fill="${on ? k.lc : '#3a1c18'}"/>${on ? `<circle cx="${lx}" cy="${lyy}" r="8" fill="${k.lc}" opacity=".25"/>` : ''}<circle cx="${lx - 1.4}" cy="${lyy - 1.4}" r="1.3" fill="#fff" opacity=".7"/>`;
    else if (k.lamp === 'bar') o += `<rect x="${lx - 18}" y="${lyy - 2}" width="36" height="4" rx="2" fill="#0b0d10"/><rect x="${lx - 17}" y="${lyy - 1}" width="34" height="2" rx="1" fill="${on ? k.lc : '#1d2430'}"/>${on ? `<rect x="${lx - 20}" y="${lyy - 4}" width="40" height="8" rx="4" fill="${k.lc}" opacity=".18"/>` : ''}`;
    else if (k.lamp === 'led') o += `<circle cx="${lx}" cy="${lyy}" r="3" fill="${on ? k.lc : '#222'}"/>${on ? `<circle cx="${lx}" cy="${lyy}" r="7" fill="${k.lc}" opacity=".3"/>` : ''}`;
    /* pulsante */
    if (!mini && !treadle) {
      const fy = H - 22;
      o += `<circle cx="${W / 2}" cy="${fy + 1.5}" r="13" fill="#000" opacity=".4"/><circle cx="${W / 2}" cy="${fy}" r="13" fill="#9aa1a9"/><circle cx="${W / 2}" cy="${fy}" r="10.5" fill="#d7dce2"/><circle cx="${W / 2}" cy="${fy}" r="10.5" fill="none" stroke="#7a828c" stroke-dasharray="1.2 1.4"/><circle cx="${W / 2 - 3}" cy="${fy - 3}" r="3.5" fill="#fff" opacity=".6"/>`;
    }
    if (treadle) o += `<rect x="10" y="${H - 30}" width="${W - 20}" height="18" rx="4" fill="#000" opacity=".35"/>`;
    return o + '</svg>';
  }
  const api = { svg, skinOf, has: (fam, model) => !!S[String(fam || '').replace(/2$/, '') + ':' + model] };
  if (typeof window !== 'undefined') window.PedalSkin = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
