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
  // 01_attribute: "<Fmmn>'attributeInherited" (only the-inherited), "<Fmmn>'attributeOwn" (as 'attribute')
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
    if (oRel.sWord === 'attributeOwn') return { sFmmn: aM[1], sMark: "'", sWord: 'attribute', bHoldOpp: true };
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
 * DOING: it computes the-generic-chain of a-'...entity:generic' line up to entity:
 *   Node port of fGntrChainInsert of Mcsmgr/mMcsh2.js, lines to write in the-source.
 * INPUT:
 *  - sRootIn: worldview-root, sStemIn: current page,
 *  - aLineIn: lines of the-current document, nLineIn: 0-based clicked line,
 *  - fTextIn: path -> text of a-page (an-open document may hold unsaved text)
 * OUTPUT: array of lines without indent and <br>; null if the-line is not in a-generic-tree
 */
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

function fGntrChain(sRootIn, sStemIn, aLineIn, nLineIn, fTextIn) {
  const sEntTop = 'entity:generic (the-most-generic)';
  // the-paragraph and the-'===' above the-clicked line
  let nSep = -1, nP = nLineIn;
  for (; nP >= 0 && !/<p\s[^>]*id="/.test(aLineIn[nP]); nP--) {
    if (nSep < 0 && /^\s*<br>===\s*$/.test(aLineIn[nP])) nSep = nP;
  }
  const aMP = nP >= 0 ? aLineIn[nP].match(/<p\s[^>]*id="([^"]+)"/) : null;
  if (!aMP || !aMP[1].endsWith('gntr')) return null;

  const
    { fGntrOfLine } = fGntrFinder(sRootIn, fTextIn),
    fClean = s => s.replace(/^\*\s*/, '').replace(/,\s*$/, ''),
    // 'entity' ALONE ('entity,', 'entity!@..', '...entity:generic'), NOT 'entity.model!@..' (mMcsh2.js.27-12-0)
    fIsEntity = fIsEnt,
    oSeen = new Set([sStemIn + '#' + aMP[1]]),
    aOut = ['* ==='];
  const fAdd = s => aOut.push('* ' + s + ',');

  // the-first generic line after '===' of a-gntr-paragraph
  function fLevel1(aLine) {
    const n = aLine.indexOf('===');
    return n < 0 ? '' : (aLine.slice(n + 1).find(s => s.startsWith('*')) || '');
  }

  let sLine = '', sStemBase = sStemIn;
  if (nSep >= 0) {
    const aGroup = aLineIn.slice(nSep + 1, nLineIn).map(s => s.replace(/^\s*<br>/, '').trim());
    sLine = aGroup.find(s => s.startsWith('*')) || '===';
  }
  if (sLine.startsWith('*') && !fIsEntity(sLine)) fAdd(fClean(sLine));
  for (let n = 0; n < 30 && sLine.startsWith('*') && !fIsEntity(sLine); n++) {
    if (!fClean(sLine)) { fAdd('?? (empty generic line in ' + sStemBase + ')'); break; }
    const o = fGntrOfLine(sLine, sStemBase);
    if (!o) { fAdd((n > 0 ? fClean(sLine) + ' ' : '') + '?? (no generic-tree found)'); break; }
    if (oSeen.has(o.sStem + '#' + o.sId)) { fAdd('?? cycle at ' + o.sId); break; }
    oSeen.add(o.sStem + '#' + o.sId);
    if (n > 0) {
      // the-name of the-reached gntr: its first line '* McshEngl.X:generic,'
      const mN = (o.aLine.find(s => /McshEngl\.\S+:generic/.test(s)) || '').match(/McshEngl\.(\S+:generic)/);
      fAdd((mN ? mN[1] : o.sId).replace(/,$/, ''));
    }
    sLine = fLevel1(o.aLine);
    sStemBase = o.sStem;
  }
  if (fIsEntity(sLine) || sLine === '===') fAdd(sEntTop);
  return aOut;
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
 *   the-generics of Fmmn breadth-first over ALL its generic-chains, a-'=== level N:' group per
 *   distance, each '* X:generic!@ref,'; a-generic reached twice is shown once; entity is LAST.
 * INPUT: sRootIn: worldview-root, sFmmnIn: 'relation', fTextIn: path -> text of a-page
 * OUTPUT: array of lines without indent and <br> (under a-'---' the-caller writes)
 */
