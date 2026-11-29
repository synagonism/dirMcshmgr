/*
 * parserMcsh.js - module functions on concepts-of-Mcsh_lago (Mcsh), for Nodejs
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
 * DOING: it is the-Nodejs-version of mConcept.js (the-browser-version).
 *   The-parsing-functions are the-same; only the-three browser-couplings differ:
 *   - no import of mMcsh2.js (it needs a-DOM),
 *   - the-relative-name-id is an-argument, NOT window.location.pathname,
 *   - the-file is read with moFs, NOT with fetch.
 * RUN alone:
 *   node parserMcsh.js <sNameDir> <sNameIdRela> [--verbose]
 */

import moFs from 'fs'
import moPath from 'path'
import { pathToFileURL } from 'url'

const
  // contains the-versions of parserMcsh.js
  aVersion = [
    'parserMcsh.js.0-9-0.2026-11-29: Mmn → Fmmn (formal main-mind-name): names, comments, messages (fFindFmmn, sFmmn, Fmmn_char, fmmn_attr)',
    'parserMcsh.js.0-8-0.2026-11-29: sNameMainFrml → sNameMainMindFrml',
    'parserMcsh.js.0-7-1.2026-11-16: oMapLinkLine only links to Mcsh-pages (for MvrwId01)',
    'parserMcsh.js.0-7-0.2026-11-07: sNameMainFrml sNameMainDrtv',
    'parserMcsh.js.0-6-1.2026-11-07: sNameMainFrml sNameMainIfml',
    'parserMcsh.js.0-6-0.2026-11-07: sNameMainFrml is the-Mmn (main-mind-name): the-first name with its own line that a-"!⇒" points to, ONE per concept, any McsLago, empty when none (fFindMmn)',
    'parserMcsh.js.0-5-0.2026-11-04: fReadFileMcsh sRawIn, the-text already read',
    'parserMcsh.js.0-4-0.2026-11-04: faster: fCountNl; fReadMcsLago_names skips a-para without <br>*, ONE scan (rNameLineAll), a-Set per PoS',
    'parserMcsh.js.0-3-0.2026-11-04: aoSectNoName, the-sections without valid names, with title and paras',
    'parserMcsh.js.0-2-0.2026-10-01: sNameMainFrml on cnpt, div-para indentation',
    'parserMcsh.js.0-1-0.2026-10-01: Nodejs-version of mConcept.js',
    'mConcept.js.0-3-0.2026-08-23: Claude review',
    'mConcept.js.0-3-0.2026-08-14: fReadMcsLago_names',
    'mConcept.js.0-2-0.2026-06-25: fReadFileCnpt',
    'mConcept.js.0-1-0.2026-06-22: creation'
  ],
  // a-name-line: " <br>* McshEngl.name!-inflection!~PoS!=translation, {2026-04-23}"
  //   group1: the-McsLago (Engl, Elln, ...), group2: the-whole-name to the-comma.
  //   dupMcsh.mjs imports IT, so the-report reads the-name-lines as the-parser does.
  rNameLine = /^\s*<br>\*\s*Mcsh([A-Z][a-z]{3})\.([^\n,]+),/,
  // rNameLine on EVERY line of a-text: [^\S\n] is \s without the-newline, so a-match
  //   stays in its line, as when each line is matched alone; a-line starts after "\n" only
  //   (NOT the-m flag: IT starts a-line after the-CR and the-LINE-SEPARATOR too, split('\n') does not)
  rNameLineAll = /(?<=^|\n)[^\S\n]*<br>\*[^\S\n]*Mcsh([A-Z][a-z]{3})\.([^\n,]+),/g,
  // the-PoS-keys of a-lagoName-object,
  aPosKey = ['aNoun', 'aCase', 'aAdje', 'aAdve', 'aVerb', 'aConj'],
  ooFile_cnpt = {}; // {sNameIdRela: oFile_cnpt}

// the-diagnostics are off by default: on a-whole-worldview they are noise.
let bVerbose = false;

/**
 * DOING: prints a-diagnostic ONLY when bVerbose.
 */
function fWarn(sMsgIn) {
  if (bVerbose) console.log(sMsgIn);
}

/**
 * DOING: a-relative-name-id uses '/' on every OS, also on Windows.
 */
function fToPosix(sPathIn) {
  return String(sPathIn ?? '').replace(/\\/g, '/');
}


/**
 * DOING: parses a-file-concept and returns a-JS-object of it.
 * INPUT: one file-concept given its relative-path (dirCor/McshCor000015.last.html)
 *   and the-path of dirMcsh (default: the-current-dir, we run from dirMcsh).
 * OUTPUT: one file-concept-object:
 * {
 *   sType,          // 'CnptFile',
 *   sNameFile,      // McshCor000015.last.html
 *   sNameDir,       // dirCor
 *   sNameIdAbso,    // C:\xampp\htdocs\dirMcsh\dirCor\McshCor000015.last.html
 *   sNameIdRela,    // dirCor/McshCor000015.last.html
 *   sNameTitle,     // text from <title> (name part only)
 *   sNameMainMindFrml,    // the-Fmmn (main-mind-name), any McsLago, '' when none
 *   sVersion,       // e.g. "McsCor000015.1-4-0.2026-03-30"
 *   sCreation,      // {2026-08-17}
 *   aoRaw_sect,     // raw-section objects.
 *   aoTitlePara,    // [{sNameTitle, sPara}]
 *   ooNameLago,     // {oNameEngl:{sNameMainMindFrml,sNameMainDrtv,aNoun,aVerb,...}, oNameZhon:{}}
 *   sAttrGeneric,   // generic-concept of concept
 *   sAttrWhole,     // whole-concept of concept
 *   sAttrParent,    // parent-concept of concept
 *   aAttr,          // attributes of concept
 *   ooIdRelaCnpt,   // {'sNameIdRela': oCnpt} the-part concepts
 * }
 */
