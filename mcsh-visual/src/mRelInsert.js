'use strict';
/*
 * mRelInsert.js — finds the-direct-related concepts of a-relation-line of the-source
 * ('* Mcs'attribute,', '* Mcs:generic,', '* Mcs.specific,', '* Mcs//whole,', '* Mcs/part,',
 * '* Mcs;;parent,', '* Mcs;child,') from the-English name-index.
 *
 * Node port of fSptrInsert / fFindNamidxfile / fSearchName of Mcsmgr/mMcsh2.js:
 * same trigger, same filtering, same output-lines, but read with fs and written
 * into the-source (each line with <br> in front) instead of into the-page.
 */

const mFs = require('fs');
const mPath = require('path');

const fEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const aoRel = [
  // BEFORE 'attribute': '<Fmmn>'attributeChain' lists own + inherited attributes
  { sWord: 'attributeChain', sMark: "'" },
  // 01_attribute: "<Fmmn>'attributeInherited" (only the-inherited), "<Fmmn>'attributeOwn" (only the-own)
  { sWord: 'attributeInherited', sMark: "'" },
  { sWord: 'attributeOwn', sMark: "'", bHoldOpp: true },
  { sWord: 'specific', sMark: '.' },
  { sWord: 'attribute', sMark: "'", bHoldOpp: true }, // opposites (open/openNo) kept
  // BEFORE 'generic': '<Fmmn>:genericChain' lists the-generics up to entity (fGenericChain)
  { sWord: 'genericChain', sMark: ':' },
  { sWord: 'generic', sMark: ':' },
  { sWord: 'whole', sMark: '//' },
  { sWord: 'part', sMark: '/' },
  { sWord: 'parent', sMark: ';;' },
  { sWord: 'child', sMark: ';' }
];

/**
 * DOING: it parses a-source-line as a-trigger-line, as fSptrInsert of mMcsh2.js:
 *   "X'NN_last" (name::) gives X'attribute; the-head "McshEngl.X:generic" of a-generic-tree::
 *   (sParaIdIn ends with 'gntr') gives X'attributeChain.
 * INPUT: sLineIn: "    <br>* Mcs'attribute,", sParaIdIn: the-id of its paragraph ('' unknown)
 * OUTPUT: { sFmmn, sMark, sWord, bHoldOpp } or null
 */
function fTrigger(sLineIn, sParaIdIn = '') {
  // X'NN_last_own (and the-old X'NN_last) gives X'attribute; X'NN_last_inherited only the-inherited
  const aLast = sLineIn.match(/^\s*(?:<br>)?\s*\*\s*(?:McshEngl\.)?(.+?)'\d{2,3}[a-z]?_last(_inherited|_own)?(?=[,\s]|$)/);
  if (aLast) return { sFmmn: aLast[1], sMark: "'", sWord: aLast[2] === '_inherited' ? 'attributeInherited' : 'attribute', bHoldOpp: true };
  for (const oRel of aoRel) {
    const aM = sLineIn.match(new RegExp('^\\s*(?:<br>)?\\s*\\*\\s*(?:McshEngl\\.)?(.+?)' + fEsc(oRel.sMark) + oRel.sWord + '(?=[,!\\s]|$)'));
    if (!aM) continue;
    if (oRel.sWord === 'genericChain') return { sFmmn: aM[1].replace(/^\.\.\./, ''), sMark: ':', sWord: 'genericChain', bHoldOpp: false };
    const bHead = oRel.sWord === 'generic' && /^\s*(?:<br>)?\s*\*\s*McshEngl\./.test(sLineIn) && sParaIdIn.endsWith('gntr');
    if (bHead) return { sFmmn: aM[1], sMark: "'", sWord: 'attributeChain', bHoldOpp: false };
    return { sFmmn: aM[1], sMark: oRel.sMark, sWord: oRel.sWord, bHoldOpp: !!oRel.bHoldOpp };
  }
  return null;
}

/** OUTPUT: the-id of the-<p id> paragraph that holds line nLineIn (0-based) of aLineIn, or ''. */
function fParaIdAt(aLineIn, nLineIn) {
  for (let nL = nLineIn; nL >= 0; nL--) {
    const aM = aLineIn[nL].match(/<p\s[^>]*id="([^"]+)"/);
    if (aM) return aM[1];
    if (nL < nLineIn && /<\/p>|<\/?section\b/.test(aLineIn[nL])) return '';
  }
  return '';
}

/**
 * DOING: it finds the-target of a-'!@' reference-line
 * INPUT: sLineIn: "    <br>* Mcs'time!@McshCor000002#idMcstime,"
 * OUTPUT: 'McshCor000002#idMcstime' or null
 */
