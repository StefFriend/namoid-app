# Namoid Studio (Windows)

Editor da scrivania per il pedale Namoid, collegato col **cavo USB**.

- Pedaliera da studio: catena dei blocchi come pedali, manopole grandi (trascina in verticale, Shift = fine, rotella, doppio clic = valore a mano), modelli (★ = qualità Studio), catture e IR.
- Rack in alto: preset (Ctrl+frecce), snapshot A–D, tap tempo, accordatore, livelli e carico dei due core.
- Barra laterale: preset (clic = carica, tasto destro = salva / nuovo / elimina), Library (trascina file .nam e .wav), Backup (tutti i preset, ripristino, esporta/importa un preset), Firmware (aggiornamento dal PC, solo nell'area Namoid 0xA0000).
- **App view**: dentro c'è la stessa interfaccia dell'app Android (MIDI, Setup, accordatore, snapshot, aggiunta e ordine dei blocchi, pedale d'espressione…), che va sul cavo USB invece che sul Bluetooth.

Zoom: si adatta da solo allo schermo (anche con ridimensionamento Windows al 125–150%); **Ctrl −** / **Ctrl +** (o Ctrl + rotellina) per rimpicciolire/ingrandire (memorizzato), **Ctrl 0** per tornare all'adattamento automatico.

Due percorsi: pulsante **Split into two paths / One path** sopra la pedaliera; si vedono la parte comune, la divisione, Path 1 (con Amp) e Path 2 (con Amp 2 o senza ampli), l'unione (clic = mix) e la parte comune finale. I **+** dentro ogni percorso aggiungono un blocco prima o dopo l'ampli; nell'editor di un blocco **Path** lo sposta (Both paths / Path 1 / Path 2).

Editor del blocco: la maniglia in alto lo ridimensiona (doppio clic = automatico); la pedaliera si rimpicciolisce per restare tutta visibile.

Serve il firmware **v55q** o successivo (canale `apx` sulla seriale). Il collegamento parte a 115200 e passa a 921600; chiudendo lo Studio il pedale torna da solo a 115200 dopo 15 s.

Prove senza pedale: `npm install`, poi `set NAMOID_DEMO=1 && npm start` (risposte registrate dal pedale).

Build: GitHub Actions (`.github/workflows/desktop.yml`) → release **studio** con `NamoidStudio-Setup-x.y.z.exe` e la versione portatile.
