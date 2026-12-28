#!/usr/bin/env node
/*
 * inheritEdit.mjs - the-edits of edit/inheritance (mcsh-visual): renumber, generalize, show-inherited
 * The MIT License (MIT)
 *
 * Copyright (c) 2026 Kaseluris.Nikos.1959 (humnSngu)
 * kaseluris.nikos@gmail.com
 * https://synagonism.net/
 *
 * DOING: it uses the-inheritance model of inheritMcsh.mjs (the-generic chains, the-number space,
 *   the-matching of attributes) and its fixes (titles, followers, order, names, NN_last):
 *   - show: the-numbered attributes a-concept inherits, and which it writes itself;
 *   - renumber: "05_x of M" → 03: x takes 03, the-old 03 04 shift to 04 05 (a-move), the-sections
 *     go in the-new order, the-specifics that inherit these numbers follow;
 *   - generalize: "x of S" is COPIED to a-generic G of S as "NN_x of G" (the-next number of G);
 *     S keeps its section, numbered NN_ (its own refinement); the-own numbers of G's specifics shift.
 *   - number-own | number-generic | last | reorder | delete-empty: the-inheritMcsh fixes of ONE concept
 *     (OWNNONUM+OWNNUM | NONUM+WRONGNUM | LAST | ORDER | EMPTY), the-specifics follow;
 *   - specialize: an-inherited attribute G'NN_x written into the-concept as "NN_x of C";
 *   - rename: an-attribute word, in the-attribute and the-specifics that inherit it;
 *   - go-generic | go-specific: the-targets to go to.
 *   The-plan-… ops write nothing: they say what the-edit will do.
 * INPUT: <sNameDir> --op <op> --file McshDir000000 --id idX (a-section or an-element of it)
 *   [--to NN] [--gen file#id] [--word w]
 * OUTPUT: one JSON line on stdout { bOk, sWhy?, … }; the-edits also in dirValid/inheritEdit.txt.
 */

import moFs from 'fs'
import moPath from 'path'
import { fileURLToPath } from 'url'
import { fFindFile_all, fReadFile, fCheck, fFixableNum, fApplyFix, fApplyOrder, fApplyLast, fApplyLastInh, fDeleteEmpty,
  fCheckTitleName, fApplyTitleName, fFindBlock, fNumKey, fIsSub } from './inheritMcsh.mjs'

const
  aVersion = [
    'inheritEdit.mjs.0-15-0.2026-12-28: h7,h8,h9-titles are read and written as the-h1..h6 (as inheritMcsh.mjs 0-41-0); before, a-copy or a-new attribute stopped at h6',
    'inheritEdit.mjs.0-14-1.2026-12-22: specialize of the-last inherited attribute: the-new section takes the-place and the-marker (LAST_INHERITED) of its link-stub, NOT both (info\'19_environment)',
    'inheritEdit.mjs.0-14-0.2026-12-09: renumber --to 00: an-own attribute goes out of the-numbering, into the-MISC-ATTRIBUTE of its concept (created after the-last numbered), "word-hyphens of F", its names F\'word; the-same for its copies in the-specifics; the-own numbers after it close up, in the-specifics too',
    'inheritEdit.mjs.0-13-2.2026-12-08: fFollow: an-attribute inherited when the-follow starts is NOT shifted as own in a-pass in between (two generics with the-same number for a-moment: FctgEmotingWanting 11_human → 13_, now → 09_); an-attribute the-follow moved follows its WRONGNUM again',
    'inheritEdit.mjs.0-13-1.2026-12-08: specialize of an-inherited 01_attribute: id Xattr, and the-attribute markers in its description:: (X\'attributeInherited … X;child), as edit/insert/concept/01_attribute',
    'inheritEdit.mjs.0-13-0.2026-12-07: --op reorder-file | plan-reorder-file --file X: the-reorder of EVERY concept of the-file with numbered attributes (validate-file fix fills the-gaps)',
    'inheritEdit.mjs.0-12-0.2026-12-05: SUB-NUMBERS: renumber --to 09a puts an-own attribute right after 09 (and back to NN); renumber and reorder number the-own ones in groups (fOwnGroup, fNumberOwnGroup): plain NN after the-chain, a, b, c .. per base, a-moved base takes its subs; a-join has none',
    'inheritEdit.mjs.0-11-8.2026-12-05: the-plan of specialize: titles only, "generic title" → "new title"',
    'inheritEdit.mjs.0-11-7.2026-12-05: the-plan of last-update: a-marker change is "old title" → "new title" (fMarkChange)',
    'inheritEdit.mjs.0-11-6.2026-12-05: the-plan of delete-empty shows the-title of the-generic attribute too',
    'inheritEdit.mjs.0-11-5.2026-12-05: the-plan of specialize-join: "generic title" (G\'NN_word) → "new title"',
    'inheritEdit.mjs.0-11-4.2026-12-05: the-plan of generalize: "old title" → "new title" copied to G',
    'inheritEdit.mjs.0-11-3.2026-12-05: specialize shows the-title of the-generic attribute (the-plan; show gives sTitleGen)',
    'inheritEdit.mjs.0-11-2.2026-12-05: the-plan of reorder shows the-titles of the-sections that move (was their numbers)',
    'inheritEdit.mjs.0-11-1.2026-12-05: the-plans of renumber, number-own, number-generic, reorder show the-old title and the-new one ("user of X" → "23_user of X")',
    'inheritEdit.mjs.0-11-0.2026-12-02: rename: a-follower is an-attribute whose OWN match leads to the-renamed one (NOT one of a-nearer generic with the-same word: Sngulagu 12_evaluation is Hnmdlago\'s); a-follower with another word gets only its names X\'old → X\'new',
    'inheritEdit.mjs.0-10-0.2026-12-02: rename of an-inherited attribute asks --scope: origin (the-same word only: from the-generic, the-whole tree) or here (this concept and its specifics, it keeps X\'old as a-name to still match); a-name line made twice is removed',
    'inheritEdit.mjs.0-9-0.2026-12-02: rename of an-inherited attribute with the-SAME word as its generic\'s goes up to the-origin of the-word and renames there and in every specific (from any specific); another word is still refused; numbered titles get "_"',
    'inheritEdit.mjs.0-8-2.2026-12-02: renumber, reorder, number-own, number-from-generic, rename, generalize (fFollow) move the-markers (LAST_INHERITED) (LAST_OWN) of the-touched concepts to the-new last',
    'inheritEdit.mjs.0-8-1.2026-12-02: Main → Fmmn in names (sFmmn, oMapFmmn, fCheckFmmnX …) and main-name → Fmmn in messages and comments',
    'inheritEdit.mjs.0-8-0.2026-12-02: last (last-update) writes the-TOC markers (LAST_INHERITED) (LAST_OWN) of the-concept too',
    'inheritEdit.mjs.0-6-2.2026-11-29: Mmn → Fmmn in comments',
    'inheritEdit.mjs.0-6-1.2026-11-26: the-concept of an-attribute with its own attributes is itself (Hnmdlogo, NOT its whole Hnmdlago)',
    'inheritEdit.mjs.0-7-0.2026-11-30: specialize-join says WHY a-concept is not a-join: its written generics, and one already in the-chain of another (preconcept: system in Braininfo)',
    'inheritEdit.mjs.0-6-0.2026-11-26: reorder: the-numbers the-same or with gaps → consecutive; a-name with another number than its title → renamed; then the-order and NN_last',
    'inheritEdit.mjs.0-5-0.2026-11-26: renumber in a-join: ALL its numbers are its own (inherited too); an-inherited attribute it does NOT write in the-shift is written (specialize) at its new number',
    'inheritEdit.mjs.0-4-0.2026-11-26: specialize-join: every renumbered attribute of a-join it does NOT write, written (specialize), then its Mmn\'NN_last',
    'inheritEdit.mjs.0-3-0.2026-11-26: the-number-space of a-concept (oRes.fFindNumSpace(oNode)): a-join of 2+ generics loses nothing; the-numbers are oSpace.sNum',
    'inheritEdit.mjs.0-2-0.2026-11-25: number-own, number-generic, last, reorder, delete-empty (one concept), specialize, rename, go-generic, go-specific',
    'inheritEdit.mjs.0-1-0.2026-11-25: creation: show, renumber (a-move, specifics follow), generalize (a-copy to the-generic)'
  ],
  sDirScript = moPath.dirname(fileURLToPath(import.meta.url))