function fGenericChain(sRootIn, sFmmnIn, fTextIn) {
  const
    { fPageText, fGntrOfRef, fGntrOfLine } = fGntrFinder(sRootIn, fTextIn),
    aOut = [], aTail = [];
  const fGntrOfName = (sNameIn) => {
    const sRef = fNameRef(sRootIn, sNameIn);
    if (!sRef) return null;
    const aR = sRef.split('#');
    return fGntrOfRef(aR[0], aR[1] || 'idOverview');
  };
  // '* X:generic!@stem.last.html#id,': the-gntr id minus 'gntr', or idOverview (a-file-concept)
  function fLineOfGntr(oGIn) {
    const
      aN = ((oGIn.aLine || []).find(s => /McshEngl\.\S+:generic/.test(s)) || '').match(/McshEngl\.(\S+?):generic/),
      sId = oGIn.sId.replace(/gntr$/, ''), sText = fPageText(oGIn.sStem) || '';
    return '* ' + (aN ? aN[1] : oGIn.sId) + ':generic!@' + oGIn.sStem + '.last.html' +
      (sId && sText.indexOf('id="' + sId + '"') >= 0 ? '#' + sId : '#idOverview') + ',';
  }
  const oStart = fGntrOfName(sFmmnIn + ':generic');
  if (!oStart) return ['* ?? (no generic-tree for ' + sFmmnIn + ')'];
  const oSetSeen = new Set([oStart.sStem + '#' + oStart.sId]);
  let aoCurrent = fGroups(oStart.aLine || []).map(sL => ({ sLine: sL, sStemBase: oStart.sStem })), bEntity = false;
  for (let n = 0; n < 30 && aoCurrent.length; n++) {
    const aoNext = [], aLevel = [];
    for (const oItem of aoCurrent) {
      if (fIsEnt(oItem.sLine)) { bEntity = true; continue; }
      const oG = fGntrOfLine(oItem.sLine, oItem.sStemBase);
      if (!oG) { aTail.push('* ?? (no generic-tree for ' + oItem.sLine.replace(/^\*\s*/, '').replace(/,\s*$/, '') + ')'); continue; }
      const sKey = oG.sStem + '#' + oG.sId;
      if (oSetSeen.has(sKey)) continue;
      oSetSeen.add(sKey);
      aLevel.push(fLineOfGntr(oG));
      fGroups(oG.aLine || []).forEach(sL => aoNext.push({ sLine: sL, sStemBase: oG.sStem }));
    }
    if (aLevel.length) aOut.push('=== level ' + (n + 1) + ':', ...aLevel);
    aoCurrent = aoNext;
  }
  if (bEntity) {
    const oEnt = fGntrOfName('entity:generic');
    if (oEnt && !oSetSeen.has(oEnt.sStem + '#' + oEnt.sId)) aOut.push('=== the-most-generic:', fLineOfGntr(oEnt));
  }
  return aOut.concat(aTail, ['===']);
}

/**
 * DOING: the-lines of "<Fmmn>'attributeChain" (bFlatIn false) or of "<Fmmn>'attribute" (bFlatIn true):
 *   Node port of fAttrChain of mMcsh2.js. Per generic up ALL its generic-chains (every '==='
 *   group, breadth-first, entity last), the-NUMBERED direct attributes it ADDS:
 *   - the-own attributes are-not shown, but they override;
 *   - the-key of an-attribute is its NUMBER (NN_), NOT its name; nearer wins: an-overridden one
 *     is shown as '* G'NN_x!@ref → S'NN_y,' when the-name differs;
 *   - X'y.z (a-specific of an-attribute), unnumbered attributes and X'NN_last are-not listed.
 *   bFlatIn: ONE list of the-numbered attributes, own and inherited, 01, 02, .. (nearer wins),
 *   then the-other own attributes, alphabetical.
 *   bInhOnlyIn ("<Fmmn>'attributeInherited", X'NN_last_inherited): ONLY the-inherited numbered ones.
 * INPUT: sRootIn: worldview-root, sFmmnIn: 'Mindview', fTextIn: path -> text of a-page
 * OUTPUT: array of lines without indent and <br> (under a-'---' the-caller writes)
 */
