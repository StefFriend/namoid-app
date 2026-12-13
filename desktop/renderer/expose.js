/* Namoid Studio: accesso allo stato dell'app (variabili let/const globali dello script principale) e avviso a ogni
   aggiornamento. Questo file viene caricato DOPO lo script dell'app, nello stesso documento. */
window.__ns = () => ({ S, P, PK, G: typeof G !== 'undefined' ? G : [], ORD, BLK, PS: typeof PS !== 'undefined' ? PS : [], psCur: typeof psCur !== 'undefined' ? psCur : -1,
  SN, CAPS: typeof CAPS !== 'undefined' ? CAPS : [], IRS: typeof IRS !== 'undefined' ? IRS : [], capAct: typeof capAct !== 'undefined' ? capAct : -1,
  capInfo: typeof capInfo !== 'undefined' ? capInfo : {}, MD: typeof MD !== 'undefined' ? MD : null, connected, IC, ADD_ORDER, DDI_ONLY, STU_FAM });
window.__nf = { bparams, onP, isOn, modelP, hasBlk, inChain, chainParts, setv, setNow, reload, loadPreset, savePreset, newPreset, recallSnap, doTap,
  openTuner, closeTuner, importNam, importIr, loadCaps, loadIrs, selectCap, delItem, pickModel, removeBlock, cvar, dual, ddiOn, isCabSim, famOf, famKey, isStu, stuFam, stuFree, noAmp2, defOrd, getj, toast,
  noteModel: typeof noteModel !== 'undefined' ? noteModel : () => {}, abSwap: typeof abSwap !== 'undefined' ? abSwap : null, prevModel: b => typeof PREVM !== 'undefined' ? PREVM[b] : undefined,
  lvSignal: typeof lvSignal !== 'undefined' ? lvSignal : null, kPow: typeof kPow !== 'undefined' ? kPow : null,
  fxpList: typeof fxpList !== 'undefined' ? fxpList : null, fxpCur: typeof fxpCur !== 'undefined' ? fxpCur : null, applyFxp: typeof applyFxp !== 'undefined' ? applyFxp : null,
  costOf: typeof costOf !== 'undefined' ? costOf : null, costCls: typeof costCls !== 'undefined' ? costCls : null,
  laneOf: typeof laneOf !== 'undefined' ? laneOf : () => 0, ampIn: typeof ampIn !== 'undefined' ? ampIn : () => true,
  pathsOn: typeof pathsOn !== 'undefined' ? pathsOn : () => false, panTxt: typeof panTxt !== 'undefined' ? panTxt : () => '' };
(function () {
  const r0 = refresh;
  refresh = function () { const x = r0.apply(this, arguments); try { parent.studio && parent.studio.onModel(); } catch (e) {} return x; };
  const t0 = toast;
  toast = function (t) { try { parent.studio && parent.studio.toast(t); } catch (e) {} return t0.apply(this, arguments); };
})();
/* Studio: elenco dei blocchi da aggiungere (stesse regole del pannello "Add block" dell'app) e aggiunta in un punto */
window.__addList = lane => {
  const ok = b => !(lane && b === 'amp2') && !DDI_ONLY.includes(b);
  const all = ADD_ORDER.filter(b => hasBlk(b) && !inChain(b) && ok(b));
  return ADD_CATS.map(([k, n, bs]) => {
    const fams = [...new Set(bs.filter(b => hasBlk(b) && !b.startsWith('stu') && ok(b)).map(famOf))];
    return { k, n, items: fams.map(f => { const free = bs.filter(b => famOf(b) === f && all.includes(b)); const b = free[0] || f; return { b, name: BLK[b] ? BLK[b].name : b, d: BLK[b] ? BLK[b].d || '' : '', free: !!free.length }; })
      .concat(lane ? [] : stuAddItems(bs).map(x => ({ b: x.b, name: x.name.replace(/ \*$/, ' ★'), d: x.d, free: true, fam: x.fam }))) };
  }).filter(c => c.items.length);
};
window.__doAdd = async (after, lane, before, sel) => {
  const sb = (sel || '').startsWith('stu:') ? stuFree() : '';       /* v1.3.2: blocco Studio (*) scelto da un tipo */
  addCtx = { after: after || '', lane: lane || 0, before: before || '', spare: false, sel, cat: null };
  await doAdd();
  try { closeEditor(); } catch (e) {}
  return sb || sel;
};
window.__closeSheets = () => { try { closeEditor(); } catch (e) {} try { closeAdd(); } catch (e) {} };