const fNum2 = nIn => String(nIn).padStart(2, '0');
// a-plan line: the-old title and the-new one with its new NN_ ("user of X" → "23_user of X")
const fChangeNum = (sTitleIn, sNumNewIn) => `"${sTitleIn}" → "${sNumNewIn}_${sTitleIn.replace(/^\d{2,3}[a-z]?_/, '')}"`;
// a-title with its marker (LAST_INHERITED) (LAST_OWN) (OWN) added or removed, as fApplyLastInh edits it
const fTitleMark = (sTitleIn, sMarkIn, bAddIn) => {
  const rStrip = sMarkIn === 'LAST_OWN' ? /\s\(LAST_OWN\)/g : sMarkIn === 'OWN' ? /\s\(OWN\)/g : /\s\((?:last_inherited|LAST_INHERITED)\)/g;
  const sOut = sTitleIn.replace(rStrip, '');
  return bAddIn ? sOut.replace(/^(\s*\d{2,3}[a-z]?_[^\s(<]+)/, `$1 (${sMarkIn})`) : sOut;
};
// the-plan lines of a-marker issue (INH-LASTINH, INH-LASTOWN): "old title" → "new title", a-stub added or deleted
function fMarkChange(oIssueIn) {
  const sMark = oIssueIn.sMark ?? 'LAST_INHERITED';
  const aOut = [];
  const oStub = oIssueIn.oStub;
  for (const oM of oIssueIn.aoDel) {
    if (oM.bLastInhStub && sMark === 'LAST_INHERITED') {
      if (!oStub) aOut.push(`delete the link-stub "${oM.sTitle}"`);
    } else aOut.push(`"${oM.sTitle}" → "${fTitleMark(oM.sTitle, sMark, false)}"`);
  }
  if (oIssueIn.oSpec) aOut.push(`"${oIssueIn.oSpec.sTitle}" → "${fTitleMark(oIssueIn.oSpec.sTitle, sMark, true)}"`);
  if (oStub) {
    const oOld = oIssueIn.aoDel.find(oM => oM.bLastInhStub);
    const sWhere = `${oStub.oBefore ? 'before' : 'after'} "${(oStub.oBefore ?? oStub.oAfter).sTitle}"`;
    aOut.push(oOld ? `the link-stub "${oOld.sTitle}" → "${oStub.sTitle}" ${sWhere}` : `add the link-stub "${oStub.sTitle}" ${sWhere}`);
  }
  return aOut.length ? aOut : [oIssueIn.sLabel];
}
// a-formal-name has "_" for space and hyphen (MvrwName01_formal), NOT inside {…} (…)
const fFormal = sIn => String(sIn).trim().split(/(\{[^}]*\}|\([^)]*\))/)
  .map((sPart, nI) => nI % 2 ? sPart : sPart.replace(/&#32;|\s+/g, '_').replace(/-/g, '_')).join('');
const fEsc = sIn => sIn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** OUTPUT: { aoFile, oRes, ooFile } the-whole worldview read and checked. */
function fRead(sRootIn) {
  const aoFile = fFindFile_all(sRootIn).map(fReadFile);
  const oRes = fCheck(aoFile, 3);
  const ooFile = {};
  for (const oFile of aoFile) ooFile[oFile.sNameShort] = oFile;
  return { aoFile, oRes, ooFile };
}

/** OUTPUT: the-node of a-section (or of the-section of an-element) of a-file, or null. */
function fFindNode(ooFileIn, sFileIn, sIdIn) {
  const oFile = ooFileIn[String(sFileIn).replace(/\.last\.html$/, '')];
  if (!oFile) return null;
  const sIdSect = oFile.oNodeById[sIdIn] ? sIdIn : oFile.oSectByElmtId[sIdIn];
  return sIdSect ? oFile.oNodeById[sIdSect] : null;
}

/** OUTPUT: the-attribute section at a-node: itself or its innermost whole that is one (NOT a-tree). */
function fFindAttr(oNodeIn) {
  for (let oN = oNodeIn, nI = 0; oN && nI < 30; oN = oN.oWholeNode, nI++) {
    if (oN.bAttr && !oN.bTree) return oN;
  }
  return null;
}

/** OUTPUT: the-concept at a-node: a-tree → its whole; an-attribute → its whole (the-concept it describes). */
function fFindConcept(oNodeIn) {
  let oN = oNodeIn;
  while (oN && oN.bTree && oN.oWholeNode) oN = oN.oWholeNode;
  // an-attribute that has its own attributes is a-concept too (05_output of Hnmdlago = Hnmdlogo, with
  //   04_part of Hnmdlogo …): it stays; else its whole
  if (oN && oN.bAttr && oN.oWholeNode && !oN.aoChild.some(oA => oA.bAttr && !oA.bTree)) oN = oN.oWholeNode;
  return oN;
}

const fLabelNode = oN => `${oN.sNameShort}:${oN.nLine} "${oN.sTitle}"`;
const fNumbered = oC => oC.bAttr && oC.sNum && !oC.bTree;

// ── show ─────────────────────────────────────────────────────────────────────
function fShow(oW, oNodeIn) {
  const oC = fFindConcept(oNodeIn);
  const aoChain = oW.oRes.fFindChain(oC);
  const aoSpace = oW.oRes.fFindNumSpace(oC);
  const fPath = oN => oW.ooFile[oN.sNameShort].sPath;
  const oSetOwnMatched = new Set();
  const aoItem = aoSpace.map(({ oGen, oGenAttr, sNum }) => {
    const oOwn = oC.aoChild.find(oA => oA.bAttr && !oA.bTree && oW.oRes.fMatchAttr(oA, [{ oGen, oGenAttr }]));
    if (oOwn) oSetOwnMatched.add(oOwn);
    return { sNum, sWord: oGenAttr.sAttrWord, sGen: oGen.sFmmn || oGen.sTitle,
      sPathGen: fPath(oGenAttr), sIdGen: oGenAttr.sId, sTitleGen: oGenAttr.sTitle,
      sPathOwn: oOwn ? fPath(oOwn) : '', sIdOwn: oOwn ? oOwn.sId : '', sTitleOwn: oOwn ? oOwn.sTitle : '' };
  });
  // the-own attributes of the-concept, NOT inherited
  for (const oA of oC.aoChild) {
    if (!oA.bAttr || oA.bTree || oSetOwnMatched.has(oA)) continue;
    aoItem.push({ sNum: oA.sNum ?? '', sWord: oA.sAttrWord, sGen: '', sPathGen: '', sIdGen: '',
      sPathOwn: fPath(oA), sIdOwn: oA.sId, sTitleOwn: oA.sTitle });
  }
  aoItem.sort((oA, oB) => (oA.sNum || '99') .localeCompare(oB.sNum || '99'));
  return { bOk: true, sConcept: oC.sFmmn || oC.sTitle, aChain: aoChain.map(oG => oG.sFmmn || oG.sTitle), aoItem };
}

// ── renumber ─────────────────────────────────────────────────────────────────
/**
 * OUTPUT: { oAttr, oConcept, aoShift [{oAttr, sNumNew}] } | { sWhy }.
 *   ONLY the-own numbers of a-concept move (after its chain's last): an-inherited number is its generic's.
 */
function fPlanRenumber(oW, oNodeIn, sToIn) {
  const oAttr = fFindAttr(oNodeIn);
  if (!oAttr || !oAttr.sNum) return { sWhy: 'no numbered attribute "NN_x of M" here' };
  const oC = oAttr.oWholeNode;
  const aoSpace = oW.oRes.fFindNumSpace(oC);
  if (aoSpace.bJoin) {
    if (/^0{1,3}$/.test(String(sToIn).trim())) {
      const oInhJ = oW.oRes.fMatchAttr(oAttr, aoSpace);
      if (oInhJ) return { sWhy: `"${oAttr.sTitle}" is inherited (${oInhJ.oGen.sFmmn || oInhJ.oGen.sTitle}'${oInhJ.oGenAttr.sNum}_${oInhJ.oGenAttr.sAttrWord}): only an-own attribute of a join goes to MISC-ATTRIBUTE` };
      return fPlanToMisc(oW, oAttr, oC, aoSpace);
    }
    if (fIsSub(oAttr.sNum) || /[a-z]$/i.test(String(sToIn).trim())) return { sWhy: `${oC.sFmmn || oC.sTitle} is a join: it numbers its attributes itself, no sub-numbers` };
    return fPlanRenumberJoin(oW, oAttr, oC, aoSpace, sToIn);
  }
  const oInh = oW.oRes.fMatchAttr(oAttr, aoSpace);
  if (oInh) return { sWhy: `"${oAttr.sTitle}" is inherited: its number is of ${oInh.oGen.sFmmn || oInh.oGen.sTitle}'${oInh.oGenAttr.sNum}_${oInh.oGenAttr.sAttrWord} (${oInh.oGenAttr.sNameShort}): renumber it there` };
  if (/^0{1,3}$/.test(String(sToIn).trim())) return fPlanToMisc(oW, oAttr, oC, aoSpace);
  const aTo = /^(\d{1,3})([a-z]?)$/.exec(String(sToIn).trim().toLowerCase());
  if (!aTo) return { sWhy: `"${sToIn}": a number NN, or a sub-number NNa` };
  const sTo = fNum2(Number(aTo[1])) + aTo[2];
  if (sTo === oAttr.sNum) return { sWhy: `"${oAttr.sTitle}" has ${sTo} already` };
  const oG = fOwnGroup(oW, oC, aoSpace);
  // out of its group
  const aoFrom = fIsSub(oAttr.sNum) ? oG.ooSub[oAttr.sNum.slice(0, -1)] : oG.aoPlain;
  aoFrom.splice(aoFrom.indexOf(oAttr), 1);
  if (aTo[2]) {
    // into the-sub-numbers of a-base: an-inherited number, or an-own plain one (NOT itself)
    const sBase = sTo.slice(0, -1);
    const bBase = aoSpace.some(oE => oE.sNum === sBase) || oG.aoPlain.some(oA => oA.sNum === sBase);
    if (!bBase) return { sWhy: `no attribute ${sBase}_ in ${oC.sFmmn || oC.sTitle} (inherited or own) to put ${sTo} after` };
    if (Object.keys(oG.ooSub).includes(oAttr.sNum) && oG.ooSub[oAttr.sNum].length) {
      return { sWhy: `"${oAttr.sTitle}" has sub-numbers ${oG.ooSub[oAttr.sNum].map(oA => oA.sNum).join(' ')}: move them first` };
    }
    const aoTo = oG.ooSub[sBase] ??= [];
    const nAt = aTo[2].charCodeAt(0) - 97;
    if (nAt > aoTo.length) return { sWhy: `the sub-number must be ${sBase}a..${sBase}${String.fromCharCode(97 + aoTo.length)}` };
    aoTo.splice(nAt, 0, oAttr);
  } else {
    const nAt = Number(aTo[1]) - oG.nChainLast - 1;
    if (!(nAt >= 0 && nAt <= oG.aoPlain.length)) {
      return { sWhy: `the-number must be ${fNum2(oG.nChainLast + 1)}..${fNum2(oG.nChainLast + oG.aoPlain.length + 1)}` +
        (oG.nChainLast ? ` (01..${fNum2(oG.nChainLast)} are inherited), or a sub-number NNa` : '') };
    }
    oG.aoPlain.splice(nAt, 0, oAttr);
  }
  const aoShift = fNumberOwnGroup(oG);
  if (!aoShift.length) return { sWhy: `"${oAttr.sTitle}" has its place already` };
  return { oAttr, oConcept: oC, aoShift };
}

/**
 * OUTPUT: the-own numbered attributes of a-concept (NOT a-join), in groups:
 *   { nChainLast, aoPlain: the-own NN after the-chain, by number; ooSub: base → its sub-numbers 09a 09b, by number;
 *     oBaseOld: an-own plain attribute → its number now (its subs follow it) }
 */
function fOwnGroup(oW, oCIn, aoSpaceIn) {
  const nChainLast = Math.floor(Math.max(0, ...aoSpaceIn.map(oS => fNumKey(oS.sNum))));
  const aoOwn = oCIn.aoChild.filter(oA => fNumbered(oA) && !oW.oRes.fMatchAttr(oA, aoSpaceIn))
    .map((oA, nI) => ({ oA, nI })).sort((oX, oY) => fNumKey(oX.oA.sNum) - fNumKey(oY.oA.sNum) || oX.nI - oY.nI).map(oX => oX.oA);
  const aoPlain = aoOwn.filter(oA => !fIsSub(oA.sNum));
  const ooSub = {};
  for (const oA of aoOwn.filter(oA2 => fIsSub(oA2.sNum))) (ooSub[oA.sNum.slice(0, -1)] ??= []).push(oA);
  return { nChainLast, aoPlain, ooSub, oBaseOld: new Map(aoPlain.map(oA => [oA, oA.sNum])) };
}

/**
 * OUTPUT: [{ oAttr, sNumNew }]: the-own plain numbers chain-last+1, +2, .. in their group order; the-subs of
 *   a-base a, b, c .. in their order, their base renumbered with it (21a follows 21 → 22: 22a).
 */
function fNumberOwnGroup(oGIn) {
  const aoShift = [];
  const fSet = (oA, sNew) => { if (oA.sNum !== sNew) aoShift.push({ oAttr: oA, sNumNew: sNew }); };
  const oBaseNew = new Map();
  oGIn.aoPlain.forEach((oA, nI) => {
    const sNew = fNum2(oGIn.nChainLast + 1 + nI);
    oBaseNew.set(oGIn.oBaseOld.get(oA) ?? oA.sNum, sNew);
    fSet(oA, sNew);
  });
  for (const [sBase, aoSub] of Object.entries(oGIn.ooSub)) {
    // an-own plain base moves its subs with it; a-base that was NOT an-own plain number (inherited) stays
    const sBaseNew = [...oGIn.oBaseOld.values()].includes(sBase) ? oBaseNew.get(sBase) ?? sBase : sBase;
    aoSub.forEach((oA, nI) => fSet(oA, sBaseNew + String.fromCharCode(97 + nI)));
  }
  return aoShift;
}

/**
 * OUTPUT: as fPlanRenumber, for a-join: its numbers 01..last are ALL its own (it numbers its union), so any of
 *   its attributes moves to any of them; the-others in between shift by one; aoWrite [{ oE, sNumNew }]: the-inherited
 *   ones in the-shift it does NOT write: they are written (specialize) at their new number.
 */
function fPlanRenumberJoin(oW, oAttr, oC, aoSpace, sToIn) {
  const fWritten = oE => oC.aoChild.find(oA => fNumbered(oA) && oW.oRes.fMatchAttr(oA, [oE]));
  // the-numbers of the-join: its numbered attributes, and the-inherited ones it does NOT write
  const aoItem = oC.aoChild.filter(oA => fNumbered(oA) && !fIsSub(oA.sNum)).map(oA => ({ oA, nNum: Number(oA.sNum) }));
  for (const oE of aoSpace) if (!fWritten(oE)) aoItem.push({ oE, nNum: Number(oE.sNum) });
  const nLast = Math.max(...aoItem.map(oI => oI.nNum));
  const nFrom = Number(oAttr.sNum), nTo = Number(sToIn);
  if (!(nTo >= 1 && nTo <= nLast)) return { sWhy: `the-number must be 01..${fNum2(nLast)} (the-numbers of the-join ${oC.sFmmn || oC.sTitle})` };
  if (nTo === nFrom) return { sWhy: `"${oAttr.sTitle}" has ${fNum2(nTo)} already` };
  const aoShift = [{ oAttr, sNumNew: fNum2(nTo) }], aoWrite = [];
  for (const oI of aoItem) {
    if (oI.oA === oAttr) continue;
    let nNew = 0;
    if (nTo < nFrom && oI.nNum >= nTo && oI.nNum < nFrom) nNew = oI.nNum + 1;
    if (nTo > nFrom && oI.nNum > nFrom && oI.nNum <= nTo) nNew = oI.nNum - 1;
    if (!nNew) continue;
    if (oI.oA) aoShift.push({ oAttr: oI.oA, sNumNew: fNum2(nNew) });
    else aoWrite.push({ oE: oI.oE, sNumNew: fNum2(nNew) });
  }
  return { oAttr, oConcept: oC, aoShift, aoWrite };
}

// ── renumber --to 00: out of the-numbering, into MISC-ATTRIBUTE ─────────────────
/**
 * OUTPUT: { oAttr, oConcept, bMisc, aoShift, aoCopy } | { sWhy }.
 *   aoCopy: the-attributes of the-specifics that write it (its number, inherited): they go to THEIR MISC-ATTRIBUTE
 *   too; a-specific below one of them (its copy refines a-copy) too. aoShift: the-own numbers after it close up
 *   (a-join: none here, reorder after the-move).
 */
function fPlanToMisc(oW, oAttr, oC, aoSpace) {
  let aoShift = [];
  if (!aoSpace.bJoin) {
    const oG = fOwnGroup(oW, oC, aoSpace);
    if (fIsSub(oAttr.sNum)) {
      const aoSub = oG.ooSub[oAttr.sNum.slice(0, -1)];
      aoSub.splice(aoSub.indexOf(oAttr), 1);
    } else {
      if (oG.ooSub[oAttr.sNum]?.length) return { sWhy: `"${oAttr.sTitle}" has sub-numbers ${oG.ooSub[oAttr.sNum].map(oA => oA.sNum).join(' ')}: move them first` };
      oG.aoPlain.splice(oG.aoPlain.indexOf(oAttr), 1);
    }
    aoShift = fNumberOwnGroup(oG);
  }
  // the-copies: pass after pass, a-specific whose space entry is the-attribute or a-copy already found
  const oSetMove = new Set([oAttr]), aoCopy = [];
  const aoCnpt = oW.aoFile.flatMap(oF => oF.aoNode).filter(oN => oN.aoGeneric?.length && oN !== oC);
  for (let bMore = true, nPass = 0; bMore && nPass < 20; nPass++) {
    bMore = false;
    for (const oN of aoCnpt) {
      if (!oW.oRes.fFindChain(oN).includes(oC)) continue;
      const oE = oW.oRes.fFindNumSpace(oN).find(oS => oSetMove.has(oS.oGenAttr));
      if (!oE) continue;
      for (const oA of oN.aoChild) {
        if (!fNumbered(oA) || oSetMove.has(oA) || !oW.oRes.fMatchAttr(oA, [oE])) continue;
        oSetMove.add(oA); aoCopy.push(oA); bMore = true;
      }
    }
  }
  return { oAttr, oConcept: oC, bMisc: true, aoShift, aoCopy };
}

/**
 * DOING: it moves numbered attributes (of one file) into the-MISC-ATTRIBUTE of their concept: the-title
 *   "NN_word (MARKS) of F" → "word-hyphens of F", one level deeper, the-names F'NN_word → F'word; a-concept without
 *   MISC-ATTRIBUTE gets one after its last numbered attribute (id <stem>misc, F'misc_attribute).
 * OUTPUT: the-change lines; the-file is written.
 */
function fToMiscFile(oFile, aoAttrIn) {
  let sText = oFile.sText;
  const aoEdit = [], aLine = [];
  const sDate = new Date().toISOString().slice(0, 10);
  const oSetIdNew = new Set();
  for (const oA of aoAttrIn) {
    const oC = oA.oWholeNode, sF = oC.sFmmn || oC.sTitle;
    const { nFrom, nTo } = fFindBlock(sText, oA);
    let sB = sText.slice(nFrom, nTo).replace(/\n\s*\n$/, '\n');
    // one level deeper
    if (/<h9\b/.test(sB)) { aLine.push(`SKIP    ${fLabelNode(oA)}: a heading would be deeper than h9`); continue; }
    sB = sB.replace(/<(\/?)h(\d)\b/g, (s, sSl, sN) => `<${sSl}h${Number(sN) + 1}`)
      .replace(/(id="[^"]*H)(\d)(")/g, (s, s1, sN, s3) => s1 + (Number(sN) + 1) + s3);
    // the-title
    const sWord = oA.sAttrWord.trim(), sHyph = sWord.replace(/[_ ]/g, '-');
    const rTitle = new RegExp(`(<h\\d id="${fEsc(oA.sId)}H\\d">)${fEsc(oA.sNum)}_${fEsc(sWord)}((?: \\((?:LAST_INHERITED|LAST_OWN|OWN|last_inherited)\\))*)((?: \\([^)<]*\\))*) of `);
    if (!rTitle.test(sB)) { aLine.push(`SKIP    ${fLabelNode(oA)}: its title is not "NN_word of F"`); continue; }
    sB = sB.replace(rTitle, (s, sH, sMarks, sOther) => `${sH}${sHyph}${sOther} of `);
    // the-names: F'NN_word → F'word (dropped when F'word is there)
    const sNN = `${sF}'${oA.sNum}_${sWord}`, sW = `${sF}'${sWord}`;
    const bHasW = new RegExp(`McshEngl\\.${fEsc(sW)}[,!]`).test(sB);
    sB = sB.split('\n').filter(sL => !(bHasW && new RegExp(`<br>\\* McshEngl\\.${fEsc(sNN)}[,!]`).test(sL))).join('\n')
      .replace(new RegExp(`McshEngl\\.${fEsc(sNN)}([,!])`, 'g'), `McshEngl.${sW}$1`)
      .replace(new RegExp(`!=${fEsc(sNN)}\\b`, 'g'), `!=${sW}`);
    aoEdit.push({ nAt: nFrom, nDel: nTo - nFrom, sIns: '' });
    // its MISC-ATTRIBUTE: at its end; none: a-new one after the-last numbered attribute (NOT the-moved ones)
    const oMisc = oC.aoChild.find(oS => /^MISC-ATTRIBUTE of /.test(oS.sTitle));
    if (oMisc) {
      const nClose = sText.lastIndexOf('\n', sText.lastIndexOf('</section>', oMisc.nEnd)) + 1;
      const bPrevBlank = sText.slice(sText.lastIndexOf('\n', nClose - 2) + 1, nClose).trim() === '';
      aoEdit.push({ nAt: nClose, nDel: 0, sIns: (bPrevBlank ? '' : '\n') + sB });
      aLine.push(`MISC    ${fLabelNode(oA)} → "${sHyph} of ${sF}" in #${oMisc.sId}`);
    } else {
      const nL = Number(/<h(\d)/.exec(sText.slice(oA.nStart))[1]);
      // the-stem: of the-concept; a-file concept: the-common start of its attribute ids without "att00.."
      //   (idDngatt001 idDngatt004 → idDng), as its sections idDngirsc idDngevog
      let sStem = fFindStem(oC);
      if (oC.sId === 'idOverview') {
        const aId = oC.aoChild.filter(oS => oS.bAttr && !oS.bTree && oS.sId !== 'idAttribute').map(oS => oS.sId);
        let sCommon = aId[0] ?? 'id';
        for (const sId of aId) while (!sId.startsWith(sCommon)) sCommon = sCommon.slice(0, -1);
        sCommon = sCommon.replace(/att\d*$/, '').replace(/\d+$/, '');
        sStem = sCommon.length > 2 ? sCommon : sStem;
      }
      let sIdMisc = sStem + 'misc';
      while (oFile.oSetId.has(sIdMisc) || oSetIdNew.has(sIdMisc)) sIdMisc += 'S';
      oSetIdNew.add(sIdMisc);
      const sMisc = [
        `  <section id="${sIdMisc}">`,
        `  <h${nL} id="${sIdMisc}H${nL}">MISC-ATTRIBUTE of ${sF}`,
        `    </h${nL}>`,
        `  <p id="${sIdMisc}dsn">description::`,
        `    <br>× Mcsh-creation: {${sDate}}`,
        `    <a class="clsHide" href="#${sIdMisc}dsn"></a></p>`,
        `  <p id="${sIdMisc}nam">name::`,
        `    <br>* McshEngl.${sF}'misc_attribute,`,
        `    <a class="clsHide" href="#${sIdMisc}nam"></a></p>`, ''].join('\n');
      const aoNum = oC.aoChild.filter(oS => fNumbered(oS) && !aoAttrIn.includes(oS));
      const nAt = aoNum.length ? fFindBlock(sText, aoNum[aoNum.length - 1]).nTo
        : oC.aoChild.filter(oS => !aoAttrIn.includes(oS)).length ? fFindBlock(sText, oC.aoChild.find(oS => !aoAttrIn.includes(oS))).nFrom
        : sText.lastIndexOf('\n', sText.lastIndexOf('</section>', oC.nEnd)) + 1;
      const bNextSect = /^\s*<section\b/.test(sText.slice(nAt, nAt + 40));
      aoEdit.push({ nAt, nDel: 0, sIns: sMisc + '\n' + sB + '  </section>\n' + (bNextSect ? '\n' : '') });
      aLine.push(`MISC    ${fLabelNode(oA)} → "${sHyph} of ${sF}" in new #${sIdMisc}`);
    }
  }
  // the-edits from the-end; at the-same place the-delete first, then the-insert (it takes the-place of the-block)
  aoEdit.sort((oX, oY) => oY.nAt - oX.nAt || oY.nDel - oX.nDel);
  for (const oE of aoEdit) sText = sText.slice(0, oE.nAt) + oE.sIns + sText.slice(oE.nAt + oE.nDel);
  moFs.writeFileSync(oFile.sPath, sText);
  return aLine;
}

/**
 * DOING: after the-first titles are written (oMovedIn: file#id → old NN), the-followers pass after pass:
 *   an-attribute that had the-old number of a-moved generic-attribute (WRONGNUM), the-own numbers
 *   that collide now (OWNNUM), and with fExtraIn more; then the-order, the-names, NN_last of the-touched.
 * OUTPUT: the-change lines.
 */
function fFollow(sRootIn, oMovedIn, oSetTouchIn, fExtraIn = () => []) {
  const aLine = [];
  let oW = fRead(sRootIn);
  // the-attributes this follow moved: a-later pass may move them again (WRONGNUM), even if their number is
  //   no longer their generic's old one
  const oSetFollowed = new Set();
  // an-attribute INHERITED when the-follow starts is NOT shifted as own: in a-pass in between, two generics of
  //   a-concept may give the-same number (FctgEmoting'09_human moved, FctgWantingBio'09_brain_entity NOT yet) and
  //   the-farther one drops out of the-space; its attribute looks own (FctgEmotingWanting 11_human → 13_ {2026-12-08}).
  //   the-own shift of its concept waits a-pass: the-WRONGNUM follow moves it when the-space settles
  const oW0 = oW, oMapInh0 = new Map();
  const fInh0 = oAttrIn => {
    const sKey = oAttrIn.sNameShort + '#' + oAttrIn.sId;
    if (!oMapInh0.has(sKey)) {
      const oNode0 = oW0.ooFile[oAttrIn.sNameShort]?.oNodeById[oAttrIn.sId];
      const oC0 = oNode0 && fFindConcept(oNode0);
      oMapInh0.set(sKey, !!(oC0 && oC0 !== oNode0 && oW0.oRes.fMatchAttr(oNode0, oW0.oRes.fFindNumSpace(oC0))));
    }
    return oMapInh0.get(sKey);
  };
  for (let nPass = 0; nPass < 8; nPass++) {
    const aoFollow = oW.oRes.ooIssue['INH-WRONGNUM'].filter(oI => oMovedIn.has(oI.sKeyGen)
      && (oMovedIn.get(oI.sKeyGen) === oI.oAttr.sNum || oSetFollowed.has(oI.oAttr.sKey)));
    const aoFollowOwn = [...new Set(oW.oRes.ooIssue['INH-OWNNUM'].filter(oI => oMovedIn.has(oI.sKeyGen)).map(oI => oI.aoShift))]
      .filter(aoShift => !aoShift.some(oS => fInh0(oS.oAttr))).flat();
    // an-attribute once: a-shift found by the-follow AND by fExtraIn is NOT a-collision
    const oSetSeen = new Set();
    const aoFix = fFixableNum([...aoFollow, ...aoFollowOwn, ...fExtraIn(oW)]
      .filter(oI => !oSetSeen.has(oI.oAttr.sKey) && oSetSeen.add(oI.oAttr.sKey)));
    if (aoFix.length === 0) break;
    for (const oI of aoFix) { oMovedIn.set(oI.oAttr.sKey, oI.oAttr.sNum ?? ''); oSetFollowed.add(oI.oAttr.sKey); }
    if (fApplyFix(oW.aoFile, aoFix) === 0) break;
    for (const oI of aoFix.filter(oI2 => oI2.bApplied)) {
      aLine.push(`FOLLOW  ${fLabelNode(oI.oAttr)} → ${oI.sNumNew}_`);
      oSetTouchIn.add(oI.oAttr.sNameShort + '#' + oI.oAttr.sIdWhole);
    }
    oW = fRead(sRootIn);
  }
  // the-order of the-touched concepts
  for (let nPass = 0; nPass < 5; nPass++) {
    const aoDone = fApplyOrder(oW.aoFile, oW.oRes.ooIssue['INH-ORDER'].filter(oI => oSetTouchIn.has(oI.oAttr.sKey)));
    if (aoDone.length === 0) break;
    for (const oI of aoDone) aLine.push(`ORDER   ${fLabelNode(oI.oAttr)}: ${oI.sLabelNew}`);
    oW = fRead(sRootIn);
  }
  // the-names of the-moved attributes: the-title X'NN_y as name, the-old numbers renamed
  const { aoPlan } = fCheckTitleName(oW.aoFile, oN => oMovedIn.has(oN.sKey));
  if (aoPlan.length) {
    fApplyTitleName(aoPlan);
    for (const oP of aoPlan) aLine.push(`NAME    ${fLabelNode(oP.oNode)}: ${oP.aChange.join('; ')}`);
    oW = fRead(sRootIn);
  }
  // NN_last of the-touched concepts, and of their specifics (they inherit the-moved numbers even when they
  //   write none of them: Hnmdlogo.vague'29_last_inherited → 26 {2026-12-05})
  const fTouchedOrSpec = oN => oSetTouchIn.has(oN.sKey) || oW.oRes.fFindChain(oN).some(oG => oSetTouchIn.has(oG.sKey));
  const aoLast = oW.oRes.ooIssue['INH-LAST'].filter(oI => fTouchedOrSpec(oI.oAttr));
  if (aoLast.length) {
    fApplyLast(oW.aoFile, aoLast);
    for (const oI of aoLast) aLine.push(`LAST    ${fLabelNode(oI.oAttr)}: ${oI.sLastNew}`);
    oW = fRead(sRootIn);
  }
  // the-TOC markers (LAST_INHERITED) (LAST_OWN) of the-touched concepts: they move to the-new last
  //   (renumber 09_evaluation (LAST_OWN) → 10_modality (LAST_OWN)); pass after pass, as inheritMcsh --fix-lastinh
  const fMarkTouch = oWIn => [...oWIn.oRes.ooIssue['INH-LASTINH'], ...oWIn.oRes.ooIssue['INH-LASTOWN']]
    .filter(oI => oSetTouchIn.has(oI.oAttr.sKey));
  for (let nPass = 0; nPass < 4; nPass++) {
    const aoMark = fMarkTouch(oW);
    if (!aoMark.length || fApplyLastInh(oW.aoFile, aoMark) === 0) break;
    for (const oI of aoMark) aLine.push(`MARK    ${fLabelNode(oI.oAttr)}: ${oI.sLabel}`);
    oW = fRead(sRootIn);
  }
  return aLine;
}

function fRenumber(sRootIn, oW, oNodeIn, sToIn, bWriteIn) {
  const oPlan = fPlanRenumber(oW, oNodeIn, sToIn);
  if (oPlan.sWhy) return { bOk: false, sWhy: oPlan.sWhy };
  const oC = oPlan.oConcept, sName = oC.sFmmn || oC.sTitle;
  if (oPlan.bMisc) return fRenumberToMisc(sRootIn, oW, oPlan, bWriteIn);
  const aoWrite = oPlan.aoWrite ?? [];
  const aChange = [...oPlan.aoShift.map(oS => fChangeNum(oS.oAttr.sTitle, oS.sNumNew)),
    ...aoWrite.map(oW2 => `"${oW2.sNumNew}_${oW2.oE.oGenAttr.sAttrWord.trim()} of ${sName}" written (inherited ${oW2.oE.oGen.sFmmn || oW2.oE.oGen.sTitle}'${oW2.oE.oGenAttr.sNum}_${oW2.oE.oGenAttr.sAttrWord.trim()}, was ${oW2.oE.sNum}_ here)`)];
  if (!bWriteIn) return { bOk: true, sConcept: sName, aChange };
  const oMoved = new Map(oPlan.aoShift.map(oS => [oS.oAttr.sKey, oS.oAttr.sNum]));
  const oSetTouch = new Set([oC.sKey]);
  fApplyFix(oW.aoFile, oPlan.aoShift);
  const aLine = oPlan.aoShift.map(oS => `NUMBER  ${fLabelNode(oS.oAttr)} → ${oS.sNumNew}_`);
  // a-join: the-inherited ones in the-shift are written at their new number (the-specifics that wrote
  //   their old number follow, as a-moved attribute)
  for (const { oE, sNumNew } of aoWrite) {
    const oWNow = fRead(sRootIn);
    const oOut = fSpecialize(oWNow, fNodeByKey(oWNow, oC.sKey), oE.oGenAttr.sKey, true, sNumNew);
    if (!oOut.bOk) { aLine.push(`SKIP    ${oE.oGenAttr.sKey}: ${oOut.sWhy}`); continue; }
    aLine.push(...oOut.aLine);
    oMoved.set(oC.sNameShort + '#' + oOut.sId, oE.sNum);
  }
  aLine.push(...fFollow(sRootIn, oMoved, oSetTouch));
  return { bOk: true, aLine };
}

/**
 * DOING: renumber --to 00: the-attribute and its copies in the-specifics go to the-MISC-ATTRIBUTE of their
 *   concepts (fToMiscFile, file by file), the-own numbers after it close up (and their followers), the-own numbers
 *   of the-specifics that had a-copy close up too (their OWNNUM), then order, names, NN_last, markers (fFollow).
 *   a-join: its reorder after the-move.
 */
function fRenumberToMisc(sRootIn, oW, oPlan, bWriteIn) {
  const oC = oPlan.oConcept, sName = oC.sFmmn || oC.sTitle;
  const aoAll = [oPlan.oAttr, ...oPlan.aoCopy];
  const fMiscLine = oA => `"${oA.sTitle}" → "${oA.sAttrWord.trim().replace(/[_ ]/g, '-')} of ${oA.oWholeNode.sFmmn || oA.oWholeNode.sTitle}" in its MISC-ATTRIBUTE (${oA.sNameShort})`;
  const aChange = [...aoAll.map(fMiscLine), ...oPlan.aoShift.map(oS => fChangeNum(oS.oAttr.sTitle, oS.sNumNew))];
  if (!bWriteIn) return { bOk: true, sConcept: sName, aChange };
  const aLine = [];
  // the-moves, file by file
  const ooByFile = {};
  for (const oA of aoAll) (ooByFile[oA.sNameShort] ??= []).push(oA);
  for (const [sFile, aoA] of Object.entries(ooByFile)) aLine.push(...fToMiscFile(oW.ooFile[sFile], aoA));
  // the-own numbers after it: on the-text as it is now
  let oWNow = fRead(sRootIn);
  const aoShift = oPlan.aoShift.map(oS => ({ oAttr: fNodeByKey(oWNow, oS.oAttr.sKey), sNumNew: oS.sNumNew })).filter(oS => oS.oAttr);
  const oMoved = new Map(aoShift.map(oS => [oS.oAttr.sKey, oS.oAttr.sNum]));
  const oSetTouch = new Set([oC.sKey, ...oPlan.aoCopy.map(oA => oA.oWholeNode.sKey)]);
  if (aoShift.length) {
    fApplyFix(oWNow.aoFile, aoShift);
    for (const oS of aoShift) aLine.push(`NUMBER  ${fLabelNode(oS.oAttr)} → ${oS.sNumNew}_`);
  }
  // the-specifics (with a-copy or not): their own numbers close up (their chain-last did NOT move: NOT a-follow)
  const oMapSpec = new Map();
  const fIsSpecOfC = oNX => {
    if (!oNX) return false;
    if (!oMapSpec.has(oNX.sKey)) oMapSpec.set(oNX.sKey, oNX.sKey === oC.sKey || oWNow.oRes.fFindChain(oNX).some(oG => oG.sKey === oC.sKey));
    return oMapSpec.get(oNX.sKey);
  };
  const fExtra = oWX => {
    oWNow = oWX;
    return [...new Set(oWX.oRes.ooIssue['INH-OWNNUM'].filter(oI => fIsSpecOfC(oI.oAttr.oWholeNode)).map(oI => oI.aoShift))].flat();
  };
  aLine.push(...fFollow(sRootIn, oMoved, oSetTouch, fExtra));
  // a-join numbers itself (the-concept, or a-specific: FctgSensing, groupOgsm): its reorder
  oWNow = fRead(sRootIn);
  const aKeyJoin = oWNow.aoFile.flatMap(oF => oF.aoNode)
    .filter(oN => oN.aoGeneric?.length && fIsSpecOfC(oN) && oWNow.oRes.fFindNumSpace(oN).bJoin).map(oN => oN.sKey);
  for (const sK of aKeyJoin) {
    const oWJ = fRead(sRootIn), oNJ = fNodeByKey(oWJ, sK);
    if (!oNJ) continue;
    const oOut = fFixConcept(sRootIn, oWJ, oNJ, 'reorder', true);
    if (oOut.bOk) aLine.push(...(oOut.aLine ?? []));
  }
  // the-TOC markers of EVERY specific (NOT only the-touched ones): its last inherited number changed
  for (let nPass = 0; nPass < 4; nPass++) {
    oWNow = fRead(sRootIn);
    const aoMark = [...oWNow.oRes.ooIssue['INH-LASTINH'], ...oWNow.oRes.ooIssue['INH-LASTOWN']].filter(oI => fIsSpecOfC(oI.oAttr));
    if (!aoMark.length || fApplyLastInh(oWNow.aoFile, aoMark) === 0) break;
    for (const oI of aoMark) aLine.push(`MARK    ${fLabelNode(oI.oAttr)}: ${oI.sLabel}`);
  }
  return { bOk: true, aLine };
}

// ── generalize ───────────────────────────────────────────────────────────────
/** OUTPUT: { oAttr, oSpec, oGen, sNum, aoGen } | { sWhy } | { aoGen } (more than one generic: choose). */
function fPlanGeneralize(oW, oNodeIn, sGenIn) {
  const oAttr = fFindAttr(oNodeIn);
  if (!oAttr) return { sWhy: 'no attribute "x of S" here' };
  const oSpec = oAttr.oWholeNode;
  const aoGen = oSpec.aoGeneric.filter(oG => !oG.bTree);
  if (aoGen.length === 0) return { sWhy: `"${oSpec.sFmmn || oSpec.sTitle}" has no generic` };
  const oSpaceSpec = oW.oRes.fMatchAttr(oAttr, oW.oRes.fFindNumSpace(oSpec));
  if (oSpaceSpec) return { sWhy: `"${oAttr.sTitle}" is inherited already: ${oSpaceSpec.oGen.sFmmn}'${oSpaceSpec.oGenAttr.sNum}_${oSpaceSpec.oGenAttr.sAttrWord}` };
  const oGen = sGenIn ? aoGen.find(oG => oG.sKey === sGenIn) : aoGen.length === 1 ? aoGen[0] : null;
  if (!oGen) return { aoGen };
  if (!oGen.sFmmn) return { sWhy: `the generic "${oGen.sTitle}" has no Fmmn` };
  // the-next number of G: after its own numbers and its chain's
  const nOwn = Math.floor(Math.max(0, ...oGen.aoChild.filter(fNumbered).map(oA => fNumKey(oA.sNum))));
  const nChain = Math.floor(Math.max(0, ...oW.oRes.fFindNumSpace(oGen).map(oS => fNumKey(oS.sNum))));
  return { oAttr, oSpec, oGen, sNum: fNum2(Math.max(nOwn, nChain) + 1) };
}

/**
 * OUTPUT: the-id stem of a-concept's parts: its id, or for the-file concept (idOverview) the-common
 *   start of its sub-section ids (idLOgsmsci, idLOgsmgrmr → idLOgsm).
 */
function fFindStem(oNodeIn) {
  if (oNodeIn.sId !== 'idOverview') return oNodeIn.sId;
  const aId = oNodeIn.aoChild.filter(oC => oC.bAttr && !oC.bTree).map(oC => oC.sId);
  if (aId.length < 2) return 'id';
  let sStem = aId[0];
  for (const sId of aId) while (!sId.startsWith(sStem)) sStem = sStem.slice(0, -1);
  return sStem.length > 2 ? sStem : 'id';
}

/**
 * OUTPUT: the-heading level of a-new attribute of a-concept: the-level of its attribute sections
 *   (the-file concept's are top-level h1), else its own level + 1.
 */
function fFindAttrLevel(sTextIn, oCnptIn) {
  const oChild = oCnptIn.aoChild.find(oA => oA.bAttr && !oA.bTree) ?? oCnptIn.aoChild[0];
  const fLevel = oN => Number((sTextIn.slice(oN.nStart).match(/<h([1-9])\b/) ?? [])[1] ?? 1);
  return oChild ? fLevel(oChild) : Math.min(9, fLevel(oCnptIn) + 1);
}

/** OUTPUT: the-text of the-copy of oAttrIn for G, and its section id. */
function fBuildCopy(oW, oAttrIn, oGenIn, sNumIn) {
  const oFileS = oW.ooFile[oAttrIn.sNameShort], oFileG = oW.ooFile[oGenIn.sNameShort];
  const { nFrom, nTo } = fFindBlock(oFileS.sText, oAttrIn);
  let sBlock = oFileS.sText.slice(nFrom, nTo);
  // the-ids: the-stem of S → the-stem of G (idLOgsmsci → idRlnMpgsci), unique in G's file
  const sIdS = fFindStem(oAttrIn.oWholeNode), sIdG = fFindStem(oGenIn);
  const oMapId = new Map();
  const oSetUsed = new Set(oFileG.oSetId);
  for (const sId of oAttrIn.oSetIdElmt) {
    let sNew = sId.startsWith(sIdS) ? sIdG + sId.slice(sIdS.length) : sIdG + sId.replace(/^id/, '');
    while (oSetUsed.has(sNew)) sNew += 'G';
    oSetUsed.add(sNew);
    oMapId.set(sId, sNew);
  }
  sBlock = sBlock.replace(/\b(id="|href="#)([^"]+)"/g, (sAll, sPre, sId) => oMapId.has(sId) ? `${sPre}${oMapId.get(sId)}"` : sAll);
  // a-link to the-rest of S's file, from G's file
  if (oFileS !== oFileG) {
    const sRel = moPath.relative(moPath.dirname(oFileG.sPath), oFileS.sPath).split(moPath.sep).join('/');
    sBlock = sBlock.replace(/href="#([^"]+)"/g, (sAll, sId) => [...oMapId.values()].includes(sId) ? sAll : `href="${sRel}#${sId}"`);
  }
  // the-heading levels: the-attribute is at the-level of G's attributes
  const nLevelA = Number((sBlock.match(/<h([1-9])\b/) ?? [])[1] ?? 2);
  const nShift = fFindAttrLevel(oFileG.sText, oGenIn) - nLevelA;
  sBlock = sBlock.replace(/<(\/?)h([1-9])\b/g, (sAll, sSlash, sN) => `<${sSlash}h${Math.min(9, Math.max(1, Number(sN) + nShift))}`)
    .replace(/(id="[^"]*H)([1-9])"/g, (sAll, sPre, sN) => `${sPre}${Math.min(9, Math.max(1, Number(sN) + nShift))}"`);
  // the-title "NN_x of G"; its names: G'NN_x, G'x (the-names of S's attribute stay with it)
  const sWord = oAttrIn.sAttrWord.trim();
  sBlock = sBlock.replace(/(<h[1-9]\b[^>]*>)[^\n]*/, `$1${sNumIn}_${sWord} of ${oGenIn.sFmmn}`);
  const sGm = fFormal(oGenIn.sFmmn), sWm = fFormal(sWord);
  sBlock = sBlock.replace(/(<p\b[^>]*>name::\n)((?:[ \t]*<br>[^\n]*\n)*)/, (sAll, sHead, sLines) => {
    const sIndent = (sLines.match(/^([ \t]*)<br>/) ?? ['', '    '])[1];
    return `${sHead}${sIndent}<br>* McshEngl.${sGm}'${sNumIn}_${sWm},\n${sIndent}<br>* McshEngl.${sGm}'${sWm},\n`;
  });
  const sIdSect = oMapId.get(oAttrIn.sId);
  return { sBlock, sIdSect };
}

/** OUTPUT: the-offset in G's file where its new attribute goes: after its last numbered attribute. */
function fFindPlaceInGen(oW, oGenIn) {
  const oFileG = oW.ooFile[oGenIn.sNameShort];
  const aoAttr = oGenIn.aoChild.filter(oA => oA.bAttr && !oA.bTree);
  const aoNum = aoAttr.filter(oA => oA.sNum);
  const oAfter = aoNum.length ? aoNum.reduce((oM, oA) => fNumKey(oA.sNum) > fNumKey(oM.sNum) ? oA : oM) : null;
  if (oAfter) return fFindBlock(oFileG.sText, oAfter).nTo;
  // no numbered attribute: before G's first sub-section, else before its </section>
  if (oGenIn.aoChild.length) return fFindBlock(oFileG.sText, oGenIn.aoChild[0]).nFrom;
  const nClose = oGenIn.nEnd - '</section>'.length;
  return oFileG.sText.lastIndexOf('\n', nClose) + 1;
}

function fGeneralize(sRootIn, oW, oNodeIn, sGenIn, bWriteIn) {
  const oPlan = fPlanGeneralize(oW, oNodeIn, sGenIn);
  if (oPlan.sWhy) return { bOk: false, sWhy: oPlan.sWhy };
  if (!oPlan.oGen) {
    return { bOk: true, aoGen: oPlan.aoGen.map(oG => ({ sKey: oG.sKey, sFmmn: oG.sFmmn || oG.sTitle, sFile: oG.sNameShort })) };
  }
  const { oAttr, oSpec, oGen, sNum } = oPlan;
  const sFmmnS = oSpec.sFmmn || oSpec.sTitle;
  const aChange = [
    `"${oAttr.sTitle}" → "${sNum}_${oAttr.sAttrWord} of ${oGen.sFmmn}" copied to ${oGen.sFmmn} (${oGen.sNameShort})`,
    `${sFmmnS} keeps it, numbered ${sNum}_ (and every specific of ${oGen.sFmmn} with the same attribute)`,
    `the own numbers ${sNum}.. of the specifics of ${oGen.sFmmn} shift up`];
  if (!bWriteIn) return { bOk: true, sGen: oGen.sFmmn, sNum, aChange };
  // 1. the-copy into G's file
  const oFileG = oW.ooFile[oGen.sNameShort];
  const { sBlock, sIdSect } = fBuildCopy(oW, oAttr, oGen, sNum);
  const nAt = fFindPlaceInGen(oW, oGen);
  moFs.writeFileSync(oFileG.sPath, oFileG.sText.slice(0, nAt) + sBlock + oFileG.sText.slice(nAt));
  const sKeyNew = oGen.sNameShort + '#' + sIdSect;
  const aLine = [`COPY    ${fLabelNode(oAttr)} → ${oGen.sNameShort} #${sIdSect} "${sNum}_${oAttr.sAttrWord} of ${oGen.sFmmn}"`];
  // 2. the-specifics: their x gets NN_ (NONUM of the-new attribute), their own numbers shift (OWNNUM)
  const oMoved = new Map([[sKeyNew, '']]);
  // touched: G, S and every concept under G (their NN_last grows with G's)
  const oSetTouch = new Set([oGen.sKey, oSpec.sKey]);
  for (const oFile of oW.aoFile) for (const oN of oFile.aoNode) {
    if (oN.aoGeneric.length && oW.oRes.fFindChain(oN).includes(oGen)) oSetTouch.add(oN.sKey);
  }
  const fExtra = oWNow => oWNow.oRes.ooIssue['INH-NONUM'].filter(oI => oI.sKeyGen === sKeyNew && !oI.bOwn);
  aLine.push(...fFollow(sRootIn, oMoved, oSetTouch, fExtra));
  return { bOk: true, aLine };
}

// ── the-fixes of ONE concept: number-own, number-from-generic, last-update, reorder, delete-empty ──
/** OUTPUT: the-node with key sKeyIn ("file#id") in a-read worldview, or null. */
const fNodeByKey = (oW, sKeyIn) => {
  const [sShort, sId] = sKeyIn.split('#');
  return oW.ooFile[sShort]?.oNodeById[sId] ?? null;
};
// the-issues of a-concept, by kind: its attributes' (NONUM …) or its own (ORDER, LAST)
const fIssueAttr = (oW, sKindIn, sKeyCnptIn) => oW.oRes.ooIssue[sKindIn].filter(oI => oI.oAttr.oWholeNode?.sKey === sKeyCnptIn);
const fIssueSelf = (oW, sKindIn, sKeyCnptIn) => oW.oRes.ooIssue[sKindIn].filter(oI => oI.oAttr.sKey === sKeyCnptIn);
// the-number fixes of a-concept for an-op
const ooNumIssue = {
  'number-own': (oW, sK) => [...fIssueAttr(oW, 'INH-OWNNONUM', sK),
    ...new Set(fIssueAttr(oW, 'INH-OWNNUM', sK).flatMap(oI => oI.aoShift))],
  'number-generic': (oW, sK) => [...fIssueAttr(oW, 'INH-NONUM', sK).filter(oI => !oI.sTaken && !oI.bOwn),
    ...fIssueAttr(oW, 'INH-WRONGNUM', sK)]
};

/**
 * OUTPUT: reorder: the-numbers of the-numbered attributes of oCIn, consecutive, in their order (by number, then
 *   by place): [{ oAttr, sNumNew }] of the-ones that change.
 *   - a-concept: the-inherited ones keep the-number of their generic; the-own ones are chain-last+1, +2, …
 *     (system: 05_node 06_unit 07_unit_system 07_structure 08_science → 05 06 07 08 09);
 *   - a-join: ALL its numbers are its own: the-written ones fill 01, 02, … around the-numbers of the-inherited
 *     ones it does NOT write.
 */
function fPlanReorderNum(oW, oCIn) {
  const aoSpace = oW.oRes.fFindNumSpace(oCIn);
  if (!aoSpace.bJoin) return fNumberOwnGroup(fOwnGroup(oW, oCIn, aoSpace));
  // a-join: its plain numbers (a-join has NO sub-numbers)
  const aoNum = oCIn.aoChild.filter(oA => fNumbered(oA) && !fIsSub(oA.sNum))
    .map((oA, nI) => ({ oA, nI })).sort((oX, oY) => fNumKey(oX.oA.sNum) - fNumKey(oY.oA.sNum) || oX.nI - oY.nI)
    .map(oX => oX.oA);
  const aoShift = [];
  const fSet = (oA, nNew) => { if (Number(oA.sNum) !== nNew) aoShift.push({ oAttr: oA, sNumNew: fNum2(nNew) }); };
  const oSetFixed = new Set(aoSpace.filter(oE => !aoNum.some(oA => oW.oRes.fMatchAttr(oA, [oE]))).map(oE => Number(oE.sNum)));
  let nNext = 1;
  for (const oA of aoNum) {
    while (oSetFixed.has(nNext)) nNext++;
    fSet(oA, nNext++);
  }
  return aoShift;
}

/**
 * DOING: number-own | number-generic | last | reorder | delete-empty of the-concept at oNodeIn:
 *   the-fixes of inheritMcsh for it alone; with bWriteIn, written, and the-specifics follow a-moved number.
 */
function fFixConcept(sRootIn, oW, oNodeIn, sOpIn, bWriteIn) {
  const oC = fFindConcept(oNodeIn);
  const sK = oC.sKey, sName = oC.sFmmn || oC.sTitle;
  if (ooNumIssue[sOpIn]) {
    const aoIssue = ooNumIssue[sOpIn](oW, sK);
    if (!aoIssue.length) return { bOk: false, sWhy: `${sName}: nothing to number (${sOpIn})` };
    if (!bWriteIn) return { bOk: true, sConcept: sName, aChange: aoIssue.map(oI => fChangeNum(oI.oAttr.sTitle, oI.sNumNew)) };
    const oMoved = new Map(), oSetTouch = new Set([sK]), aLine = [];
    let oWNow = oW;
    for (let nPass = 0; nPass < 8; nPass++) {
      const aoFix = fFixableNum(ooNumIssue[sOpIn](oWNow, sK));
      if (!aoFix.length) break;
      for (const oI of aoFix) oMoved.set(oI.oAttr.sKey, oI.oAttr.sNum ?? '');
      if (fApplyFix(oWNow.aoFile, aoFix) === 0) break;
      for (const oI of aoFix.filter(oI2 => oI2.bApplied)) aLine.push(`NUMBER  ${fLabelNode(oI.oAttr)} → ${oI.sNumNew}_`);
      oWNow = fRead(sRootIn);
    }
    aLine.push(...fFollow(sRootIn, oMoved, oSetTouch));
    return { bOk: true, aLine };
  }
  if (sOpIn === 'last') {
    // its names Fmmn'NN_last_inherited, Fmmn'NN_last_own (INH-LAST), then its TOC markers
    //   (LAST_INHERITED) (LAST_OWN) (INH-LASTINH, INH-LASTOWN)
    const aoIssue = fIssueSelf(oW, 'INH-LAST', sK);
    const fMarkIssue = oWIn => [...fIssueSelf(oWIn, 'INH-LASTINH', sK), ...fIssueSelf(oWIn, 'INH-LASTOWN', sK)];
    const aoMark = fMarkIssue(oW);
    if (!aoIssue.length && !aoMark.length) return { bOk: false, sWhy: `${sName}: its NN_last and its (LAST_INHERITED) (LAST_OWN) are right` };
    if (!bWriteIn) return { bOk: true, sConcept: sName, aChange: [
      ...aoIssue.map(oI => `${oI.aLastNow.join(', ') || '(none)'} → ${oI.sLastNew || '(removed)'}`),
      ...aoMark.flatMap(fMarkChange)] };
    const aLine = aoIssue.map(oI => `LAST    ${fLabelNode(oI.oAttr)}: ${oI.sLastNew}`);
    let oWNow = oW;
    if (aoIssue.length) { fApplyLast(oWNow.aoFile, aoIssue); oWNow = fRead(sRootIn); }
    // pass after pass, as inheritMcsh --fix-lastinh
    for (let nPass = 0; nPass < 4; nPass++) {
      const aoMarkNow = fMarkIssue(oWNow);
      if (!aoMarkNow.length || fApplyLastInh(oWNow.aoFile, aoMarkNow) === 0) break;
      aLine.push(...aoMarkNow.map(oI => `MARK    ${fLabelNode(oI.oAttr)}: ${oI.sLabel}`));
      oWNow = fRead(sRootIn);
    }
    return { bOk: true, aLine };
  }
  if (sOpIn === 'reorder') {
    // 1. the-numbers: the-same or with gaps → consecutive; 2. a-name with another number than its title →
    //   renamed; 3. the-sections in number order; 4. its NN_last
    const aoShift = fPlanReorderNum(oW, oC);
    const fInCnpt = oN => oN.oWholeNode?.sKey === sK;
    const aoOrder = fIssueSelf(oW, 'INH-ORDER', sK);
    const aoName = fCheckTitleName(oW.aoFile, fInCnpt).aoPlan;
    const aoLast = fIssueSelf(oW, 'INH-LAST', sK);
    if (!aoShift.length && !aoOrder.length && !aoName.length && !aoLast.length) {
      return { bOk: false, sWhy: `${sName}: its attributes are in order, numbered without gaps, named by their titles` };
    }
    if (!bWriteIn) {
      const aChange = aoShift.map(oS => fChangeNum(oS.oAttr.sTitle, oS.sNumNew));
      if (!aoShift.length) {
        aChange.push(...aoName.map(oP => `"${oP.oNode.sTitle}": ${oP.aChange.join('; ')}`));
        if (aoOrder.length) {
          // the-sections that move: their titles, in the-order now and by number
          const aoNow = aoOrder[0].aoOrder;
          const aoSort = aoNow.slice().sort((oX, oY) => fNumKey(oX.sNum) - fNumKey(oY.sNum));
          const aoMove = aoNow.filter((oO, nI) => aoSort[nI] !== oO);
          aChange.push(`the order now: ${aoMove.map(oO => `"${oO.oAttr.sTitle}"`).join(', ')}`,
            `the order by number: ${aoSort.filter(oO => aoMove.includes(oO)).map(oO => `"${oO.oAttr.sTitle}"`).join(', ')}`);
        }
        aChange.push(...aoLast.map(oI => `${oI.aLastNow.join(', ') || '(no NN_last)'} → ${oI.sLastNew || '(removed)'}`));
      } else {
        aChange.push('then: the names of the renumbered, the order by number, the specifics that follow, the NN_last');
      }
      return { bOk: true, sConcept: sName, aChange };
    }
    const aLine = [];
    const oSetTouch = new Set([sK]);
    if (aoShift.length) {
      const oMoved = new Map(aoShift.map(oS => [oS.oAttr.sKey, oS.oAttr.sNum]));
      fApplyFix(oW.aoFile, aoShift);
      aLine.push(...aoShift.map(oS => `NUMBER  ${fLabelNode(oS.oAttr)} → ${oS.sNumNew}_`));
      aLine.push(...fFollow(sRootIn, oMoved, oSetTouch));
    }
    // the-names NOT moved (a-title 07_x, a-name M'05_x), the-order and NN_last left
    let oWNow = fRead(sRootIn);
    const aoNameLeft = fCheckTitleName(oWNow.aoFile, fInCnpt).aoPlan;
    if (aoNameLeft.length) {
      fApplyTitleName(aoNameLeft);
      for (const oP of aoNameLeft) aLine.push(`NAME    ${fLabelNode(oP.oNode)}: ${oP.aChange.join('; ')}`);
      oWNow = fRead(sRootIn);
    }
    for (let nPass = 0; nPass < 5; nPass++) {
      const aoDone = fApplyOrder(oWNow.aoFile, fIssueSelf(oWNow, 'INH-ORDER', sK));
      if (!aoDone.length) break;
      for (const oI of aoDone) aLine.push(`ORDER   ${fLabelNode(oI.oAttr)}: ${oI.sLabelNew}`);
      oWNow = fRead(sRootIn);
    }
    const aoLastLeft = fIssueSelf(oWNow, 'INH-LAST', sK);
    if (aoLastLeft.length) {
      fApplyLast(oWNow.aoFile, aoLastLeft);
      for (const oI of aoLastLeft) aLine.push(`LAST    ${fLabelNode(oI.oAttr)}: ${oI.sLastNew}`);
    }
    return { bOk: true, aLine };
  }
  if (sOpIn === 'delete-empty') {
    const aoIssue = fIssueAttr(oW, 'INH-EMPTY', sK);
    if (!aoIssue.length) return { bOk: false, sWhy: `${sName}: no empty inherited attribute` };
    if (!bWriteIn) return { bOk: true, sConcept: sName, aChange: aoIssue.map(oI => {
      // the-generic attribute it repeats: its title, and G'NN_word
      const sTitleGen = fNodeByKey(oW, oI.sKeyGen)?.sTitle;
      return `delete "${oI.oAttr.sTitle}" (says nothing, inherited from ${sTitleGen ? `"${sTitleGen}" (${oI.sLabel.split('@')[0]})` : oI.sLabel.split('@')[0]})`;
    }) };
    const { aoDeleted, aoKept } = fDeleteEmpty(oW.aoFile, aoIssue);
    return { bOk: true, aLine: [...aoDeleted.map(oI => `DELETE  ${fLabelNode(oI.oAttr)}`),
      ...aoKept.map(oI => `KEEP    ${fLabelNode(oI.oAttr)}: ${oI.sKeep}`)] };
  }
  return { bOk: false, sWhy: 'unknown op ' + sOpIn };
}

// ── specialize ───────────────────────────────────────────────────────────────
/**
 * DOING: an-inherited attribute G'NN_x (sKeyGenIn) the-concept does NOT write is written into it:
 *   "NN_x of C" with its names C'NN_x, C'x and a-description:: with the-date, at its number's place.
 */
function fSpecialize(oW, oNodeIn, sKeyGenIn, bWriteIn, sNumIn = '') {
  const oC = fFindConcept(oNodeIn);
  if (!oC.sFmmn) return { bOk: false, sWhy: `"${oC.sTitle}" has no Fmmn` };
  const aoSpace = oW.oRes.fFindNumSpace(oC);
  const oSpace = aoSpace.find(oS => oS.oGenAttr.sKey === sKeyGenIn);
  if (!oSpace) return { bOk: false, sWhy: `${sKeyGenIn} is not an inherited attribute of ${oC.sFmmn}` };
  const oOwn = oC.aoChild.find(oA => oA.bAttr && !oA.bTree && oW.oRes.fMatchAttr(oA, [oSpace]));
  if (oOwn) return { bOk: false, sWhy: `${oC.sFmmn} writes it already: "${oOwn.sTitle}"` };
  const { oGen, oGenAttr } = oSpace;
  const sNum = sNumIn || oSpace.sNum, sWord = oGenAttr.sAttrWord.trim();
  // the-marker link-stub of this attribute, "NN_x (LAST_INHERITED) of C (link)": the-new section takes its place and its marker
  const oStub = oC.aoChild.find(oA => oA.bLastInhStub && oA.sNum === sNum && fFormal((oA.sAttrWord ?? '').trim()) === fFormal(sWord));
  const sTitle = `${sNum}_${sWord}${oStub ? ' (LAST_INHERITED)' : ''} of ${oC.sFmmn}`;
  if (!bWriteIn) return { bOk: true, sConcept: oC.sFmmn, aChange: [`"${oGenAttr.sTitle}" → "${sTitle}" written into ${oC.sFmmn} (${oC.sNameShort})`] };
  const oFile = oW.ooFile[oC.sNameShort];
  const sText = oFile.sText;
  // the-id: the-stem of C + the-ending of G's attribute id (idRlnMpgmthd → idLOgsmmthd), unique
  const sStemG = fFindStem(oGen), sStemC = fFindStem(oC);
  //   01_attribute: id Xattr, as edit/insert/concept/01_attribute
  let sId = sStemC + (fFormal(sWord) === 'attribute' ? 'attr'
    : oGenAttr.sId.startsWith(sStemG) ? oGenAttr.sId.slice(sStemG.length) : fFormal(sWord).replace(/\W/g, ''));
  while (oFile.oSetId.has(sId) || oFile.oSetId.has(sId + 'dsn')) sId += 'S';
  const nLevel = fFindAttrLevel(sText, oC);
  const sCm = fFormal(oC.sFmmn), sWm = fFormal(sWord);
  const sDate = new Date().toISOString().slice(0, 10);
  // 01_attribute: its description:: has the-attribute markers (as edit/insert/concept/01_attribute, mModel.fBuildAttr 'att01'), NO "· " line
  const aDsnMark = ["'attributeInherited", "'attributeOwn", "'attributeChain", ':generic', ':genericChain', '.specific', '//whole', '/part', ';;parent', ';child'];
  const aDsnBody = sWm === 'attribute'
    ? aDsnMark.flatMap(sD => ['    <br>===', `    <br>* ${sCm}${sD},`])
    : ['    <br>· '];
  const sBlock = [
    `  <section id="${sId}">`,
    `  <h${nLevel} id="${sId}H${nLevel}">${sTitle}`,
    `    </h${nLevel}>`,
    `  <p id="${sId}dsn">description::`,
    `    <br>× Mcsh-creation: {${sDate}}`,
    ...aDsnBody,
    `    <a class="clsHide" href="#${sId}dsn"></a></p>`,
    `  <p id="${sId}nam">name::`,
    `    <br>* McshEngl.${sCm}'${sNum}_${sWm},`,
    `    <br>* McshEngl.${sCm}'${sWm},`,
    `    <a class="clsHide" href="#${sId}nam"></a></p>`,
    '  </section>', '', ''].join('\n');
  // its place: before the-first numbered attribute with a-bigger number, else after the-last numbered one
  const aoNum = oC.aoChild.filter(fNumbered);
  const oBefore = aoNum.find(oA => fNumKey(oA.sNum) > fNumKey(sNum));
  const oAfter = aoNum.filter(oA => fNumKey(oA.sNum) < fNumKey(sNum)).pop();
  let nAt = oBefore ? fFindBlock(sText, oBefore).nFrom
    : oAfter ? fFindBlock(sText, oAfter).nTo
    : oC.aoChild.length ? fFindBlock(sText, oC.aoChild[0]).nFrom
    : sText.lastIndexOf('\n', oC.nEnd - '</section>'.length) + 1;
  // the-text without the-marker stub
  let sTextAt = sText;
  if (oStub) {
    const { nFrom, nTo } = fFindBlock(sText, oStub);
    sTextAt = sText.slice(0, nFrom) + sText.slice(nTo);
    if (nAt >= nTo) nAt -= nTo - nFrom;
    else if (nAt > nFrom) nAt = nFrom;
  }
  // a-blank line before a-next section; none before the-concept's </section>
  const sBlockAt = /^\s*<section\b/.test(sTextAt.slice(nAt, nAt + 40)) ? sBlock : sBlock.replace(/\n\n$/, '\n');
  moFs.writeFileSync(oFile.sPath, sTextAt.slice(0, nAt) + sBlockAt + sTextAt.slice(nAt));
  return { bOk: true, aLine: [`WRITE   ${oC.sNameShort} #${sId} "${sTitle}" (from ${oGen.sFmmn}'${oGenAttr.sNum}_${sWord})`,
    ...(oStub ? [`DELETE  ${oC.sNameShort} #${oStub.sId} "${oStub.sTitle}" (its marker stub)`] : [])], sId, sPath: oFile.sPath };
}

// ── specialize-join ──────────────────────────────────────────────────────────
/**
 * DOING: a-join (a-concept whose generic-tree:: joins 2+ numbered generics) writes every attribute it
 *   inherits with ANOTHER number than its generic's (model'05_mapping_method → 13_mapping_method of modelSyst),
 *   that it does NOT write yet: specialize each; then its Fmmn'NN_last.
 */
function fSpecializeJoin(sRootIn, oW, oNodeIn, bWriteIn) {
  const oC = fFindConcept(oNodeIn);
  const sName = oC.sFmmn || oC.sTitle;
  if (!oC.sFmmn) return { bOk: false, sWhy: `"${oC.sTitle}" has no Fmmn` };
  const aoSpace = oW.oRes.fFindNumSpace(oC);
  if (!aoSpace.bJoin) {
    // why NOT a-join: the-written generics, and those already in the-chain of another one (redundant)
    const fN = oG => oG.sFmmn || oG.sTitle;
    const aoTree = (oC.aoGenTree ?? []).filter(oG => oC.aoGeneric.includes(oG) && !oG.bTree);
    const aRedundant = aoTree.filter(oG => aoTree.some(oH => oH !== oG && oW.oRes.fFindChain(oH).includes(oG)))
      .map(oG => `${fN(oG)} is already in the chain of ${fN(aoTree.find(oH => oH !== oG && oW.oRes.fFindChain(oH).includes(oG)))}`);
    return { bOk: false, sWhy: `${sName} is not a join: its generic-tree:: names ${aoTree.length} generic(s) ` +
      `(${aoTree.map(fN).join(', ') || 'none'})` + (aRedundant.length ? `; ${aRedundant.join('; ')}, so it inherits as a chain` : ', fewer than 2 with numbers') };
  }
  const fWritten = oE => oC.aoChild.some(oA => oA.bAttr && !oA.bTree && oW.oRes.fMatchAttr(oA, [oE]));
  const aoTodo = aoSpace.filter(oE => oE.sNum !== oE.sNumGen && !fWritten(oE));
  if (!aoTodo.length) return { bOk: false, sWhy: `${sName} writes every renumbered attribute of its join` };
  const aKeyGen = aoTodo.map(oE => oE.oGenAttr.sKey);
  if (!bWriteIn) return { bOk: true, sConcept: sName, aChange: [...aoTodo.map(oE =>
    `"${oE.oGenAttr.sTitle}" (${oE.oGen.sFmmn || oE.oGen.sTitle}'${oE.sNumGen}_${oE.oGenAttr.sAttrWord.trim()}) → "${oE.sNum}_${oE.oGenAttr.sAttrWord.trim()} of ${sName}"`),
    `${sName}'NN_last_inherited, ${sName}'NN_last_own and the markers updated`] };
  const aLine = [];
  let oWNow = oW, sIdFirst = '', sPath = '';
  for (const sKeyGen of aKeyGen) {
    const oNodeNow = fNodeByKey(oWNow, oC.sKey);
    const oOut = fSpecialize(oWNow, oNodeNow, sKeyGen, true);
    if (!oOut.bOk) { aLine.push(`SKIP    ${sKeyGen}: ${oOut.sWhy}`); continue; }
    aLine.push(...oOut.aLine);
    sIdFirst ||= oOut.sId; sPath ||= oOut.sPath;
    oWNow = fRead(sRootIn);
  }
  const oLast = fFixConcept(sRootIn, oWNow, fNodeByKey(oWNow, oC.sKey), 'last', true);
  if (oLast.bOk) aLine.push(...oLast.aLine);
  return { bOk: true, aLine, sId: sIdFirst, sPath };
}

// ── rename ───────────────────────────────────────────────────────────────────
/**
 * DOING: the-word of an-attribute "03_method of G" → "03_way of G", and in every specific that inherits
 *   it with the-same word: the-titles and the-names X'03_method, X'method (formal) of their name::.
 *   An-inherited attribute asks the-scope (sScopeIn; none given: { bAskScope, bSameWord, sGen }):
 *   - 'origin' (ONLY with the-SAME word as its generic's): renamed from where that word starts, up the-chain
 *     (09_mapping_unit of Hnmdlogo → modelSyst'09_mapping_unit), and in every specific with that word;
 *   - 'here': this concept and its specifics with the-same number; this one keeps the-old word as a-name
 *     (Hnmdlogo'mapping_unit), so it still matches its generic's attribute.
 */
function fRename(sRootIn, oW, oNodeIn, sWordIn, bWriteIn, sScopeIn) {
  const oAttrIn = fFindAttr(oNodeIn);
  if (!oAttrIn) return { bOk: false, sWhy: 'no attribute "x of M" here' };
  const sWordNew = String(sWordIn).trim();
  if (!/^[^\s,!<>'"]+( [^\s,!<>'"]+)*$/.test(sWordNew)) return { bOk: false, sWhy: `"${sWordNew}" is not a name` };
  const fNorm = sIn => sIn.toLowerCase().replace(/\s+\([^)]*\)$/, '').replace(/-/g, '_').trim();
  const oInhIn = oW.oRes.fMatchAttr(oAttrIn, oW.oRes.fFindNumSpace(oAttrIn.oWholeNode));
  const bSameWord = !!oInhIn && fNorm(oInhIn.oGenAttr.sAttrWord) === fNorm(oAttrIn.sAttrWord);
  if (oInhIn && !sScopeIn) return { bOk: false, bAskScope: true, bSameWord,
    sGen: `${oInhIn.oGen.sFmmn}'${oInhIn.oGenAttr.sNum}_${oInhIn.oGenAttr.sAttrWord}`,
    sWhy: `"${oAttrIn.sTitle}" is inherited: --scope origin|here` };
  if (sScopeIn === 'origin' && oInhIn && !bSameWord) return { bOk: false, sWhy: `"${oAttrIn.sTitle}" is inherited from ${oInhIn.oGen.sFmmn}'${oInhIn.oGenAttr.sNum}_${oInhIn.oGenAttr.sAttrWord} with another word: rename it there, or --scope here` };
  // 'origin': up the-chain while the-generic-attribute has the-same word: the-origin of the-word
  let oAttr = oAttrIn;
  for (let nI = 0; sScopeIn !== 'here' && nI < 30; nI++) {
    const oInh = oW.oRes.fMatchAttr(oAttr, oW.oRes.fFindNumSpace(oAttr.oWholeNode));
    if (!oInh || fNorm(oInh.oGenAttr.sAttrWord) !== fNorm(oAttr.sAttrWord)) break;
    oAttr = oInh.oGenAttr;
  }
  // 'here' on an-inherited attribute: it keeps the-old word as a-name, the-key of its match
  const bKeepOld = sScopeIn === 'here' && !!oInhIn;
  const oC = oAttr.oWholeNode;
  const sWordOld = oAttr.sAttrWord.trim().replace(/\s+\([^)]*\)$/, '');
  // the-attribute and its followers: an-attribute in a-concept whose chain has C, whose OWN match (through
  //   its nearest generics) is the-attribute or a-follower {2026-12-02}: NOT one that matches a-nearer
  //   generic's attribute of the-same word (12_evaluation of Sngulagu is Hnmdlogo's, NOT model's)
  const aoNode = [oAttr];
  const oSetIn = new Set([oAttr]);
  const aoCand = [];
  for (const oFile of oW.aoFile) for (const oN of oFile.aoNode) {
    if (oN === oAttr || !oN.bAttr || oN.bTree || !oN.oWholeNode) continue;
    if (oW.oRes.fFindChain(oN.oWholeNode).includes(oC)) aoCand.push(oN);
  }
  for (let bMore = true; bMore;) {
    bMore = false;
    for (const oN of aoCand) {
      if (oSetIn.has(oN)) continue;
      const oM = oW.oRes.fMatchAttr(oN, oW.oRes.fFindNumSpace(oN.oWholeNode));
      if (oM && oSetIn.has(oM.oGenAttr)) { oSetIn.add(oN); aoNode.push(oN); bMore = true; }
    }
  }
  // a-follower with ANOTHER word (science'11_rlnReferent, by its name science'mapping_relation): its title
  //   stays, its names X'old become X'new, so it still matches
  const fSame = oN => fNorm(oN.sAttrWord) === fNorm(sWordOld);
  // a-numbered title has "_", NOT "-" or space (INH-HYPHEN): 09_mapping_unit
  const fWordTitle = oN => oN.sNum ? fFormal(sWordNew) : sWordNew;
  const sFrom = oAttr === oAttrIn ? [] : [`from its origin "${oAttr.sTitle}" (${oAttr.sNameShort}:${oAttr.nLine}), the-same word up the-chain`];
  const sKeep = bKeepOld ? [`here and in its specifics; "${oAttrIn.sTitle}" keeps the name ${oAttrIn.oWholeNode.sFmmn}'${fFormal(sWordOld)}: it still matches ${oInhIn.oGen.sFmmn}'${oInhIn.oGenAttr.sNum}_${oInhIn.oGenAttr.sAttrWord}`] : [];
  if (!bWriteIn) return { bOk: true, aChange: [...sFrom, ...sKeep, ...aoNode.map(oN => fSame(oN)
    ? `"${oN.sTitle}" → ${oN.sTitle.replace(sWordOld, fWordTitle(oN))}`
    : `"${oN.sTitle}": its names ${oN.oWholeNode.sFmmn}'${fFormal(sWordOld)} → '${fFormal(sWordNew)} (its own word stays)`)] };
  const sOldF = fEsc(fFormal(sWordOld)), sNewF = fFormal(sWordNew);
  const ooByFile = {};
  for (const oN of aoNode) (ooByFile[oN.sNameShort] ??= []).push(oN);
  const aLine = [];
  for (const [sShort, aoN] of Object.entries(ooByFile)) {
    const oFile = oW.ooFile[sShort];
    let sText = oFile.sText;
    for (const oN of aoN.sort((oA, oB) => oB.nStart - oA.nStart)) {
      let sSect = sText.slice(oN.nStart, oN.nEnd);
      const nSub = sSect.indexOf('<section', 1);
      let sOwn = nSub > 0 ? sSect.slice(0, nSub) : sSect;
      // the-title: the-word after its NN_
      if (fSame(oN)) sOwn = sOwn.replace(new RegExp(`(<h[1-9]\\b[^>]*>(?:\\d{2,3}[a-z]?_)?)${fEsc(sWordOld)}`, 'i'), `$1${fWordTitle(oN)}`);
      // the-names: X'NN_old, X'old (and as targets !⇒, !=)
      sOwn = sOwn.replace(/<p\b[^>]*>name::[\s\S]*?<\/p>/, sPara => {
        let sP = sPara.replace(new RegExp(`'(\\d{2,3}[a-z]?_)?${sOldF}(?=[,!\\s<])`, 'gi'), `'$1${sNewF}`);
        // a-name line the-rename made twice (X'old!⇒M and X'new!⇒M were both there): once
        const oSetLine = new Set();
        sP = sP.replace(/(\r?\n[ \t]*)(<br>\*\s*McshEngl\.[^\n]*)/g, (s0, sNl, sLine) => {
          if (oSetLine.has(sLine.trim())) return '';
          oSetLine.add(sLine.trim());
          return s0;
        });
        // 'here': the-clicked one keeps "X'old," after its LAST renamed name line (the-Fmmn pair stays first)
        if (bKeepOld && oN === oAttrIn) {
          const sOldName = `${oN.oWholeNode.sFmmn}'${fFormal(sWordOld)}`;
          const aoL = [...sP.matchAll(new RegExp(`(\\r?\\n)([ \\t]*)<br>\\*\\s*McshEngl\\.[^\\n]*'(?:\\d{2,3}[a-z]?_)?${fEsc(sNewF)}[,!][^\\n]*`, 'g'))];
          const aL = aoL[aoL.length - 1];
          if (aL && !sP.includes(`McshEngl.${sOldName},`)) {
            const nAt = aL.index + aL[0].length;
            sP = sP.slice(0, nAt) + `${aL[1]}${aL[2]}<br>* McshEngl.${sOldName},` + sP.slice(nAt);
          }
        }
        return sP;
      });
      sSect = sOwn + (nSub > 0 ? sSect.slice(nSub) : '');
      sText = sText.slice(0, oN.nStart) + sSect + sText.slice(oN.nEnd);
      aLine.push(`RENAME  ${fLabelNode(oN)} → ${sWordNew}`);
    }
    moFs.writeFileSync(oFile.sPath, sText);
  }
  return { bOk: true, aLine };
}

// ── go ───────────────────────────────────────────────────────────────────────
/**
 * OUTPUT: { aoTarget [{ sLabel, sDetail, sPath, sId }] }:
 *   go-generic: an-inherited attribute → its generic's; a-concept → its generics;
 *   go-specific: an-attribute → the-same attribute in the-specifics; a-concept → its specifics.
 */
function fGo(oW, oNodeIn, sOpIn) {
  const fT = oN => ({ sLabel: oN.sTitle, sDetail: `${oN.sNameShort}:${oN.nLine}`, sPath: oW.ooFile[oN.sNameShort].sPath, sId: oN.sId });
  const oAttr = fFindAttr(oNodeIn);
  // on the-attribute: the-innermost section is it (a-specific inside it is a-concept)
  const bOnAttr = !!oAttr && oNodeIn === oAttr;
  let aoTarget;
  if (sOpIn === 'go-generic') {
    if (bOnAttr) {
      const oInh = oW.oRes.fMatchAttr(oAttr, oW.oRes.fFindNumSpace(oAttr.oWholeNode));
      if (!oInh) return { bOk: false, sWhy: `"${oAttr.sTitle}" is not inherited` };
      aoTarget = [fT(oInh.oGenAttr)];
    } else {
      const oC = fFindConcept(oNodeIn);
      aoTarget = oC.aoGeneric.filter(oG => !oG.bTree).map(fT);
      if (!aoTarget.length) return { bOk: false, sWhy: `"${oC.sTitle}" has no generic` };
    }
  } else {
    if (bOnAttr) {
      const oC = oAttr.oWholeNode;
      aoTarget = [];
      for (const oFile of oW.aoFile) for (const oN of oFile.aoNode) {
        if (oN === oAttr || !oN.bAttr || oN.bTree || !oN.oWholeNode) continue;
        if (oW.oRes.fFindChain(oN.oWholeNode).includes(oC) && oW.oRes.fMatchAttr(oN, [{ oGen: oC, oGenAttr: oAttr }])) aoTarget.push(fT(oN));
      }
      if (!aoTarget.length) return { bOk: false, sWhy: `no specific writes "${oAttr.sTitle}"` };
    } else {
      const oC = fFindConcept(oNodeIn);
      aoTarget = [];
      for (const oFile of oW.aoFile) for (const oN of oFile.aoNode) if (oN.aoGeneric.includes(oC) && !oN.bTree) aoTarget.push(fT(oN));
      if (!aoTarget.length) return { bOk: false, sWhy: `"${oC.sTitle}" has no specific` };
    }
  }
  return { bOk: true, aoTarget };
}

/**
 * created: {2026-12-07}
 * DOING: reorder-file: the-reorder of EVERY concept of a-file that has numbered attributes (validate-file fix):
 *   its numbers without gaps or duplicates, names, order, NN_last; the-specifics follow. a-concept is-written
 *   only when its plan has changes; the-worldview is-read again after each write.
 * OUTPUT: { bOk, aLine, nConcept } (nConcept: the-concepts reordered), or { bOk: false, sWhy }
 */
function fReorderFile(sRootIn, sFileIn, bWriteIn) {
  const sStem = String(sFileIn).replace(/\.last\.html$/, '');
  let oW = fRead(sRootIn);
  if (!oW.ooFile[sStem]) return { bOk: false, sWhy: `no file ${sFileIn}` };
  // the-concepts in document order: a-node with numbered attributes, as its concept
  const aKey = [];
  for (const oN of oW.ooFile[sStem].aoNode) {
    if (!oN.aoChild.some(fNumbered)) continue;
    const oC = fFindConcept(oN);
    if (oC && oC.sNameShort === sStem && !aKey.includes(oC.sKey)) aKey.push(oC.sKey);
  }
  const aLine = [], aPlan = [];
  let nConcept = 0;
  for (const sKey of aKey) {
    const oC = oW.ooFile[sStem].aoNode.find(oN => oN.sKey === sKey);
    if (!oC) continue;
    const oPlan = fFixConcept(sRootIn, oW, oC, 'reorder', false);
    if (!oPlan.bOk) continue;
    nConcept++;
    if (!bWriteIn) { aPlan.push(`${oPlan.sConcept}: ${oPlan.aChange.join('; ')}`); continue; }
    const oDone = fFixConcept(sRootIn, oW, oC, 'reorder', true);
    if (oDone.aLine) aLine.push(...oDone.aLine);
    oW = fRead(sRootIn);
  }
  return bWriteIn ? { bOk: true, nConcept, aLine } : { bOk: true, nConcept, aChange: aPlan };
}

// ── main ─────────────────────────────────────────────────────────────────────
function fMain() {
  const aArg = process.argv.slice(2);
  const fArg = sName => { const nI = aArg.indexOf(sName); return nI === -1 ? '' : String(aArg[nI + 1] ?? ''); };
  const sRoot = aArg.find((sA, nI) => !sA.startsWith('--') && (nI === 0 || !aArg[nI - 1].startsWith('--')));
  const sOp = fArg('--op');
  if (!sRoot || !sOp) {
    console.log('inheritEdit.mjs - ' + aVersion[0]);
    console.log('USAGE: node dirValid/inheritEdit.mjs <sNameDir> --op show|plan-renumber|renumber|plan-generalize|generalize --file McshDir000000 --id idX [--to NN] [--gen file#id]');
    process.exit(1);
  }
  if (sOp === 'reorder-file' || sOp === 'plan-reorder-file') {
    const oOutFile = fReorderFile(sRoot, fArg('--file'), sOp === 'reorder-file');
    if (oOutFile.aLine) moFs.writeFileSync(moPath.join(sDirScript, 'inheritEdit.txt'),
      `inheritEdit ${sOp} ${fArg('--file')}\n` + oOutFile.aLine.map(sL => '  ' + sL).join('\n') + '\n');
    process.stdout.write(JSON.stringify(oOutFile) + '\n');
    return;
  }
  const oW = fRead(sRoot);
  const oNode = fFindNode(oW.ooFile, fArg('--file'), fArg('--id'));
  let oOut;
  if (!oNode) oOut = { bOk: false, sWhy: `no section #${fArg('--id')} in ${fArg('--file')}` };
  else if (sOp === 'show') oOut = fShow(oW, oNode);
  else if (sOp === 'plan-renumber' || sOp === 'renumber') oOut = fRenumber(sRoot, oW, oNode, fArg('--to'), sOp === 'renumber');
  else if (sOp === 'plan-generalize' || sOp === 'generalize') oOut = fGeneralize(sRoot, oW, oNode, fArg('--gen'), sOp === 'generalize');
  else if (/^(plan-)?(number-own|number-generic|last|reorder|delete-empty)$/.test(sOp)) {
    oOut = fFixConcept(sRoot, oW, oNode, sOp.replace(/^plan-/, ''), !sOp.startsWith('plan-'));
  }
  else if (sOp === 'plan-specialize-join' || sOp === 'specialize-join') oOut = fSpecializeJoin(sRoot, oW, oNode, sOp === 'specialize-join');
  else if (sOp === 'plan-specialize' || sOp === 'specialize') oOut = fSpecialize(oW, oNode, fArg('--gen'), sOp === 'specialize');
  else if (sOp === 'plan-rename' || sOp === 'rename') oOut = fRename(sRoot, oW, oNode, fArg('--word'), sOp === 'rename', fArg('--scope'));
  else if (sOp === 'go-generic' || sOp === 'go-specific') oOut = fGo(oW, oNode, sOp);
  else oOut = { bOk: false, sWhy: 'unknown --op ' + sOp };
  if (oOut.aLine) {
    moFs.writeFileSync(moPath.join(sDirScript, 'inheritEdit.txt'),
      `inheritEdit ${sOp} ${fArg('--file')}#${fArg('--id')}${fArg('--to') ? ' --to ' + fArg('--to') : ''}\n` +
      oOut.aLine.map(sL => '  ' + sL).join('\n') + '\n');
  }
  process.stdout.write(JSON.stringify(oOut) + '\n');
}

try {
  fMain();
} catch (oErr) {
  process.stdout.write(JSON.stringify({ bOk: false, sWhy: String(oErr && oErr.stack || oErr) }) + '\n');
  process.exit(1);
}