// sRawIn: the-text when the-caller has read it already (createMcsh), else it is read here
async function fReadFileMcsh(sNameDirIn, sNameIdRelaIn, sRawIn = null) {
  // FIRST: check if this file-cnpt is known
  // LAST: add this file-cnpt on ooFile_cnpt
  // the-relative-id uses '/' on every OS, so moPath.posix reads it right on Windows.
  const sNameIdRela = fToPosix(sNameIdRelaIn);
  const sNameIdAbso = moPath.join(sNameDirIn, sNameIdRela);
  let aoTitlePara = [];
  let sOverview = '';
  let sFileRaw = '';
  let ooNameLago = {};
  let sNameMainMindFrml = '';
  // the-part-concepts of THIS file only: one object per call, no module-state.
  const ooIdRelaCnpt = {}; //{'dirTchInf/McshTchInf000010.last.html#idLjstol': {}}

  try {
    sFileRaw = sRawIn ?? await moFs.promises.readFile(sNameIdAbso, 'utf8');
  } catch (e) {
    return {
      sType: 'CnptFile',
      sNameIdAbso, // C:\xampp\htdocs\dirMcsh\dirCor\McshCor000015.last.html
      sNameIdRela, // dirCor/McshCor000015.last.html
      sError: e.message,
    };
  }

  // the-file-context, it replaces the-module-globals of the-browser-version.
  const oCtxFile = { sNameIdAbso, sNameIdRela };

  const oMapIdLine   = fBuildMapLine(sFileRaw, /\bid="([^"]+)"/g);
  // the-#id of every link to a-Mcsh-page, "#idX" or "../dirLag/McshLag000002.last.html#idX";
  // links to other documents (Hitp, FolioViews, standards, http) are NOT Mcsh ids
  const oMapLinkLine = fBuildMapLine(sFileRaw, /href="(?:(?:[^"#:]*\/)?Mcsh[^"#\/:]*)?#([^"]*)"/g);
  
  // ── <title> ──────────────────────────────────────────────────────────────
  const aTitleMatch = sFileRaw.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const sTitleRaw = aTitleMatch ? fStripTags(aTitleMatch[1]) : '';
  const aVersionMatch = sTitleRaw.match(/\(([^)]+)\)/);
  const sVersion  = aVersionMatch ? aVersionMatch[1].trim() : null; //McsCor000015.1-7-0.2026-06-22
  const sNameTitle = sTitleRaw.replace(/\s*\([^)]*\)\s*/g, '').trim(); //Mcs.McshExml!=example-McsHitp

  // ── split into sections ───────────────────────────────────────────────────
  const aoRaw_sect = fSplit_sections(sFileRaw);
  /*
  idOverview: null: 0
  idMcshExmlatt001: null: 0
  idMcshExmlatt002: idMcshExmlatt001: 1
  ...
  idMeta: null: 0
  idSupport: null: 0
  for (let i = 0; i < aoRaw_sect.length; i++) {
    console.log(aoRaw_sect[i].sNameId+": "+aoRaw_sect[i].sIdWhole_elmt+": "+aoRaw_sect[i].nDepth);
  }
  // raw-section in all its text
  console.log(aoRaw_sect.find(oObj => oObj.sNameId === "idMcshExmlatt005").sRawHtml);
  */
  // overview-section is the-text of heading and Mcsh-paragraphs only.
  // console.log( fFindSect_overview(aoRaw_sect.find(oObj => oObj.sNameId === "idOverview").sRawHtml));

  // the-sections WITHOUT valid names: no CnptSect, but the-validator reports them
  // (MvrwSect01..04), else a-section without name:: is never seen
  const aoSectNoName = [];

  // iterate over raw-section-objects
  for (const oRaw_sect of aoRaw_sect) {
    // Skip infrastructure sections
    if (oRaw_sect.sNameId === 'idMeta' || oRaw_sect.sNameId === 'idHeader'
       || oRaw_sect.sNameId === 'idSupport' || oRaw_sect.sNameId === 'idComment') continue;

    if (oRaw_sect.sNameId === 'idOverview') {
      // find its names, para-data, para-cnpt

      // Collect para-cnpt from this section's overview
      sOverview = fFindSect_overview(oRaw_sect.sRawHtml);
      aoTitlePara = fParseOverview(sOverview, 'idOverview', oCtxFile, ooIdRelaCnpt);

      // find name-para
      const sParaName = fFindPara_from_title(aoTitlePara, 'name');
      if (sParaName !== null) {
        // Name entries — from the name:: para only
        ooNameLago = fReadMcsLago_names(sParaName);
        sNameMainMindFrml = fFindFmmn(ooNameLago);
      } else fWarn("error: no name-para: " + sNameIdRela + "#idOverview");

      continue;
    }

    // Parse sect-cnpt candidate
    const oSect = fReadMcshRaw_sect(oRaw_sect, oCtxFile, ooIdRelaCnpt)
    if ( oSect.sType === 'CnptSect') {
      ooIdRelaCnpt[oSect.sNameIdRela] = oSect;
    } else {
      aoSectNoName.push(oSect);
    }
  }

  return {
    sType: 'CnptFile',
    sNameIdAbso,
    sNameIdRela,
    sNameFile: moPath.posix.basename(sNameIdRela),
    sNameDir: moPath.posix.basename(moPath.posix.dirname(sNameIdRela)),
    sNameTitle,
    sNameMainMindFrml,
    sVersion,
    sError: null,
    ooNameLago,
    sOverview,
    aoTitlePara,   // the-title-para of idOverview, they belong to the-CnptFile
    aoRaw_sect,
    oMapIdLine,
    oMapLinkLine,
    ooIdRelaCnpt,
    aoSectNoName
  };
}

