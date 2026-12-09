/* Namoid Studio: accesso allo stato dell'app (variabili let/const globali dello script principale) e avviso a ogni
   aggiornamento. Questo file viene caricato DOPO lo script dell'app, nello stesso documento. */
window.__ns = () => ({ S, P, PK, G: typeof G !== 'undefined' ? G : [], ORD, BLK, PS: typeof PS !== 'undefined' ? PS : [], psCur: typeof psCur !== 'undefined' ? psCur : -1,
  SN, CAPS: typeof CAPS !== 'undefined' ? CAPS : [], IRS: typeof IRS !== 'undefined' ? IRS : [], capAct: typeof capAct !== 'undefined' ? capAct : -1,
  capInfo: typeof capInfo !== 'undefined' ? capInfo : {}, MD: typeof MD !== 'undefined' ? MD : null, connected, IC, ADD_ORDER, DDI_ONLY, STU_FAM });
window.__nf = { bparams, onP, isOn, modelP, hasBlk, inChain, chainParts, setv, setNow, reload, loadPreset, savePreset, newPreset, recallSnap, doTap,
  openTuner, closeTuner, importNam, importIr, loadCaps, loadIrs, selectCap, delItem, pickModel, removeBlock, cvar, dual, ddiOn, isCabSim, famOf, famKey, isStu, stuFam, stuFree, noAmp2, defOrd, getj, toast,
  laneOf: typeof laneOf !== 'undefined' ? laneOf : () => 0, ampIn: typeof ampIn !== 'undefined' ? ampIn : () => true,
  pathsOn: typeof pathsOn !== 'undefined' ? pathsOn : () => false, panTxt: typeof panTxt !== 'undefined' ? panTxt : () => '' };
(function () {
  const r0 = refresh;
  refresh = function () { const x = r0.apply(this, arguments); try { parent.studio && parent.studio.onModel(); } catch (e) {} return x; };
  const t0 = toast;
  toast = function (t) { try { parent.studio && parent.studio.toast(t); } catch (e) {} return t0.apply(this, arguments); };
})();
