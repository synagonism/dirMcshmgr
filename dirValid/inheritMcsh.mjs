#!/usr/bin/env node
/*
 * inheritMcsh.mjs - it checks the-inheritance of attributes from generic to specific concepts
 * The MIT License (MIT)
 *
 * Copyright (c) 2026 Kaseluris.Nikos.1959 (humnSngu)
 * kaseluris.nikos@gmail.com
 * https://synagonism.net/
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 *
 * DOING: it checks that the-attributes of a-specific line up with the-numbered
 *   attributes of its generic, as "02_cause of disease" → "02_cause of DssInfectious".
 *   - a-concept is a-section; its attributes are its part-sections "[NN_]attr of M",
 *     its specifics are its part-sections "M.specific" and the-sections
 *     its specific-tree:: links to; a-generic is also found from generic-tree:: links.
 *   - a-specific-attribute matches a-generic-attribute by its attr-word or by
 *     the-attr-words of its names (McshEngl.S'attr ~ McshEngl.G'attr), up the-whole generic-chain.
 *   - the-key of a-generic-attribute is its section-id (stable), NOT its number.
 *   Inheritance is implicit: a-specific WITHOUT an-attribute is NOT an-issue.
 * INPUT: the-path of a-dirMcsh-worldview.
 * OUTPUT: the-report in dirValid/inheritMcsh.txt, overwritten on every run;
 *   with --fix it writes the-NN_ of INH-NONUM into the-h-titles, when the-NN is free.
 * RUN:
 *   node dirValid/inheritMcsh.mjs <sNameDir> [--fix] [--delete-empty] [--fix-order] [--fix-name] [--fix-last] [--fix-num] [--sub Fmmn] [--chain Fmmn] [--file McshDir000000] [--local 3]
 */

import moFs from 'fs'
import moPath from 'path'
import { fileURLToPath } from 'url'
import { fFormalMvrwName01 } from './structuralMcsh.js'
import { fSplit_sections, fFindSect_overview, fStripTags, fExtractId, fExtractContentHrefs }
  from './parserMcsh.js'

const
  // contains the-versions of inheritMcsh.mjs
  aVersion = [
    'inheritMcsh.mjs.0-41-0.2026-12-28: h7,h8,h9-titles are read as the-h1..h6 (03_member_finding of memberorHmnm); before, their sections had NO title, so NO attributes',
    'inheritMcsh.mjs.0-40-0.2026-12-23: INH-LASTINH: a-link-stub (LAST_INHERITED) stays in a-concept WITHOUT numbered attributes, if it names and links the-last inherited one (28_relation_to_Conj of Arabadve); an-old one is renewed where it is',
    'inheritMcsh.mjs.0-39-0.2026-12-17: a-join generic in the-chain of another generic of the-join counts, if the-other LOST attributes of it (Mapgmodelsyst = Mapgmodel + system: Mapgmodel\'03_archetype keeps out system\'03_part): Mapgmodelsyst is a-join again, its numbers kept',
    'inheritMcsh.mjs.0-38-3.2026-12-17: a-name X\'word of an-attribute, X the-Fmmn of a-concept NOT its whole or in the-chain of its whole (Hmdlname\'archetype at Hmdlsmview\'21_encoding_unit), is NOT an-attr-key (21 was matched to 03_archetype)',
    'inheritMcsh.mjs.0-38-2.2026-12-17: two link-stubs of a-whole to the-same target (09_decoding_unit, 18_encoding_unit → Mcs) do NOT take each other\'s title-key from the-names there (18 was matched to 09, so --fix-num waited)',
    'inheritMcsh.mjs.0-38-1.2026-12-07: "...entity:genericChain" closes a-chain as the-old "...entity:generic"',
    'inheritMcsh.mjs.0-38-0.2026-12-06: EVERY concept is an-entity: a-concept whose generic-tree:: ends in "...entity:generic" with NO other generic gets entity as generic (its 01_attribute, 02_expression are inherited)',
    'inheritMcsh.mjs.0-37-0.2026-12-05: a-link-stub to a-SIBLING attribute of the-same whole (33_encoding_unit (link) → 10_decoding_unit: one concept, two roles) keeps only its title-key, not the-sibling\'s keys; INH-TITLENAME keeps the-stub\'s title-name X\'33_encoding_unit at its target (NOT an-old number)',
    'inheritMcsh.mjs.0-36-0.2026-12-05: SUB-NUMBERS 09a_argu_name: an-own attribute right after 09, a-specific of its concept (INH-SUBNUM checks it); fNumKey orders 09 < 09a < 09b < 10; NOT in INH-OWNNUM, own-numbering, (OWN); X\'19c_last_own',
    'inheritMcsh.mjs.0-35-0.2026-12-02: (OWN) in the-title of every own attribute of a-join INSIDE its inherited numbers, except the-last own (LAST_OWN): 09_decoding_unit (OWN) of modelSyst',
    'inheritMcsh.mjs.0-34-0.2026-12-02: a-join with own numbers below its last inherited (INH-JOINOWN, modelSyst own 09 10, last 19) gets (LAST_INHERITED) too; a-stub goes before the-first numbered attribute above the-last inherited',
    'inheritMcsh.mjs.0-33-1.2026-12-02: MvrwMain → MvrwFmmn in a-comment',
    'inheritMcsh.mjs.0-33-0.2026-12-02: Main → Fmmn in names (sFmmn, oMapFmmn, fCheckFmmnX …) and main-name → Fmmn in messages and comments',
    'inheritMcsh.mjs.0-32-0.2026-12-01: TOC markers (LAST_INHERITED) (also on all-inherited concepts: after the-last numbered) and (LAST_OWN) on the-last own; names Fmmn\'NN_last_inherited and Fmmn\'NN_last_own replace Fmmn\'NN_last',
    'inheritMcsh.mjs.0-31-0.2026-12-01: INH-LAST: EVERY concept with a-main-name and numbers (own or of its chain) gets Fmmn\'NN_last, an-attribute-concept too (Modelarcho\'02_last)',
    'inheritMcsh.mjs.0-30-0.2026-12-01: INH-LAST: a-concept with numbered attributes and NO specifics gets Fmmn\'NN_last too (Hnmdssmdview\'11_last)',
    'inheritMcsh.mjs.0-29-0.2026-11-30: INH-HYPHEN --fix-hyphen: "_" NOT "-" in numbered titles; INH-LASTINH --fix-lastinh: "22_mind_name (last_inherited) of X" on the-refined last inherited attribute, else a-link-stub to it before the-first own (NOT an-attribute); INH-JOINOWN: a-join with own numbers below the-last inherited gets none; attr-keys: "-" = "_"',
    'inheritMcsh.mjs.0-28-0.2026-11-30: attribute numbers NN_ of 2 or 3 digits (SoctAlgo 100_+): the-2-digit regexes re-prefixed titles 103_102_x; numbers compared as numbers (order, slots); a-join numbers its inherited attributes after the-last inherited one, not after the-own (98..102)',
    'inheritMcsh.mjs.0-27-0.2026-11-29: Mmn → Fmmn (formal main-mind-name): names, comments, messages (fFindFmmn, sFmmn, Fmmn_char, fmmn_attr)',
    'inheritMcsh.mjs.0-26-0.2026-11-28: a-text-reference is-read "!@File.last.html#id" (written form) and "!@File#id" (short)',
    'inheritMcsh.mjs.0-25-2.2026-11-26: a-link-stub has as attr-keys the-names Whole\'word of its target (Hnmdlogo\'user at Hnmdimpler: 22_implementor IS the-inherited user); INH-LAST: an-attribute with its own attributes is a-generic too',
    'inheritMcsh.mjs.0-25-1.2026-11-26: INH-EMPTY: NOT an-attribute of a-join with another number than its generic\'s (it says its number)',
    'inheritMcsh.mjs.0-25-0.2026-11-26: a-JOIN (a-concept with 2+ numbered generics) loses nothing: its space is the-union of its generics\' spaces, numbered by the-join (its written numbers, then the-generic\'s if free, then after the-last); its specifics inherit the-joined numbers',
    'inheritMcsh.mjs.0-24-1.2026-11-25: a-title note "x (4_digits) of M" (a-space, then any (…)) is dropped like a-new name',
    'inheritMcsh.mjs.0-24-0.2026-11-25: INH-OWNNUM: the-own numbers run WITHOUT gaps from the-chain last + 1, in their order (inner gaps and twice-given numbers too)',
    'inheritMcsh.mjs.0-23-4.2026-11-25: MvrwGstr03 reports INH-GENDUP (two attributes with the-same NN_ in a-concept)',
    'inheritMcsh.mjs.0-23-3.2026-11-25: --fix-num: a-concept with ONE colliding new number waits whole (no half-done shift)',
    'inheritMcsh.mjs.0-23-2.2026-11-25: INH-OWNNONUM numbers come after the-own numbers AS SHIFTED (02_x 03_y + z left 03_x 03_y)',
    'inheritMcsh.mjs.0-23-1.2026-11-22: own numbering (NONUM by hand) only when a-number collides with the-chain, NOT for own numbers after it',
    'inheritMcsh.mjs.0-23-0.2026-11-22: --fix-nonum: ONLY INH-NONUM gets the-NN_ of its generic-attribute (NOT OWNNONUM)',
    'inheritMcsh.mjs.0-22-0.2026-11-20: MISC-ATTRIBUTE (or MISC) of X and the-attributes inside it get NO number (like evoluting): no NONUM, OWNNONUM, OWNNUM, no shift',
    'inheritMcsh.mjs.0-21-3.2026-11-20: fFindInheritAttr reads the-WHOLE worldview (the-dir with dirNamidx), also when validate-file gives a-sub-dir',
    'inheritMcsh.mjs.0-21-2.2026-11-19: a-link-stub whose target is NOT read (or broken: Hvre06) is skipped, NOT a-TITLEHAND',
    'inheritMcsh.mjs.0-21-1.2026-11-19: --fix-stub: ONLY the-names at the-link-targets of link-stubs',
    'inheritMcsh.mjs.0-21-0.2026-11-19: --fix-name: a-link-stub "06_input of M (link)" gets its name at the-link target (M\'08_input → M\'06_input, or M\'06_input next to M\'input)',
    'inheritMcsh.mjs.0-20-0.2026-11-19: INH-OWNNUM also a-GAP: the-own numbers start RIGHT after the-chain (last 05, 08_input → 06_input)',
    'inheritMcsh.mjs.0-19-0.2026-11-19: a-title "x (N) of M" (N a-new name) is the-attribute "x of M"',
    'inheritMcsh.mjs.0-18-0.2026-11-19: INH-TITLEHAND: a-link-stub "NN_x of M (link)" without name:: is OK',
    'inheritMcsh.mjs.0-17-0.2026-11-18: the-marker X\'NN_last is NOT an-attr-key (04_argument of bodyNo matched entity\'01_attribute by "last")',
    'inheritMcsh.mjs.0-16-0.2026-11-18: INH-LAST --fix keeps a-right X\'NN_last line (also X\'NN_last!⇒M), deletes the-old ones',
    'inheritMcsh.mjs.0-15-0.2026-11-17: INH-OWNNUM --fix-num shifts ALL own numbers of the-specific (order kept); a-shift follows down',
    'inheritMcsh.mjs.0-14-0.2026-11-17: MvrwGstr03 WRONGNUM, OWNNUM messages give the-fix: --concept Mmn --fix-num --fix-name',
    'inheritMcsh.mjs.0-13-0.2026-11-17: the-attributes inside an-evoluting section are NOT numbered (no NONUM, OWNNONUM, ...)',
    'inheritMcsh.mjs.0-12-0.2026-11-17: --chain Mmn (inheritChain.txt); --fix-num WRONGNUM+OWNNUM; --sub Mmn a-concept-tree only',
    'inheritMcsh.mjs.0-11-0.2026-11-17: INH-TITLENAME: an-old number of another word X\x27KK_y (title NN_) loses it: X\x27y',
    'inheritMcsh.mjs.0-10-0.2026-11-17: INH-LAST: a-generic has the-name Mmn\'NN_last; --fix writes it',
    'inheritMcsh.mjs.0-9-0.2026-11-17: INH-OWNNONUM: an-own attribute without number gets the-next NN after the-chain; --fix writes it',
    'inheritMcsh.mjs.0-8-0.2026-11-16: fFindInheritAttr remembers its result while the-files are unchanged',
    'inheritMcsh.mjs.0-7-0.2026-11-16: INH-OWNNUM; fFindInheritAttr exported for MvrwGstr03 inherited_attr of structuralMcsh.js',
    'inheritMcsh.mjs.0-6-0.2026-11-16: INH-TITLENAME, --fix-name: a-numbered attribute has its title "relation\'02_valence" as name',
    'inheritMcsh.mjs.0-5-0.2026-11-16: a-plain-name generic "* X," resolves as X:generic, else reported in INH-GNTRTEXT',
    'inheritMcsh.mjs.0-4-0.2026-10-31: generic-tree names X:generic (was X_Gntr)',
    'inheritMcsh.mjs.0-3-0.2026-10-19: generic-tree names X_Gntr (was X-Gntr), ":" ends a-text-reference',
    'inheritMcsh.mjs.0-2-0.2026-10-18: --delete-empty, --fix-order, own-numbering, INH-GENDUP',
    'inheritMcsh.mjs.0-1-0.2026-10-17: creation'
  ],
  // the-dir of this script: inheritMcsh.txt is written next to IT
  sDirScript = moPath.dirname(fileURLToPath(import.meta.url)),
  // an-attribute-title: "02_cause of DssInfectious"
  rTitleAttr = /^(?:(\d{2,3}[a-z]?)_)?(.+?) of (\S.*)$/,
  // the-attributes that get NO number: the-end-sections and MISC-ATTRIBUTE
  rAttrNoNum = /^(info[-_ ]?resource|doing|evoluting|misc([-_ ]?attribute)?)$/i,
  // the-sections whose attributes inside get NO number either
  rAttrNoNumInside = /^(evoluting|misc([-_ ]?attribute)?)$/i,
  // a-new name or a-note N in a-title "x (N) of M": the-attribute is "x of M" (a-space before "(";
  //   "03_doctype (1|2_letters)" too; glued "03_doctype_(1|2_letters)" is NOT one)
  rNewNameTitle = /\s+\([^\s()]+\)/g,
  // the-markers in a-title: "21_mind_name (LAST_INHERITED) of X", "25_relation_to_logo (LAST_OWN) of X"
  //   (the-old "(last_inherited)" is read too, and rewritten)
  rLastInh = /\s\((?:last_inherited|LAST_INHERITED)\)/,
  rLastOwn = /\s\(LAST_OWN\)/,
  // a-name X'NN_last, X'NN_last_inherited, X'NN_last_own: NOT an-attribute-name
  rNameLast = /'\d{2,3}[a-z]?_last(?:_inherited|_own)?$/,
  // a-heading of a-section, first in its own html
  rHeading = /<h([1-9])\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/,
  // a-paragraph with its id
  rPara = /<p\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/p>/g,
  // an-English-name-line
  rNameEngl = /<br>\*\s*McshEngl\.([^\n,]+),/g,
  // a-text-reference: "name!@McshCor000012#idMdl014", "name!@#idMdl014" (same file)
  //   written "name!@McshCor000012.last.html#idMdl014" (the-short "!@McshCor000012#idMdl014" is read too)
  rRef = /!@(Mcsh[A-Za-z]*\d{6})?(?:\.last\.html)?#(id[^\s,<"':]+)/g,
  // the-name of a-generic-tree, in its own generic-tree::  "<br>* McshEngl.system:generic,"
  rGntrDef = /<br>\*\s*McshEngl\.([^\s,<!]+:generic)[,!]/g,
  // a-text-entry of a-generic: "<br>* system:generic,"; NOT "McshEngl.…", NOT "...entity:genericChain"
  rGntrUse = /<br>\*\s*(?!McshEngl\.|\.\.\.)([^\s,<!*]+:generic),/g,
  // a-plain-name entry of a-generic: "<br>* head-of-vertebrate,"; NOT a-link, NOT !@, NOT ⧺cpt..⧺
  rGntrPlain = /<br>\*\s*(?!McshEngl\.|\.\.\.)([^\s,<!*:⧺?]+),/g

/**
 * OUTPUT: the-file-name without its '.last.html', as McshDir000000.
 */
function fFindNameShort(sNameFileIn) {
  return String(sNameFileIn ?? '').replace(/\.last\.html$/, '');
}

/**
 * OUTPUT: the-paths of the-Mcsh*.last.html files of a-worldview, NOT in dirUcd.
 */
function fFindFile_all(sNameDirIn) {
  const aPath = [];
  function fWalk(sDir) {
    for (const oEnt of moFs.readdirSync(sDir, { withFileTypes: true })) {
      const sPath = moPath.join(sDir, oEnt.name);
      if (oEnt.isDirectory()) {
        if (!['node_modules', 'dirUcd', 'dirNamidx', 'dirWrdidx'].includes(oEnt.name)) fWalk(sPath);
      } else if (/^Mcsh.*\.last\.html$/.test(oEnt.name)) aPath.push(sPath);
    }
  }
  fWalk(sNameDirIn);
  return aPath.sort();
}

/**
 * SUB-NUMBER: "09a_argu_name of Hnmdlogo" is an-own attribute placed right after 09, a-specific of
 *   the-concept of 09 (its specific-tree:: names it, or 09 is in its generic-chain) {2026-12-05}.
 * OUTPUT: fNumKey: the-order key of a-number: "09" → 9, "09a" → 9.01, "09b" → 9.02; none → NaN.
 *   fIsSub: true for a-sub-number "09a".
 */
function fNumKey(sNumIn) {
  const aNum = /^(\d{2,3})([a-z]?)$/.exec(sNumIn ?? '');
  return aNum ? Number(aNum[1]) + (aNum[2] ? (aNum[2].charCodeAt(0) - 96) / 100 : 0) : NaN;
}
function fIsSub(sNumIn) {
  return /^\d{2,3}[a-z]$/.test(sNumIn ?? '');
}

/**
 * OUTPUT: the-normalized attr-word: lowercase, no NN_, no att003-, no -003.
 */
function fNormAttr(sAttrIn) {
  return sAttrIn.toLowerCase().trim()
    .replace(/^\d{2,3}[a-z]?_/, '')
    .replace(/^att\d+-?/, '')
    .replace(/-\d+$/, '')
    .replace(/,$/, '')
    // a-numbered title has "_" (INH-HYPHEN): "relation-to-logo" IS "relation_to_logo"
    .replace(/-/g, '_');
}

/**
 * OUTPUT: the-English-names of a-name::-paragraph, without their !⇒ !=... suffix,
 *   and the-Fmmn: the-most frequent target of !⇒, else the-first name.
 */
function fReadNameEngl(sNamParaIn) {
  const aName = [];
  const oCountTarget = {};
  let aMatch;
  rNameEngl.lastIndex = 0;
  while ((aMatch = rNameEngl.exec(sNamParaIn)) !== null) {
    const sFull = aMatch[1].trim();
    aName.push(sFull.split('!')[0].trim());
    const aTarget = sFull.match(/!⇒([^!]+)/);
    if (aTarget) oCountTarget[aTarget[1].trim()] = (oCountTarget[aTarget[1].trim()] ?? 0) + 1;
  }
  const aoTarget = Object.entries(oCountTarget).sort((aA, aB) => aB[1] - aA[1]);
  const sFmmn = aoTarget.length ? aoTarget[0][0] : (aName[0] ?? '');
  return { aName, sFmmn, bFmmnTarget: aoTarget.length > 0 };
}