/**
 * DOING:
 * INPUT:
 * OUTPUT:
 */
function fIsDoing(sLinkIn) {
}

/**
 * DOING:
 * INPUT:
 * OUTPUT:
 */
function fIsRelation(sLinkIn) {
}


// ============================================================
/**
 * DOING: strip all HTML-tags, decode basic entities, collapse whitespace.
 *   <br>-tags are converted to \n FIRST so that name-entry lines stay separate.
 */
function fStripTags(sHtmlIn) {
  return sHtmlIn
    .replace(/<br\s*\/?>/gi, '\n')   // <br> → newline BEFORE stripping other tags
    .replace(/<[^>]+>/g, ' ')        // remove all other tags, replace with space to avoid word-joining
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')      // collapse only horizontal whitespace, keep \n
    .replace(/\n[ \t]+/g, '\n')      // trim leading spaces on each line
    .trim();
}

/**
 * DOING: Extract all id= values from a block of HTML
 * OUTPUT: Set<string> of all id= values found, for link-checking against hrefs later.
*/
function fExtractId(sHtmlIn) {
  const rId = /\bid="([^"]+)"/g;
  const oSetIds = new Set();
  let aIdMatch;
  while ((aIdMatch = rId.exec(sHtmlIn)) !== null) oSetIds.add(aIdMatch[1]);
  return oSetIds;
}

/**
 * INPUT: a block of HTML content.
 * OUTPUT: array of all unique href=values, no clsHide links.
 */
function fExtractContentHrefs(sHtmlIn) {
  // Remove clsHide anchors entirely first
  const sCleaned = sHtmlIn.replace(/<a\s+class="clsHide"[^>]*>[\s\S]*?<\/a>/g, '');
  const rHref = /href="([^"]+)"/g;
  const aLinks = [];
  let aHrefMatch;
  while ((aHrefMatch = rHref.exec(sCleaned)) !== null) aLinks.push(aHrefMatch[1]);
  return [...new Set(aLinks)]; // array unique hrefs only
}

/**
 * INPUT: raw HTML and extract every <section> block with its nesting info.
 * OUTPUT: array of raw-sect { sNameId, sRawHtml, nDepth, sIdWhole_elmt } in document order,
 * ordered from outermost to innermost (i.e. whole appears before its parts).
 */
function fSplit_sections(sHtmlIn) {
  const aoRaw_sect = [];
  const aoStart_sect = []; // { sNameId, start, nDepth }
  const rTagSect = /<\/?section\b([^>]*)>/gi;
  let aTagSectMatch;

  while ((aTagSectMatch = rTagSect.exec(sHtmlIn)) !== null) {
    const sTagSect = aTagSectMatch[0];
    const sTagSectAtts = aTagSectMatch[1] ?? '';
    const bTagSecClose = sTagSect.startsWith('</');

    if (!bTagSecClose) {
      const aIdMatch = sTagSectAtts.match(/\bid="([^"]+)"/);

      aoStart_sect.push({
        sNameId: aIdMatch ? aIdMatch[1] : null,
        nStart: aTagSectMatch.index,
        nDepth: aoStart_sect.length
      });
    } else {
      const oSectStartLast = aoStart_sect.pop();
      if (!oSectStartLast) continue;

      const sIdWhole_elmt =
        aoStart_sect.length > 0
          ? aoStart_sect[aoStart_sect.length - 1].sNameId
          : null;

      aoRaw_sect.push({
        sNameId: oSectStartLast.sNameId,
        sRawHtml: sHtmlIn.slice(oSectStartLast.nStart, aTagSectMatch.index + sTagSect.length),
        nDepth: oSectStartLast.nDepth,
        sIdWhole_elmt,
        nStart: oSectStartLast.nStart
      });
    }
  }

  return fReverseOnlyNestedSections(aoRaw_sect);
}

function fReverseOnlyNestedSections(aoRaw_sect) {
  const aOut = [];
  let aGroup = [];

  function fFlushGroup() {
    if (aGroup.length === 0) return;

    const bHasNested = aGroup.some(o => o.nDepth > 0);

    if (bHasNested) {
      aGroup.sort((a, b) => {
        return a.nDepth - b.nDepth || a.nStart - b.nStart;
      });
    }

    aOut.push(...aGroup);
    aGroup = [];
  }

  for (const oSection of aoRaw_sect) {
    aGroup.push(oSection);

    // In your current closing-order output, a top-level section closes last.
    // So nDepth 0 means the current nested group is complete.
    if (oSection.nDepth === 0) {
      fFlushGroup();
    }
  }

  fFlushGroup();

  return aOut;
}