function fRefOfLine(sLineIn) {
  const aM = sLineIn.match(/^\s*(?:<br>)?\s*\*.*?!@((?:Mcsh|Mcs|Hitp)[^\s,#<]*(?:#[^\s,<]+)?)(?=[,\s<]|$)/);
  return aM ? aM[1] : null;
}

/**
 * DOING: it finds the-href of the-link '<a … href="X" …>…</a>' under the-cursor
 * INPUT: sLineIn: '    <br>[<a class="clsPreview" href="../dirHmn/McshHmn000003.last.html#idOverview">Humn1959Sinagu</a>.{2026-10-08}]',
 *   nCharIn: the-0-based column of the-cursor
 * OUTPUT: '../dirHmn/McshHmn000003.last.html#idOverview' | '#idX' | 'https://…' or null (no link there)
 */
function fLinkAt(sLineIn, nCharIn) {
  const rLink = /<a\b[^>]*?\bhref\s*=\s*(["'])(.*?)\1[^>]*>.*?<\/a\s*>/gi;
  let aM;
  while ((aM = rLink.exec(sLineIn)) !== null) {
    if (nCharIn >= aM.index && nCharIn <= aM.index + aM[0].length) return aM[2];
  }
  return null;
}

/**
 * DOING: it finds the-name on a-generic of a-generic-tree: '* X:generic,' or '* ...X:generic,'.
 *   Only the-head '* McshEngl.X:generic,' lists generics, so it returns null for it.
 * OUTPUT: 'X:generic' or null
 */
function fGenericName(sLineIn) {
  const aM = sLineIn.match(/^\s*(?:<br>)?\s*\*\s*(?:\.\.\.\s*)?(?!McshEngl\.)([^\s,!]+:generic)(?=[,!\s<]|$)/);
  return aM ? aM[1] : null;
}

/**
 * DOING: it finds the-place of an-exact name in the-English name-index
 * OUTPUT: 'McshCor000011#idSysgntr' or ''
 */
function fNameRef(sRootIn, sNameIn) {
  const aNu = fSearchName(sRootIn, fEsc(sNameIn), 'lagEngl').find(a => a[0] === sNameIn);
  return aNu ? aNu[1].slice(aNu[1].lastIndexOf('/') + 1).replace('.last.html', '') : '';
}

/**
 * DOING: it finds the-generics of a-generic-tree paragraph: the-lines after its first '==='.
 *   A-labeled group ('=== label:') is NOT generics, so it stops there.
 * INPUT: sTextIn: file-text, sIdIn: 'idSysgntr'
 * OUTPUT: array of lines without indent and <br>, such as '* whole:generic,'
 */
function fGenericsOfTree(sTextIn, sIdIn) {
  const
    aLine = sTextIn.split(/\r?\n/),
    sMark = 'id="' + sIdIn + '"',
    aOut = [];
  let n = aLine.findIndex(s => s.indexOf(sMark) >= 0);
  if (n < 0) return aOut;
  let bFound = false;
  for (n++; n < aLine.length; n++) {
    const aM = aLine[n].match(/^\s*<br>(.*?)\s*$/);
    if (!aM) break;
    if (!bFound) { bFound = aM[1] === '==='; continue; }
    if (aM[1].startsWith('===') && aM[1] !== '===') break;
    if (aM[1].startsWith('*') || aM[1] === '===') aOut.push(aM[1]); // not notes ('· ...')
  }
  while (aOut.length && aOut[aOut.length - 1] === '===') aOut.pop();
  return aOut;
}

// the-lines of a-paragraph (html between <br>s), trimmed; null if no such id
function fParaLines(sTextIn, sIdIn) {
  const nId = sTextIn.indexOf('id="' + sIdIn + '"');
  if (nId < 0) return null;
  const nGt = sTextIn.indexOf('>', nId), nEnd = sTextIn.indexOf('</p>', nGt);
  return sTextIn.slice(nGt + 1, nEnd < 0 ? undefined : nEnd).split(/<br\s*\/?>/i).map(s => s.trim());
}

// { sStem: path } of the-Mcsh pages under the-root
function fPageMap(sRootIn) {
  const oOut = {};
  (function fWalk(sDir) {
    for (const oE of mFs.readdirSync(sDir, { withFileTypes: true })) {
      if (oE.isDirectory()) { if (!/^(\.git|dirNamidx)$|\.files$/.test(oE.name)) fWalk(mPath.join(sDir, oE.name)); }
      else if (/^Mcsh.*\.last\.html$/.test(oE.name)) oOut[oE.name.replace(/\.last\.html$/, '')] = mPath.join(sDir, oE.name);
    }
  })(sRootIn);
  return oOut;
}

/**
 * OUTPUT: the-id of the-gntr-paragraph of the-TOP-level section whose <h1> is
 *   "GENERIC-SPECIFIC-TREE of M" (the-file-concept's generic-tree), or ''.
 */
function fGntrOfTopGstr(sTextIn) {
  const aLine = sTextIn.split(/\r?\n/);
  let nDepth = 0, nSectTop = -1;
  for (let nL = 0; nL < aLine.length; nL++) {
    const sLine = aLine[nL];
    const nOpen = (sLine.match(/<section\b/g) || []).length;
    if (nOpen) { if (nDepth === 0) nSectTop = nL; nDepth += nOpen; }
    // its own gntr: inside the-top section, NOT in a-nested one
    if (nDepth === 1 && nSectTop >= 0 && /<h1\b[^>]*>\s*GENERIC-SPECIFIC-TREE\b/.test(sLine)) {
      for (let nP = nL + 1; nP < aLine.length && !/<\/?section\b/.test(aLine[nP]); nP++) {
        const aM = aLine[nP].match(/<p\s[^>]*id="([^"]+gntr)"/);
        if (aM) return aM[1];
      }
    }
    nDepth -= (sLine.match(/<\/section>/g) || []).length;
  }
  return '';
}

/**
 * DOING: the-generic-tree lookups of a-worldview (fGntrOfUrl / fGntrOfLine of mMcsh2.js).
 * INPUT: sRootIn: worldview-root, fTextIn: path -> text of a-page
 * OUTPUT: { fPageText, fGntrOfRef(sStem, sId), fGntrOfLine(sLine, sStemBase) };
 *   a-gntr is { sStem, sId, aLine } or null
 */
function fGntrFinder(sRootIn, fTextIn) {
  const
    oPage = fPageMap(sRootIn),
    fPageText = sStem => oPage[sStem] ? fTextIn(oPage[sStem]) : null;

  // the-gntr-paragraph a-page#id points to: #id..gntr, #id..nam -> ..gntr, #section -> section+gntr,
  // #idOverview -> the-root gntr (the-gntr whose concept has no ..nam paragraph)
  function fGntrOfRef(sStem, sId) {
    const sText = fPageText(sStem);
    if (sText === null) return null;
    const fHas = s => sText.indexOf('id="' + s + '"') >= 0;
    let sG = '';
    if (sId.endsWith('gntr') && fHas(sId)) sG = sId;
    else if (sId.endsWith('nam') && fHas(sId.slice(0, -3) + 'gntr')) sG = sId.slice(0, -3) + 'gntr';
    else if (fHas(sId + 'gntr')) sG = sId + 'gntr';
    else if (sId === 'idOverview') {
      // the-file-concept's generic-tree is in the-TOP "GENERIC-SPECIFIC-TREE of M" section (h1),
      //   NOT the-first gntr of the-file (McshLag000007: input1 of Hnmdlago comes first),
      //   as mMcsh2.js.27-19-0 fGntrOfUrl
      sG = fGntrOfTopGstr(sText);
      if (!sG) {
        for (const aM of sText.matchAll(/<p\s[^>]*id="([^"]+gntr)"/g)) {
          if (!fHas(aM[1].slice(0, -4) + 'nam')) { sG = aM[1]; break; }
        }
      }
    }
    return sG ? { sStem, sId: sG, aLine: fParaLines(sText, sG) } : null;
  }
  // the-gntr-paragraph a-generic-line points to: <a href>, name!@Ref, X:generic, name
  function fGntrOfLine(sLine, sStemBase) {
    const sL = sLine.replace(/^\*\s*/, '');
    let aM = sL.match(/href="([^"]+)"/);
    if (aM) {
      const aU = aM[1].replace(/&amp;/g, '&').split('#'), sFile = aU[0].slice(aU[0].lastIndexOf('/') + 1);
      return fGntrOfRef(sFile ? sFile.replace(/\.last\.html$/, '') : sStemBase, aU[1] || 'idOverview');
    }
    // '!@McshCor000002.last.html#idX' (written) | '!@McshCor000002#idX' (short)
    aM = sL.match(/!@(Mcsh\w+)(?:\.last\.html)?(?:#(\w+))?/);
    if (aM) return fGntrOfRef(aM[1], aM[2] || 'idOverview');
    const sName = sL.replace(/,.*$/, '').trim();
    const sRef = sName ? fNameRef(sRootIn, sName) : '';
    if (!sRef) return null;
    const aR = sRef.split('#');
    return fGntrOfRef(aR[0], aR[1] || 'idOverview');
  }
  return { fPageText, fGntrOfRef, fGntrOfLine };
}

/**
 * created: {2026-12-07} (from fGntrChain)
 * DOING: the-generic-chain from a-first generic line up to entity, as '...entity:genericChain' shows it
 *   (fChainLines of mMcsh2.js): that line, the-name of each reached generic-tree, then
 *   'entity:generic (the-most-generic)'; a-'??' line where it breaks.
 * INPUT: fGntrOfLineIn of fGntrFinder, sLineIn '* system!@McshCor000011.last.html#idOverview,'
 *   ('===': the-generic is entity), sStemBaseIn its page, oSeenIn the-gntrs walked 'stem#id'
 *   bNameFirstIn (X:genericChain): the-first generic too by the-name of its generic-tree (Humnlago:generic)
 * OUTPUT: array of lines '* x,' without indent and <br>
 */
function fChainLines(fGntrOfLineIn, sLineIn, sStemBaseIn, oSeenIn, bNameFirstIn = false) {
  const
    aOut = [],
    fAdd = s => aOut.push('* ' + s + ','),
    fClean = s => s.replace(/^\*\s*/, '').replace(/,\s*$/, ''),
    // the-first generic line after '===' of a-gntr-paragraph
    fLevel1 = (aLine) => { const n = aLine.indexOf('==='); return n < 0 ? '' : (aLine.slice(n + 1).find(s => s.startsWith('*')) || ''); };
  let sLine = sLineIn, sStemBase = sStemBaseIn;
  if (!bNameFirstIn && sLine.startsWith('*') && !fIsEnt(sLine)) fAdd(fClean(sLine));
  for (let n = 0; n < 30 && sLine.startsWith('*') && !fIsEnt(sLine); n++) {
    if (!fClean(sLine)) { fAdd('?? (empty generic line in ' + sStemBase + ')'); break; }
    const o = fGntrOfLineIn(sLine, sStemBase);
    if (!o) { fAdd((n > 0 || bNameFirstIn ? fClean(sLine) + ' ' : '') + '?? (no generic-tree found)'); break; }
    if (oSeenIn.has(o.sStem + '#' + o.sId)) { fAdd('?? cycle at ' + o.sId); break; }
    oSeenIn.add(o.sStem + '#' + o.sId);
    if (n > 0 || bNameFirstIn) {
      // the-name of the-reached gntr: its first line '* McshEngl.X:generic,'
      const mN = (o.aLine.find(s => /McshEngl\.\S+:generic/.test(s)) || '').match(/McshEngl\.(\S+:generic)/);
      fAdd((mN ? mN[1] : o.sId).replace(/,$/, ''));
    }
    sLine = fLevel1(o.aLine);
    sStemBase = o.sStem;
  }
  if (fIsEnt(sLine) || sLine === '===') fAdd('entity:generic (the-most-generic)');
  return aOut;
}

/**
 * DOING: it computes the-generic-chain of a-'...entity:genericChain' line up to entity:
 *   Node port of fGntrChainInsert of mMcsh2.js, lines to write in the-source.
 * INPUT:
 *  - sRootIn: worldview-root, sStemIn: current page,
 *  - aLineIn: lines of the-current document, nLineIn: 0-based clicked line,
 *  - fTextIn: path -> text of a-page (an-open document may hold unsaved text)
 * OUTPUT: array of lines without indent and <br>; null if the-line is not in a-generic-tree
 */
function fGntrChain(sRootIn, sStemIn, aLineIn, nLineIn, fTextIn) {
  // the-paragraph and the-'===' above the-clicked line
  let nSep = -1, nP = nLineIn;
  for (; nP >= 0 && !/<p\s[^>]*id="/.test(aLineIn[nP]); nP--) {
    if (nSep < 0 && /^\s*<br>===\s*$/.test(aLineIn[nP])) nSep = nP;
  }
  const aMP = nP >= 0 ? aLineIn[nP].match(/<p\s[^>]*id="([^"]+)"/) : null;
  if (!aMP || !aMP[1].endsWith('gntr')) return null;
  let sLine = '';
  if (nSep >= 0) {
    const aGroup = aLineIn.slice(nSep + 1, nLineIn).map(s => s.replace(/^\s*<br>/, '').trim());
    sLine = aGroup.find(s => s.startsWith('*')) || '===';
  }
  const { fGntrOfLine } = fGntrFinder(sRootIn, fTextIn);
  // as X:genericChain: a-'---', then EVERY generic by its name (the-first too)
  return ['---'].concat(fChainLines(fGntrOfLine, sLine, sStemIn, new Set([sStemIn + '#' + aMP[1]]), true));
}

// the-first generic line of EVERY '===' group of a-gntr; a-labeled '=== sibling..:' group ends them
function fGroups(aLineGntrIn) {
  const aOut = [];
  let bInGroup = false;
  for (const sL of aLineGntrIn.map(s => s.replace(/<a class="clsHide"[\s\S]*$/, '').trim())) {
    if (sL.startsWith('===')) { if (sL !== '===') break; bInGroup = true; continue; }
    if (bInGroup && sL.startsWith('*')) { aOut.push(sL); bInGroup = false; }
  }
  return aOut;
}
// 'entity' ALONE ('entity,', 'entity!@..', '...entity:generic', '...entity:genericChain'), NOT 'entity.bodyNo!@..'
const fIsEnt = sL => /^\*\s*(\.\.\.\s*)?entity(:generic(Chain)?)?(?=[,!\s]|$)/.test(sL);

/**
 * created: {2026-12-07}
 * DOING: the-lines of "<Fmmn>:genericChain" (01_attribute): Node port of fGenericChain of mMcsh2.js.
 *   as '...entity:genericChain' shows it, one chain per '===' group of Fmmn's generic-tree, a-'* ==='
 *   BETWEEN them: EVERY generic by its name (Humnlago:generic, the-first too), 'entity:generic (the-most-generic)'.
 * INPUT: sRootIn: worldview-root, sFmmnIn: 'relation', fTextIn: path -> text of a-page
 * OUTPUT: array of lines without indent and <br> (under a-'---' the-caller writes)
 */
function fGenericChain(sRootIn, sFmmnIn, fTextIn) {
  const { fGntrOfRef, fGntrOfLine } = fGntrFinder(sRootIn, fTextIn);
  const sRef = fNameRef(sRootIn, sFmmnIn + ':generic');
  const aR = sRef ? sRef.split('#') : null;
  const oStart = aR ? fGntrOfRef(aR[0], aR[1] || 'idOverview') : null;
  if (!oStart) return ['* ?? (no generic-tree for ' + sFmmnIn + ')'];
  const aOut = [];
  for (const sL of fGroups(oStart.aLine || [])) {
    if (aOut.length) aOut.push('* ===');
    aOut.push(...fChainLines(fGntrOfLine, sL, oStart.sStem, new Set([oStart.sStem + '#' + oStart.sId]), true));
  }
  return aOut;
}

/**
 * created: {2026-12-07}
 * DOING: the-number-space of a-concept, Node port of fAttrKeyOf / fGenOf / fChainOf / fJoinOf / fSpaceOf of
 *   mMcsh2.js (as inheritMcsh.mjs fFindNumSpace), so the-extension lists X'attribute, X'attributeInherited,
 *   X'attributeOwn as the-site does (a-JOIN numbers what it inherits).
 * INPUT: sRootIn: worldview-root, fTextIn: path -> text of a-page
 * OUTPUT: { fAttrKeyOf, fJoinOf, fSpaceOf, fKeyHit, fHasGntr }
 */
function fNumSpace(sRootIn, fTextIn) {
  const
    { fPageText, fGntrOfRef, fGntrOfLine } = fGntrFinder(sRootIn, fTextIn),
    oMapAttrKey = new Map(), oMapGen = new Map(), oMapChain = new Map(), oMapJoin = new Map(), oMapSpace = new Map(),
    oMapSect = new Map(),      // sStem -> [{ sId, nOpen, nClose, oParent, sTitle }]
    oMapGntrHint = new Map(),  // sName -> its gntr { sStem, sId }, for a-name NOT yet in the-name-index (fLastInhOf)
    fKeyHit = (oSetKeyIn, oSetIn) => [...oSetKeyIn].some(sK => oSetIn.has(sK)),
    fHead = (aLineIn) => (((aLineIn || []).find(s => /McshEngl\.\S+:generic/.test(s)) || '').match(/McshEngl\.(\S+):generic/) || [])[1];
  const fGntrOfName = (sNameIn) => {
    const sRef = fNameRef(sRootIn, sNameIn);
    if (!sRef) return null;
    const aR = sRef.split('#');
    return fGntrOfRef(aR[0], aR[1] || 'idOverview');
  };
  // the-sections of a-page, nested
  function fSectOf(sStemIn) {
    if (oMapSect.has(sStemIn)) return oMapSect.get(sStemIn);
    const sText = fPageText(sStemIn) || '', aoOut = [], aoStack = [], rTag = /<section\b[^>]*\bid="([^"]+)"|<\/section>/g;
    let aM;
    while ((aM = rTag.exec(sText)) !== null) {
      if (aM[1] !== undefined) {
        const aH = sText.slice(aM.index, aM.index + 600).match(/<h[1-7]\b[^>]*>([^\n<]*)/);
        const oS = { sId: aM[1], nOpen: aM.index, nClose: sText.length, oParent: aoStack[aoStack.length - 1] || null, sTitle: aH ? aH[1] : '' };
        aoOut.push(oS); aoStack.push(oS);
      } else if (aoStack.length) aoStack.pop().nClose = aM.index;
    }
    oMapSect.set(sStemIn, aoOut);
    return aoOut;
  }
  // the-innermost section of a-page around the-element id sIdIn
  function fSectAt(sStemIn, sIdIn) {
    const nAt = (fPageText(sStemIn) || '').indexOf('id="' + sIdIn + '"');
    let oOut = null;
    for (const oS of fSectOf(sStemIn)) if (oS.nOpen < nAt && nAt < oS.nClose && (!oOut || oS.nOpen > oOut.nOpen)) oOut = oS;
    return oOut;
  }
  // the-numbered attributes of a-name, one per target section, with all its attr-words as keys
  function fAttrKeyOf(sNameIn) {
    if (oMapAttrKey.has(sNameIn)) return oMapAttrKey.get(sNameIn);
    const sPrefix = sNameIn + "'", oByRef = new Map();
    let aaNu = [];
    try { aaNu = fSearchName(sRootIn, fEsc(sPrefix), 'lagEngl'); } catch (oErr) { aaNu = []; }
    aaNu.forEach(function (aNu) {
      const sName = aNu[0], sUrl = aNu[1];
      if (!sName.startsWith(sPrefix)) return;
      let sChild = sName.slice(sPrefix.length);
      const nR = sChild.search(/!(⇒|=|~|⇨)/);
      if (nR >= 0) sChild = sChild.slice(0, nR);
      sChild = sChild.trim();
      // X'y.z is a-specific of an-attribute; X'NN_last is the-marker of the-last number
      if (!sChild || /[.'/:;@]/.test(sChild) || /^\d+[a-z]?_last(_inherited|_own)?$/.test(sChild)) return;
      const
        sHash = sUrl.indexOf('#') >= 0 ? sUrl.slice(sUrl.indexOf('#')) : '',
        sFile = sUrl.split('#')[0],
        sRef = sFile.slice(sFile.lastIndexOf('/') + 1).replace(/\.last\.html$/, '') + '.last.html' + sHash,
        aN = sChild.match(/^(\d+)([a-z]?)_(.+)$/);
      let oA = oByRef.get(sRef);
      if (!oA) { oA = { nNum: NaN, sInformal: '', sRef, oSetKey: new Set() }; oByRef.set(sRef, oA); }
      oA.oSetKey.add((aN ? aN[3] : sChild).toLowerCase().replace(/-/g, '_'));
      if (aN && isNaN(oA.nNum)) { oA.nNum = Number(aN[1]) + (aN[2] ? (aN[2].charCodeAt(0) - 96) / 100 : 0); oA.sInformal = sPrefix + sChild; }
    });
    const aoOut = [...oByRef.values()].filter(oA => !isNaN(oA.nNum)).sort((oA, oB) => oA.nNum - oB.nNum);
    oMapAttrKey.set(sNameIn, aoOut);
    return aoOut;
  }
  // the-direct generics of a-name: the-first line of every '===' group of its generic-tree::;
  //   a-specific section "W.y" (NOT "x of W") inside its whole W: W is its generic, FIRST
  function fGenOf(sNameIn) {
    if (oMapGen.has(sNameIn)) return oMapGen.get(sNameIn);
    oMapGen.set(sNameIn, []);
    const oHint = oMapGntrHint.get(sNameIn);
    const oG = fGntrOfName(sNameIn + ':generic') || (oHint ? fGntrOfRef(oHint.sStem, oHint.sId) : null), aOut = [];
    if (oG) {
      const oSectGstr = fSectAt(oG.sStem, oG.sId), oSectC = oSectGstr ? oSectGstr.oParent : null;
      const sTitle = oSectC ? oSectC.sTitle.replace(/\(\s*link\s*\)/g, '').replace(/\s+\([^\s()]+\)/g, '').replace(/\s+/g, ' ').trim() : '';
      if (sTitle && !/ of \S/.test(sTitle) && sTitle.includes('.')) {
        const oSectW = oSectC.oParent;
        let sW = '';
        if (oSectW) {
          // the-gntr of W: in a-section whose parent is W
          const sText = fPageText(oG.sStem) || '';
          for (const aM of sText.slice(oSectW.nOpen, oSectW.nClose).matchAll(/<p\s[^>]*id="([^"]+gntr)"/g)) {
            const oS = fSectAt(oG.sStem, aM[1]);
            if (oS && oS.oParent === oSectW) { sW = fHead(fParaLines(sText, aM[1])); break; }
          }
        } else {
          const oTop = fGntrOfRef(oG.sStem, 'idOverview');
          sW = oTop ? fHead(oTop.aLine) : '';
        }
        if (sW && sW !== sNameIn) aOut.push(sW);
      }
      let bInGroup = false;
      for (const sL of (oG.aLine || []).map(s => s.replace(/<a class="clsHide"[\s\S]*$/, '').trim())) {
        if (sL.startsWith('===')) { if (sL !== '===') break; bInGroup = true; continue; }
        if (!bInGroup || !sL.startsWith('*')) continue;
        bInGroup = false;
        if (fIsEnt(sL)) { aOut.push('entity'); continue; }
        const oGG = fGntrOfLine(sL, oG.sStem), sN = oGG ? fHead(oGG.aLine) : '';
        if (sN && sN !== sNameIn && !aOut.includes(sN)) aOut.push(sN);
      }
    }
    oMapGen.set(sNameIn, aOut);
    return aOut;
  }
  function fChainOf(sNameIn) {
    if (oMapChain.has(sNameIn)) return oMapChain.get(sNameIn);
    const oSet = new Set();
    oMapChain.set(sNameIn, oSet);
    let aLevel = fGenOf(sNameIn).slice();
    for (let n = 0; n < 40 && aLevel.length; n++) {
      const aNext = [];
      for (const sG of aLevel) {
        if (oSet.has(sG) || sG === sNameIn) continue;
        oSet.add(sG);
        aNext.push(...fGenOf(sG));
      }
      aLevel = aNext;
    }
    return oSet;
  }
  // a-JOIN: 2+ generics with numbers, none in the-chain of another; OUTPUT: [generics] or null
  function fJoinOf(sNameIn) {
    if (oMapJoin.has(sNameIn)) return oMapJoin.get(sNameIn);
    oMapJoin.set(sNameIn, null);
    const aNum = [];
    for (const sG of fGenOf(sNameIn)) {
      if (fAttrKeyOf(sG).length || [...fChainOf(sG)].some(sC => fAttrKeyOf(sC).length)) aNum.push(sG);
    }
    // ... unless the-nearer one LOST attributes of it (Mapgmodel'03_archetype keeps out system'03_part):
    //   then the-join needs it too (Mapgmodelsyst = Mapgmodel + system), as inheritMcsh.mjs {2026-12-17}
    const fFull = sG => {
      const aoFull = fAttrKeyOf(sG).slice(), oSetN = new Set(aoFull.map(oA => oA.nNum)), oSetK = new Set();
      aoFull.forEach(oA => oA.oSetKey.forEach(sK => oSetK.add(sK)));
      for (const oE of fSpaceOf(sG)) {
        if (oSetN.has(oE.nNum) || fKeyHit(oE.oSetKey, oSetK)) continue;
        aoFull.push(oE); oSetN.add(oE.nNum); oE.oSetKey.forEach(sK => oSetK.add(sK));
      }
      return aoFull;
    };
    const fLost = (sG, sH) => {
      const oSetKH = new Set();
      fFull(sH).forEach(oE => oE.oSetKey.forEach(sK => oSetKH.add(sK)));
      return fFull(sG).some(oE => !fKeyHit(oE.oSetKey, oSetKH));
    };
    const aJoin = aNum.filter(sG => !aNum.some(sH => sH !== sG && fChainOf(sH).has(sG) && !fLost(sG, sH)));
    const aOut = aJoin.length >= 2 ? aJoin : null;
    oMapJoin.set(sNameIn, aOut);
    return aOut;
  }
  function fSpaceOf(sNameIn) {
    if (oMapSpace.has(sNameIn)) return oMapSpace.get(sNameIn);
    oMapSpace.set(sNameIn, []);   // a-cycle: empty
    const aJoin = fJoinOf(sNameIn), aoSpace = [];
    if (!aJoin) {
      // a-chain: level by level, the-nearer wins
      const oSetNum = new Set(), oSetKey = new Set(), oSetSeen = new Set([sNameIn]);
      let aLevel = fGenOf(sNameIn).slice();
      for (let n = 0; n < 40 && aLevel.length; n++) {
        const aNext = [];
        for (const sG of aLevel) {
          if (oSetSeen.has(sG)) continue;
          oSetSeen.add(sG);
          const bJoinGen = !!fJoinOf(sG);
          const aoE = fAttrKeyOf(sG).map(oA => Object.assign({}, oA, { nNumGen: oA.nNum }));
          if (bJoinGen) aoE.push(...fSpaceOf(sG));
          const aoAdd = [];
          for (const oE of aoE) {
            if (oSetNum.has(oE.nNum) || fKeyHit(oE.oSetKey, oSetKey)) continue;
            if (aoAdd.some(oA => fKeyHit(oA.oSetKey, oE.oSetKey))) continue;
            aoAdd.push(oE);
          }
          for (const oE of aoAdd) { oSetNum.add(oE.nNum); oE.oSetKey.forEach(sK => oSetKey.add(sK)); aoSpace.push(oE); }
          if (!bJoinGen) aNext.push(...fGenOf(sG));
        }
        aLevel = aNext;
      }
    } else {
      // a-join: the-union of the-full spaces of its generics, numbered by the-join
      const aoUnion = [], oSetRef = new Set(), oSetKey = new Set();
      for (const sG of aJoin) {
        const aoFull = fAttrKeyOf(sG).map(oA => Object.assign({}, oA, { nNumGen: oA.nNum }));
        const oSetN = new Set(aoFull.map(oA => oA.nNum)), oSetK = new Set();
        aoFull.forEach(oA => oA.oSetKey.forEach(sK => oSetK.add(sK)));
        for (const oE of fSpaceOf(sG)) {
          if (oSetN.has(oE.nNum) || fKeyHit(oE.oSetKey, oSetK)) continue;
          aoFull.push(oE); oSetN.add(oE.nNum); oE.oSetKey.forEach(sK => oSetK.add(sK));
        }
        for (const oE of aoFull) {
          if (oSetRef.has(oE.sRef) || fKeyHit(oE.oSetKey, oSetKey)) continue;
          oSetRef.add(oE.sRef); oE.oSetKey.forEach(sK => oSetKey.add(sK)); aoUnion.push(oE);
        }
      }
      const aoOwn = fAttrKeyOf(sNameIn), oSetUsed = new Set(), oSetMatched = new Set(), aoOut = new Array(aoUnion.length);
      // 1. the-number the-join writes; an-own attribute may BE several entries at its number
      //   (Hmdlmdvw'03_stimulus with the-name Hmdlmdvw'archetype is Mindview'03_stimulus AND
      //   Mapgsystarchomodel'03_archetype), as inheritMcsh.mjs {2026-12-10}
      aoUnion.forEach(function (oE, nI) {
        const fKey = oA => fKeyHit(oA.oSetKey, oE.oSetKey);
        const oOwn = aoOwn.find(oA => !oSetMatched.has(oA) && fKey(oA)) || aoOwn.find(oA => oSetMatched.has(oA) && fKey(oA));
        if (oOwn && (!oSetUsed.has(oOwn.nNum) || oSetMatched.has(oOwn))) { oSetMatched.add(oOwn); oSetUsed.add(oOwn.nNum); aoOut[nI] = Object.assign({}, oE, { nNum: oOwn.nNum }); }
      });
      aoOwn.forEach(oA => { if (!oSetMatched.has(oA)) oSetUsed.add(oA.nNum); });
      // 2. the-generic's number, if free
      aoUnion.forEach(function (oE, nI) {
        if (aoOut[nI] || oSetUsed.has(oE.nNum)) return;
        oSetUsed.add(oE.nNum); aoOut[nI] = Object.assign({}, oE);
      });
      // 3. the-next after the-last inherited, skipping the-used
      let nNext = Math.floor(Math.max(0, ...aoOut.filter(Boolean).map(oO => oO.nNum)));
      aoUnion.forEach(function (oE, nI) {
        if (aoOut[nI]) return;
        do nNext++; while (oSetUsed.has(nNext));
        aoOut[nI] = Object.assign({}, oE, { nNum: nNext });
      });
      aoSpace.push(...aoOut.sort((oA, oB) => oA.nNum - oB.nNum));
    }
    oMapSpace.set(sNameIn, aoSpace);
    return aoSpace;
  }
  // {2026-12-14} the-last inherited number of a-name (0: none): the-biggest of its number-space; a-name NOT
  //   yet in the-name-index (a-new concept) by its gntr sIdGntrIn in the-page sStemIn
  function fLastInhOf(sNameIn, sStemIn, sIdGntrIn) {
    if (sStemIn && sIdGntrIn && !fGntrOfName(sNameIn + ':generic')) oMapGntrHint.set(sNameIn, { sStem: sStemIn, sId: sIdGntrIn });
    return Math.floor(Math.max(0, ...fSpaceOf(sNameIn).map(oE => oE.nNum)));
  }
  return { fAttrKeyOf, fJoinOf, fSpaceOf, fKeyHit, fLastInhOf, fHasGntr: (sNameIn) => !!fGntrOfName(sNameIn + ':generic') };
}

/**
 * created: {2026-12-07}
 * DOING: the-lines of X'attribute (sModeIn ''), X'attributeInherited ('inh'), X'attributeOwn ('own'):
 *   Node port of fAttrFlat of mMcsh2.js, by the-number-space (fNumSpace):
 *   - '': "--- 14 inherited, 5 own", the-numbered ones 01, 02, .. (own, else inherited; a-join
 *     renumbering shows "NN ← G'MM_x"), then the-other own attributes;
 *   - 'inh': "--- 19 join = 14 inherited, 5 own" ("--- 19 = .." not a-join), ONLY the-inherited;
 *   - 'own': "--- 19 join = 14 inherited, 5 own" ("--- 19 = .." not a-join), ONLY the-own, then the-others.
 * OUTPUT: array of lines without indent and <br>; its first line '--- ..' is the-separator
 */
function fAttrFlat(sRootIn, sFmmnIn, fTextIn, sModeIn = '') {
  const
    oSpace = fNumSpace(sRootIn, fTextIn),
    bGntr = oSpace.fHasGntr(sFmmnIn),
    fNum = n => String(n).padStart(2, '0'),
    fLineSpace = oA => '* ' + (!oA.bOwn && oA.nNum !== oA.nNumGen ? fNum(oA.nNum) + ' ← ' : '') + oA.sInformal + '!@' + oA.sRef + ',',
    aoSpace = bGntr ? oSpace.fSpaceOf(sFmmnIn) : [],
    aNoGntr = bGntr ? [] : ['* ?? (no generic-tree for ' + sFmmnIn + ')'];
  const aoOwn = oSpace.fAttrKeyOf(sFmmnIn), oSetKeyOwn = new Set(), oSetNumOwn = new Set(aoOwn.map(oA => oA.nNum));
  // own = a-numbered own section that is NOT an-inherited one written here (no number or key of the-space)
  const aoOwnOnly = aoOwn.filter(oA => !aoSpace.some(oE => oE.nNum === oA.nNum || oSpace.fKeyHit(oE.oSetKey, oA.oSetKey)))
    .map(oA => Object.assign({}, oA, { bOwn: true }));
  const nOwn = aoOwnOnly.length;
  // the-count of 'inh', 'own': "--- 19 join = 14 inherited, 5 own" (a-join), "--- 19 = 14 inherited, 5 own"
  //   inherited = the-NUMBERS, NOT the-entries: several generic-attributes at one number (a-join:
  //   Mindcnpt'03_stimulus is preconcept'03_stimulus AND Brainconcept'03_archetype) count once {2026-12-13}
  const nInh = new Set(aoSpace.map(oE => oE.nNum)).size;
  const sCount = '--- ' + (nInh + nOwn) + (bGntr && oSpace.fJoinOf(sFmmnIn) ? ' join' : '') + ' = ' + nInh + ' inherited, ' + nOwn + ' own';
  if (sModeIn === 'inh') {
    return (bGntr ? [sCount] : ['---'])
      .concat(aoSpace.slice().sort((oA, oB) => oA.nNum - oB.nNum).map(fLineSpace))
      .concat(bGntr ? (aoSpace.length ? [] : ['* (nothing inherited)']) : aNoGntr);
  }
  aoOwn.forEach(oA => oA.oSetKey.forEach(sK => oSetKeyOwn.add(sK)));
  const aoNum = aoOwn.map(oA => Object.assign({}, oA, { bOwn: true }))
    .concat(aoSpace.filter(oE => !oSetNumOwn.has(oE.nNum) && !oSpace.fKeyHit(oE.oSetKey, oSetKeyOwn)))
    .sort((oA, oB) => oA.nNum - oB.nNum);
  const oSetRefNum = new Set(aoNum.map(oA => oA.sRef));
  const aOther = fFindRelated(sRootIn, { sFmmn: sFmmnIn, sMark: "'", sWord: 'attribute', bHoldOpp: true })
    .filter(oA => !oSetRefNum.has(oA.sRef) && !/'(attributeChain|attributeInherited|attributeOwn|last|last_inherited|last_own)$/.test(oA.sInformal))
    .sort((oA, oB) => oA.sInformal.localeCompare(oB.sInformal))
    .map(oA => '* ' + oA.sInformal + '!@' + oA.sRef + ',');
  if (sModeIn === 'own') {
    return [sCount]
      .concat(aoOwnOnly.map(fLineSpace), aOther, aoOwnOnly.length || aOther.length ? [] : ['* (no own attribute)']);
  }
  return ['--- ' + nInh + ' inherited, ' + nOwn + ' own'].concat(aoNum.map(fLineSpace), aNoGntr, aOther);
}

/**
 * DOING: the-lines of "<Fmmn>'attributeChain":
 *   Node port of fAttrChain of mMcsh2.js. Per generic up ALL its generic-chains (every '==='
 *   group, breadth-first, entity last), the-NUMBERED direct attributes it ADDS:
 *   - the-own attributes are-not shown, but they override;
 *   - the-key of an-attribute is its NUMBER (NN_), NOT its name; nearer wins: an-overridden one
 *     is shown as '* G'NN_x!@ref → S'NN_y,' when the-name differs;
 *   - X'y.z (a-specific of an-attribute), unnumbered attributes and X'NN_last are-not listed.
 *   X'attribute, X'attributeInherited, X'attributeOwn: fAttrFlat (the-number-space).
 *   {2026-12-07}: ordered as genericChain, the-nearest generic first, entity last; SEVERAL generics
 *   (a-join or not): a-colored '====== N) generic: G' head per generic and its own chain under it;
 *   a-generic an-earlier chain shows is-named '(see N)', NOT repeated.
 *   {2026-12-07}: a-level shows ALL the-numbered attributes of its generic G (own + inherited, as
 *   G'attribute numbers them), NOT only what G adds; "NN ←" the-number a-join gives.
 * INPUT: sRootIn: worldview-root, sFmmnIn: 'Mindview', fTextIn: path -> text of a-page
 * OUTPUT: array of lines without indent and <br> (under a-'---' the-caller writes)
 */
function fAttrChain(sRootIn, sFmmnIn, fTextIn) {
  const
    { fPageText, fGntrOfRef, fGntrOfLine } = fGntrFinder(sRootIn, fTextIn),
    aoLevel = [],          // { sHead, aoAttr: [{ sInformal, sRef, sChild, nNum, oBy }] }
    oMapNum = new Map(),   // nNum -> the-attribute of the-concept or a-nearer generic that gives it
    aTail = [];            // '??' lines
  // the-numbered direct attributes of a-name, sorted by number
  function fAttrOf(sNameIn) {
    const sPrefix = sNameIn + "'";
    return fFindRelated(sRootIn, { sFmmn: sNameIn, sMark: "'", sWord: 'attribute', bHoldOpp: true }, true)
      .map(function (oA) {
        // the-number NN_; NOT attNNN_ (entity'att001_id): that mirrors the-id, it is-not an-order
        const sChild = oA.sInformal.slice(sPrefix.length), aN = sChild.match(/^(\d+)_/);
        return { sInformal: oA.sInformal, sRef: oA.sRef, sChild, nNum: aN ? Number(aN[1]) : NaN };
      })
      .filter(oA => oA.sChild.indexOf('.') < 0 && !isNaN(oA.nNum) && !/^\d+[a-z]?_last(_inherited|_own)?$/.test(oA.sChild))
      .sort((oA, oB) => oA.nNum - oB.nNum || oA.sInformal.localeCompare(oB.sInformal));
  }
  // a-level shows the-numbers it adds, and its attributes a-nearer level overrides (oBy)
  function fAddLevel(sHeadIn, aoAttrIn) {
    const aoKeep = [], aoAdd = [];
    aoAttrIn.forEach(function (oA) {
      const oBy = oMapNum.get(oA.nNum);
      if (!oBy) { aoAdd.push(oA); aoKeep.push(oA); return; }
      // the-same concept under another name is-not an-override
      if (oBy.sRef !== oA.sRef) aoKeep.push(Object.assign({}, oA, { oBy }));
    });
    aoAdd.forEach(oA => { if (!oMapNum.has(oA.nNum)) oMapNum.set(oA.nNum, oA); });
    if (sHeadIn) aoLevel.push({ sHead: sHeadIn, aoAttr: aoKeep });
  }
  // the-concept of a-gntr, as a-'!@' ref: the-gntr id minus 'gntr', or idOverview (a-file-concept)
  function fRefOfGntr(oGIn) {
    const sId = oGIn.sId.replace(/gntr$/, ''), sText = fPageText(oGIn.sStem) || '';
    return oGIn.sStem + '.last.html' + (sId && sText.indexOf('id="' + sId + '"') >= 0 ? '#' + sId : '#idOverview');
  }

  const fGntrOfName = (sNameIn) => {
    const sRef = fNameRef(sRootIn, sNameIn);
    if (!sRef) return null;
    const aR = sRef.split('#');
    return fGntrOfRef(aR[0], aR[1] || 'idOverview');
  };

  // the-own numbers override, NOT shown
  const
    aoOwn = fAttrOf(sFmmnIn),
    oStart = fGntrOfName(sFmmnIn + ':generic'),
    oMapShown = new Map(), // sStem#sId of a-shown generic-tree -> the-number of the-chain that shows it
    aOut = [];
  let oSetSeen = new Set();
  const fKey = oG => oG.sStem + '#' + oG.sId;
  const fNameOf = oG => (((oG.aLine || []).find(s => /McshEngl\.\S+:generic/.test(s)) || '').match(/McshEngl\.(\S+):generic/) || [])[1] || '';
  // a-JOIN renumbers what it inherits: sRef -> the-number the-join gives it (fNumSpace), shown as
  //   "* 21 ← G'03_x" (as X'attributeInherited) when it differs from the-generic's number
  const oMapJoinNum = new Map(), fNum = n => String(n).padStart(2, '0'), oSpace = fNumSpace(sRootIn, fTextIn);
  if (oStart && oSpace.fJoinOf(sFmmnIn)) oSpace.fSpaceOf(sFmmnIn).forEach(oE => oMapJoinNum.set(oE.sRef, oE.nNum));
  // a-level shows ALL the-numbered attributes of the-generic: its own (bOwn), then the-inherited of its
  //   number-space NOT written by an-own one, as G'attribute; its head the-count "(10 = 8 inherited, 2 own)"
  function fFullLevel(sHeadIn, sNameIn) {
    const
      aoSpace = oSpace.fHasGntr(sNameIn) ? oSpace.fSpaceOf(sNameIn) : [],
      aoOwnG = oSpace.fAttrKeyOf(sNameIn), oSetKeyOwn = new Set(), oSetNumOwn = new Set(aoOwnG.map(oA => oA.nNum));
    aoOwnG.forEach(oA => oA.oSetKey.forEach(sK => oSetKeyOwn.add(sK)));
    const aoAll = aoOwnG.map(oA => Object.assign({}, oA, { bOwn: true }))
      .concat(aoSpace.filter(oE => !oSetNumOwn.has(oE.nNum) && !oSpace.fKeyHit(oE.oSetKey, oSetKeyOwn)))
      .sort((oA, oB) => oA.nNum - oB.nNum);
    // the-count by NUMBER: several inherited entries at one number count once
    const nOwnG = aoAll.filter(oA => oA.bOwn).length, nAllG = new Set(aoAll.map(oA => oA.nNum)).size;
    aoLevel.push({ sHead: sHeadIn + ' (' + nAllG + ' = ' + (nAllG - nOwnG) + ' inherited, ' + nOwnG + ' own)', aoAll });
  }
  // the-level of a-reached generic-tree. a-generic an-earlier chain shows: '(see N)' (not when bHideIn),
  //   its attributes NOT repeated but its numbers still count. OUTPUT: true when shown by an-earlier chain
  function fAddGntr(oGIn, nChainIn, bHideIn) {
    const sName = fNameOf(oGIn);
    if (!sName) return true;
    const sHead = '=== inherited from ' + sName + ':generic!@' + fRefOfGntr(oGIn);
    if (oMapShown.has(fKey(oGIn))) {
      if (!bHideIn) aoLevel.push({ sHead: sHead + ' (see ' + oMapShown.get(fKey(oGIn)) + ')', aoAttr: null });
      fAddLevel('', fAttrOf(sName));
      return true;
    }
    oMapShown.set(fKey(oGIn), nChainIn);
    fFullLevel(sHead, sName);
    return false;
  }
  // ONE chain, nearest first, entity last: breadth-first from the-lines aLineIn; the-generics above a-'(see N)'
  //   one are walked HIDDEN, so their numbers still block the-farther generics of this chain
  function fChain(aLineIn, nChainIn) {
    aoLevel.length = 0;
    oMapNum.clear();
    fAddLevel('', aoOwn);
    let aoCurrent = aLineIn.map(sL => ({ sLine: sL, sStemBase: oStart.sStem, bHide: false })), bEntity = false, bEntityShow = false;
    for (let n = 0; n < 30 && aoCurrent.length; n++) {
      const aoNext = [];
      for (const oItem of aoCurrent) {
        if (fIsEnt(oItem.sLine)) { bEntity = true; if (!oItem.bHide) bEntityShow = true; continue; }
        const oG = fGntrOfLine(oItem.sLine, oItem.sStemBase);
        if (!oG) { aTail.push('* ?? (no generic-tree for ' + oItem.sLine.replace(/^\*\s*/, '').replace(/,\s*$/, '') + ')'); continue; }
        if (oSetSeen.has(fKey(oG))) continue;
        oSetSeen.add(fKey(oG));
        const bHide = fAddGntr(oG, nChainIn, oItem.bHide) || oItem.bHide;
        fGroups(oG.aLine || []).forEach(sL => aoNext.push({ sLine: sL, sStemBase: oG.sStem, bHide }));
      }
      aoCurrent = aoNext;
    }
    if (bEntity) {
      const oEnt = fGntrOfName('entity:generic');
      if (oEnt && !oSetSeen.has(fKey(oEnt))) { oSetSeen.add(fKey(oEnt)); fAddGntr(oEnt, nChainIn, !bEntityShow); }
    }
    // nearest first, as genericChain; each level by number
    aoLevel.forEach(function (oL) {
      aOut.push(oL.sHead);
      if (!oL.aoAll) return;
      if (oL.aoAll.length === 0) aOut.push('* (no numbered attribute)');
      oL.aoAll.forEach(function (oA) {
        // "NN ←": the-number the-JOIN X gives it, else the-number a-join G gives it (as G'attribute)
        const nJoin = oMapJoinNum.get(oA.sRef);
        const sNum = nJoin !== undefined && nJoin !== oA.nNum ? fNum(nJoin) + ' ← '
          : !oA.bOwn && oA.nNum !== oA.nNumGen ? fNum(oA.nNum) + ' ← ' : '';
        aOut.push('* ' + sNum + oA.sInformal + '!@' + oA.sRef + ',');
      });
    });
  }

  if (!oStart) aTail.push('* ?? (no generic-tree for ' + sFmmnIn + ')');
  else {
    const aGroup = fGroups(oStart.aLine || []);
    if (aGroup.length < 2) { oSetSeen = new Set([fKey(oStart)]); fChain(aGroup, 1); }
    else {
      // SEVERAL generics (a-join or not): a-colored numbered head per generic, then its chain
      const aColor = ['clsColorBlue', 'clsColorGreen', 'clsColorRed'];
      aGroup.forEach(function (sL, n) {
        const oG = fIsEnt(sL) ? null : fGntrOfLine(sL, oStart.sStem);
        const sName = (oG && fNameOf(oG)) || sL.replace(/^\*\s*(\.\.\.)?/, '').replace(/[,!].*$/, '').replace(/:generic(Chain)?$/, '');
        aOut.push('<span class="' + aColor[n % aColor.length] + '">====== ' + (n + 1) + ') generic: ' + sName + '</span>');
        oSetSeen = new Set([fKey(oStart)]);
        fChain([sL], n + 1);
      });
    }
  }
  return aOut.concat(aTail, ['===']);
}

/**
 * DOING: it finds the-term of a-'search_for:X.' request (after ':', before '.')
 * OUTPUT: 'Mvre' or null
 */
function fSearchFor(sLineIn) {
  const aM = sLineIn.match(/search_for:([^\s.,<]+)/);
  return aM ? aM[1] : null;
}

/**
 * DOING: it searches the-names that begin with sTermIn, like the-browser name-search
 * OUTPUT: array of lines '* name!@stem#id,' (name cut at its first '!')
 */
function fSearchLines(sRootIn, sTermIn) {
  const aOut = fSearchName(sRootIn, fEsc(sTermIn), 'lagEngl').map(function (aNu) {
    const sName = aNu[0].split('!')[0], sUrl = aNu[1];
    return '* ' + sName + '!@' + sUrl.slice(sUrl.lastIndexOf('/') + 1) + ',';
  });
  return aOut.length ? aOut : ['* ?? (no finding)'];
}

/**
 * DOING: it cleans a-selection to query, like the-browser's fSelectionModify (mMcsh2.js):
 *   the-end marks "-_'.:/;@+," go, a-leading "McshEngl." | "the-" | "a-" | "see_by_dbclick:" | "_" goes,
 *   "cpt…" → "concept…".
 * OUTPUT: the-term ('' none)
 */
function fQueryClean(sIn) {
  let s = String(sIn ?? '').trim().replace(/[-_'.:/;@+,]*$/, '');
  // a-name-line "McshEngl.X": the-index has X
  s = s.replace(/^Mcsh[A-Z][a-z]{3}\./, '');
  if (s.startsWith('the-')) s = s.slice(4);
  else if (s.startsWith('a-')) s = s.slice(2);
  if (s.startsWith('see_by_dbclick:')) s = s.slice(15);
  if (s.startsWith('_')) s = s.slice(1);
  if (s.startsWith('cpt')) s = 'concept' + s.slice(3);
  return s;
}

/**
 * DOING: it finds the-FIRST name of the-English name-index for sTermIn, like the-browser's
 *   Ctrl+Q (exact mode): in index order, the-name sTermIn itself, or sTermIn followed by one of
 *   ' . : / ; ! - @ (attribute, specific, generic, part, child, info, other-worldview, many-words).
 * OUTPUT: { sName, sUrl: 'dirCor/McshCor000002.last.html#idX' } or null
 */
function fQueryFirst(sRootIn, sTermIn) {
  return fQueryList(sRootIn, sTermIn, 1)[0] ?? null;
}

/**
 * DOING: it lists the-first nMaxIn names of the-English name-index for sTermIn, in index order:
 *   the-exact ones of fQueryFirst (sTermIn, or sTermIn + ' . : / ; ! - @); when there are none,
 *   the-names that begin with sTermIn (case insensitive), like the-browser's search without exact mode.
 * OUTPUT: [{ sName, sUrl: 'dirCor/McshCor000002.last.html#idX', bExact }]
 */
function fQueryList(sRootIn, sTermIn, nMaxIn = 10) {
  const sTerm = String(sTermIn ?? '');
  if (!sTerm) return [];
  const aaNu = fSearchName(sRootIn, fEsc(sTerm), 'lagEngl');
  const aaExact = aaNu.filter(a => a[0] === sTerm ||
    (a[0].startsWith(sTerm) && "'.:/;!-@".includes(a[0].charAt(sTerm.length))));
  const bExact = aaExact.length > 0;
  return (bExact ? aaExact : aaNu).slice(0, nMaxIn).map(a => ({ sName: a[0], sUrl: a[1], bExact }));
}

/**
 * DOING: it finds the-word at the-cursor, like the-browser's double-click: letters, digits and
 *   - _ ' . : / ; @ # +
 * INPUT: nCharIn: the-0-based column
 * OUTPUT: the-word ('' none)
 */
function fWordAt(sLineIn, nCharIn) {
  const fIsWord = sCh => !!sCh && (/[\p{L}\p{N}]/u.test(sCh) || "-_'.:/;@#+".includes(sCh));
  const aCh = Array.from(sLineIn);
  // the-column in code points
  let nAt = Array.from(sLineIn.slice(0, nCharIn)).length;
  if (!fIsWord(aCh[nAt]) && fIsWord(aCh[nAt - 1])) nAt--;
  if (!fIsWord(aCh[nAt])) return '';
  let nB = nAt, nE = nAt;
  while (nB > 0 && fIsWord(aCh[nB - 1])) nB--;
  while (nE + 1 < aCh.length && fIsWord(aCh[nE + 1])) nE++;
  return aCh.slice(nB, nE + 1).join('');
}

function fReadJson(sPathIn) {
  return JSON.parse(mFs.readFileSync(sPathIn, 'utf8'));
}

function fNamidxfileFull(sRootIn, sIdxfileIn) {
  return mPath.join(sRootIn, 'dirNamidx', 'dirL' + sIdxfileIn.substring(1, 7), 'namidx.' + sIdxfileIn + '.json');
}

/**
 * DOING: it finds the-namidx-json-file to search a-name-link
 * OUTPUT: name of namidx-file, such as 'lagEngl15omikron'
 */
function fFindNamidxfile(sRootIn, sNameIn, sLagIn, aaNamidxIdxIn) {
  const oFile_Idx = {};
  aaNamidxIdxIn.forEach(a => { if (!a[1].startsWith(';')) oFile_Idx[a[0]] = a[1]; });
  const sCharName = sNameIn.substring(0, 1);
  let sNamidxOut, sNamidxRest;

  for (const sNamidx in oFile_Idx) {
    if (sNamidx.startsWith(sLagIn)) {
      const sIndex = oFile_Idx[sNamidx];
      if (sIndex.indexOf('..') < 0) {
        // index is a-set of chars 'B|b|'
        if (sIndex.indexOf(sCharName) >= 0) { sNamidxOut = sNamidx; break; }
      } else {
        // index is a-sequence of chars 'C..D' or "26000..27000" or "αμ..β"
        const [sIdxFrom, sIdxTo] = sIndex.split('..');
        if (sIdxFrom.length > 1 || sIdxTo.length > 1) {
          if (sNameIn >= sIdxFrom && sNameIn < sIdxTo) { sNamidxOut = sNamidx; break; }
        } else {
          const
            nCharName = sNameIn.codePointAt(0),
            nIdxFrom = Number.isInteger(Number(sIdxFrom)) ? Number(sIdxFrom) : sIdxFrom.codePointAt(0),
            nIdxTo = Number.isInteger(Number(sIdxTo)) ? Number(sIdxTo) : sIdxTo.codePointAt(0);
          if (nCharName >= nIdxFrom && nCharName < nIdxTo) { sNamidxOut = sNamidx; break; }
        }
      }
    }
    // in case where rest-file is reference ('_0')
    if (sNamidx.startsWith(sLagIn + '00')) sNamidxRest = sNamidx;
  }
  if (!sNamidxOut) sNamidxOut = sNamidxRest;
  if (!sNamidxOut.endsWith('_0')) return sNamidxOut;
  return fFindNamidxfile(sRootIn, sNameIn, sLagIn, fReadJson(fNamidxfileFull(sRootIn, sNamidxOut)));
}

/**
 * DOING: it searches for the-names that begin with sNameIn (regex), case insensitive
 * OUTPUT: array of name-link-array [[name, link]]
 */
function fSearchName(sRootIn, sNameIn, sLagIn) {
  const
    aaRoot = fReadJson(mPath.join(sRootIn, 'dirNamidx', 'namidx.lagRoot.json')),
    aJson = fReadJson(fNamidxfileFull(sRootIn, fFindNamidxfile(sRootIn, sNameIn, sLagIn, aaRoot))),
    rName = new RegExp('^' + sNameIn, 'i');
  return aJson.slice(1).filter(a => rName.test(a[0]));
}

/**
 * DOING: it finds the-names '<Fmmn><mark><child>' of a-relation, ONE level only
 * INPUT: sRootIn: worldview-root, oTrigIn: output of fTrigger,
 *   bKeepNumIn: keep the-leading NN_ of the-child (attributeChain shows the-numbers)
 * OUTPUT: array of { sInformal, sRef }, alphabetical
 */
function fFindRelated(sRootIn, oTrigIn, bKeepNumIn = false) {
  const
    sPrefix = oTrigIn.sFmmn + oTrigIn.sMark,
    sMarkChar = oTrigIn.sMark[0], // primary char; a-repeat of it is the-nested variant (/ vs //, ; vs ;;)
    // other relation-markers: a-child starting with one belongs to another relation
    rSep = new RegExp('^[' + ".'/:;@".replace(sMarkChar, '') + ']'),
    oByKey = new Map(); // sKey -> { sInformal, sRef, bOpp }: one entry per target-concept
  fSearchName(sRootIn, fEsc(oTrigIn.sFmmn) + fEsc(oTrigIn.sMark), 'lagEngl').forEach(function (aNu) {
    const sName = aNu[0], sUrl = aNu[1];
    if (!sName.startsWith(sPrefix)) return;
    let sChild = sName.slice(sPrefix.length);
    const nR = sChild.search(/!(⇒|=|~|⇨)/); // cut at main-name/translation/pos/other-main
    if (nR >= 0) sChild = sChild.slice(0, nR);
    sChild = sChild.trim();
    if (!sChild || sChild === oTrigIn.sWord) return;
    if (sChild.indexOf(sMarkChar) >= 0) return; // deeper / nested variant (// or ;;)
    if (rSep.test(sChild)) return;              // starts with another relation-marker
    const
      sHash = sUrl.indexOf('#') >= 0 ? sUrl.slice(sUrl.indexOf('#')) : '',
      sFile = sUrl.split('#')[0],
      // the-!@ reference as written: 'McshCor000002.last.html#idX'
      sRef = sFile.slice(sFile.lastIndexOf('/') + 1).replace(/\.last\.html$/, '') + '.last.html' + sHash,
      // full relation-name (only a-leading NNN_ ordering-number removed)
      sClean = sPrefix + (bKeepNumIn ? sChild : sChild.replace(/^\d+_/, '')),
      // a-parenthetical in the-child names the-opposite, such as 'conceptNo' with opposite
      // 'logo' written 'conceptNo' then '(logo)'; keep that opposite visible in the-list
      bOpp = /\([^)]+\)/.test(sChild),
      // one line per target-concept; opposite-holding relations keep an X/XNo pair. among
      // same-concept aliases prefer the-canonical opposite-bearing name over an-ordered/plain one
      sKey = oTrigIn.bHoldOpp ? (sRef + (sClean.endsWith('No') ? '#No' : '#')) : sRef;
    const oPrev = oByKey.get(sKey);
    // with bKeepNumIn, among same-concept aliases the-numbered one (X'03_y) beats the-plain one (X'y)
    const bNumBetter = bKeepNumIn && oPrev && bOpp === oPrev.bOpp &&
      /^\d+_/.test(sChild) && !/^\d+_/.test(oPrev.sInformal.slice(sPrefix.length));
    if (!oPrev || (bOpp && !oPrev.bOpp) || bNumBetter) oByKey.set(sKey, { sInformal: sClean, sRef, bOpp });
  });
  return [...oByKey.values()]
    .map(oV => ({ sInformal: oV.sInformal, sRef: oV.sRef }))
    .sort((oA, oB) => oA.sInformal.localeCompare(oB.sInformal));
}

/**
 * DOING: it creates the-lines to insert under a-trigger-line
 * OUTPUT: array of lines: '---' separator, then the-findings, each with <br> in front
 */
function fFormatLines(aoIn, sIndentIn) {
  const aBody = aoIn.length === 0 ? ['* ?? (no finding)'] : aoIn.map(o => '* ' + o.sInformal + '!@' + o.sRef + ',');
  return ['---'].concat(aBody).map(s => sIndentIn + '<br>' + s);
}

module.exports = { fSearchFor, fSearchLines, fTrigger, fParaIdAt, fRefOfLine, fLinkAt, fQueryClean, fQueryFirst, fQueryList, fWordAt, fGenericName, fNameRef, fGenericsOfTree, fGntrChain, fAttrChain, fAttrFlat, fGenericChain, fFindRelated, fFormatLines, fNumSpace };
