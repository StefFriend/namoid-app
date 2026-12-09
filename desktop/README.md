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

## Novità 1.1

- **Trascina i pedali** sulla pedaliera: cambi l'ordine e li sposti tra Path 1, Path 2 e la parte comune (la barra arancione mostra dove vanno). Amp, Amp 2 e Input Z restano al loro posto.
- **Annulla / Ripristina** (Ctrl+Z / Ctrl+Y, frecce ↶ ↷): manopole, modelli, blocchi aggiunti, tolti o spostati, anche le modifiche fatte in App view. Cambiando preset la cronologia riparte.
- **Add block e Mix** direttamente nello Studio.
- **Copia / incolla** le impostazioni di un blocco (Ctrl+C / Ctrl+V o i pulsanti nell'editor), anche in un altro preset.
- **Scorciatoie**: F1 mostra l'elenco.
- **PC library**: cartella `Documenti\Namoid Library` (si può cambiare) con Captures, IRs, Presets, Setlists; sottocartelle, ricerca su nomi e note, invio al pedale, salvataggio del preset corrente o di tutti i preset.
- **Confronto**: Save mostra cosa è cambiato rispetto al preset salvato; dal menu di un preset (tasto destro) "Compare with…". Il display dice EDITED quando il suono non è più quello salvato.
- **Setlists e Live**: scalette con titolo del brano e note, vista Live a tutto schermo (← → brani, 1–4 snapshot, T tap, U accordatore).
- **Aggiornamenti**: lo Studio controlla le release `studio` (e `firmware`, se pubblicata) su GitHub; l'installer scaricato viene verificato (SHA-256) prima di avviarlo.
- **Riconnessione automatica** per 90 s se il cavo si stacca o il pedale si riavvia, tornando al preset in cui eri.