/**
 * DOING: finds only the-overview-HTML of a-section — i.e. with all DIRECT part <section>...</section> blocks
 *   replaced by empty strings.
 *   This is done iteratively (not with a greedy regex) to handle nesting correctly.
 * INPUT: the-sRawHtml of a-section.
 * OUTPUT: a-string of overview heading and para-data only.
 */
function fFindSect_overview(sRawSect) {
  // We strip sections that are direct parts only.
  // Strategy: track nDepth manually and blank out nested sections.
  const aResult = [];
  let nDepth = 0;
  let bIn_own_sect = false; // have we passed the opening tag of rawHtml itself?
  const sTagSect = /<\/?section\b[^>]*>/gi;
  let nLast = 0;
  let aSectTagMatch;

  // The rawHtml starts with the opening <section> of the section itself.
  // nDepth 0 = inside this section's own content
  // nDepth 1 = inside a direct child <section>
  // We want to include text at nDepth 0, exclude nDepth >= 1.

  sTagSect.lastIndex = 0;
  while ((aSectTagMatch = sTagSect.exec(sRawSect)) !== null) {
    const sSectTag = aSectTagMatch[0];
    const bIs_close = sSectTag.startsWith('</');

    if (!bIn_own_sect) {
      // First tag is the opening of the section itself — skip it
      bIn_own_sect = true;
      nLast = aSectTagMatch.index + sSectTag.length;
      continue;
    }

    if (!bIs_close) {
      if (nDepth === 0) {
        // About to enter a child section: include text before it
        aResult.push(sRawSect.slice(nLast, aSectTagMatch.index));
        nLast = aSectTagMatch.index;
      }
      nDepth++;
    } else {
      nDepth--;
      if (nDepth === 0) {
        // Just closed a child section: skip its content
        nLast = aSectTagMatch.index + sSectTag.length;
      } else if (nDepth < 0) {
        // Closing our own section
        aResult.push(sRawSect.slice(nLast, aSectTagMatch.index));
        nLast = aSectTagMatch.index + sSectTag.length;
        break;
      }
    }
  }

  // Anything remaining at nDepth 0
  if (nLast < sRawSect.length && nDepth === 0) {
    aResult.push(sRawSect.slice(nLast));
  }

  // returns a-string of overview heading and paragraphs only, with all nested sections removed
  return aResult.join('');
}


/**
 * DOING: find the-McsLago-names: " <br>* McshEngl.McshExml'att001-attribute, {2026-04-23}"
 * INPUT: the-text of a-Mcsh_para, one name per line.
 * OUTPUT: an object of lagoName-objects
 *   { oLagoEngl: {sNameMainMindFrml, sNameMainDrtv, aoName, aNoun, aCase, aAdje, aAdve, aVerb, aConj} }
 *   aoName holds every name-line, duplicates kept, each one with its
 *   sNameFull: the-whole-line to the-comma, "young!~adjeEngl:animal".
 */