function fAttrChain(sRootIn, sFmmnIn, bFlatIn, fTextIn, bInhOnlyIn = false) {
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
  // the-level of a-reached generic-tree: its name is its first line '* McshEngl.X:generic,'
  function fAddGntr(oGIn) {
    const aN = ((oGIn.aLine || []).find(s => /McshEngl\.\S+:generic/.test(s)) || '').match(/McshEngl\.(\S+):generic/);
    if (aN) fAddLevel('=== inherited from ' + aN[1] + ':generic!@' + fRefOfGntr(oGIn), fAttrOf(aN[1]));
  }
  const fGntrOfName = (sNameIn) => {
    const sRef = fNameRef(sRootIn, sNameIn);
    if (!sRef) return null;
    const aR = sRef.split('#');
    return fGntrOfRef(aR[0], aR[1] || 'idOverview');
  };

  // the-own numbers override, NOT shown
  fAddLevel('', fAttrOf(sFmmnIn));
  const oStart = fGntrOfName(sFmmnIn + ':generic');
  if (!oStart) aTail.push('* ?? (no generic-tree for ' + sFmmnIn + ')');
  else {
    // breadth-first over ALL the-generics, so nearer levels come first and win the-numbers;
    //   a-generic reached twice is shown once; entity is shown LAST
    const oSetSeen = new Set([oStart.sStem + '#' + oStart.sId]);
    let aoCurrent = fGroups(oStart.aLine || []).map(sL => ({ sLine: sL, sStemBase: oStart.sStem })), bEntity = false;
    for (let n = 0; n < 30 && aoCurrent.length; n++) {
      const aoNext = [];
      for (const oItem of aoCurrent) {
        if (fIsEnt(oItem.sLine)) { bEntity = true; continue; }
        const oG = fGntrOfLine(oItem.sLine, oItem.sStemBase);
        if (!oG) { aTail.push('* ?? (no generic-tree for ' + oItem.sLine.replace(/^\*\s*/, '').replace(/,\s*$/, '') + ')'); continue; }
        const sKey = oG.sStem + '#' + oG.sId;
        if (oSetSeen.has(sKey)) continue;
        oSetSeen.add(sKey);
        fAddGntr(oG);
        fGroups(oG.aLine || []).forEach(sL => aoNext.push({ sLine: sL, sStemBase: oG.sStem }));
      }
      aoCurrent = aoNext;
    }
    if (bEntity) {
      const oEnt = fGntrOfName('entity:generic');
      if (oEnt && !oSetSeen.has(oEnt.sStem + '#' + oEnt.sId)) fAddGntr(oEnt);
    }
  }

  const fLine = oA => '* ' + oA.sInformal + '!@' + oA.sRef + ',';
  if (bInhOnlyIn) {
    // X'attributeInherited (X'NN_last_inherited): ONLY the-numbers its generics give (an-own one that
    //   refines it is inherited too), each by the-nearest generic; a-count on the-separator
    const oMapInh = new Map();
    aoLevel.forEach(oL => oL.aoAttr.forEach(oA => { if (!oMapInh.has(oA.nNum)) oMapInh.set(oA.nNum, oA); }));
    const aoInh = [...oMapInh.values()].sort((oA, oB) => oA.nNum - oB.nNum);
    return ['--- ' + aoInh.length + ' inherited'].concat(aoInh.length ? aoInh.map(fLine) : ['* (nothing inherited)'], aTail);
  }
  if (bFlatIn) {
    const
      aoNum = [...oMapNum.values()].sort((oA, oB) => oA.nNum - oB.nNum),
      oSetRefNum = new Set(aoNum.map(oA => oA.sRef)),
      aoOther = fFindRelated(sRootIn, { sFmmn: sFmmnIn, sMark: "'", sWord: 'attribute', bHoldOpp: true })
        .filter(oA => !oSetRefNum.has(oA.sRef) && !/'(attributeChain|last)$/.test(oA.sInformal));
    return aoNum.map(fLine).concat(aTail, aoOther.map(fLine));
  }
  // ordered 01, 02, ..: the-generics from the-farthest (entity) to the-nearest; a-closing '==='
  const aOut = [];
  aoLevel.slice().reverse().forEach(function (oL) {
    aOut.push(oL.sHead);
    if (oL.aoAttr.length === 0) aOut.push('* (nothing added)');
    oL.aoAttr.forEach(function (oA) {
      // the-arrow only when the-nearer one renames it (NOT for the-same NN_name)
      const bRename = oA.oBy && oA.oBy.sChild !== oA.sChild;
      aOut.push('* ' + oA.sInformal + '!@' + oA.sRef + (bRename ? ' → ' + oA.oBy.sInformal : '') + ',');
    });
  });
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
  const sTerm = String(sTermIn ?? '');
  if (!sTerm) return null;
  const aNu = fSearchName(sRootIn, fEsc(sTerm), 'lagEngl').find(a => a[0] === sTerm ||
    (a[0].startsWith(sTerm) && "'.:/;!-@".includes(a[0].charAt(sTerm.length))));
  return aNu ? { sName: aNu[0], sUrl: aNu[1] } : null;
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

module.exports = { fSearchFor, fSearchLines, fTrigger, fParaIdAt, fRefOfLine, fLinkAt, fQueryClean, fQueryFirst, fWordAt, fGenericName, fNameRef, fGenericsOfTree, fGntrChain, fAttrChain, fGenericChain, fFindRelated, fFormatLines };
