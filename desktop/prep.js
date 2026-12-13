/* Prepara il renderer: copia l'interfaccia dell'app Android (stessa versione del repository) come mobile.html,
   con il ponte USB al posto del Bluetooth, e la libreria del flasher. */
'use strict';
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'app', 'src', 'main', 'assets', 'index.html');
let h = fs.readFileSync(src, 'utf8');
h = h.replace(/<head>/i, '<head>\n<script src="bridge.js"></script>');
h = h.replace(/<\/body>/i, '<script src="expose.js"></script>\n</body>');
h = h.replace("st === 2 ? 'Bluetooth'", "st === 2 ? (window.NAMOID_USB ? 'USB' : 'Bluetooth')");
fs.writeFileSync(path.join(__dirname, 'renderer', 'mobile.html'), h);
/* pedali disegnati: lo stesso file dell'app, per App view e per la pedaliera dello Studio */
fs.copyFileSync(path.join(__dirname, '..', 'app', 'src', 'main', 'assets', 'pedalskin.js'), path.join(__dirname, 'renderer', 'pedalskin.js'));
/* v1.3.5: preset di partenza per modello (editor dell'app) */
fs.copyFileSync(path.join(__dirname, '..', 'app', 'src', 'main', 'assets', 'fxpresets.js'), path.join(__dirname, 'renderer', 'fxpresets.js'));
fs.mkdirSync(path.join(__dirname, 'renderer', 'vendor'), { recursive: true });
fs.copyFileSync(path.join(__dirname, 'node_modules', 'esptool-js', 'bundle.js'), path.join(__dirname, 'renderer', 'vendor', 'esptool.js'));
console.log('renderer ready');