function fReadMcsLago_names(sTextIn) {
  // a-name-line needs "<br>*" (rNameLine): a-para without IT has no names, the-common case
  const sText = String(sTextIn ?? '');
  if (sText.indexOf('<br>*') === -1) return {};
  // ── 1. read the-name-lines ────────────────────────────────────────────────
  const aoName = []; // { sLago, sName, sNameMainMindFrml, sNameTransl, sPos } in document order
  // ONE scan of the-text with rNameLineAll (rNameLine per line), not a-split and a-regex per line:
  // a-specific-tree para can be 400 KB
  rNameLineAll.lastIndex = 0;
  let aNameMatch;
  while ((aNameMatch = rNameLineAll.exec(sText)) !== null) {
    // a-name-line: " <br>* McshEngl.name!-inflection!~PoS!=translation, {2026-04-23}"

    const sLago = aNameMatch[1];                      // Engl, Elln, Zhon, ...
    const sRest = aNameMatch[2].trim();               // name + its !-notations
    const sName = sRest.split('!')[0].trim();         // the-name itself
    if (sName === '' || fIsName_id(sName)) continue;

    // !-notations: "!⇒main-name", "!=translation", "!~PoS", "!-inflection|!extra-info"
    let sNameMainMindFrml = '', sNameTransl = '', sPos = '';
    const rNotation = /!(⇒|=|~)?([^!]*)/g;
    let aNotationMatch;
    while ((aNotationMatch = rNotation.exec(sRest)) !== null) {
      const sMark  = aNotationMatch[1] ?? '';
      const sValue = aNotationMatch[2].trim();
      if      (sMark === '⇒' && !sNameMainMindFrml) sNameMainMindFrml   = sValue;
      else if (sMark === '=' && !sNameTransl)  sNameTransl  = sValue;
      else if (sMark === '~' && !sPos)         sPos         = sValue;
    }
    // sNameFull is the-whole-line to the-comma: "young!~adjeEngl:animal".
    // Mcsh07 keys the-duplicates on IT, so name-notations do-not collide.
    aoName.push({ sLago, sName, sNameFull: sRest, sNameMainMindFrml, sNameTransl, sPos });
  }

  // ── 2. group the-names per McsLago and per PoS ────────────────────────────
  const oLagoname = {};
  // the-names already in each PoS-array: a-Set, NOT aPos.includes, which is slow on
  // a-specific-tree para with thousands of names
  const oMapSetPos = new Map();   // aPos → Set of its names
  for (const oName of aoName) {
    const sLagokey = 'oLago' + oName.sLago;
    if (!oLagoname[sLagokey]) oLagoname[sLagokey] = fNewLago_name();
    // the-raw-name-lines, duplicates KEPT: a-name written twice is an-error to find.
    oLagoname[sLagokey].aoName.push(oName);
    const aPos = oLagoname[sLagokey][fFindPos_key(oName.sPos)];
    if (!oMapSetPos.has(aPos)) oMapSetPos.set(aPos, new Set());
    const oSetPos = oMapSetPos.get(aPos);
    if (!oSetPos.has(oName.sName)) { oSetPos.add(oName.sName); aPos.push(oName.sName); }
  }

  // ── 3. find the-Fmmn (main-mind-name), ONE per concept ─────────────────────
  // a-concept can-have many main-names (the-"!⇒" targets); its Fmmn is the-first of them,
  // written on its own line, in any McsLago:
  //   1) "informal-Fmmn!⇒Fmmn" and "Fmmn!=informal-Fmmn"
  //   2) "Fmmn,"               and "name!⇒Fmmn"
  // many concepts have no Fmmn: no line points to a-name with its own line.
  // The-Fmmn goes to the-McsLago of its line; the-other McsLago have sNameMainMindFrml ''.
  const oSetTarget = new Set(aoName.map(o => o.sNameMainMindFrml).filter(Boolean));
  const oFmmn = aoName.find(o => !o.sNameMainMindFrml && oSetTarget.has(o.sName));
  if (oFmmn) {
    const oLago = oLagoname['oLago' + oFmmn.sLago];
    oLago.sNameMainMindFrml = oFmmn.sName;
    // informal-Fmmn: the-text after '!=' of the-Fmmn line (pattern 1)
    oLago.sNameMainDrtv = oFmmn.sNameTransl && !oFmmn.sPos && !fIsName_id(oFmmn.sNameTransl) ? oFmmn.sNameTransl : '';
  }

  return oLagoname;
}

/**
 * OUTPUT: an-empty lagoName-object.
 */
function fNewLago_name() {
  return {
    sNameMainMindFrml: '',
    sNameMainDrtv: '',
    // every name-line of this McsLago in document-order, duplicates kept:
    // [{sLago, sName, sNameFull, sNameMainMindFrml, sNameTransl, sPos}]
    aoName: [],
    aNoun: [], aCase: [], aAdje: [], aAdve: [], aVerb: [], aConj: []
  };
}

/**
 * DOING: maps the-text after '!~' (adjeElln, verbEnglC, conjZhon, ...) to a-lagoName-key.
 * OUTPUT: 'aNoun' | 'aCase' | 'aAdje' | 'aAdve' | 'aVerb' | 'aConj'.
 *   names WITHOUT '!~case|adje|adve|verb|conj' are nouns.
 */
function fFindPos_key(sPosIn) {
  switch (sPosIn.slice(0, 4).toLowerCase()) {
    case 'case': return 'aCase';
    case 'adje': return 'aAdje';
    case 'adve': return 'aAdve';
    case 'verb': return 'aVerb';
    case 'conj': return 'aConj';
    default:     return 'aNoun';
  }
}

/**
 * DOING: an-id-name (dirCor/McshCor000015.last.html, McsCor000015) is-NOT a-McsLago-name.
 */
function fIsName_id(sNameIn) {
  return /\.last\.html/.test(sNameIn) || /^Mcsh[A-Z][A-Za-z]*\d{6}$/.test(sNameIn);
}

/**
 * INPUT: the-ooNameLago of a-concept (fReadMcsLago_names).
 * OUTPUT: the-Fmmn (main-mind-name) of the-concept, in whatever McsLago it is, '' when none.
 */
function fFindFmmn(ooNameLagoIn) {
  return Object.values(ooNameLagoIn ?? {}).find(oLago => oLago.sNameMainMindFrml)?.sNameMainMindFrml ?? '';
}

/**
 * INPUT: one Raw-sect-object, the-file-context {sNameIdAbso, sNameIdRela},
 *   and the-ooIdRelaCnpt of the-file, where the-para-concepts are added.
 * OUTPUT: one sect-cnpt or 'sect'-object.
 * We only parse Mcsh-para that are DIRECTLY part in this section, not inside
 * nested part <section> elements, to avoid double-counting.
 * {
 *   sType,          // 'CnptSect',
 *   sNameIdAbso,    // C:\xampp\htdocs\dirMcsh\dirCor\McshCor000015.last.html#idSection
 *   sNameIdRela,    // dirCor/McshCor000015.last.html#idSection
 *   sNameTitle,     // text from <h?>title::
 *   sNameMainMindFrml,    // the-Fmmn (main-mind-name), any McsLago, '' when none
 *   ooNameLago,      // {oNameEngl, oNameZhon, ...}
 *   sCreation,      // from × Mcsh-creation:
 *   sOverview,      // h, p, div direct children
 *   aoTitlePara,    // [{sNameTitle, sPara}]
 *   sIdWhole_elmt,  // the id of whole_element
 *   sAttrGeneric,   // generic-concept of concept
 *   sAttrWhole,     // whole-concept of concept
 *   sAttrParent,    // whole-concept of concept
 *   aAttr,          // attributes of concept
 * }
 */