/**
 * DOING: it reads one file into concept-nodes, one per section.
 * OUTPUT: { sNameShort, sText, aoNode, oNodeById, oSectByElmtId }
 */
function fReadFile(sPathIn) {
  const sText = moFs.readFileSync(sPathIn, 'utf8');
  const sNameShort = fFindNameShort(moPath.basename(sPathIn));
  const aNlIdx = [];
  for (let nI = 0; nI < sText.length; nI++) if (sText[nI] === '\n') aNlIdx.push(nI);
  // the-line (1-based) of a-position: binary search on the-newlines
  function fFindLine(nPos) {
    let nLo = 0, nHi = aNlIdx.length;
    while (nLo < nHi) { const nM = (nLo + nHi) >> 1; if (aNlIdx[nM] < nPos) nLo = nM + 1; else nHi = nM; }
    return nLo + 1;
  }

  const aoNode = [];
  const oNodeById = {};
  const oSectByElmtId = {};   // every element-id → the-id of its innermost section
  for (const oRaw of fSplit_sections(sText)) {
    if (!oRaw.sNameId) continue;
    const sOwn = fFindSect_overview(oRaw.sRawHtml);
    for (const sIdElmt of fExtractId(sOwn)) oSectByElmtId[sIdElmt] = oRaw.sNameId;
    const aHead = sOwn.match(rHeading);
    const sHeadHtml = aHead ? aHead[3] : '';
    const bLinkStub = /<a\b/.test(sHeadHtml);
    const sTitle = fStripTags(sHeadHtml.replace(/\(\s*<a\b[\s\S]*?<\/a>\s*\)/g, ''))
      .replace(/\s+/g, ' ').replace(/,$/, '').trim();
    const nLine = fFindLine(oRaw.nStart + (aHead ? sOwn.indexOf(aHead[0]) : 0));

    // the-paragraphs of the-section itself
    const ooPara = {};   // sKind → html
    const aoParaOther = [];
    let aPara;
    rPara.lastIndex = 0;
    while ((aPara = rPara.exec(sOwn)) !== null) {
      const sBody = aPara[2];
      const sKind = (sBody.match(/^\s*([A-Za-z-]+)::/) ?? [])[1] ?? '';
      if (['name', 'description', 'generic-tree', 'specific-tree'].includes(sKind)) {
        ooPara[sKind] = (ooPara[sKind] ?? '') + sBody;
      } else aoParaOther.push(sBody);
    }

    const aAttr = sTitle.replace(rNewNameTitle, "").match(rTitleAttr);
    const { aName, sFmmn, bFmmnTarget } = fReadNameEngl(ooPara.name ?? '');
    const bTree = /^[A-Z-]*TREE\b/.test(sTitle);
    // the-marker of the-last inherited attribute "22_mind_name (last_inherited) of X": on the-attribute
    //   itself when X refines it, else a-link-stub to it, that is NOT an-attribute of X (INH-LASTINH)
    const bLastInh = rLastInh.test(sTitle);
    const bLastInhStub = bLastInh && bLinkStub;
    const bLastOwn = rLastOwn.test(sTitle);
    const bOwnMark = /\s\(OWN\)/.test(sTitle);
    const oNode = {
      sNameShort,
      sId: oRaw.sNameId,
      sKey: sNameShort + '#' + oRaw.sNameId,
      sIdWhole: oRaw.sIdWhole_elmt ?? (oRaw.sNameId === 'idOverview' ? null : 'idOverview'),
      sIdHead: aHead ? aHead[2] : null,
      sTitle,
      nLine,
      bLinkStub,
      // the-href of a-link-stub "06_input of M (link)": its names are at that target
      sHrefStub: bLinkStub ? ((sHeadHtml.match(/href="([^"]+)"/) ?? [])[1] ?? null) : null,
      bTree,
      bLastInh,
      bLastInhStub,
      bLastOwn,
      bOwnMark,
      nLevel: aHead ? Number(aHead[1]) : 0,
      bAttr: !!aAttr && !/^overview$/i.test(aAttr[2]) && !bLastInhStub,
      sNum: aAttr ? (aAttr[1] ?? null) : null,
      sAttrWord: aAttr ? aAttr[2] : null,
      bSpecific: !aAttr && /\./.test(sTitle),
      aName,
      sFmmn,
      bFmmnTarget,
      sGenericTree: ooPara['generic-tree'] ?? '',
      sSpecificTree: ooPara['specific-tree'] ?? '',
      sDescription: ooPara.description ?? '',
      nParaOther: aoParaOther.length,
      bHasChildSect: /<section\b/.test(oRaw.sRawHtml.slice(1)),
      // a-name in another McsLago is info for the-name-index
      bNameOther: /<br>\*\s*Mcsh(?!Engl)[A-Z][a-z]{3}\./.test(ooPara.name ?? ''),
      nStart: oRaw.nStart,
      nEnd: oRaw.nStart + oRaw.sRawHtml.length,
      oSetIdElmt: fExtractId(oRaw.sRawHtml),
      aoChild: [],
      aoGeneric: []
    };
    // the-attr-keys: the-attr-word and the-attr-words of the-names "X'attr"
    oNode.oSetAttrKey = new Set();
    if (oNode.bAttr) {
      oNode.oSetAttrKey.add(fNormAttr(oNode.sAttrWord));
      for (const sName of aName) {
        // the-marker "X'NN_last" is NOT an-attribute-name: every generic has one (key "last")
        if (rNameLast.test(sName)) continue;
        const nQ = sName.lastIndexOf("'");
        if (nQ > 0) oNode.oSetAttrKey.add(fNormAttr(sName.slice(nQ + 1)));
      }
      // 'att012' alone is a-number, NOT an-attr-word
      oNode.oSetAttrKey.delete('');
    }
    aoNode.push(oNode);
    oNodeById[oNode.sId] = oNode;
  }
  for (const oNode of aoNode) {
    const oWhole = oNode.sIdWhole ? oNodeById[oNode.sIdWhole] : null;
    if (oWhole && oWhole !== oNode) { oWhole.aoChild.push(oNode); oNode.oWholeNode = oWhole; }
  }
  // the-text-references "name!@McshCor000012#idMdl014" (or "name!@#idMdl014" in the-same file)
  const aoRef = [];
  let aRef;
  rRef.lastIndex = 0;
  while ((aRef = rRef.exec(sText)) !== null) {
    aoRef.push({ sNameShort, sRaw: aRef[0], sFile: aRef[1] ?? sNameShort, sId: aRef[2],
      nLine: fFindLine(aRef.index) });
  }
  return { sNameShort, sText, sPath: sPathIn, aoNode, oNodeById, oSectByElmtId, aoRef,
    oSetId: fExtractId(sText) };
}

/**
 * OUTPUT: the-!@ references of an-html as hrefs ('McshCor000012.last.html#idX' or '#idX'),
 *   so they resolve as the-links do.
 */
function fExtractRefs(sHtmlIn) {
  const aHref = [];
  let aRef;
  rRef.lastIndex = 0;
  while ((aRef = rRef.exec(sHtmlIn)) !== null) {
    aHref.push((aRef[1] ? aRef[1] + '.last.html' : '') + '#' + aRef[2]);
  }
  return aHref;
}

/**
 * DOING: it builds the-generic-links of every node and checks the-attributes.
 */
function fCheck(aoFileIn, nLocalMinIn) {
  const ooFile = {};
  for (const oFile of aoFileIn) ooFile[oFile.sNameShort] = oFile;

  // the-concept a-tree-section talks about is its whole
  function fOwner(oNodeIn) {
    let oNode = oNodeIn;
    const oFile = ooFile[oNode.sNameShort];
    while (oNode && (oNode.bTree) && oNode.sIdWhole) oNode = oFile.oNodeById[oNode.sIdWhole];
    return oNode;
  }
  // a-href → the-concept-node it names, or null
  function fResolveHref(sHrefIn, oFromIn) {
    const aMatch = sHrefIn.match(/^(?:(?:[^#]*\/)?(Mcsh[^/#]*?)\.last\.html)?#(.+)$/);
    if (!aMatch) return null;
    const oFile = aMatch[1] ? ooFile[aMatch[1]] : ooFile[oFromIn.sNameShort];
    if (!oFile) return null;
    const sIdSect = oFile.oNodeById[aMatch[2]] ? aMatch[2] : oFile.oSectByElmtId[aMatch[2]];
    return sIdSect ? fOwner(oFile.oNodeById[sIdSect]) : null;
  }
  function fAddGeneric(oSpec, oGen, bTreeIn) {
    if (!oSpec || !oGen || oSpec === oGen) return;
    // the-order of its generic-tree:: (the-order of a-join), NOT the-order the-files are read
    if (bTreeIn && !(oSpec.aoGenTree ??= []).includes(oGen)) oSpec.aoGenTree.push(oGen);
    if (oSpec.aoGeneric.includes(oGen)) return;
    oSpec.aoGeneric.push(oGen);
  }

  const aoNodeAll = aoFileIn.flatMap(oFile => oFile.aoNode);

  // a-link-stub "22_implementor of Hnmdlogo (link)" has its names at its target: the-names "Whole'word"
  //   there (Hnmdlogo'user!⇒Hnmdimpler) are attr-keys of the-stub too: it IS the-inherited user (no 28_user)
  // the-title-keys of the-link-stubs of a-whole, per target: two stubs to the-same target
  //   ("09_decoding_unit of Hmdlmdview (link)", "18_encoding_unit of Hmdlmdview (link)" → Mcs) do NOT take
  //   each other's key from the-names there (Hmdlmdview'18_encoding_unit would steal 09)
  const fStubTarget = oNode => {
    const aHref = (oNode.sHrefStub ?? '').match(/^(?:.*?\/)?(?:([^/#]+)\.last\.html)?#([^#]+)$/);
    return aHref ? aoFileIn.find(oF => oF.sNameShort === (aHref[1] ?? oNode.sNameShort))?.oNodeById[aHref[2]] : null;
  };
  const oMapStubKey = new Map(); // oWholeNode → Map(oNodeT → Set(title-key))
  for (const oNode of aoNodeAll) {
    if (!oNode.bLinkStub || !oNode.bAttr || !oNode.oWholeNode?.sFmmn) continue;
    const oNodeT = fStubTarget(oNode);
    if (!oNodeT) continue;
    if (!oMapStubKey.has(oNode.oWholeNode)) oMapStubKey.set(oNode.oWholeNode, new Map());
    const oMapT = oMapStubKey.get(oNode.oWholeNode);
    if (!oMapT.has(oNodeT)) oMapT.set(oNodeT, new Set());
    oMapT.get(oNodeT).add(fNormAttr(oNode.sAttrWord ?? ''));
  }
  for (const oNode of aoNodeAll) {
    if (!oNode.bLinkStub || !oNode.bAttr || !oNode.oWholeNode?.sFmmn) continue;
    const oNodeT = fStubTarget(oNode);
    if (!oNodeT) continue;
    const sKeyTitle = fNormAttr(oNode.sAttrWord ?? '');
    const oSetKeyOther = new Set([...(oMapStubKey.get(oNode.oWholeNode)?.get(oNodeT) ?? [])].filter(sK => sK !== sKeyTitle));
    // a-stub to a-SIBLING attribute of the-same whole ("33_encoding_unit of Hnmdsmvw (link)" → 10_decoding_unit,
    //   one concept in two roles): its title is its key; the-sibling's own keys (decoding_unit) would steal its number
    //   and the-target holds the-stub's names (Hnmdsmvw'decoding_unit) FOR the-stub: NOT its own keys, so
    //   "10_encoding_unit (Semucnpt)" is matched by encoding_unit only, the-stub 17_decoding_unit by decoding_unit
    if (oNodeT.bAttr && oNodeT.oWholeNode === oNode.oWholeNode) {
      const sKeyOwnT = fNormAttr(oNodeT.sAttrWord ?? '');
      for (const sKey of oNode.oSetAttrKey) if (sKey !== sKeyOwnT) oNodeT.oSetAttrKey.delete(sKey);
      continue;
    }
    const sPre = oNode.oWholeNode.sFmmn + "'";
    for (const sName of oNodeT.aName) {
      if (!sName.startsWith(sPre) || rNameLast.test(sName)) continue;
      const sKey = fNormAttr(sName.slice(sPre.length));
      if (sKey && !oSetKeyOther.has(sKey)) oNode.oSetAttrKey.add(sKey);
    }
  }

  // the-names of the-generic-trees: "McshEngl.system:generic" in system's generic-tree:: → system.
  //   a-name defined twice is ambiguous: NOT used, reported.
  const ooGntrDef = {};   // sNameLower → [{ oNode, sDef }]
  const oNodeByName = {}; // sName → [oNode], the-English-names of the-concepts
  const oNodeByFmmn = {}; // sFmmn → [oNode]
  for (const oNode of aoNodeAll) {
    if (oNode.sGenericTree) {
      const oOwner = fOwner(oNode);
      for (const aDef of oNode.sGenericTree.matchAll(rGntrDef)) {
        const aoDef = (ooGntrDef[aDef[1].toLowerCase()] ??= []);
        if (!aoDef.some(oD => oD.oNode === oOwner)) aoDef.push({ oNode: oOwner, sDef: aDef[1] });
      }
    }
    if (oNode.bTree) continue;
    for (const sName of oNode.aName) (oNodeByName[sName] ??= []).push(oNode);
    if (oNode.sFmmn) (oNodeByFmmn[oNode.sFmmn] ??= []).push(oNode);
  }
  // a-text-entry "X:generic" → { oNode } or { sWhy }: the-definition exact, then any case,
  //   then the-ONE concept named X (Fmmn first)
  function fResolveGntr(sGntrIn) {
    const aoDef = ooGntrDef[sGntrIn.toLowerCase()] ?? [];
    const aoExact = aoDef.filter(oD => oD.sDef === sGntrIn);
    const aoUse = aoExact.length ? aoExact : aoDef;
    if (aoUse.length === 1) return { oNode: aoUse[0].oNode };
    if (aoUse.length > 1) return { sWhy: 'defined ' + aoUse.length + ' times: ' +
      aoUse.map(oD => `${oD.oNode.sNameShort}:${oD.oNode.nLine}`).join(', ') };
    const sName = sGntrIn.replace(/:generic$/, '');
    for (const aoNode of [oNodeByFmmn[sName], oNodeByName[sName]]) {
      if (aoNode?.length === 1) return { oNode: aoNode[0] };
      if (aoNode?.length > 1) return { sWhy: `not defined; ${aoNode.length} concepts named ${sName}` };
    }
    return { sWhy: 'not defined, no concept named ' + sName };
  }
  const aoGntrText = [];  // the-unresolved text-entries, for INH-GNTRTEXT
  // a-node → the-nodes its specific-tree:: names (attributes too), for INH-SUBNUM
  const oMapSpecTree = new Map();

  for (const oNode of aoNodeAll) {
    const oFile = ooFile[oNode.sNameShort];
    const oOwner = fOwner(oNode);
    // structural: a-specific-section's generic is its whole
    if (oNode.bSpecific && oNode.sIdWhole) fAddGeneric(oNode, fOwner(oFile.oNodeById[oNode.sIdWhole]));
    // generic-tree:: links of the-owner, before the-first "===" line that leads siblings
    if (oNode.sGenericTree) {
      const sGtr = oNode.sGenericTree.split(/<br>===\s*(?:sibling|att)/)[0];
      for (const sHref of [...fExtractContentHrefs(sGtr), ...fExtractRefs(sGtr)]) {
        fAddGeneric(oOwner, fResolveHref(sHref, oNode), true);
      }
      // the-text-entries "* system:generic," — the-standard way to denote the-generic
      for (const aUse of sGtr.matchAll(rGntrUse)) {
        const oResolved = fResolveGntr(aUse[1]);
        if (oResolved.oNode) fAddGeneric(oOwner, oResolved.oNode, true);
        else aoGntrText.push({ oAttr: oNode, sLabel: `${aUse[1]}: ${oResolved.sWhy}` });
      }
      // a-plain-name "* X," resolves as "X:generic": its generic-tree, else the-ONE concept named X
      for (const aUse of sGtr.matchAll(rGntrPlain)) {
        const oResolved = fResolveGntr(aUse[1] + ':generic');
        if (oResolved.oNode) fAddGeneric(oOwner, oResolved.oNode, true);
        else aoGntrText.push({ oAttr: oNode, sLabel: `${aUse[1]} (plain name): ${oResolved.sWhy}` });
      }
    }
    // specific-tree:: links: each target has the-owner as generic
    if (oNode.sSpecificTree) {
      for (const sHref of [...fExtractContentHrefs(oNode.sSpecificTree), ...fExtractRefs(oNode.sSpecificTree)]) {
        const oSpec = fResolveHref(sHref, oNode);
        // every target, attributes too: a-sub-number 09a must be named in the-specific-tree:: of 09
        if (oSpec) (oMapSpecTree.get(oOwner) ?? oMapSpecTree.set(oOwner, new Set()).get(oOwner)).add(oSpec);
        // an-attribute "X of M" is a-part, NOT a-specific of M
        if (oSpec && !oSpec.bAttr) fAddGeneric(oSpec, oOwner);
      }
    }
  }
  // EVERY concept is an-entity: "* ...entity:genericChain," (the-old "...entity:generic,") closes a-chain; a-concept with it and NO other
  //   generic (the-top of its chain) gets entity, so entity'01_attribute and 02_expression are inherited
  const oEntity = fResolveGntr('entity:generic').oNode;
  if (oEntity) {
    for (const oNode of aoNodeAll) {
      // the-generic-tree:: is in the-GENERIC-SPECIFIC-TREE section: its owner is the-concept
      if (!/<br>\*\s*\.\.\.entity:generic(Chain)?,/.test(oNode.sGenericTree)) continue;
      const oOwner = fOwner(oNode);
      if (oOwner && oOwner !== oEntity && oOwner.aoGeneric.length === 0) fAddGeneric(oOwner, oEntity, true);
    }
  }

  // the-generic-chain of a-node, nearest first, without cycles
  function fFindChain(oNodeIn) {
    const aoChain = [];
    const oSetSeen = new Set([oNodeIn]);
    let aoLevel = oNodeIn.aoGeneric.slice();
    while (aoLevel.length) {
      const aoNext = [];
      for (const oGen of aoLevel) {
        if (oSetSeen.has(oGen)) continue;
        oSetSeen.add(oGen);
        aoChain.push(oGen);
        aoNext.push(...oGen.aoGeneric);
      }
      aoLevel = aoNext;
    }
    return aoChain;
  }
  // a-name "X'word" of an-attribute, where X is the-Fmmn of ANOTHER concept (NOT its whole, NOT in the-chain
  //   of its whole), is a-role in X (Hmdlname'archetype!⇒Hmdlsemucnpt at Hmdlsmview'21_encoding_unit):
  //   NOT an-attr-key here, unless its whole's names give it too
  for (const oNode of aoNodeAll) {
    if (!oNode.bAttr || !oNode.oWholeNode) continue;
    const oSetFmmnOk = new Set([oNode.oWholeNode, ...fFindChain(oNode.oWholeNode)].map(oN => oN.sFmmn).filter(Boolean));
    const oSetKeyKeep = new Set([fNormAttr(oNode.sAttrWord ?? '')]);
    const oSetKeyForeign = new Set();
    for (const sName of oNode.aName ?? []) {
      if (rNameLast.test(sName)) continue;
      const nQ = sName.lastIndexOf("'");
      if (nQ <= 0) continue;
      const sX = sName.slice(0, nQ), sKey = fNormAttr(sName.slice(nQ + 1));
      if (oNodeByFmmn[sX] && !oSetFmmnOk.has(sX)) oSetKeyForeign.add(sKey);
      else oSetKeyKeep.add(sKey);
    }
    for (const sKey of oSetKeyForeign) if (!oSetKeyKeep.has(sKey)) oNode.oSetAttrKey.delete(sKey);
  }
  function fIsNumbered(oGenIn) {
    return oGenIn.aoChild.some(oC => oC.bAttr && oC.sNum);
  }
  // the-number-space of a-concept: the-numbered attributes it inherits, [{ oGen, oGenAttr, sNum }],
  //   sNum its number IN this space. as inheritance: a-nearer generic wins; a-farther attribute enters
  //   ONLY if its NN and its attr-words are still free (disorderBio'08_resource vs disease'08_patient: out).
  //   a-JOIN (2+ generics with numbers, modelSyst = model + system) loses NOTHING: the-union of their
  //   spaces (one entry per attribute, by attr-key), numbered by the-join: the-number it writes, else
  //   the-generic's if free, else the-next after the-last (generic-tree:: order). aoSpace.bJoin.
  const ooSpaceMemo = new Map();
  // the-own numbered attributes of a-generic, as space entries
  const fOwnEntry = oGen => oGen.aoChild.filter(oA => oA.bAttr && oA.sNum && !oA.bTree)
    .map(oGenAttr => ({ oGen, oGenAttr, sNum: oGenAttr.sNum }));
  // the-generics of a-join: those its generic-tree:: names, with numbers in them or their chain, NOT one
  //   in the-chain of another (HbsystDigestive: Hbsyst, Humnbody); fewer than 2: NOT a-join.
  //   the-generics of the-structure (a-section in its whole) or of a-specific-tree:: do NOT make a-join
  const ooJoinGen = new Map();
  function fFindJoinGen(oNodeIn) {
    if (ooJoinGen.has(oNodeIn)) return ooJoinGen.get(oNodeIn);
    const aoTree = (oNodeIn.aoGenTree ?? []).filter(oG => oNodeIn.aoGeneric.includes(oG) && !oG.bTree &&
      (fIsNumbered(oG) || fFindChain(oG).some(fIsNumbered)));
    // ... unless the-nearer one LOST attributes of it (a-number taken: Mapgmodel'03_archetype keeps out
    //   system'03_part): then the-join needs it too (Mapgmodelsyst = Mapgmodel + system, a-join loses nothing)
    // the-full numbering of a-generic: its own numbers first, an-inherited entry only if its NN and keys are free
    const fEntryAll = oG => {
      const aoFull = fOwnEntry(oG).filter(oE => !oE.oGenAttr.bTree), oSetNum = new Set(aoFull.map(oE => oE.sNum));
      const oSetKey = new Set(aoFull.flatMap(oE => [...oE.oGenAttr.oSetAttrKey]));
      for (const oE of fFindNumSpace(oG)) {
        if (oE.oGenAttr.bTree || oSetNum.has(oE.sNum) || [...oE.oGenAttr.oSetAttrKey].some(sK => oSetKey.has(sK))) continue;
        aoFull.push(oE); oSetNum.add(oE.sNum);
        for (const sK of oE.oGenAttr.oSetAttrKey) oSetKey.add(sK);
      }
      return aoFull;
    };
    const fLost = (oG, oH) => {
      const oSetKeyH = new Set(fEntryAll(oH).flatMap(oE => [...oE.oGenAttr.oSetAttrKey]));
      return fEntryAll(oG).some(oE => ![...oE.oGenAttr.oSetAttrKey].some(sK => oSetKeyH.has(sK)));
    };
    const aoGen = aoTree.filter(oG => !aoTree.some(oH => oH !== oG && fFindChain(oH).includes(oG) && !fLost(oG, oH)));
    const aoOut = aoGen.length >= 2 ? aoGen : null;
    ooJoinGen.set(oNodeIn, aoOut);
    return aoOut;
  }
  function fFindNumSpace(oNodeIn) {
    if (ooSpaceMemo.has(oNodeIn)) return ooSpaceMemo.get(oNodeIn) ?? [];
    ooSpaceMemo.set(oNodeIn, null);   // a-cycle: empty
    const aoJoinGen = fFindJoinGen(oNodeIn);
    const aoSpace = aoJoinGen ? fFindNumSpaceJoin(oNodeIn, aoJoinGen) : fFindNumSpaceChain(oNodeIn);
    ooSpaceMemo.set(oNodeIn, aoSpace);
    return aoSpace;
  }
  // NO join: the-generic-chain, nearest first, a-level at once: a-nearer generic wins; a-farther attribute
  //   enters ONLY if its NN and its attr-words are still free (disorderBio'08_resource vs disease'08_patient: out).
  //   a-join on the-chain gives its joined space (its own attributes, then its union), its generics NOT walked.
  function fFindNumSpaceChain(oNodeIn) {
    const aoSpace = [], oSetNum = new Set(), oSetKey = new Set();
    const oSetSeen = new Set([oNodeIn]);
    let aoLevel = oNodeIn.aoGeneric.slice();
    while (aoLevel.length) {
      const aoNext = [];
      for (const oGen of aoLevel) {
        if (oSetSeen.has(oGen)) continue;
        oSetSeen.add(oGen);
        const bJoinGen = !!fFindJoinGen(oGen);
        const aoAdd = [];
        for (const oE of bJoinGen ? [...fOwnEntry(oGen), ...fFindNumSpace(oGen)] : fOwnEntry(oGen)) {
          if (oE.oGenAttr.bTree || oSetNum.has(oE.sNum)) continue;
          if ([...oE.oGenAttr.oSetAttrKey].some(sKey => oSetKey.has(sKey))) continue;
          // the-own attributes of a-join over its union (a-key once)
          if (aoAdd.some(oA => [...oA.oGenAttr.oSetAttrKey].some(sK => oE.oGenAttr.oSetAttrKey.has(sK)))) continue;
          aoAdd.push(oE);
        }
        // one level at once: a-generic's own NN-duplicates are INH-GENDUP, not shadowing
        for (const oAdd of aoAdd) {
          oSetNum.add(oAdd.sNum);
          for (const sKey of oAdd.oGenAttr.oSetAttrKey) oSetKey.add(sKey);
          aoSpace.push(oAdd);
        }
        if (!bJoinGen) aoNext.push(...oGen.aoGeneric);
      }
      aoLevel = aoNext;
    }
    return aoSpace;
  }
  // a-JOIN (modelSyst = model + system) loses NOTHING: the-union of the-full spaces of its generics (each
  //   generic's own numbered attributes over its space), an-attribute once (entity'01 through model and
  //   system), a-key once; numbered by the-join: 1. the-number it writes (its own numbers kept too),
  //   2. the-generic's number if free, 3. the-next after the-last, in generic-tree:: order. aoSpace.bJoin.
  function fFindNumSpaceJoin(oNodeIn, aoGenIn) {
    const fFull = oGen => {
      const aoFull = fOwnEntry(oGen), oSetNum = new Set(), oSetKey = new Set();
      for (const oE of aoFull) { oSetNum.add(oE.sNum); for (const sK of oE.oGenAttr.oSetAttrKey) oSetKey.add(sK); }
      for (const oE of fFindNumSpace(oGen)) {
        if (oSetNum.has(oE.sNum) || [...oE.oGenAttr.oSetAttrKey].some(sK => oSetKey.has(sK))) continue;
        aoFull.push(oE); oSetNum.add(oE.sNum);
        for (const sK of oE.oGenAttr.oSetAttrKey) oSetKey.add(sK);
      }
      return aoFull;
    };
    const aoUnion = [], oSetAttr = new Set(), oSetKey = new Set();
    for (const oGen of aoGenIn) for (const oE of fFull(oGen)) {
      if (oSetAttr.has(oE.oGenAttr) || [...oE.oGenAttr.oSetAttrKey].some(sK => oSetKey.has(sK))) continue;
      oSetAttr.add(oE.oGenAttr);
      for (const sK of oE.oGenAttr.oSetAttrKey) oSetKey.add(sK);
      aoUnion.push(oE);
    }
    // 1. the-numbers the-join writes: of its attributes that match an-entry, and its own ones (kept)
    const oSetUsed = new Set(), aoOut = new Array(aoUnion.length), oSetMatched = new Set();
    const aoOwnNum = oNodeIn.aoChild.filter(oC => oC.bAttr && oC.sNum && !oC.bTree);
    aoUnion.forEach((oE, nI) => {
      // an-own attribute may BE several entries at its number: 22_implementor with the-name Hnmdlogo'user
      //   is modelSyst'12_implementor and modelSyst'16_user (both 22_ here)
      const fKeyOf = oA => [...oA.oSetAttrKey].some(sK => oE.oGenAttr.oSetAttrKey.has(sK));
      const oOwn = aoOwnNum.find(oA => !oSetMatched.has(oA) && fKeyOf(oA)) ?? aoOwnNum.find(oA => oSetMatched.has(oA) && fKeyOf(oA));
      if (oOwn && (!oSetUsed.has(oOwn.sNum) || oSetMatched.has(oOwn))) {
        oSetMatched.add(oOwn); oSetUsed.add(oOwn.sNum);
        aoOut[nI] = { ...oE, sNum: oOwn.sNum, sNumGen: oE.sNum, bJoin: true };
      }
    });
    for (const oA of aoOwnNum) if (!oSetMatched.has(oA)) oSetUsed.add(oA.sNum);
    // 2. the-generic's number, if free
    aoUnion.forEach((oE, nI) => {
      if (aoOut[nI] || oSetUsed.has(oE.sNum)) return;
      oSetUsed.add(oE.sNum);
      aoOut[nI] = { ...oE, sNumGen: oE.sNum, bJoin: true };
    });
    // 3. the-next numbers after the-last INHERITED one: the-own unmatched numbers (98_prerequisite) do NOT
    //   push them up (material'13_weight was 103_ after own 98..102), they are only skipped
    let nNext = Math.floor(Math.max(0, ...aoOut.filter(Boolean).map(oO => fNumKey(oO.sNum))));
    aoUnion.forEach((oE, nI) => {
      if (aoOut[nI]) return;
      do nNext++; while (oSetUsed.has(String(nNext).padStart(2, '0')));
      aoOut[nI] = { ...oE, sNum: String(nNext).padStart(2, '0'), sNumGen: oE.sNum, bJoin: true };
    });
    const aoSpace = aoOut.sort((oA, oB) => fNumKey(oA.sNum) - fNumKey(oB.sNum));
    aoSpace.bJoin = true;
    aoSpace.aoJoinGen = aoGenIn;
    return aoSpace;
  }
  // the-numbered generic-attribute of the-number-space that matches an-attribute-node
  function fMatchAttr(oAttrIn, aoSpaceIn) {
    for (const oSpace of aoSpaceIn) {
      if (oSpace.oGenAttr === oAttrIn) continue;
      for (const sKey of oAttrIn.oSetAttrKey) {
        if (oSpace.oGenAttr.oSetAttrKey.has(sKey)) return oSpace;
      }
    }
    return null;
  }
  function fLabel(oGen, oGenAttr) {
    return `${oGen.sFmmn || oGen.sTitle}'${oGenAttr.sNum}_${oGenAttr.sAttrWord}` +
      `@${oGenAttr.sNameShort}#${oGenAttr.sId}`;
  }
  // the-label of a-space entry: a-joined number too
  const fLabelSpace = oS => fLabel(oS.oGen, oS.oGenAttr) + (oS.sNum !== oS.oGenAttr.sNum ? ` (joined as ${oS.sNum}_)` : '');
  // an-attribute that says nothing: no link, no part, no other para, description:: only a-date
  function fIsEmpty(oAttrIn) {
    if (oAttrIn.bLinkStub || oAttrIn.bHasChildSect || oAttrIn.nParaOther > 0) return false;
    const sDsn = fStripTags(oAttrIn.sDescription).replace(/^description::/, '')
      .split('\n').filter(sL => sL.trim() && !/^×/.test(sL.trim())).join('');
    return sDsn.trim() === '';
  }

  // INH-LASTINH of a-concept: null when its marker is right, else the-plan to make it right:
  //   { oAttr: the-concept, sLabel, sMark, oSpec (its attribute that gets the-marker in its title) |
  //     oStub { sTitle, sHref, oBefore | oAfter, nLevel } (the-link-stub), aoDel (markers to remove) }
  //   a-concept with own numbered attributes: before the-first own; all-inherited (relation): after its
  //   last numbered attribute
  function fCheckLastInh(oNodeIn, oSpaceLastIn, aoOwnNumIn) {
    const sNumL = oSpaceLastIn.sNum, sMark = 'LAST_INHERITED';
    const aoMark = oNodeIn.aoChild.filter(oC => oC.bLastInh);
    // a-join keeps its own numbers: an-own number BELOW the-last inherited (modelSyst own 09 10, last 19):
    //   INH-JOINOWN (report), and BOTH markers: (LAST_OWN) on 10, (LAST_INHERITED) on 19 {2026-12-02}
    const aoBelow = aoOwnNumIn.filter(oA => fNumKey(oA.sNum) <= fNumKey(sNumL));
    if (aoBelow.length) {
      ooIssue['INH-JOINOWN'].push({ oAttr: oNodeIn,
        sLabel: `own ${aoBelow.map(oA => oA.sNum + '_').join(' ')} ≤ last inherited ${fLabelSpace(oSpaceLastIn)}` });
    }
    const oSpec = oNodeIn.aoChild.find(oC => oC.bAttr && !oC.bTree && oC.sNum === sNumL && !aoOwnNumIn.includes(oC));
    const sWhat = `${sNumL}_${fFormalMvrwName01(oSpaceLastIn.oGenAttr.sAttrWord.trim())}`;
    if (oSpec) {
      if (aoMark.length === 1 && aoMark[0] === oSpec && /\s\(LAST_INHERITED\)/.test(oSpec.sTitle)) return null;
      return { oAttr: oNodeIn, sMark, sLabel: `"${oSpec.sTitle}" gets (LAST_INHERITED)`, oSpec,
        aoDel: aoMark.filter(oM => oM !== oSpec) };
    }
    const aoNum = oNodeIn.aoChild.filter(oC => oC.bAttr && oC.sNum && !oC.bTree);
    // before the-first numbered attribute ABOVE the-last inherited (an-own one), else after the-last numbered
    const oBefore = aoNum.filter(oC => fNumKey(oC.sNum) > fNumKey(sNumL)).sort((oA, oB) => oA.nStart - oB.nStart)[0] ?? null;
    const oAfter = oBefore ? null : aoNum.slice().sort((oA, oB) => oB.nEnd - oA.nEnd)[0];
    const oNear = oBefore ?? oAfter;
    const aOf = oNear.sTitle.replace(rNewNameTitle, '').match(rTitleAttr);
    const sTitle = `${sWhat} (LAST_INHERITED) of ${aOf[3].trim()}`;
    const oGA = oSpaceLastIn.oGenAttr;
    const sHref = oGA.sNameShort === oNodeIn.sNameShort ? `#${oGA.sId}`
      : `../${oDirByFile[oGA.sNameShort]}/${oGA.sNameShort}.last.html#${oGA.sId}`;
    const oStub = { sTitle, sHref, oBefore, oAfter, nLevel: oNear.nLevel };
    const oM = aoMark[0];
    const bPlace = oM && (oBefore
      ? oM.nStart < oBefore.nStart && !aoNum.some(oC => oC.nStart > oM.nStart && oC.nStart < oBefore.nStart)
      : oM.nStart > oAfter.nStart && !aoNum.some(oC => oC.nStart > oAfter.nStart && oC.nStart < oM.nStart));
    if (aoMark.length === 1 && oM.bLastInhStub && oM.sTitle === sTitle && oM.sHrefStub === sHref && bPlace) return null;
    return { oAttr: oNodeIn, sMark, sLabel: `${aoMark.length ? 'renew' : 'add'} "${sTitle}" ${oBefore ? 'before' : 'after'} "${oNear.sTitle}"`,
      oStub, aoDel: aoMark };
  }
  // INH-LASTINH of a-concept without numbered attributes: null when its link-stub names and links the-last
  //   inherited attribute, else the-plan to renew the-stub where it is (oStub.oReplace)
  function fCheckLastInhStub(oNodeIn, oMarkIn, oSpaceLastIn) {
    const oGA = oSpaceLastIn.oGenAttr;
    const sOf = (oMarkIn.sTitle.match(/\((?:last_inherited|LAST_INHERITED)\) of (.+)$/) ?? [])[1]?.trim() ?? oNodeIn.sFmmn;
    const sTitle = `${oSpaceLastIn.sNum}_${fFormalMvrwName01(oGA.sAttrWord.trim())} (LAST_INHERITED) of ${sOf}`;
    const sHref = oGA.sNameShort === oNodeIn.sNameShort ? `#${oGA.sId}`
      : `../${oDirByFile[oGA.sNameShort]}/${oGA.sNameShort}.last.html#${oGA.sId}`;
    if (oMarkIn.sTitle === sTitle && oMarkIn.sHrefStub === sHref) return null;
    return { oAttr: oNodeIn, sMark: 'LAST_INHERITED', sLabel: `renew "${oMarkIn.sTitle}" as "${sTitle}"${oMarkIn.sHrefStub === sHref ? '' : ` link → ${sHref}`}`,
      oStub: { sTitle, sHref, oReplace: oMarkIn, nLevel: oMarkIn.nLevel }, aoDel: [] };
  }
  // INH-LASTOWN of a-concept: its own numbered attribute with the-highest number has "(LAST_OWN)" in its title;
  //   in a-join with own numbers INSIDE the-inherited ones (nLastInhIn: its last inherited number), the-other
  //   own ones there have "(OWN)": 09_decoding_unit (OWN), 10_decoding_unit_system (LAST_OWN) of modelSyst
  //   OUTPUT: [issue]: one per mark to add, one with the-marks to remove
  function fCheckLastOwn(oNodeIn, aoOwnIn, nLastInhIn) {
    const aoOut = [];
    const aoMark = oNodeIn.aoChild.filter(oC => oC.bLastOwn);
    const oLast = aoOwnIn.slice().sort((oA, oB) => fNumKey(oB.sNum) - fNumKey(oA.sNum) || oB.nStart - oA.nStart)[0] ?? null;
    if (!(oLast ? aoMark.length === 1 && aoMark[0] === oLast : aoMark.length === 0)) {
      aoOut.push({ oAttr: oNodeIn, sMark: 'LAST_OWN', oSpec: oLast, aoDel: aoMark.filter(oM => oM !== oLast),
        sLabel: oLast ? `"${oLast.sTitle}" gets (LAST_OWN)` : 'NO own numbered attributes: remove (LAST_OWN)' });
    }
    const oSetOwnIn = new Set(nLastInhIn ? aoOwnIn.filter(oA => oA !== oLast && !fIsSub(oA.sNum) && fNumKey(oA.sNum) <= nLastInhIn) : []);
    const aoOwnMark = oNodeIn.aoChild.filter(oC => oC.bOwnMark);
    for (const oA of oSetOwnIn) if (!oA.bOwnMark) aoOut.push({ oAttr: oNodeIn, sMark: 'OWN', oSpec: oA, aoDel: [], sLabel: `"${oA.sTitle}" gets (OWN)` });
    const aoDelOwn = aoOwnMark.filter(oC => !oSetOwnIn.has(oC));
    if (aoDelOwn.length) aoOut.push({ oAttr: oNodeIn, sMark: 'OWN', aoDel: aoDelOwn, sLabel: `remove (OWN) from ${aoDelOwn.map(oC => oC.sNum + '_').join(' ')}` });
    return aoOut;
  }

  const ooIssue = { 'INH-NONUM': [], 'INH-WRONGNUM': [], 'INH-OWNNUM': [], 'INH-OWNNONUM': [], 'INH-LAST': [], 'INH-ORDER': [], 'INH-EMPTY': [], 'INH-GENDUP': [], 'INH-LOCAL': [], 'INH-REFBROKEN': [],
    'INH-GNTRTEXT': aoGntrText, 'INH-HYPHEN': [], 'INH-LASTINH': [], 'INH-LASTOWN': [], 'INH-JOINOWN': [], 'INH-SUBNUM': [] };
  // a-concept → its own numbered attributes (the-main loop), for (LAST_OWN) and X'NN_last_own
  const oMapOwn = new Map();
  // a-concept → its last inherited number, for (OWN) inside the-inherited ones of a-join
  const oMapLastInhNum = new Map();
  // the-dir of a-file, for the-href of a-marker: McshLag000003 → dirLag
  const oDirByFile = {};
  for (const oFile of aoFileIn) oDirByFile[oFile.sNameShort] = moPath.basename(moPath.dirname(oFile.sPath ?? ''));
  // the-concepts whose marker is checked: a-marker elsewhere is deleted
  const oSetLastInhDone = new Set();
  const oCountLocal = {};   // sKeyGen|attr → { oGen, sAttr, aoAttr }
  const oCountRefine = {};  // sKeyGenAttr → { label, nCount }
  let nSpecific = 0, nAttrSpec = 0, nMatch = 0;

  // a-node inside an-"evoluting of X" or "MISC-ATTRIBUTE of X" section (itself included):
  //   its attributes are NOT numbered
  function fInEvoluting(oNodeIn) {
    for (let oN = oNodeIn, nI = 0; oN && nI < 30; oN = oN.oWholeNode, nI++) {
      if (oN.bAttr && rAttrNoNumInside.test(oN.sAttrWord.trim())) return true;
    }
    return false;
  }
  for (const oNode of aoNodeAll) {
    if (oNode.bTree || oNode.aoGeneric.length === 0 || fInEvoluting(oNode)) continue;
    const aoChain = fFindChain(oNode);
    const oGenNum = aoChain.find(fIsNumbered);
    if (!oGenNum) continue;
    const aoSpace = fFindNumSpace(oNode);
    // the-last number of the-inherited-attr-chain
    const oSpaceLast = aoSpace.reduce((oMax, oS) => !oMax || fNumKey(oS.sNum) > fNumKey(oMax.sNum) ? oS : oMax, null);
    const nNumLast = oSpaceLast ? Math.floor(fNumKey(oSpaceLast.sNum)) : 0;
    nSpecific++;
    // the-order key of an-attribute: its OWN NN as the-reader sees it, else its generic's NN
    const aoOrder = [];
    // the-NNs the-specific already uses: a-new NN_ must NOT repeat one
    const oNumTaken = {};
    for (const oC of oNode.aoChild) if (oC.bAttr && oC.sNum) oNumTaken[oC.sNum] = oC;
    // own numbering: a-numbered attribute NOT as the-generic numbers it (ChmcElry 01..12).
    //   then ONLY its own numbers count: its unnumbered attributes (info-resource, DOING,
    //   evoluting at the-end) get NO generic NN and NO order key.
    //   a-join numbers its space itself: NO own numbering
    const bOwnNumbering = !aoSpace.bJoin && oNode.aoChild.some(oC => {
      if (!oC.bAttr || oC.bTree || !oC.sNum) return false;
      const oM = fMatchAttr(oC, aoSpace);
      // an-own attribute numbered AFTER the-chain is the-rule, NOT own numbering
      return oM ? oM.sNum !== oC.sNum : !fIsSub(oC.sNum) && fNumKey(oC.sNum) <= nNumLast;
    });
    // the-own numbered attributes; those NOT after the-chain's last number (INH-OWNNUM)
    const aoOwnNum = [], aoOwnNoNum = [], aoOwnSub = [];
    for (const oAttr of oNode.aoChild) {
      if (!oAttr.bAttr || oAttr.bTree) continue;
      // MISC-ATTRIBUTE: the-place of the-attributes that get NO number, itself too
      if (/^misc([-_ ]?attribute)?$/i.test(oAttr.sAttrWord.trim())) continue;
      nAttrSpec++;
      const oMatch = fMatchAttr(oAttr, aoSpace);
      if (!oMatch) {
        if (oAttr.sNum) {
          // an-own attribute is numbered AFTER the-last number of the-inherited-attr-chain
          (fIsSub(oAttr.sNum) ? aoOwnSub : aoOwnNum).push(oAttr);
          aoOrder.push({ oAttr, sNum: oAttr.sNum }); continue;   // own number: the-author decided
        }
        // an-own attribute without number gets the-next number AFTER the-chain and the-own numbers;
        //   NOT the-standard end-sections info-resource, DOING, evoluting
        //   its number is given below, AFTER the-own numbers are shifted (INH-OWNNUM)
        if (!rAttrNoNum.test(oAttr.sAttrWord.trim())) aoOwnNoNum.push(oAttr);
        const sKeyLocal = oGenNum.sKey + '|' + fNormAttr(oAttr.sAttrWord);
        (oCountLocal[sKeyLocal] ??= { oGen: oGenNum, sAttr: fNormAttr(oAttr.sAttrWord), aoAttr: [] })
          .aoAttr.push(oAttr);
        continue;
      }
      nMatch++;
      const { oGen, oGenAttr, sNum: sNumSpace } = oMatch;
      const sLabel = fLabelSpace(oMatch);
      (oCountRefine[oGenAttr.sKey] ??= { sLabel, nCount: 0 }).nCount++;
      const oIssue = { oAttr, sNumNew: sNumSpace, sLabel, sKeyGen: oGenAttr.sKey };
      if (!oAttr.sNum) {
        // the-NN is taken by another attribute of the-specific: --fix skips it
        const oTaken = oNumTaken[sNumSpace];
        if (bOwnNumbering) oIssue.bOwn = true;
        else if (oTaken && oTaken !== oAttr) oIssue.sTaken = oTaken.sTitle;
        else oNumTaken[sNumSpace] = oAttr;
        ooIssue['INH-NONUM'].push(oIssue);
      }
      else if (oAttr.sNum !== sNumSpace) ooIssue['INH-WRONGNUM'].push(oIssue);
      // a-join's attribute with another number than its generic's says its number: NOT empty
      if (fIsEmpty(oAttr) && sNumSpace === oGenAttr.sNum) ooIssue['INH-EMPTY'].push(oIssue);
      // a-taken NN will NOT be its number: no key, it stays where it is
      if (!oIssue.sTaken && !oIssue.bOwn) aoOrder.push({ oAttr, sNum: oAttr.sNum ?? sNumSpace });
    }
    // INH-OWNNUM: the-own numbers run WITHOUT gaps right after the-chain's last number, in their
    //   order (number, then place): last 02, 14_x 15_y 04_z 12_w → 03_z 04_w 05_x 06_y. a-number before
    //   the-last, a-gap at the-start or inside, a-twice-given number are-all fixed by the-same renumbering
    if (aoOwnNum.length && oSpaceLast && !aoSpace.bJoin) {
      const aoSorted = aoOwnNum.map((oA, nI) => ({ oA, nI }))
        .sort((o1, o2) => fNumKey(o1.oA.sNum) - fNumKey(o2.oA.sNum) || o1.nI - o2.nI);
      const aoShift = aoSorted.map(({ oA }, nI) => ({ oAttr: oA, sNumNew: String(nNumLast + 1 + nI).padStart(2, '0'),
        sLabel: fLabelSpace(oSpaceLast), sKeyGen: oSpaceLast.oGenAttr.sKey }));
      const aoMove = aoShift.filter(oS => oS.sNumNew !== oS.oAttr.sNum);
      const sRange = aoShift[0].sNumNew + '..' + aoShift[aoShift.length - 1].sNumNew;
      for (const oS of aoMove) {
        ooIssue['INH-OWNNUM'].push({ oAttr: oS.oAttr, sNumNew: oS.sNumNew, sNumLast: String(nNumLast).padStart(2, '0'),
          sLabel: oS.sLabel, sKeyGen: oS.sKeyGen, bGap: fNumKey(oS.oAttr.sNum) > nNumLast,
          nShift: Number(oS.sNumNew) - fNumKey(oS.oAttr.sNum), aoShift: aoMove, sRange });
      }
    }
    // INH-OWNNONUM: the-next numbers after the-chain and the-own numbers AS THEY WILL BE (renumbered):
    //   numbered before the-shift, 02_x 03_y + unnumbered z gave z 04_ while y shifted to 04_ too,
    //   the-collision skipped y and left 03_x 03_y (model {2026-11-25})
    let nNumOwnNext = Math.max(nNumLast,
      ...(oSpaceLast && !aoSpace.bJoin ? [nNumLast + aoOwnNum.length] : aoOwnNum.map(oA => fNumKey(oA.sNum))),
      ...Object.entries(oNumTaken).filter(([sN, oA]) => !aoOwnNum.includes(oA) && !fIsSub(sN)).map(([sN]) => Number(sN)));
    for (const oAttr of aoOwnNoNum) {
      ooIssue['INH-OWNNONUM'].push({ oAttr, sNumNew: String(++nNumOwnNext).padStart(2, '0'), sNumLast: String(nNumLast).padStart(2, '0'),
        sLabel: oSpaceLast ? fLabelSpace(oSpaceLast) : '' });
    }
    // INH-LASTINH: a-concept with numbered attributes shows in its TOC where the-inherited end:
    //   "21_mind_name (LAST_INHERITED) of X" on its attribute that refines the-last inherited one, else
    //   a-link-stub to that generic-attribute, before the-first own attribute (after the-last numbered)
    const bNumAttr = oNode.aoChild.some(oC => oC.bAttr && oC.sNum && !oC.bTree);
    if (bNumAttr && oSpaceLast && !bOwnNumbering) {
      oSetLastInhDone.add(oNode);
      const oIssue = fCheckLastInh(oNode, oSpaceLast, aoOwnNum);
      if (oIssue) ooIssue['INH-LASTINH'].push(oIssue);
    } else if (oSpaceLast && !bOwnNumbering) {
      // no numbered attributes, but a-numbered chain: the-marker is optional; one link-stub is checked
      const aoMark = oNode.aoChild.filter(oC => oC.bLastInh);
      if (aoMark.length === 1 && aoMark[0].bLastInhStub) {
        oSetLastInhDone.add(oNode);
        const oIssue = fCheckLastInhStub(oNode, aoMark[0], oSpaceLast);
        if (oIssue) ooIssue['INH-LASTINH'].push(oIssue);
      }
    }
    // the-own numbered attributes, for (LAST_OWN) and X'NN_last_own: with own numbering, all
    oMapOwn.set(oNode, bOwnNumbering ? oNode.aoChild.filter(oC => oC.bAttr && oC.sNum && !oC.bTree) : [...aoOwnNum, ...aoOwnSub]);
    if (oSpaceLast && !bOwnNumbering) oMapLastInhNum.set(oNode, nNumLast);
    for (let nI = 1; nI < aoOrder.length; nI++) {
      if (fNumKey(aoOrder[nI].sNum) < fNumKey(aoOrder[nI - 1].sNum)) {
        ooIssue['INH-ORDER'].push({ oAttr: oNode, aoOrder,
          sLabel: aoOrder.map(oO => oO.sNum).join(' ') });
        break;
      }
    }
    // INH-SUBNUM: a-sub-number 09a is a-specific of the-concept of 09 (written here, else inherited):
    //   its specific-tree:: names it, or 09 is in its generic-chain; the-letters of a-base run a, b, c ..
    const ooSubByBase = {};
    for (const oSub of aoOwnSub) (ooSubByBase[oSub.sNum.slice(0, -1)] ??= []).push(oSub);
    for (const [sBase, aoSub] of Object.entries(ooSubByBase)) {
      const oBaseOwn = oNode.aoChild.find(oC => oC.bAttr && !oC.bTree && oC.sNum === sBase) ?? null;
      const oBaseGen = aoSpace.find(oE => oE.sNum === sBase)?.oGenAttr ?? null;
      const aoBase = [oBaseOwn, oBaseGen].filter(Boolean);
      for (const oSub of aoSub) {
        if (!aoBase.length) {
          ooIssue['INH-SUBNUM'].push({ oAttr: oSub, sLabel: `no attribute ${sBase}_ here or inherited` });
          continue;
        }
        const aoChainSub = fFindChain(oSub);
        if (aoBase.some(oB => oMapSpecTree.get(oB)?.has(oSub) || aoChainSub.includes(oB))) continue;
        ooIssue['INH-SUBNUM'].push({ oAttr: oSub, sLabel: `NOT a-specific of "${aoBase[0].sTitle}": name it in its specific-tree::` });
      }
      const aLetter = aoSub.map(oS => oS.sNum.slice(-1)).sort();
      const sWant = aLetter.map((s, nI) => String.fromCharCode(97 + nI)).join('');
      if (aLetter.join('') !== sWant) {
        ooIssue['INH-SUBNUM'].push({ oAttr: aoSub[0], sLabel: `the sub-numbers of ${sBase}_ are ${aLetter.map(s => sBase + s).join(' ')}: they run ${sBase}a, ${sBase}b, ..` });
      }
    }
  }
  // INH-LASTINH: a-marker in a-concept that needs none (no numbered attributes, no numbered chain)
  for (const oNode of aoNodeAll) {
    if (oSetLastInhDone.has(oNode)) continue;
    const aoMark = oNode.aoChild.filter(oC => oC.bLastInh);
    if (aoMark.length) ooIssue['INH-LASTINH'].push({ oAttr: oNode, sMark: 'LAST_INHERITED', sLabel: 'NO inherited numbered attributes: remove (LAST_INHERITED)', aoDel: aoMark });
  }
  // INH-LASTOWN: every concept with own numbered attributes; a-concept without a-numbered chain (entity)
  //   owns all its numbered attributes; inside evoluting/MISC: none
  for (const oNode of aoNodeAll) {
    if (oNode.bTree) continue;
    const aoOwn = fInEvoluting(oNode) ? [] : oMapOwn.get(oNode) ?? oNode.aoChild.filter(oC => oC.bAttr && oC.sNum && !oC.bTree);
    ooIssue['INH-LASTOWN'].push(...fCheckLastOwn(oNode, aoOwn, oMapLastInhNum.get(oNode) ?? 0));
  }
  // INH-HYPHEN: a-numbered attribute has "_" in its title, NOT "-": 26_relation_to_logo
  for (const oNode of aoNodeAll) {
    if (!oNode.bAttr || !oNode.sNum || oNode.bTree || !oNode.sAttrWord.includes('-')) continue;
    ooIssue['INH-HYPHEN'].push({ oAttr: oNode, sLabel: `${oNode.sNum}_${oNode.sAttrWord.replace(/-/g, '_')}` });
  }
  // INH-LAST: a-generic has the-name "Fmmn'NN_last": NN the-last number of its chain and of its own
  //   attributes, so its specifics number their own attributes from NN+1 (a-search of "Fmmn'" shows it);
  //   EVERY concept with a-Fmmn and numbers (its own or of its chain) has it, with or without
  //   specifics (Hnmdssmdview'19_last, Modelarcho'02_last = model'03_archetype, an-attribute-concept):
  //   its double-click lists its attributes, and a-future specific continues from it
  const oSetGen = new Set();
  for (const oNode of aoNodeAll) for (const oGen of oNode.aoGeneric) oSetGen.add(oGen);
  for (const oNode of aoNodeAll) {
    if (oNode.aoChild.some(oC => oC.bAttr && oC.sNum && !oC.bTree) || fFindNumSpace(oNode).length) oSetGen.add(oNode);
  }
  for (const oGen of oSetGen) {
    if (oGen.bTree || !oGen.sFmmn || !oGen.bFmmnTarget) continue;   // a-real Fmmn: a-!⇒ target
    // Fmmn'NN_last_inherited: the-last number of its chain; Fmmn'NN_last_own: of its own numbered
    //   attributes (if any); a-specific continues after the-bigger
    const aoSpaceG = fFindNumSpace(oGen);
    const aoOwnG = fInEvoluting(oGen) ? [] : oMapOwn.get(oGen) ??
      oGen.aoChild.filter(oC => oC.bAttr && oC.sNum && !oC.bTree && !fMatchAttr(oC, aoSpaceG));
    // the-number with the-biggest key, as written: "29", or a-sub-number "19c"
    const fNumMax = aoIn => aoIn.reduce((sMax, oX) => !sMax || fNumKey(oX.sNum) > fNumKey(sMax) ? oX.sNum : sMax, '');
    const sOwnMax = fNumMax(aoOwnG);
    const sChainMax = fNumMax(aoSpaceG);
    const aLastNew = [...(sChainMax ? [`${oGen.sFmmn}'${sChainMax}_last_inherited`] : []),
      ...(sOwnMax ? [`${oGen.sFmmn}'${sOwnMax}_last_own`] : [])];
    const aLastNow = oGen.aName.filter(sName => rNameLast.test(sName));
    if (aLastNow.length === aLastNew.length && aLastNew.every(sN => aLastNow.includes(sN))) continue;
    ooIssue['INH-LAST'].push({ oAttr: oGen, aLastNew, sLastNew: aLastNew.join(' '), aLastNow });
  }

  // a-generic that gives numbers must give each NN once
  const oSetGenNum = new Set();
  for (const oNode of aoNodeAll) {
    if (oNode.bTree || oNode.aoGeneric.length === 0) continue;
    const oGenNum = fFindChain(oNode).find(fIsNumbered);
    if (!oGenNum || oSetGenNum.has(oGenNum)) continue;
    oSetGenNum.add(oGenNum);
    const ooAttrByNum = {};
    for (const oC of oGenNum.aoChild) if (oC.bAttr && oC.sNum) (ooAttrByNum[oC.sNum] ??= []).push(oC);
    for (const [sNum, aoAttr] of Object.entries(ooAttrByNum)) {
      if (aoAttr.length > 1) ooIssue['INH-GENDUP'].push({ oAttr: aoAttr[1],
        sLabel: `${sNum}_ also "${aoAttr[0].sTitle}" :${aoAttr[0].nLine}` });
    }
  }
  for (const oLocal of Object.values(oCountLocal)) {
    if (oLocal.aoAttr.length >= nLocalMinIn) ooIssue['INH-LOCAL'].push(oLocal);
  }
  ooIssue['INH-LOCAL'].sort((oA, oB) => oB.aoAttr.length - oA.aoAttr.length);
  // a-!@ reference is NOT an-href: the-validator does NOT see it, so we check its target
  for (const oFile of aoFileIn) {
    for (const oRef of oFile.aoRef) {
      const oFileTarget = ooFile[oRef.sFile];
      const sWhy = !oFileTarget ? `no file ${oRef.sFile}` :
        !oFileTarget.oSetId.has(oRef.sId) ? `no #${oRef.sId} in ${oRef.sFile}` : '';
      if (sWhy) ooIssue['INH-REFBROKEN'].push({ oAttr: { sNameShort: oRef.sNameShort,
        nLine: oRef.nLine, sTitle: oRef.sRaw }, sLabel: sWhy });
    }
  }
  return { ooIssue, oCountRefine, nSpecific, nAttrSpec, nMatch, nNode: aoNodeAll.length,
    fFindChain, fFindNumSpace, fMatchAttr, oNodeByFmmn, oNodeByName };
}

/**
 * DOING: the-inheritance-chain of a-concept, per generic per number, farthest generic first:
 *   "=== bodyNo:" then its numbered attributes as links, down to the-concept itself.
 *   - new: a-number the-chain gives first;
 *   - "~ ... overrides NN": a-number a-farther generic gave, renamed | refined here;
 *   - "?? word → NN_": an-own attribute without number, the-number it gets.
 * INPUT: sChainIn: a-Fmmn (Hmmdlago), an-English-name, or McshDir000000#idX.
 * OUTPUT: the-lines of the-report.
 */
function fChainReport(aoFileIn, oResultIn, sChainIn, sNameDirIn, sUrlBaseIn) {
  const { fFindChain, fFindNumSpace, oNodeByFmmn, oNodeByName } = oResultIn;
  const ooFile = {};
  for (const oFile of aoFileIn) ooFile[oFile.sNameShort] = oFile;
  const aLine = [];
  // the-concepts the-input names
  let aoNode;
  const aRef = sChainIn.match(/^(Mcsh[A-Za-z]*\d{6})(?:\.last\.html)?#(id\S+)$/);
  if (aRef) aoNode = ooFile[aRef[1]]?.oNodeById[aRef[2]] ? [ooFile[aRef[1]].oNodeById[aRef[2]]] : [];
  else aoNode = oNodeByFmmn[sChainIn] ?? oNodeByName[sChainIn] ?? [];
  aoNode = aoNode.filter(oN => !oN.bTree && !oN.bAttr);
  if (aoNode.length === 0) return [`inheritance-chain: NO concept named "${sChainIn}"`];
  const fUrl = oN => sUrlBaseIn + moPath.relative(sNameDirIn, ooFile[oN.sNameShort].sPath).replace(/\\/g, '/') + '#' + oN.sId;
  // the-title-name X'NN_word of an-attribute "NN_word of X"
  const fTitleName = oA => {
    const aT = oA.sTitle.replace(rNewNameTitle, "").match(rTitleAttr);
    return `${fFormalMvrwName01(aT[3].trim())}'${oA.sNum ? oA.sNum + '_' : ''}${fFormalMvrwName01(aT[2].trim())}`;
  };
  const fName = oN => oN.sFmmn || oN.sTitle;

  for (const oNode of aoNode) {
    // farthest first; the-concept last
    const aoLevel = [...fFindChain(oNode).reverse(), oNode];
    const nFirst = aoLevel.findIndex(oL => oL.aoChild.some(oC => oC.bAttr && oC.sNum && !oC.bTree));
    aLine.push(`inheritance-chain of ${fName(oNode)} (${oNode.sNameShort}:${oNode.nLine} #${oNode.sId})`);
    aLine.push(`  [${fName(oNode)}](${fUrl(oNode)})`);
    aLine.push(`  chain: ${aoLevel.map(fName).join(' → ')}`);
    if (nFirst === -1) { aLine.push('  NO numbered attributes in the-chain', ''); continue; }
    if (nFirst > 0) aLine.push(`  without numbers: ${aoLevel.slice(0, nFirst).map(fName).join(', ')}`);
    // the-numbers and attr-keys given so far → their title-name
    const oNumBy = {};
    const oKeyBy = {};
    // the-attribute of the-NEAREST level with a-key of oA, as fMatchAttr
    const fKeyNear = oA => [...oA.oSetAttrKey].map(sK => oKeyBy[sK]).filter(Boolean)
      .sort((oX, oY) => oY.nLevel - oX.nLevel)[0]?.sName;
    for (const [nLevel, oLevel] of aoLevel.slice(nFirst).entries()) {
      aLine.push(`=== ${fName(oLevel)}:`);
      const aoAttr = oLevel.aoChild.filter(oC => oC.bAttr && !oC.bTree);
      const aoNum = aoAttr.filter(oA => oA.sNum).sort((oA, oB) => fNumKey(oA.sNum) - fNumKey(oB.sNum));
      const aOut = [];
      const aoAdd = [];
      for (const oA of aoNum) {
        const sOver = oNumBy[oA.sNum] ?? fKeyNear(oA);
        // a-chain attribute can change its name, NOT its number
        const sNumOver = (sOver ?? '').match(/'(\d{2,3}[a-z]?)_/)?.[1];
        aOut.push(`  ${sOver ? '~ ' : ''}[${fTitleName(oA)}](${fUrl(oA)})${sOver ? `  overrides ${sOver}` : ''}` +
          (sNumOver && sNumOver !== oA.sNum ? `  ✗ number must be ${sNumOver}_` : ''));
        aoAdd.push(oA);
      }
      // one level at once: its numbers do NOT override each other
      for (const oA of aoAdd) {
        oNumBy[oA.sNum] = fTitleName(oA);
        for (const sK of oA.oSetAttrKey) oKeyBy[sK] = { sName: fTitleName(oA), nLevel };
      }
      // own attributes without number: the-next numbers after the-chain and this level
      let nNext = Math.floor(Math.max(0, ...Object.keys(oNumBy).map(fNumKey)));
      for (const oA of aoAttr.filter(oA => !oA.sNum)) {
        const sOver = fKeyNear(oA);
        if (sOver) aOut.push(`  ?? [${fTitleName(oA)}](${fUrl(oA)})  inherits ${sOver}: its number`);
        else if (rAttrNoNum.test(oA.sAttrWord.trim()))
          aOut.push(`  .. [${fTitleName(oA)}](${fUrl(oA)})`);
        else aOut.push(`  ?? [${fTitleName(oA)}](${fUrl(oA)})  → ${String(++nNext).padStart(2, '0')}_`);
      }
      aLine.push(...(aOut.length ? aOut : ['  (empty)']));
    }
    // a-join numbers the-union of its generics: its numbers are those the-specifics inherit
    for (const oLevel of aoLevel.slice(0, -1)) {
      const aoJoin = fFindNumSpace(oLevel);
      if (!aoJoin.bJoin) continue;
      aLine.push(`=== join ${fName(oLevel)} (the-numbers its specifics inherit):`);
      for (const oE of aoJoin) aLine.push(`  ${oE.sNum}  [${fName(oE.oGen)}'${oE.sNumGen}_${oE.oGenAttr.sAttrWord}](${fUrl(oE.oGenAttr)})`);
    }
    const aoSpaceNode = fFindNumSpace(oNode);
    if (aoSpaceNode.bJoin) {
      aLine.push(`=== join ${fName(oNode)}: the-union of ${aoSpaceNode.aoJoinGen.map(fName).join(' + ')}, nothing lost:`);
      for (const oE of aoSpaceNode) {
        const oOwn = oNode.aoChild.find(oA => oA.bAttr && !oA.bTree && [...oA.oSetAttrKey].some(sK => oE.oGenAttr.oSetAttrKey.has(sK)));
        aLine.push(`  ${oE.sNum}  ${fName(oE.oGen)}'${oE.sNumGen}_${oE.oGenAttr.sAttrWord}` +
          (oOwn ? `  = [${fTitleName(oOwn)}](${fUrl(oOwn)})` + (oOwn.sNum && oOwn.sNum !== oE.sNum ? `  ✗ number must be ${oE.sNum}_` : '') : '  (not written: inherited)'));
      }
      const aoOwn = oNode.aoChild.filter(oA => oA.bAttr && !oA.bTree && !aoSpaceNode.some(oE => [...oA.oSetAttrKey].some(sK => oE.oGenAttr.oSetAttrKey.has(sK))));
      for (const oA of aoOwn) aLine.push(`  ${oA.sNum ?? '..'}  own [${fTitleName(oA)}](${fUrl(oA)})`);
    }
    const nLastSpace = Math.floor(Math.max(0, ...fFindNumSpace(oNode).map(oE => fNumKey(oE.sNum)), ...oNode.aoChild.filter(oA => oA.bAttr && oA.sNum && !oA.bTree).map(oA => fNumKey(oA.sNum))));
    aLine.push(`  last: ${(aoSpaceNode.bJoin ? nLastSpace : Math.floor(Math.max(0, ...Object.keys(oNumBy).map(fNumKey)))).toString().padStart(2, '0')}_`, '');
  }
  return aLine;
}

/**
 * DOING: it deletes the-INH-EMPTY sections nothing links to and with English names only.
 * OUTPUT: { aoDeleted, aoKept } issues, aoKept with its sKeep reason.
 */
function fDeleteEmpty(aoFileIn, aoIssueIn) {
  // every link of the-worldview as file#id, NOT the-clsHide self-links
  const oSetHref = new Set();
  for (const oFile of aoFileIn) {
    for (const sHref of fExtractContentHrefs(oFile.sText)) {
      const aMatch = sHref.match(/^(?:(?:[^#]*\/)?(Mcsh[^/#]*?)\.last\.html)?#(.+)$/);
      if (aMatch) oSetHref.add((aMatch[1] ?? oFile.sNameShort) + '#' + aMatch[2]);
    }
  }
  const aoDeleted = [], aoKept = [];
  const ooDelFile = {};
  for (const oIssue of aoIssueIn) {
    const oAttr = oIssue.oAttr;
    const sIdLinked = [...oAttr.oSetIdElmt].find(sId => oSetHref.has(oAttr.sNameShort + '#' + sId));
    if (sIdLinked) { oIssue.sKeep = `linked: #${sIdLinked}`; aoKept.push(oIssue); continue; }
    if (oAttr.bNameOther) { oIssue.sKeep = 'has names of another McsLago'; aoKept.push(oIssue); continue; }
    (ooDelFile[oAttr.sNameShort] ??= []).push(oIssue);
  }
  for (const oFile of aoFileIn) {
    const aoDel = ooDelFile[oFile.sNameShort];
    if (!aoDel) continue;
    let sText = oFile.sText;
    // from the-end, so the-positions before stay valid
    for (const oIssue of aoDel.slice().sort((oA, oB) => oB.oAttr.nStart - oA.oAttr.nStart)) {
      const { nFrom, nTo } = fFindBlock(sText, oIssue.oAttr);
      sText = sText.slice(0, nFrom) + sText.slice(nTo);
      aoDeleted.push(oIssue);
    }
    moFs.writeFileSync(oFile.sPath, sText);
  }
  return { aoDeleted, aoKept };
}

/**
 * OUTPUT: the-whole lines of a-section: from the-line-start of <section to the-newline
 *   after </section>, and ONE blank line after, so no double blank lines remain.
 */
function fFindBlock(sTextIn, oNodeIn) {
  const nFrom = sTextIn.lastIndexOf('\n', oNodeIn.nStart - 1) + 1;
  let nTo = sTextIn.indexOf('\n', oNodeIn.nEnd);
  nTo = nTo === -1 ? sTextIn.length : nTo + 1;
  const aBlank = sTextIn.slice(nTo).match(/^[ \t]*\r?\n/);
  if (aBlank) nTo += aBlank[0].length;
  return { nFrom, nTo };
}

/**
 * DOING: it puts the-attribute-sections of each INH-ORDER specific in NN order:
 *   the-slots they take stay, the-sections are refilled into them sorted (stable);
 *   everything else of the-specific stays where it is.
 *   A-specific whose range overlaps one already done waits for the-next pass.
 * OUTPUT: the-issues done, with sLabelNew the-new order.
 */
function fApplyOrder(aoFileIn, aoIssueIn) {
  const ooIssueFile = {};
  for (const oIssue of aoIssueIn) (ooIssueFile[oIssue.oAttr.sNameShort] ??= []).push(oIssue);
  const aoDone = [];
  for (const oFile of aoFileIn) {
    const aoIssueFile = ooIssueFile[oFile.sNameShort];
    if (!aoIssueFile) continue;
    const sText = oFile.sText;
    // the-slots of each issue, and its range; no two chosen ranges overlap
    const aoJob = [];
    for (const oIssue of aoIssueFile) {
      const aoSlot = oIssue.aoOrder.map(oO => ({ ...fFindBlock(sText, oO.oAttr), sNum: oO.sNum }))
        .sort((oA, oB) => oA.nFrom - oB.nFrom);
      const nMin = aoSlot[0].nFrom, nMax = aoSlot[aoSlot.length - 1].nTo;
      if (aoJob.some(oJ => nMin < oJ.nMax && oJ.nMin < nMax)) continue;
      aoJob.push({ oIssue, aoSlot, nMin, nMax });
    }
    // from the-end, so the-positions before stay valid
    let sTextNew = sText;
    for (const oJob of aoJob.sort((oA, oB) => oB.nMin - oA.nMin)) {
      const aoSorted = oJob.aoSlot.slice().sort((oA, oB) => fNumKey(oA.sNum) - fNumKey(oB.sNum));
      for (let nI = oJob.aoSlot.length - 1; nI >= 0; nI--) {
        const oSlot = oJob.aoSlot[nI];
        const oFill = aoSorted[nI];
        sTextNew = sTextNew.slice(0, oSlot.nFrom) + sText.slice(oFill.nFrom, oFill.nTo) +
          sTextNew.slice(oSlot.nTo);
      }
      oJob.oIssue.sLabelNew = aoSorted.map(oS => oS.sNum).join(' ');
      aoDone.push(oJob.oIssue);
    }
    if (sTextNew !== sText) moFs.writeFileSync(oFile.sPath, sTextNew);
  }
  return aoDone;
}

/**
 * DOING: the-number-fixes of one pass that do NOT collide: a-new NN that another attribute of
 *   the-same concept keeps (it does NOT move in this pass), or that two fixes give, waits.
 * OUTPUT: the-issues to apply.
 */
function fFixableNum(aoIssueIn) {
  const ooByWhole = new Map();
  for (const oIssue of aoIssueIn) {
    const sKey = oIssue.oAttr.sNameShort + '#' + oIssue.oAttr.sIdWhole;
    if (!ooByWhole.has(sKey)) ooByWhole.set(sKey, []);
    ooByWhole.get(sKey).push(oIssue);
  }
  const aoOut = [];
  for (const aoIssue of ooByWhole.values()) {
    const oSetMove = new Set(aoIssue.map(oI => oI.oAttr));
    const aoSib = aoIssue[0].oAttr.oWholeNode?.aoChild ?? [];
    const oSetKeep = new Set(aoSib.filter(oC => oC.bAttr && oC.sNum && !oSetMove.has(oC)).map(oC => oC.sNum));
    const oSetNew = new Set();
    // ONE collision and the-concept waits WHOLE: a-half-done shift left two equal numbers (model 03_ 03_)
    let bCollide = false;
    for (const oIssue of aoIssue) {
      if (oSetKeep.has(oIssue.sNumNew) || oSetNew.has(oIssue.sNumNew)) { bCollide = true; break; }
      oSetNew.add(oIssue.sNumNew);
    }
    if (!bCollide) aoOut.push(...aoIssue);
  }
  return aoOut;
}

/**
 * DOING: it writes the-NN_ of INH-NONUM into the-h-titles, when the-NN is free.
 * OUTPUT: the-number of titles changed.
 */
function fApplyFix(aoFileIn, aoIssueIn) {
  const ooIssueFile = {};
  for (const oIssue of aoIssueIn) (ooIssueFile[oIssue.oAttr.sNameShort] ??= []).push(oIssue);
  let nChanged = 0;
  for (const oFile of aoFileIn) {
    const aoIssueFile = ooIssueFile[oFile.sNameShort];
    if (!aoIssueFile) continue;
    let sText = oFile.sText;
    for (const oIssue of aoIssueFile) {
      const sIdHead = oIssue.oAttr.sIdHead.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rHead = new RegExp(`(<h[1-9]\\b[^>]*\\bid="${sIdHead}"[^>]*>)(\\d{2,3}[a-z]?_)?`);
      const sTextNew = sText.replace(rHead, `$1${oIssue.sNumNew}_`);
      if (sTextNew !== sText) { sText = sTextNew; nChanged++; oIssue.bApplied = true; }
    }
    if (sText !== oFile.sText) moFs.writeFileSync(oFile.sPath, sText);
  }
  return nChanged;
}

/**
 * DOING: INH-HYPHEN: "_" for "-" in the-word of a-numbered title: 26_relation-to-logo → 26_relation_to_logo
 *   (the-word only: NOT "(mind-info)", NOT "of X")
 * OUTPUT: the-number of titles changed.
 */
function fApplyHyphen(aoFileIn, aoIssueIn) {
  const ooIssueFile = {};
  for (const oIssue of aoIssueIn) (ooIssueFile[oIssue.oAttr.sNameShort] ??= []).push(oIssue);
  let nChanged = 0;
  for (const oFile of aoFileIn) {
    const aoIssueFile = ooIssueFile[oFile.sNameShort];
    if (!aoIssueFile) continue;
    let sText = oFile.sText;
    for (const oIssue of aoIssueFile) {
      const sIdHead = oIssue.oAttr.sIdHead.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rHead = new RegExp(`(<h[1-9]\\b[^>]*\\bid="${sIdHead}"[^>]*>\\s*\\d{2,3}[a-z]?_)([^<(]*?)(?=\\s+\\(|\\s+of\\s)`);
      const sTextNew = sText.replace(rHead, (s0, sPre, sWord) => sPre + sWord.replace(/-/g, '_'));
      if (sTextNew !== sText) { sText = sTextNew; nChanged++; oIssue.bApplied = true; }
    }
    if (sText !== oFile.sText) moFs.writeFileSync(oFile.sPath, sText);
  }
  return nChanged;
}

/**
 * DOING: INH-LASTINH: it removes the-old markers "(last_inherited)" and writes the-new one: in the-title
 *   of the-attribute that refines the-last inherited, else a-link-stub section before the-first own:
 *     <section id="idXLsti">
 *     <h4 id="idXLstiH4">22_mind_name (last_inherited) of X (<a class="clsPreview" href="…">link</a>)
 *       </h4>
 *     </section>
 * OUTPUT: the-number of concepts changed.
 */
function fApplyLastInh(aoFileIn, aoIssueIn) {
  const ooIssueFile = {};
  for (const oIssue of aoIssueIn) (ooIssueFile[oIssue.oAttr.sNameShort] ??= []).push(oIssue);
  let nChanged = 0;
  const fEscId = sIn => sIn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const oFile of aoFileIn) {
    const aoIssueFile = ooIssueFile[oFile.sNameShort];
    if (!aoIssueFile) continue;
    let sText = oFile.sText;
    // 1. the-positional edits, from the-end: a-stub deleted, a-stub inserted
    const aoEdit = [];
    const aTitleEdit = [];   // [sIdHead, sMark, bAdd]
    for (const oIssue of aoIssueFile) {
      const sMark = oIssue.sMark ?? 'LAST_INHERITED';
      for (const oM of oIssue.aoDel) {
        if (oM.bLastInhStub && sMark === 'LAST_INHERITED') {
          // its whole lines and the-empty line after it
          const nFrom = sText.lastIndexOf('\n', oM.nStart) + 1;
          let nTo = oM.nEnd;
          const aAfter = sText.slice(nTo).match(/^[ \t]*\r?\n(?:[ \t]*\r?\n)?/);
          if (aAfter) nTo += aAfter[0].length;
          aoEdit.push({ nFrom, nTo, sNew: '' });
        } else aTitleEdit.push([oM.sIdHead, sMark, false]);
      }
      if (oIssue.oSpec) aTitleEdit.push([oIssue.oSpec.sIdHead, sMark, true]);
      if (oIssue.oStub) {
        const { sTitle, sHref, oBefore, oAfter, oReplace, nLevel } = oIssue.oStub;
        let sId = oIssue.oAttr.sId + 'Lsti';
        if (oReplace) sId = oReplace.sId;
        else for (let nI = 2; oFile.oSetId.has(sId) && !oIssue.aoDel.some(oM => oM.sId === sId); nI++) sId = oIssue.oAttr.sId + 'Lsti' + nI;
        const oNear = oReplace ?? oBefore ?? oAfter;
        const sIndent = (sText.slice(0, oNear.nStart).match(/([ \t]*)$/) ?? ['', ''])[1];
        const sSect = `<section id="${sId}">\n${sIndent}<h${nLevel} id="${sId}H${nLevel}">${sTitle} ` +
          `(<a class="clsPreview" href="${sHref}">link</a>)\n${sIndent}  </h${nLevel}>\n${sIndent}</section>`;
        // before the-first own attribute; all-inherited: after the-last numbered one
        if (oReplace) aoEdit.push({ nFrom: oReplace.nStart, nTo: oReplace.nEnd, sNew: sSect });
        else if (oBefore) aoEdit.push({ nFrom: oBefore.nStart, nTo: oBefore.nStart, sNew: sSect + `\n\n${sIndent}` });
        else aoEdit.push({ nFrom: oAfter.nEnd, nTo: oAfter.nEnd, sNew: `\n\n${sIndent}` + sSect });
      }
      oIssue.bApplied = true;
      nChanged++;
    }
    for (const oE of aoEdit.sort((oA, oB) => oB.nFrom - oA.nFrom || oB.nTo - oA.nTo)) {
      sText = sText.slice(0, oE.nFrom) + oE.sNew + sText.slice(oE.nTo);
    }
    // 2. the-titles, by their id
    for (const [sIdHead, sMark, bAdd] of aTitleEdit) {
      const rHead = new RegExp(`(<h([1-9])\\b[^>]*\\bid="${fEscId(sIdHead)}"[^>]*>)([\\s\\S]*?)(</h\\2>)`);
      const rStrip = sMark === 'LAST_OWN' ? /\s\(LAST_OWN\)/g : sMark === 'OWN' ? /\s\(OWN\)/g : /\s\((?:last_inherited|LAST_INHERITED)\)/g;
      sText = sText.replace(rHead, (s0, sOpen, sL, sInner, sClose) => {
        let sIn = sInner.replace(rStrip, '');
        if (bAdd) sIn = sIn.replace(/^(\s*\d{2,3}[a-z]?_[^\s(<]+)/, `$1 (${sMark})`);
        return sOpen + sIn + sClose;
      });
    }
    if (sText !== oFile.sText) moFs.writeFileSync(oFile.sPath, sText);
  }
  return nChanged;
}

/**
 * DOING: it checks that a-numbered attribute "02_valence of relation" has its title as name:
 *   - with a-Fmmn (a-target of !⇒):
 *       * McshEngl.relation'02_valence!⇒Rltnvalence,
 *       * McshEngl.Rltnvalence!=relation'02_valence,
 *       * McshEngl.relation'valence!⇒Rltnvalence,
 *   - without:
 *       * McshEngl.relation'02_valence,
 *       * McshEngl.relation'valence,
 *   a-name "relation'06_valence" of an-old number is renamed; "relation'04_other" (another word) loses it: relation'other; an-old "Main!=desc" keeps desc as "desc!⇒Main".
 * OUTPUT: { aoPlan: [{ oFile, oNode, nPos, sParaOld, sParaNew, aChange }], aoHand: [{ oNode, sWhy }] }
 */
function fCheckTitleName(aoFileIn, fInFileIn) {
  // the-English-names of the-worldview (without !… and ~plural) → count, to avoid a-new duplicate
  const oCountName = new Map();
  for (const oFile of aoFileIn) for (const oNode of oFile.aoNode) for (const sName of oNode.aName) {
    const sBase = sName.split('~')[0];
    oCountName.set(sBase, (oCountName.get(sBase) ?? 0) + 1);
  }
  const rNamePara = /<p\b[^>]*\bid="[^"]+"[^>]*>\s*name::[\s\S]*?<\/p>/;
  const rLine = /<br>\*\s*McshEngl\.([^\n,]+),/g;
  const fEsc = sIn => sIn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const aoPlan = [], aoHand = [];
  // "Stem#idTarget|NN" of every link-stub: its title-name X'NN_word lives at its target, so there it is
  //   NOT an-old number (10_decoding_unit holds Hnmdsmvw'33_encoding_unit for the-stub 33_encoding_unit (link))
  const oSetStubAt = new Set();
  for (const oFile of aoFileIn) for (const oNode of oFile.aoNode) {
    if (!oNode.bLinkStub || !oNode.sNum) continue;
    const aHref = (oNode.sHrefStub ?? '').match(/^(?:.*?\/)?(?:([^/#]+)\.last\.html)?#([^#]+)$/);
    if (aHref) oSetStubAt.add(`${aHref[1] ?? oFile.sNameShort}#${aHref[2]}|${oNode.sNum}`);
  }
  // the-name:: plan at the-target of a-link-stub: null (nothing to do), { sWhy } (by hand), or a-plan
  const fStubName = (oNodeIn, sTnIn, sOfIn, sWordIn, sPlainIn) => {
    const aHref = (oNodeIn.sHrefStub ?? '').match(/^(?:.*?\/)?(?:([^/#]+)\.last\.html)?#([^#]+)$/);
    // a-target NOT read here (another file set, a-broken link: Hvre06 reports it) is skipped, NOT an-issue
    if (!aHref) return null;
    const sStem = aHref[1] ?? oNodeIn.sNameShort, sIdTarget = aHref[2];
    const oFileT = aoFileIn.find(oF => oF.sNameShort === sStem);
    const oNodeT = oFileT?.aoNode.find(oN => oN.sId === sIdTarget);
    if (!oNodeT) return null;
    const sSectT = oFileT.sText.slice(oNodeT.nStart, oNodeT.nEnd);
    const nSubT = sSectT.indexOf('<section', 1);
    const aParaT = (nSubT > 0 ? sSectT.slice(0, nSubT) : sSectT).match(rNamePara);
    if (!aParaT) return { sWhy: `link-stub: its target ${sStem}#${sIdTarget} has no name::` };
    let sPara = aParaT[0];
    const aChange = [];
    const fLinesT = () => [...sPara.matchAll(rLine)].map(aL =>
      ({ sRaw: aL[0], sBody: aL[1], sBase: aL[1].split('!')[0].split('~')[0].trim() }));
    if (!fLinesT().some(oL => oL.sBase === sTnIn)) {
      // an-old number of the-same word is renamed: M'08_input → M'06_input
      const rOld = new RegExp(`^${fEsc(sOfIn)}'\\d{2,3}[a-z]?_${fEsc(sWordIn)}$`);
      const oOld = fLinesT().find(oL => rOld.test(fFormalMvrwName01(oL.sBase)));
      if (oOld) {
        sPara = sPara.replace(oOld.sRaw, oOld.sRaw.replace(`McshEngl.${oOld.sBase}`, `McshEngl.${sTnIn}`));
        aChange.push(`renamed ${oOld.sBase} → ${sTnIn} (link target)`);
      } else {
        // M'input!⇒Target gets M'06_input!⇒Target before it
        const oPlain = fLinesT().find(oL => oL.sBase === sPlainIn);
        if (!oPlain) return null; // the-target does NOT name it M'input: nothing to number
        if (oCountName.has(sTnIn)) return { sWhy: `${sTnIn} is a-name of another concept` };
        const sIndent = (sPara.slice(0, sPara.indexOf(oPlain.sRaw)).match(/\n([ \t]*)$/) ?? ['', '    '])[1];
        sPara = sPara.replace(oPlain.sRaw, oPlain.sRaw.replace(`McshEngl.${sPlainIn}`, `McshEngl.${sTnIn}`) + '\n' + sIndent + oPlain.sRaw);
        aChange.push(`added ${sTnIn} (link target)`);
      }
    }
    if (!aChange.length) return null;
    return { oFile: oFileT, oNode: oNodeIn, nPos: oNodeT.nStart + sSectT.indexOf(aParaT[0]), sParaOld: aParaT[0], sParaNew: sPara, aChange };
  };
  for (const oFile of aoFileIn) {
    for (const oNode of oFile.aoNode) {
      if (!oNode.bAttr || !oNode.sNum || !fInFileIn(oNode)) continue;
      const aTitle = oNode.sTitle.replace(rNewNameTitle, "").match(rTitleAttr);
      const sOf = aTitle[3].trim(), sWord = aTitle[2].trim();
      if (!/^[^\s,!<>~()'"]+$/.test(sWord) || !/^[^\s,!<>~()'"]+$/.test(sOf)) {
        aoHand.push({ oNode, sWhy: 'the-title is NOT a-name' }); continue;
      }
      // a-formal-name has "_" for space and hyphen (MvrwName01_formal)
      const fFormal = fFormalMvrwName01;
      const sOfF = fFormal(sOf), sWordF = fFormal(sWord);
      const sTn = `${sOfF}'${oNode.sNum}_${sWordF}`, sPlain = `${sOfF}'${sWordF}`;
      // the-name:: paragraph of the-section itself, before its first sub-section
      const sSect = oFile.sText.slice(oNode.nStart, oNode.nEnd);
      const nSub = sSect.indexOf('<section', 1);
      const aPara = (nSub > 0 ? sSect.slice(0, nSub) : sSect).match(rNamePara);
      // a-link-stub "06_input of M (link)": its names are at the-link's target, NOT here:
      //   there M'08_input → M'06_input, or M'06_input!⇒Target is added next to M'input!⇒Target
      if (!aPara && oNode.bLinkStub) {
        const oPlanStub = fStubName(oNode, sTn, sOfF, sWordF, sPlain);
        if (oPlanStub?.sWhy) aoHand.push({ oNode, sWhy: oPlanStub.sWhy });
        else if (oPlanStub) aoPlan.push(oPlanStub);
        continue;
      }
      if (!aPara) { aoHand.push({ oNode, sWhy: 'no name:: paragraph' }); continue; }
      const sParaOld = aPara[0];
      let sPara = sParaOld;
      const aChange = [];
      // the-lines: { sRaw, sBody (between McshEngl. and ,), sBase }
      const fLines = () => [...sPara.matchAll(rLine)].map(aL =>
        ({ sRaw: aL[0], sBody: aL[1], sBase: aL[1].split('!')[0].split('~')[0].trim() }));
      // 1. an-old number or spelling: relation'06_valence → relation'02_valence;
      //    when relation'02_valence is already a-line, the-old line is deleted
      const rOld = new RegExp(`^${fEsc(sOfF)}'(\\d{2,3}[a-z]?)_${fEsc(sWordF)}$`);
      for (const oL of fLines()) {
        if (oL.sBase === sTn || !rOld.test(fFormal(oL.sBase))) continue;
        const bHave = fLines().some(oL2 => oL2.sBase === sTn);
        if (bHave) {
          const nAt = sPara.indexOf(oL.sRaw);
          const nLineStart = sPara.lastIndexOf('\n', nAt);
          sPara = sPara.slice(0, nLineStart) + sPara.slice(nAt + oL.sRaw.length);
          aChange.push(`deleted ${oL.sBase}`);
        } else {
          sPara = sPara.split(`McshEngl.${oL.sBase}!`).join(`McshEngl.${sTn}!`)
            .split(`McshEngl.${oL.sBase},`).join(`McshEngl.${sTn},`);
          aChange.push(`renamed ${oL.sBase} → ${sTn}`);
        }
        sPara = sPara.split(`!=${oL.sBase},`).join(`!=${sTn},`).split(`!⇒${oL.sBase},`).join(`!⇒${sTn},`);
      }
      // 1b. an-old number of ANOTHER word: Ogsmlago'04_grammarOrgm (title 09_grammar) → Ogsmlago'grammarOrgm;
      //     when Ogsmlago'grammarOrgm is already a-line, the-old line is deleted
      const rOldOther = new RegExp(`^${fEsc(sOfF)}'(\\d{2,3}[a-z]?)_(.+)$`);
      let bHandOld = false;
      for (const oL of fLines()) {
        const aOld = oL.sBase.match(rOldOther);
        // NOT a-double number: title "01_05_skill of recipe" has the-names recipe'05_skill, foodCooked'01_00_recipe
        if (!aOld || aOld[1] === oNode.sNum || oL.sBase === sTn || oL.sBase === sPlain || /^\d{2,3}[a-z]?_/.test(aOld[2])) continue;
        if (oSetStubAt.has(`${oFile.sNameShort}#${oNode.sId}|${aOld[1]}`)) continue; // a-stub's title-name, NOT old
        const sNoNum = `${sOfF}'${aOld[2]}`;
        if (fLines().some(oL2 => oL2.sBase === sNoNum)) {
          const nAt = sPara.indexOf(oL.sRaw);
          const nLineStart = sPara.lastIndexOf('\n', nAt);
          sPara = sPara.slice(0, nLineStart) + sPara.slice(nAt + oL.sRaw.length);
          aChange.push(`deleted ${oL.sBase} (old number)`);
        } else if (oCountName.has(sNoNum)) {
          aoHand.push({ oNode, sWhy: `the-old number ${oL.sBase}: ${sNoNum} is a-name of another concept` });
          bHandOld = true; break;
        } else {
          sPara = sPara.split(`McshEngl.${oL.sBase}!`).join(`McshEngl.${sNoNum}!`)
            .split(`McshEngl.${oL.sBase},`).join(`McshEngl.${sNoNum},`);
          aChange.push(`renamed ${oL.sBase} → ${sNoNum} (old number)`);
        }
        sPara = sPara.split(`!=${oL.sBase},`).join(`!=${sNoNum},`).split(`!⇒${oL.sBase},`).join(`!⇒${sNoNum},`);
      }
      if (bHandOld) continue;
      // the-Fmmn: the-most frequent target of !⇒
      const oCountTarget = new Map();
      for (const oL of fLines()) {
        const aT = oL.sBody.match(/!⇒([^!]+)/);
        if (aT) oCountTarget.set(aT[1].trim(), (oCountTarget.get(aT[1].trim()) ?? 0) + 1);
      }
      const sFmmn = [...oCountTarget.entries()].sort((aA, aB) => aB[1] - aA[1])[0]?.[0] ?? '';
      const aoL = fLines();
      const nFirst = sPara.indexOf(aoL[0]?.sRaw ?? '\u0000');
      // it inserts a-line before the-first English name, or after a-given line
      const fInsert = (sLineNew, sAfterIn) => {
        const sNew = `<br>* McshEngl.${sLineNew},`;
        if (sAfterIn) {
          const nAt = sPara.indexOf(sAfterIn) + sAfterIn.length;
          const sIndent = (sPara.slice(0, sPara.indexOf(sAfterIn)).match(/\n([ \t]*)$/) ?? ['', '    '])[1];
          sPara = sPara.slice(0, nAt) + '\n' + sIndent + sNew + sPara.slice(nAt);
        } else {
          const sIndent = (sPara.slice(0, nFirst).match(/\n([ \t]*)$/) ?? ['', '    '])[1];
          sPara = sPara.slice(0, nFirst) + sNew + '\n' + sIndent + sPara.slice(nFirst);
        }
        aChange.push(`added ${sLineNew}`);
      };
      const fFind = sBaseIn => fLines().find(oL => oL.sBase === sBaseIn);
      // a-new name must NOT be a-name of another concept
      const fFree = sBaseIn => !oCountName.has(sBaseIn);
      if (nFirst < 0) { aoHand.push({ oNode, sWhy: 'no McshEngl name' }); continue; }

      if (sFmmn && sFmmn !== sTn) {
        const oFmmn = fFind(sFmmn);
        if (!oFmmn) { aoHand.push({ oNode, sWhy: `the-Fmmn ${sFmmn} is NOT in this name::` }); continue; }
        if (/!⇒/.test(oFmmn.sBody) || (oFmmn.sBody.match(/!=/g) ?? []).length > 1) {
          aoHand.push({ oNode, sWhy: `the-Fmmn line "${oFmmn.sBody}" is NOT simple` }); continue;
        }
        // the-title-name points to the-main
        const oTn = fFind(sTn);
        if (!oTn) {
          if (!fFree(sTn)) { aoHand.push({ oNode, sWhy: `${sTn} is a-name of another concept` }); continue; }
          fInsert(`${sTn}!⇒${sFmmn}`);
        } else if (!/!⇒/.test(oTn.sBody) && !/!=/.test(oTn.sBody)) {
          sPara = sPara.replace(oTn.sRaw, oTn.sRaw.replace(/,$/, `!⇒${sFmmn},`));
          aChange.push(`${sTn} → !⇒${sFmmn}`);
        } else if (!new RegExp(`!⇒${fEsc(sFmmn)}(!|$)`).test(oTn.sBody)) {
          aoHand.push({ oNode, sWhy: `${sTn} is "${oTn.sBody}", NOT !⇒${sFmmn}` }); continue;
        }
        // the-main is described by the-title-name
        const oFmmnNow = fFind(sFmmn);
        const aDesc = oFmmnNow.sBody.match(/!=([^!]+)$/);
        const sDescOld = aDesc ? aDesc[1].trim() : '';
        if (sDescOld !== sTn) {
          const sRawNew = aDesc
            ? oFmmnNow.sRaw.replace(`!=${aDesc[1]},`, `!=${sTn},`)
            : oFmmnNow.sRaw.replace(/,$/, `!=${sTn},`);
          sPara = sPara.replace(oFmmnNow.sRaw, sRawNew);
          aChange.push(`${sFmmn} !=${sTn}` + (sDescOld ? ` (was !=${sDescOld})` : ''));
          // the-old description stays a-name
          // a-formal old description (X'y, X.y …) as a-name gets "_" for hyphen (MvrwName01_formal)
          const sDescName = /['.:;\/]/.test(sDescOld.replace(/\{[^}]*\}|\([^)]*\)/g, ''))
            ? fFormal(sDescOld) : sDescOld;
          if (sDescName && !fFind(sDescName) && sDescName !== sTn) fInsert(`${sDescName}!⇒${sFmmn}`, sRawNew);
        }
        // the-plain attr-name
        if (!fFind(sPlain) && fFree(sPlain)) fInsert(`${sPlain}!⇒${sFmmn}`, fFind(sTn).sRaw);
        // MvrwFmmn11_line: "X'NN_y!⇒Main" first, "Main!=X'NN_y" second
        const aoNow = fLines();
        const oTnL = fFind(sTn), oFmmnL = fFind(sFmmn);
        if (aoNow[0] !== undefined && (aoNow[0].sRaw !== oTnL.sRaw || aoNow[1]?.sRaw !== oFmmnL.sRaw)) {
          for (const oL of [oTnL, oFmmnL]) sPara = sPara.replace(new RegExp(`\\n[ \\t]*${fEsc(oL.sRaw)}`), '');
          const sFirstRaw = fLines()[0].sRaw, nAt = sPara.indexOf(sFirstRaw);
          const sIndent = (sPara.slice(0, nAt).match(/\n([ \t]*)$/) ?? ['', '    '])[1];
          sPara = sPara.slice(0, nAt) + oTnL.sRaw + '\n' + sIndent + oFmmnL.sRaw + '\n' + sIndent + sPara.slice(nAt);
          aChange.push(`${sTn}, ${sFmmn} moved first`);
        }
      } else {
        if (!fFind(sTn)) {
          if (!fFree(sTn)) { aoHand.push({ oNode, sWhy: `${sTn} is a-name of another concept` }); continue; }
          fInsert(sTn);
        }
        if (!fFind(sPlain) && fFree(sPlain)) fInsert(sPlain, fFind(sTn).sRaw);
      }
      if (sPara !== sParaOld) {
        aoPlan.push({ oFile, oNode, nPos: oNode.nStart + sSect.indexOf(sParaOld), sParaOld, sParaNew: sPara, aChange });
      }
    }
  }
  return { aoPlan, aoHand };
}

/**
 * DOING: it writes the-name:: paragraphs of fCheckTitleName, from the-end of each file.
 * OUTPUT: the-number of paragraphs changed.
 */
function fApplyTitleName(aoPlanIn) {
  const ooPlanFile = new Map();
  for (const oPlan of aoPlanIn) {
    if (!ooPlanFile.has(oPlan.oFile)) ooPlanFile.set(oPlan.oFile, []);
    ooPlanFile.get(oPlan.oFile).push(oPlan);
  }
  let nChanged = 0;
  for (const [oFile, aoPlanFile] of ooPlanFile) {
    let sText = oFile.sText;
    for (const oPlan of aoPlanFile.sort((oA, oB) => oB.nPos - oA.nPos)) {
      if (sText.slice(oPlan.nPos, oPlan.nPos + oPlan.sParaOld.length) !== oPlan.sParaOld) continue;
      sText = sText.slice(0, oPlan.nPos) + oPlan.sParaNew + sText.slice(oPlan.nPos + oPlan.sParaOld.length);
      nChanged++;
    }
    moFs.writeFileSync(oFile.sPath, sText);
  }
  return nChanged;
}

/**
 * DOING: INH-LAST: it writes the-name "Fmmn'NN_last," as the-last English name of a-generic's name::
 *   (an-old "X'NN_last" line is deleted). A-generic without name:: is skipped.
 * OUTPUT: the-number of paragraphs changed.
 */
function fApplyLast(aoFileIn, aoIssueIn) {
  const ooIssueFile = new Map();
  for (const oIssue of aoIssueIn) {
    const oFile = aoFileIn.find(oF => oF.sNameShort === oIssue.oAttr.sNameShort);
    if (!ooIssueFile.has(oFile)) ooIssueFile.set(oFile, []);
    ooIssueFile.get(oFile).push(oIssue);
  }
  let nChanged = 0;
  for (const [oFile, aoIssueFile] of ooIssueFile) {
    let sText = oFile.sText;
    // from the-end of the-file, the-positions before stay right
    for (const oIssue of aoIssueFile.sort((oA, oB) => oB.oAttr.nStart - oA.oAttr.nStart)) {
      const oNode = oIssue.oAttr;
      const sSect = sText.slice(oNode.nStart, oNode.nEnd);
      const nSub = sSect.indexOf('<section', 1);
      const aPara = (nSub > 0 ? sSect.slice(0, nSub) : sSect).match(/<p\b[^>]*\bid="[^"]+"[^>]*>\s*name::[\s\S]*?<\/p>/);
      if (!aPara) { oIssue.sSkip = 'no name:: paragraph'; continue; }
      // an-old "X'NN_last(_inherited|_own)" line goes (with any !⇒.. suffix); a-right one stays where it is
      const aLastNew = oIssue.aLastNew ?? (oIssue.sLastNew ? [oIssue.sLastNew] : []);
      const oSetKeep = new Set();
      let sPara = aPara[0].replace(/\r?\n[ \t]*<br>\*\s*McshEngl\.([^\n,!]*'\d{2,3}[a-z]?_last(?:_inherited|_own)?)[,!][^\n]*/g, (sLine, sName) => {
        if (aLastNew.includes(sName) && !oSetKeep.has(sName)) { oSetKeep.add(sName); return sLine; }
        return '';
      });
      const aAdd = aLastNew.filter(sN => !oSetKeep.has(sN));
      if (aAdd.length) {
        // after the-last English name of the-first block, before the-first "====== lagoX:" line
        const nBlock = sPara.search(/<br>======/);
        const aoLine = [...(nBlock > 0 ? sPara.slice(0, nBlock) : sPara).matchAll(/(\r?\n)([ \t]*)<br>\*\s*McshEngl\.[^\n]*/g)];
        if (!aoLine.length) { oIssue.sSkip = 'no McshEngl name'; continue; }
        const aL = aoLine[aoLine.length - 1];
        const nAt = aL.index + aL[0].length;
        sPara = sPara.slice(0, nAt) + aAdd.map(sN => `${aL[1]}${aL[2]}<br>* McshEngl.${sN},`).join('') + sPara.slice(nAt);
      }
      const nPos = oNode.nStart + sSect.indexOf(aPara[0]);
      sText = sText.slice(0, nPos) + sPara + sText.slice(nPos + aPara[0].length);
      oIssue.bApplied = true;
      nChanged++;
    }
    if (sText !== oFile.sText) moFs.writeFileSync(oFile.sPath, sText);
  }
  return nChanged;
}

function fMain() {
  const aArg = process.argv.slice(2);
  const aArgPath = aArg.filter((sArg, nI) =>
    !sArg.startsWith('--') && !['--file', '--local', '--chain', '--url', '--sub', '--concept'].includes(aArg[nI - 1]));
  const sNameDir = aArgPath[0];
  if (!sNameDir) {
    console.log('inheritMcsh.mjs - it checks the-inheritance of attributes from generic to specific concepts');
    console.log('  ' + aVersion[0]);
    console.log('');
    console.log('USAGE: node dirValid/inheritMcsh.mjs <sNameDir> [--fix] [--delete-empty] [--fix-order] [--fix-name] [--fix-last] [--fix-num] [--sub Fmmn] [--chain Fmmn] [--file McshDir000000] [--local 3]');
    console.log('  sNameDir     the-path of the-dirMcsh-worldview');
    console.log('  --fix        writes the-NN_ of INH-NONUM into the-h-titles, when the-NN is free');
    console.log('  --delete-empty  deletes the-INH-EMPTY sections: NOT linked, English names only');
    console.log('  --fix-order  puts the-attribute-sections of INH-ORDER specifics in NN order');
    console.log("  --fix-name   writes the-title X'NN_attr of a-numbered attribute as its name (INH-TITLENAME)");
    console.log("  --fix-last   writes only the-names Fmmn'NN_last_inherited and Fmmn'NN_last_own (INH-LAST); --fix writes them too");
    console.log('  --fix-nonum  numbers ONLY INH-NONUM: an-inherited attribute gets the-NN_ of its generic');
    console.log('  --fix-hyphen "_" for "-" in the-word of numbered titles (INH-HYPHEN); --fix does it too');
    console.log('  --fix-lastinh  the-markers "21_mind_name (LAST_INHERITED) of X", "25_x (LAST_OWN) of X" in the-TOC (INH-LASTINH, INH-LASTOWN); --fix too');
    console.log('  --fix-num    renumbers INH-WRONGNUM (the-number of the-chain) and INH-OWNNUM (after the-chain)');
    console.log('  --sub Fmmn    report and fix ONLY concept Fmmn, its specifics down the-tree and their attributes');
    console.log('  --concept Fmmn  report and fix ONLY concept Fmmn and its attributes; with --fix-num an-attribute');
    console.log('               that had the-old number of a-renumbered one follows it (anywhere)');
    console.log('  --file       report (and fix) one file only, given as McshDir000000');
    console.log('  --local      the-min count of specifics for INH-LOCAL (default 3)');
    console.log('  --chain Fmmn  ONLY the-inheritance-chain of a-concept, per generic per number (Hmmdlago,');
    console.log('               RltnMapping or McshCor000005#idX), into dirValid/inheritChain.txt; NO fix');
    console.log('  --url        the-base of its links (default http://localhost/dirMcsh/)');
    console.log('  OUTPUT: dirValid/inheritMcsh.txt, overwritten on every run');
    process.exit(1);
  }
  const bFix = aArg.includes('--fix');
  const bDelete = aArg.includes('--delete-empty');
  const bFixOrder = aArg.includes('--fix-order');
  const bFixName = aArg.includes('--fix-name');
  const bFixLast = aArg.includes('--fix-last');
  // --fix-hyphen: "_" for "-" in numbered titles (INH-HYPHEN); --fix-lastinh: the-markers (INH-LASTINH); --fix does both
  const bFixHyphen = bFix || aArg.includes('--fix-hyphen');
  const bFixLastInh = bFix || aArg.includes('--fix-lastinh');
  const nIdxFile = aArg.indexOf('--file');
  const sNameFileOnly = nIdxFile !== -1 ? fFindNameShort(aArg[nIdxFile + 1] ?? '') : '';
  const nIdxLocal = aArg.indexOf('--local');
  const nLocalMin = nIdxLocal !== -1 ? Number(aArg[nIdxLocal + 1]) || 3 : 3;

  const bFixNum = aArg.includes('--fix-num');
  // --fix-nonum: ONLY INH-NONUM (an-inherited attribute gets the-NN_ of its generic), NOT the-own OWNNONUM
  const bFixNonum = aArg.includes('--fix-nonum');
  const nIdxSub = aArg.indexOf('--sub');
  const aSub = nIdxSub !== -1 ? String(aArg[nIdxSub + 1] ?? '').split(',').map(sS => sS.trim()).filter(Boolean) : [];
  // --concept Fmmn: as --sub, WITHOUT its specifics
  const nIdxConcept = aArg.indexOf('--concept');
  if (nIdxConcept !== -1) aSub.push(...String(aArg[nIdxConcept + 1] ?? '').split(',').map(sS => sS.trim()).filter(Boolean));
  const bSubTree = nIdxSub !== -1;
  // --fix-num: the-attributes renumbered in this run, file#id → old NN; their followers too
  const oMoved = new Map();

  // ── read ALL files: a-generic may live in another file than its specific ─
  // --sub: ONLY the-concepts named and their specifics, down the-whole tree, with their attributes
  let oSetSub = null;
  // an-attribute renumbered in this run is in, wherever it is (its name:: follows)
  const fInFile = oNode => oMoved.has(oNode.sKey) || ((!sNameFileOnly || oNode.sNameShort === sNameFileOnly) &&
    (!oSetSub || oSetSub.has(oNode) || (oNode.bAttr && oSetSub.has(oNode.oWholeNode))));
  function fReadCheck() {
    const aoFileRead = fFindFile_all(sNameDir).map(fReadFile);
    const oResult = fCheck(aoFileRead, nLocalMin);
    if (aSub.length) {
      const aoNodeAll = aoFileRead.flatMap(oFile => oFile.aoNode);
      const ooSpec = new Map();
      for (const oNode of aoNodeAll) {
        for (const oGen of oNode.aoGeneric) { if (!ooSpec.has(oGen)) ooSpec.set(oGen, []); ooSpec.get(oGen).push(oNode); }
      }
      oSetSub = new Set();
      const aoTodo = aSub.flatMap(sS => oResult.oNodeByFmmn[sS] ?? oResult.oNodeByName[sS] ?? []);
      if (aoTodo.length === 0) throw new Error(`--sub: NO concept named ${aSub.join(',')}`);
      while (aoTodo.length) {
        const oN = aoTodo.pop();
        if (oSetSub.has(oN)) continue;
        oSetSub.add(oN);
        if (bSubTree) aoTodo.push(...(ooSpec.get(oN) ?? []));
      }
    }
    // a-follower: an-attribute that had the-old number of a-renumbered generic-attribute (it was right)
    oResult.aoFollow = oResult.ooIssue['INH-WRONGNUM'].filter(oI => oMoved.get(oI.sKeyGen) === oI.oAttr.sNum);
    // an-own number of a-specific that collides now, because its chain's last attribute moved up
    oResult.aoFollowOwn = oResult.ooIssue['INH-OWNNUM'].filter(oI => oMoved.has(oI.sKeyGen));
    for (const sCode of Object.keys(oResult.ooIssue)) {
      oResult.ooIssue[sCode] = oResult.ooIssue[sCode].filter(oIssue =>
        oIssue.aoAttr ? oIssue.aoAttr.some(fInFile) : fInFile(oIssue.oAttr));
    }
    return { aoFileRead, oResult };
  }

  // --fix: pass after pass, because a-specific that gets its NN_ numbers its own specifics
  let nChanged = 0;
  const aoApplied = [];
  let { aoFileRead: aoFile, oResult } = fReadCheck();
  // --chain: the-inheritance-chain of concepts, nothing else
  const nIdxChain = aArg.indexOf('--chain');
  if (nIdxChain !== -1) {
    const nIdxUrl = aArg.indexOf('--url');
    const sUrlBase = nIdxUrl !== -1 ? aArg[nIdxUrl + 1] : 'http://localhost/dirMcsh/';
    const aLineChain = String(aArg[nIdxChain + 1] ?? '').split(',').filter(Boolean)
      .flatMap(sChain => fChainReport(aoFile, oResult, sChain.trim(), sNameDir, sUrlBase));
    const sPathChain = moPath.join(sDirScript, 'inheritChain.txt');
    moFs.writeFileSync(sPathChain, aLineChain.join('\n') + '\n');
    console.log(aLineChain.join('\n'));
    console.log(`📄 report written: ${sPathChain}`);
    return;
  }
  for (let nPass = 0; (bFix || bFixNum || bFixNonum) && nPass < 8; nPass++) {
    const aoFixable = fFixableNum([
      ...(bFix || bFixNonum ? oResult.ooIssue['INH-NONUM'].filter(oIssue => !oIssue.sTaken && !oIssue.bOwn) : []),
      ...(bFix ? oResult.ooIssue['INH-OWNNONUM'] : []),
      ...(bFixNum ? [...oResult.ooIssue['INH-WRONGNUM'],
        ...oResult.aoFollow.filter(oI => !oResult.ooIssue['INH-WRONGNUM'].includes(oI)),
        ...[...new Set([...oResult.ooIssue['INH-OWNNUM'], ...oResult.aoFollowOwn].flatMap(oI => oI.aoShift))]] : [])]);
    const nPassChanged = fApplyFix(aoFile, aoFixable);
    for (const oIssue of aoFixable) if (oIssue.bApplied && oIssue.oAttr.sNum) oMoved.set(oIssue.oAttr.sKey, oIssue.oAttr.sNum);
    if (nPassChanged === 0) break;
    nChanged += nPassChanged;
    aoApplied.push(...aoFixable.filter(oIssue => oIssue.bApplied));
    ({ aoFileRead: aoFile, oResult } = fReadCheck());
  }
  // --delete-empty: before the-final read, so the-SUMMARY is the-state after
  let oDelete = null;
  if (bDelete) {
    oDelete = fDeleteEmpty(aoFile, oResult.ooIssue['INH-EMPTY']);
    if (oDelete.aoDeleted.length) ({ aoFileRead: aoFile, oResult } = fReadCheck());
  }
  // --fix-order: pass after pass, because a-nested specific waits for its outer one
  const aoOrdered = [];
  for (let nPass = 0; bFixOrder && nPass < 5; nPass++) {
    const aoDone = fApplyOrder(aoFile, oResult.ooIssue['INH-ORDER']);
    if (aoDone.length === 0) break;
    aoOrdered.push(...aoDone);
    ({ aoFileRead: aoFile, oResult } = fReadCheck());
  }
  // --fix-hyphen: the-titles 26_relation_to_logo, before the-names and markers are checked
  let nHyphen = 0;
  if (bFixHyphen && oResult.ooIssue['INH-HYPHEN'].length) {
    nHyphen = fApplyHyphen(aoFile, oResult.ooIssue['INH-HYPHEN']);
    if (nHyphen) ({ aoFileRead: aoFile, oResult } = fReadCheck());
  }
  // --fix: the-name Fmmn'NN_last of every generic, after the-numbers are final
  let nLastChanged = 0;
  if ((bFix || bFixLast || bFixNum) &&oResult.ooIssue['INH-LAST'].length) {
    nLastChanged = fApplyLast(aoFile, oResult.ooIssue['INH-LAST']);
    if (nLastChanged) ({ aoFileRead: aoFile, oResult } = fReadCheck());
  }
  // --fix-name: the-title of a-numbered attribute as its name
  let { aoPlan: aoTitleName, aoHand: aoTitleHand } = fCheckTitleName(aoFile, fInFile);
  let nTitleName = 0;
  // --fix-stub: ONLY the-names at the-targets of link-stubs (written into the-report below)
  const aStubLine = [];
  if (aArg.includes('--fix-stub')) {
    const aoStub = aoTitleName.filter(oPlan => oPlan.aChange.every(sC => sC.endsWith('(link target)')));
    aStubLine.push(`  link-stub target names changed: ${fApplyTitleName(aoStub)}`);
    for (const oPlan of aoStub) aStubLine.push(`    ${oPlan.oNode.sNameShort}:${oPlan.oNode.nLine}  ${oPlan.aChange.join('; ')}`);
    ({ aoFileRead: aoFile, oResult } = fReadCheck());
    ({ aoPlan: aoTitleName, aoHand: aoTitleHand } = fCheckTitleName(aoFile, fInFile));
  }
  if (bFixName && aoTitleName.length) {
    nTitleName = fApplyTitleName(aoTitleName);
    ({ aoFileRead: aoFile, oResult } = fReadCheck());
  }
  // --fix-lastinh: the-markers (LAST_INHERITED) (LAST_OWN), last: the-numbers and titles are final;
  //   pass after pass: a-marker of a-whole moves the-sections of its parts
  let nLastInh = 0;
  for (let nPass = 0; bFixLastInh && nPass < 4 &&
    (oResult.ooIssue['INH-LASTINH'].length || oResult.ooIssue['INH-LASTOWN'].length); nPass++) {
    const nPassChanged = fApplyLastInh(aoFile, [...oResult.ooIssue['INH-LASTINH'], ...oResult.ooIssue['INH-LASTOWN']]);
    if (!nPassChanged) break;
    nLastInh += nPassChanged;
    ({ aoFileRead: aoFile, oResult } = fReadCheck());
  }
  const { ooIssue, oCountRefine, nSpecific, nAttrSpec, nMatch, nNode } = oResult;
  ooIssue['INH-TITLENAME'] = bFixName ? [] : aoTitleName.map(oPlan => ({ oAttr: oPlan.oNode, oPlan }));
  ooIssue['INH-TITLEHAND'] = aoTitleHand.map(oHand => ({ oAttr: oHand.oNode, sLabel: oHand.sWhy }));

  // ── the-report ────────────────────────────────────────────────────────────
  const aLineOut = [];
  const fOut = sIn => aLineOut.push(sIn);
  // per file, the-biggest line first, files by name
  const fSortIssue = aoIn => aoIn.slice().sort((oA, oB) =>
    oA.oAttr.sNameShort.localeCompare(oB.oAttr.sNameShort) || oB.oAttr.nLine - oA.oAttr.nLine);

  fOut('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  fOut(`  INHERITANCE SYNC${bFix || bDelete || bFixOrder || bFixName || bFixLast || bFixNum || bFixNonum || bFixHyphen || bFixLastInh ? ' — APPLIED' : ' — dry run'}: ${sNameDir}` +
    (sNameFileOnly ? ` (file ${sNameFileOnly})` : '') + (aSub.length ? ` (sub ${aSub.join(',')}: ${oSetSub.size} concepts)` : ''));
  fOut('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  fOut(`  ${aoFile.length} files · ${nNode} sections · ${nSpecific} specifics under a-numbered generic · ` +
    `${nAttrSpec} of their attributes · ${nMatch} match a-numbered generic-attribute`);
  if (bFix || bFixNum || bFixNonum) fOut(`  titles changed: ${nChanged}`);
  if (bFixName) fOut(`  name:: paragraphs changed: ${nTitleName}`);
  if (bFix || bFixLast) fOut(`  NN_last names changed: ${nLastChanged}`);
  if (bFixHyphen) fOut(`  titles with "-" → "_": ${nHyphen}`);
  if (bFixLastInh) fOut(`  (LAST_INHERITED) (LAST_OWN) markers changed: ${nLastInh}`);
  aStubLine.forEach(fOut);
  fOut('  Rule: a-specific-attribute takes the-NN_ of the-generic-attribute it refines;');
  fOut('        a-specific WITHOUT an-attribute inherits it, it is NOT an-issue.');
  fOut('');
  fOut('SUMMARY');
  const ooDesc = {
    'INH-NONUM': 'matches a-numbered generic-attribute, has no NN_ (--fix adds it, if NN free)',
    'INH-WRONGNUM': 'its NN_ differs from the-generic-attribute (own numbering? by hand)',
    'INH-OWNNUM': 'an-own numbered attribute NOT right after the-last number of the-inherited-attr-chain',
    'INH-OWNNONUM': 'an-own attribute without number: it gets the-next NN after the-chain (--fix writes it)',
    'INH-LAST': "a-concept with a-Fmmn and numbers without (or with old) names Fmmn'NN_last_inherited (its chain) and Fmmn'NN_last_own (its own) (--fix-last, --fix)",
    'INH-ORDER': 'the-attributes of a-specific are not in the-NN order of its generic',
    'INH-EMPTY': 'an-inherited attribute that says nothing new (no info, no link): delete?',
    'INH-GENDUP': 'a-numbered generic gives the-same NN_ to two attributes: renumber',
    'INH-REFBROKEN': 'a-text-reference name!@File#id whose file or id does NOT exist',
    'INH-GNTRTEXT': 'a-generic "X:generic" in generic-tree:: that does NOT resolve to one concept',
    'INH-TITLENAME': "a-numbered attribute without its title X'NN_attr as name (--fix-name writes it)",
    'INH-TITLEHAND': 'a-numbered attribute whose title-name needs a-hand',
    'INH-LOCAL': `an-attribute in ${nLocalMin}+ specifics, not in the-generic: lift it up?`,
    'INH-HYPHEN': 'a-numbered attribute with "-" in its title: "_" (26_relation_to_logo) (--fix-hyphen, --fix)',
    'INH-LASTINH': 'a-concept with numbered attributes without the-marker "NN_attr (LAST_INHERITED) of X" (--fix-lastinh, --fix)',
    'INH-LASTOWN': 'a-concept with own numbered attributes without (LAST_OWN) on its last own, or a-join without (OWN) on its own inside the-inherited (--fix-lastinh, --fix)',
    'INH-JOINOWN': 'a-join with own numbers below its last inherited number: both markers, (LAST_OWN) inside the-inherited run; renumber by hand to put the-own after',
    'INH-SUBNUM': 'a-sub-number 09a_x (own, right after 09) whose concept is NOT a-specific of the-concept of 09 (its specific-tree:: or generic-chain), or letters NOT a, b, c ..'
  };
  for (const sCode of Object.keys(ooIssue)) {
    fOut(`  ${sCode.padEnd(13)} ${String(ooIssue[sCode].length).padStart(5)}  ${ooDesc[sCode]}`);
  }
  fOut('');

  if (bFixOrder) {
    fOut(`=== ORDER-FIXED (${aoOrdered.length}) — attribute-sections moved into NN order`);
    for (const oIssue of fSortIssue(aoOrdered)) {
      fOut(`  ${oIssue.oAttr.sNameShort}:${oIssue.oAttr.nLine}  "${oIssue.oAttr.sTitle}"` +
        `  ${oIssue.sLabel} → ${oIssue.sLabelNew}`);
    }
    fOut('');
  }
  if (oDelete) {
    fOut(`=== DELETED (${oDelete.aoDeleted.length}) — empty inherited attribute-sections`);
    for (const oIssue of fSortIssue(oDelete.aoDeleted)) {
      fOut(`  ${oIssue.oAttr.sNameShort}:${oIssue.oAttr.nLine}  #${oIssue.oAttr.sId}  "${oIssue.oAttr.sTitle}"  ← ${oIssue.sLabel}`);
    }
    fOut('');
    fOut(`=== EMPTY-KEPT (${oDelete.aoKept.length}) — empty, but NOT deleted`);
    for (const oIssue of fSortIssue(oDelete.aoKept)) {
      fOut(`  ${oIssue.oAttr.sNameShort}:${oIssue.oAttr.nLine}  "${oIssue.oAttr.sTitle}"  ${oIssue.sKeep}`);
    }
    fOut('');
  }
  if (bFix) {
    // the-titles as they were: the-SUMMARY above is the-state AFTER the-fix
    fOut(`=== APPLIED (${aoApplied.length}) — NN_ written into the-h-title`);
    for (const oIssue of fSortIssue(aoApplied)) {
      fOut(`  ${oIssue.oAttr.sNameShort}:${oIssue.oAttr.nLine}  "${oIssue.oAttr.sTitle}"` +
        `  → ${oIssue.sNumNew}_  ← ${oIssue.sLabel}`);
    }
    fOut('');
  }
  for (const sCode of ['INH-NONUM', 'INH-WRONGNUM', 'INH-EMPTY']) {
    fOut(`=== ${sCode} (${ooIssue[sCode].length}) — ${ooDesc[sCode]}`);
    for (const oIssue of fSortIssue(ooIssue[sCode])) {
      const sNew = sCode === 'INH-EMPTY' ? '' :
        `  → ${oIssue.sNumNew}_` + (oIssue.sTaken ? ` ✗ NN taken by "${oIssue.sTaken}"` :
          oIssue.bOwn ? ' ✗ own numbering of the-specific: by hand' : '');
      fOut(`  ${oIssue.oAttr.sNameShort}:${oIssue.oAttr.nLine}  "${oIssue.oAttr.sTitle}"${sNew}  ← ${oIssue.sLabel}`);
    }
    fOut('');
  }
  fOut(`=== INH-OWNNUM (${ooIssue['INH-OWNNUM'].length}) — ${ooDesc['INH-OWNNUM']}`);
  for (const oIssue of fSortIssue(ooIssue['INH-OWNNUM'])) {
    fOut(`  ${oIssue.oAttr.sNameShort}:${oIssue.oAttr.nLine}  "${oIssue.oAttr.sTitle}"  last ${oIssue.sNumLast}_ ← ${oIssue.sLabel}`);
  }
  fOut('');
  fOut(`=== INH-LAST (${ooIssue['INH-LAST'].length}) — ${ooDesc['INH-LAST']}`);
  for (const oIssue of fSortIssue(ooIssue['INH-LAST'])) {
    fOut(`  ${oIssue.oAttr.sNameShort}:${oIssue.oAttr.nLine}  "${oIssue.oAttr.sTitle}"  ` +
      `${oIssue.aLastNow.join(' ') || '(none)'} → ${oIssue.sLastNew || '(delete)'}`);
  }
  fOut('');
  fOut(`=== INH-OWNNONUM (${ooIssue['INH-OWNNONUM'].length}) — ${ooDesc['INH-OWNNONUM']}`);
  for (const oIssue of fSortIssue(ooIssue['INH-OWNNONUM'])) {
    fOut(`  ${oIssue.oAttr.sNameShort}:${oIssue.oAttr.nLine}  "${oIssue.oAttr.sTitle}"  → ${oIssue.sNumNew}_  (last ${oIssue.sNumLast}_ ← ${oIssue.sLabel})`);
  }
  fOut('');
  fOut(`=== INH-ORDER (${ooIssue['INH-ORDER'].length}) — ${ooDesc['INH-ORDER']}`);
  for (const oIssue of fSortIssue(ooIssue['INH-ORDER'])) {
    fOut(`  ${oIssue.oAttr.sNameShort}:${oIssue.oAttr.nLine}  "${oIssue.oAttr.sTitle}"  order: ${oIssue.sLabel}`);
  }
  fOut('');
  for (const sCode of ['INH-HYPHEN', 'INH-LASTINH', 'INH-LASTOWN', 'INH-JOINOWN', 'INH-SUBNUM']) {
    fOut(`=== ${sCode} (${ooIssue[sCode].length}) — ${ooDesc[sCode]}`);
    for (const oIssue of fSortIssue(ooIssue[sCode])) {
      fOut(`  ${oIssue.oAttr.sNameShort}:${oIssue.oAttr.nLine}  "${oIssue.oAttr.sTitle}"  ${oIssue.sLabel}`);
    }
    fOut('');
  }
  fOut(`=== INH-GNTRTEXT (${ooIssue['INH-GNTRTEXT'].length}) — ${ooDesc['INH-GNTRTEXT']}`);
  for (const oIssue of fSortIssue(ooIssue['INH-GNTRTEXT'])) {
    fOut(`  ${oIssue.oAttr.sNameShort}:${oIssue.oAttr.nLine}  #${oIssue.oAttr.sId}  ${oIssue.sLabel}`);
  }
  fOut('');
  // --fix-name: the-changes written; else the-changes it would write
  const aoTitleShow = bFixName ? aoTitleName.map(oPlan => ({ oAttr: oPlan.oNode, oPlan })) : ooIssue['INH-TITLENAME'];
  fOut(`=== ${bFixName ? 'TITLENAME-APPLIED' : 'INH-TITLENAME'} (${aoTitleShow.length}) — ${ooDesc['INH-TITLENAME']}`);
  for (const oIssue of fSortIssue(aoTitleShow)) {
    fOut(`  ${oIssue.oAttr.sNameShort}:${oIssue.oAttr.nLine}  "${oIssue.oAttr.sTitle}"  ${oIssue.oPlan.aChange.join('; ')}`);
  }
  fOut('');
  fOut(`=== INH-TITLEHAND (${ooIssue['INH-TITLEHAND'].length}) — ${ooDesc['INH-TITLEHAND']}`);
  for (const oIssue of fSortIssue(ooIssue['INH-TITLEHAND'])) {
    fOut(`  ${oIssue.oAttr.sNameShort}:${oIssue.oAttr.nLine}  "${oIssue.oAttr.sTitle}"  ${oIssue.sLabel}`);
  }
  fOut('');
  fOut(`=== INH-REFBROKEN (${ooIssue['INH-REFBROKEN'].length}) — ${ooDesc['INH-REFBROKEN']}`);
  for (const oIssue of fSortIssue(ooIssue['INH-REFBROKEN'])) {
    fOut(`  ${oIssue.oAttr.sNameShort}:${oIssue.oAttr.nLine}  "${oIssue.oAttr.sTitle}"  ${oIssue.sLabel}`);
  }
  fOut('');
  fOut(`=== INH-GENDUP (${ooIssue['INH-GENDUP'].length}) — ${ooDesc['INH-GENDUP']}`);
  for (const oIssue of fSortIssue(ooIssue['INH-GENDUP'])) {
    fOut(`  ${oIssue.oAttr.sNameShort}:${oIssue.oAttr.nLine}  "${oIssue.oAttr.sTitle}"  ${oIssue.sLabel}`);
  }
  fOut('');
  fOut(`=== INH-LOCAL (${ooIssue['INH-LOCAL'].length}) — ${ooDesc['INH-LOCAL']}`);
  for (const oLocal of ooIssue['INH-LOCAL']) {
    const aWhere = oLocal.aoAttr.slice(0, 8).map(oA => `${oA.sNameShort}:${oA.nLine}`);
    fOut(`  ${oLocal.sAttr} of ${oLocal.oGen.sFmmn || oLocal.oGen.sTitle}@${oLocal.oGen.sNameShort}` +
      `  ×${oLocal.aoAttr.length}  ${aWhere.join(' ')}${oLocal.aoAttr.length > 8 ? ' …' : ''}`);
  }
  fOut('');
  const aoRefine = Object.values(oCountRefine).sort((oA, oB) => oB.nCount - oA.nCount);
  fOut(`=== INFO (${aoRefine.length}) — how many specifics refine each numbered generic-attribute`);
  for (const oRefine of aoRefine) fOut(`  ${String(oRefine.nCount).padStart(5)}  ${oRefine.sLabel}`);

  const sPathOut = moPath.join(sDirScript, 'inheritMcsh.txt');
  moFs.writeFileSync(sPathOut, aLineOut.join('\n') + '\n');
  for (const sLine of aLineOut.slice(0, 22)) console.log(sLine);
  console.log(`📄 report written: ${sPathOut} (${aLineOut.length} lines)`);
}

/**
 * DOING: MvrwGstr03_inherited_attr inherited_attr of structuralMcsh.js: the-issues of the-inheritance-rules
 *   (INH-NONUM, INH-WRONGNUM, INH-OWNNUM, INH-TITLENAME, INH-TITLEHAND) of a-worldview.
 * OUTPUT: [{ sNameShort, nLine, sTitle, sMessage }]
 */
// the-last result of fFindInheritAttr: { sKey, aoOut }; createMcsh calls it once per file
let oMemoInherit = null;
function fFindInheritAttr(sNameDirIn) {
  // the-WHOLE worldview, also when the-validator is given a-sub-dir (validate-file gives dirLag):
  //   a-generic may be in another dir (RltnMapping of Ogsmlago is in dirCor). the-root has dirNamidx.
  let sRoot = moPath.resolve(sNameDirIn);
  for (let sDir = sRoot, nI = 0; nI < 6; nI++) {
    if (moFs.existsSync(moPath.join(sDir, 'dirNamidx'))) { sRoot = sDir; break; }
    const sUp = moPath.dirname(sDir);
    if (sUp === sDir) break;
    sDir = sUp;
  }
  // the-key: the-paths, sizes and times of the-files; a-written file makes a-new key
  const aPath = fFindFile_all(sRoot);
  const sKey = aPath.map(sPath => { const oS = moFs.statSync(sPath); return `${sPath}|${oS.size}|${oS.mtimeMs}`; }).join('\n');
  if (oMemoInherit?.sKey === sKey) return oMemoInherit.aoOut;
  const aoOut = fFindInheritAttrRead(aPath);
  oMemoInherit = { sKey, aoOut };
  return aoOut;
}
function fFindInheritAttrRead(aPathIn) {
  const aoFile = aPathIn.map(fReadFile);
  const { ooIssue } = fCheck(aoFile, 3);
  const { aoPlan, aoHand } = fCheckTitleName(aoFile, () => true);
  const aoOut = [];
  // the-command that renumbers it, and its specifics with the-old number
  const fFixNum = oI => ` (inheritMcsh --concept ${oI.oAttr.oWholeNode?.sFmmn || '?'} --fix-num --fix-name)`;
  const fPush = (oAttr, sMessage) => aoOut.push({ sNameShort: oAttr.sNameShort, nLine: oAttr.nLine, sTitle: oAttr.sTitle, sMessage });
  for (const oI of ooIssue['INH-NONUM']) fPush(oI.oAttr,
    `inherited_attr: "${oI.oAttr.sTitle}" is an-inherited attribute of ${oI.sLabel}: number it ${oI.sNumNew}_`);
  for (const oI of ooIssue['INH-WRONGNUM']) fPush(oI.oAttr,
    `inherited_attr: "${oI.oAttr.sTitle}" inherits ${oI.sLabel}: its name can change, NOT its number ${oI.sNumNew}_` + fFixNum(oI));
  for (const oI of ooIssue['INH-OWNNUM']) fPush(oI.oAttr,
    `inherited_attr: own attribute "${oI.oAttr.sTitle}" must be numbered RIGHT AFTER (no gaps) the-last number ${oI.sNumLast}_ of its inherited-attr-chain (${oI.sLabel}): it gets ${oI.sNumNew}_, the-own numbers become ${oI.sRange}` + fFixNum(oI));
  // two attributes with the-same NN_ in one concept: by hand (the-fix waits)
  for (const oI of ooIssue['INH-GENDUP']) fPush(oI.oAttr,
    `inherited_attr: "${oI.oAttr.sTitle}" has the-same number as another attribute: ${oI.sLabel}; renumber by hand`);
  for (const oI of ooIssue['INH-LAST']) fPush(oI.oAttr,
    `inherited_attr: concept "${oI.oAttr.sTitle}" ` + (oI.sLastNew
      ? `has NOT the-name "${oI.sLastNew}" (its specifics number their own attributes after it)`
      : `has an-old name "${oI.aLastNow.join(', ')}": no numbers`) + ' (inheritMcsh --fix)');
  for (const oI of ooIssue['INH-OWNNONUM']) fPush(oI.oAttr,
    `inherited_attr: own attribute "${oI.oAttr.sTitle}" has no number: it gets ${oI.sNumNew}_, AFTER the-last number ${oI.sNumLast}_ of its inherited-attr-chain` +
    (oI.sLabel ? ` (${oI.sLabel})` : '') + ' (inheritMcsh --fix)');
  for (const oI of ooIssue['INH-HYPHEN']) fPush(oI.oAttr,
    `inherited_attr: the-numbered title "${oI.oAttr.sTitle}" has "-": write "_" (${oI.sLabel}) (inheritMcsh --fix-hyphen)`);
  for (const oI of ooIssue['INH-LASTOWN']) fPush(oI.oAttr,
    `inherited_attr: concept "${oI.oAttr.sTitle}": ${oI.sLabel} (inheritMcsh --fix-lastinh)`);
  for (const oI of ooIssue['INH-LASTINH']) fPush(oI.oAttr,
    `inherited_attr: concept "${oI.oAttr.sTitle}": ${oI.sLabel} (inheritMcsh --fix-lastinh)`);
  for (const oP of aoPlan) fPush(oP.oNode,
    `inherited_attr: the-title of "${oP.oNode.sTitle}" is NOT its descriptive-name (inheritMcsh --fix-name: ${oP.aChange.join('; ')})`);
  for (const oH of aoHand) fPush(oH.oNode,
    `inherited_attr: the-title of "${oH.oNode.sTitle}" is NOT its descriptive-name: ${oH.sWhy}`);
  return aoOut;
}

// fFindInheritAttr for structuralMcsh.js; the-rest for inheritEdit.mjs (edit/inheritance of mcsh-visual)
export { fFindInheritAttr, fFindFile_all, fReadFile, fCheck, fFixableNum, fApplyFix, fApplyOrder, fApplyLast, fDeleteEmpty, fApplyHyphen, fApplyLastInh,
  fCheckTitleName, fApplyTitleName, fFindBlock, fNormAttr, fNumKey, fIsSub };

// run as a-program only, NOT when imported by structuralMcsh.js
if (process.argv[1] && moPath.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    fMain();
  } catch (oErr) {
    console.error('\n❌ Fatal error:', oErr.stack);
    process.exit(1);
  }
}