function fReadMcshRaw_sect({ sNameId, sRawHtml, nDepth, sIdWhole_elmt }, oCtxFileIn, oFileIdRelaCnptIn) {
  //console.log(`   Parsing section: id=${sNameId} nDepth=${nDepth} sIdWhole_elmt=${sIdWhole_elmt}`);
  const sOverview = fFindSect_overview(sRawHtml);  // "<h? id=... <p ...</a></p>"

  // Heading: first <h1|h2|h3|..|h9> in overview
  const aHeadMatch = sOverview.match(/<h([1-9])\b[^>]*>([\s\S]*?)<\/h\1>/i);
  const sNameTitle  = aHeadMatch ? fStripTags(aHeadMatch[2]) : '';
  const nHeadingLevel = aHeadMatch ? parseInt(aHeadMatch[1]) : 1;
  const sNameIdAbso = oCtxFileIn.sNameIdAbso + '#' + sNameId;
  const sNameIdRela = oCtxFileIn.sNameIdRela + '#' + sNameId;
  let ooNameLago = {};
  let sNameMainMindFrml = '';

  // All direct-child Mcsh-para
  const aoTitlePara = fParseOverview(sOverview, sNameId, oCtxFileIn, oFileIdRelaCnptIn);

  // find name-para
  const sParaName = fFindPara_from_title(aoTitlePara, 'name');
  if (sParaName !== null) {
    // Name entries — from the name:: para only
    ooNameLago = fReadMcsLago_names(sParaName);
    sNameMainMindFrml = fFindFmmn(ooNameLago);
  } else fWarn("error: no name-para: " + sNameIdRela);

  // if aNames.length > 0, this is a sect-cnpt
  if ((ooNameLago != null && Object.keys(ooNameLago).length > 0) &&
      sNameId !== 'idOverview') {
    return {
      sType: 'CnptSect',
      sNameIdAbso,
      sNameIdRela,
      sNameId,
      sNameTitle,
      sNameMainMindFrml,
      ooNameLago,
      nHeadingLevel,
      nDepth,
      sIdWhole_elmt,
      aoTitlePara,
    }
  } else {
    return {
      sType: 'sect',
      sNameId,
      sNameTitle,
      nHeadingLevel,
      aoTitlePara,
      sRawHtml,
      nDepth,
      sIdWhole_elmt
    }
  }
}

/**
 * DOING: finds from an-array of objects [{sNameTitle, sPara}], the-para with given title.
 * OUTPUT: the-para-string.
 */
function fFindPara_from_title(aoTitleParaIn, sNameIn) {
  let sPara = null;
  for (const oP of aoTitleParaIn) {
    if (oP.sNameTitle === sNameIn) {
      if (sPara !== null) fWarn("error: more than one para with title: " + oP.sNameTitle);
      sPara = oP.sPara;
    }
  }
  return sPara;
}

/**
 * DOING: parse overview of section.
 * OUTPUT: returns array of objects title-para [{sNameTitle, sPara}]
 *    also if para is concept, add it to oFileIdRelaCnptIn.
 */
function fParseOverview(sOverviewIn, sNameId, oCtxFileIn, oFileIdRelaCnptIn) {
  const aoTitlePara = [];
  const rP = /<p\b[^>]*>[\s\S]*?<\/p>/gi;
  // Mcsh-para could-be and div with p|table|ol|ul members
  const rDiv = /<div\b[^>]*>[\s\S]*?<\/div>/gi;
  let aParaMatch;
  while ((aParaMatch = rP.exec(sOverviewIn)) !== null) {
    const oP = fReadParaP(aParaMatch[0], sNameId, oCtxFileIn);
    aoTitlePara.push({sNameTitle: oP.sNameTitle, sNameId: oP.sNameId ?? null, sPara: oP.sPara});
    // if oP is concept add oFileIdRelaCnptIn
    if (oP.sType === 'CnptPara') {
      oFileIdRelaCnptIn[oP.sNameIdRela] = oP;
    }
  }
  while ((aParaMatch = rDiv.exec(sOverviewIn)) !== null) {
    const oP = fReadParaDiv(aParaMatch[0], sNameId, oCtxFileIn);
    aoTitlePara.push({sNameTitle: oP.sNameTitle, sNameId: oP.sNameId ?? null, sPara: oP.sPara});
    if (oP.sType === 'CnptPara') {
      oFileIdRelaCnptIn[oP.sNameIdRela] = oP;
    }
  }

  return aoTitlePara;
}

/**
 * DOING: Parse a single <p ...>...</p> HTML string.
 * OUTPUT: one object para:
 * {
 *   sType,          // 'CnptPara',
 *   sSubtype,       // 'p',
 *   sNameIdAbso,    // C:\xampp\htdocs\dirMcsh\dirCor\McshCor000015.last.html#idPara
 *   sNameIdRela,    // dirCor/McshCor000015.last.html#idPara
 *   sNameTitle,     // text from <p>title::
 *   sNameMainMindFrml,    // the-Fmmn (main-mind-name), any McsLago, '' when none
 *   ooNameLago,     // contains oNameEngl, oNameZhon, ...
 *   sCreation,      // from × Mcsh-creation:
 *   sPara,          // p element
 *   sIdWhole_elmt,  // IdRela of whole-section
 *   sAttrWhole,     // whole-concept of concept
 *   sAttrGeneric,   // generic-concept of concept
 *   sAttrParent,    // whole-concept of concept
 *   aAttr,          // attributes of concept
 * }
 */
function fReadParaP(sPHtmlIn, sIdWhole_elmtIn, oCtxFileIn) {
  const aIdTitleMatch = sPHtmlIn.match(/<p\b[^>]*\bid="([^"]+)"[^>]*>([^:\n]+)::/);
  const sNameId = aIdTitleMatch ? aIdTitleMatch[1] : null;
  // console.log(`Parsing paragraph id=${sNameId}`);
  const sNameIdAbso = oCtxFileIn.sNameIdAbso + '#' + sNameId;
  const sNameIdRela = oCtxFileIn.sNameIdRela + '#' + sNameId;
  const sNameTitle = aIdTitleMatch ? aIdTitleMatch[2].trim() : null;
  const sPara = sPHtmlIn;

  // Name entries — parse regardless of sNameTitle, so para-concepts can be detected
  const ooNameLago = fReadMcsLago_names(sPHtmlIn);
  const sNameMainMindFrml = fFindFmmn(ooNameLago);

  // A para-concept: has an id AND has McsLago-names AND is NOT a name::-para
  // (name::-para belong to the sect-cnpt, not a separate concept)
  const bIsCnptPara =
    sNameId !== null &&
    (ooNameLago != null && Object.keys(ooNameLago).length > 0) &&
    sNameTitle !== 'name';

  if (bIsCnptPara) {
    return {
      sType: 'CnptPara',
      sSubtype: 'p',
      sNameIdAbso,
      sNameIdRela,
      sNameId,
      sNameTitle,
      sNameMainMindFrml,
      ooNameLago,
      sPara,
      sIdWhole_elmt: sIdWhole_elmtIn
    };
  } else {
    return {
      sType: 'paraP',
      sNameTitle,
      sNameId,
      sPara
    };
  }
}

/**
 * DOING: Parse a single <div ...>...</div> HTML string.
 * OUTPUT: Returns one object paragraph:
 * {
 *   sType,          // 'CnptPara',
 *   sSubtype,       // 'div',
 *   sNameId,        // value of id= attribute, or null
 *   sNameIdAbso,    // C:\xampp\htdocs\dirMcsh\dirCor\McshCor000015.last.html#idPara
 *   sNameIdRela,    // dirCor/McshCor000015.last.html#idPara
 *   sNameTitle,     // text from <p>title::
 *   sNameMainMindFrml,    // the-Fmmn (main-mind-name), any McsLago, '' when none
 *   sCreation,      // from × Mcsh-creation:
 *   sPara_overview, // div element
 *   ooNameLago,     // contains oNameEngl, oNameZhon, ...
 *   sAttrWhole,     // whole-concept of concept
 *   sAttrGeneric,   // generic-concept of concept
 *   sAttrParent,    // whole-concept of concept
 *   aAttr,          // attributes of concept
 * }
 */
function fReadParaDiv(sDivHtmlIn, sIdWhole_elmtIn, oCtxFileIn) {
  // the-first <p> of the-div holds the-title, on any indentation and with any attributes.
  const aIdTitleMatch = sDivHtmlIn.match(/<div\b[^>]*\bid="([^"]+)"[^>]*>\s*<p\b[^>]*>([^:\n]+)::/);
  const sNameId = aIdTitleMatch ? aIdTitleMatch[1] : null;
  // console.log(`Parsing paragraph id=${sNameId}`);
  const sNameIdAbso = oCtxFileIn.sNameIdAbso + '#' + sNameId;
  const sNameIdRela = oCtxFileIn.sNameIdRela + '#' + sNameId;
  const sNameTitle = aIdTitleMatch ? aIdTitleMatch[2].trim() : null;
  const sPara = sDivHtmlIn;

  // Name entries — parse regardless of sNameTitle, so para-concepts can be detected
  const ooNameLago = fReadMcsLago_names(sDivHtmlIn);
  const sNameMainMindFrml = fFindFmmn(ooNameLago);

  // A para-concept: has an id AND has McsLago-names AND is NOT a name::-para
  // (name::-para belong to the sect-cnpt, not a separate concept)
  const bIsCnptPara =
    sNameId !== null &&
    (ooNameLago != null && Object.keys(ooNameLago).length > 0) &&
    sNameTitle !== 'name';

  if (bIsCnptPara) {
    return {
      sType: 'CnptPara',
      sSubtype: 'div',
      sNameIdAbso,
      sNameIdRela,
      sNameId,
      sNameTitle,
      sNameMainMindFrml,
      ooNameLago,
      sPara,
      sIdWhole_elmt: sIdWhole_elmtIn
    };
  } else {
    return {
      sType: 'paraDiv',
      sNameTitle,
      sNameId,
      sPara
    };
  }
}

/**
 * OUTPUT: the-count of newlines in sIn from nFrom to nTo (nTo excluded).
 *   indexOf jumps line to line, much faster than testing every char.
 */
function fCountNl(sIn, nFrom, nTo) {
  let nCount = 0;
  for (let nNl = sIn.indexOf('\n', nFrom); nNl !== -1 && nNl < nTo; nNl = sIn.indexOf('\n', nNl + 1)) nCount++;
  return nCount;
}

/**
 * DOING: map each first-group capture of rPattern to its 1-based line number.
 *   Single O(n) pass — the regex must be global and its matches monotonic.
 *   Keeps the FIRST line an equal key appears on.
 * OUTPUT: Map<string, number>.
 */
export function fBuildMapLine(sHtmlIn, rPattern) {
  const oMap = new Map();
  let aMatch, nLine = 1, nPos = 0;
  rPattern.lastIndex = 0;
  while ((aMatch = rPattern.exec(sHtmlIn)) !== null) {
    nLine += fCountNl(sHtmlIn, nPos, aMatch.index); nPos = aMatch.index;
    if (!oMap.has(aMatch[1])) oMap.set(aMatch[1], nLine);
  }
  return oMap;
}


// =========================================================== run alone:
// node parserMcsh.js <sNameDir> <sNameIdRela> [--verbose]
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const aArg = process.argv.slice(2);
  bVerbose = aArg.includes('--verbose');
  const aArgPath = aArg.filter(sArg => !sArg.startsWith('--'));
  const sNameDirCli  = aArgPath[0];
  const sNameIdRelaCli  = aArgPath[1] ? aArgPath[1] : null;

  if (!sNameIdRelaCli) {
    console.log('parserMcsh.js - module functions on concepts-of-Mcsh_lago, for Nodejs');
    console.log('  ' + aVersion[0]);
    console.log('');
    console.log('USAGE: node parserMcsh.js <sNameDir> <sNameIdRela> [--verbose]');
    console.log('  sNameDir   c:/dirNodews/dirMcsh');
    console.log('  sNameIdRela   dirCor/McshCor000015.last.html');
    console.log('');
    // smoke-test of fReadMcsLago_names
    const oName = fReadMcsLago_names(" <br>* McshEngl.of!~conjEngl!⇒rltnAttribute_then_entity, ");
    const sConj   = oName?.oLagoEngl?.aConj?.[0] ?? '';
    console.log('smoke-test fReadMcsLago_names:');
    console.log("  aConj[0]    = '" + sConj   + "' " + (sConj === 'of' ? 'OK' : 'FAILED'));
    // the-Fmmn: pattern 1, pattern 2, a-target without its own line, an-Elln Fmmn first
    const aoTest = [
      [' <br>* McshEngl.system!⇒Syst,\n <br>* McshEngl.Syst!=system,', 'Syst', 'system'],
      [' <br>* McshEngl.Syst,\n <br>* McshEngl.system!⇒Syst,', 'Syst', ''],
      [' <br>* McshEngl.system!⇒Syst,\n <br>* McshEngl.systems,', '', ''],
      [' <br>* McshElln.μπγ!=μάθημα,\n <br>* McshElln.μάθημα!⇒μπγ,\n <br>* McshEngl.cig,\n <br>* McshEngl.cig.html!⇒cig,', 'μπγ', 'μάθημα'],
    ];
    for (const [sText, sFmmn, sInformal] of aoTest) {
      const ooNameLago = fReadMcsLago_names(sText);
      const sInformalFound = Object.values(ooNameLago).find(o => o.sNameMainMindFrml)?.sNameMainDrtv ?? '';
      console.log(`  Fmmn = '${fFindFmmn(ooNameLago)}' informal = '${sInformalFound}' ` +
        (fFindFmmn(ooNameLago) === sFmmn && sInformalFound === sInformal ? 'OK' : 'FAILED'));
    }
  } else {
    const oCnptFile = await fReadFileMcsh(sNameDirCli, sNameIdRelaCli);
    // the-raw-HTML is too big to print: we print its size only.
    const oPrint = {
      ...oCnptFile,
      sOverview: oCnptFile.sOverview === undefined
        ? undefined : '[' + oCnptFile.sOverview.length + ' chars]',
      aoRaw_sect: oCnptFile.aoRaw_sect === undefined
        ? undefined : '[' + oCnptFile.aoRaw_sect.length + ' raw-sect: ' +
          oCnptFile.aoRaw_sect.map(oSect => oSect.sNameId).join(', ') + ']',
      ooIdRelaCnpt: Object.fromEntries(
        Object.entries(oCnptFile.ooIdRelaCnpt ?? {}).map(([sKey, oCnpt]) =>
          [sKey, oCnpt.sType + ' | ' + (oCnpt.sNameTitle ?? '') + ' | ' +
            (oCnpt.sNameMainMindFrml ?? '')]))
    };
    console.log(JSON.stringify(oPrint, null, 2));
  }
}


export {
  fIsDoing,
  fIsRelation,
  fReadFileMcsh,
  fReadMcsLago_names,
  fFindFmmn,
  fStripTags,
  fExtractId,
  fExtractContentHrefs,
  fSplit_sections,
  fFindSect_overview,
  rNameLine,   // dupMcsh.mjs reads the-name-lines with the-SAME regex
}
