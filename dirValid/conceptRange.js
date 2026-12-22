/**
 * conceptRange.js — the-lines of ONE concept of a-Mcsh file, for validate-concept:
 *   validatorMcsh.js --id and createMcsh.mjs --id keep only what is inside them.
 *
 * fFindConceptRange(sRawIn, sIdIn) → { nLineFrom, nLineTo, oSetId } (1-based, inclusive;
 *   oSetId: every id inside), or null = the-whole file:
 *   - null: sIdIn '' | 'idOverview' (the-file-concept), or no element with that id;
 *   - <section id=X>: that section, to its matching </section>;
 *   - a-heading <hN id=XHN> (or any other element): its enclosing section;
 *   - a-<p> | <div> para-concept (a-title "Y::" that is NOT a-section's own: name, description,
 *     X-tree, addressWpg, attribute, example ...; and McsLago names "<br>* McshXxxx."):
 *     that paragraph; any other para: its enclosing section.
 * fFindConceptPart(sRelIn, sIdIn, fReadRawIn, nDepthMaxIn = 2) → [{ sRel, sId, nDepth, oRange }]:
 *   the-concepts the-link-headings of concept sIdIn point to ("23_manager of Mcswv (link)"), and theirs,
 *   to nDepthMaxIn levels, for validate-concept: its parts of parts outside its section.
 * fFindConceptIdAt(sRawIn, nLineIn) → the-id of the-concept at a-0-based line (the-cursor):
 *   the-para-concept holding it, else its enclosing section; '' = the-file-concept.
 */

const aVersion = [
  'conceptRange.js.0-3-0.2026-12-22: fFindConceptPart, the-concepts of the-link-headings of a-concept (its attributes and parts), 2 levels, NOT (LAST_INHERITED), NOT a-specific',
  'conceptRange.js.0-2-0.2026-11-20: fFindConceptIdAt, the-concept at a-line (validate-concept from the-cursor); fIsCnptPara',
  'conceptRange.js.0-1-0.2026-11-17: creation, fFindConceptRange'
];

const rName = /<br>\*\s*Mcsh[A-Z][a-z]{3}\./;
// the-paragraphs OF a-section (its attributes), never a-para-concept
const rTitleOfSect = /^(\[?name|description.*|.*-tree|addressWpg|attribute|webpage-versions|footer|SEARCH|example|definition)$/;

/** OUTPUT: the-0-based index of the-line that closes the-element sTagIn opened at nOpenIn (nesting counted), or -1. */
function fFindClose(aLineIn, nOpenIn, sTagIn) {
  const rOpen = new RegExp(`<${sTagIn}\\b`, 'g');
  const rClose = new RegExp(`</${sTagIn}>`, 'g');
  let nDepth = 0;
  for (let nL = nOpenIn; nL < aLineIn.length; nL++) {
    // the-open line: only from the-element itself on
    const sLine = nL === nOpenIn ? aLineIn[nL].slice(aLineIn[nL].search(new RegExp(`<${sTagIn}\\b`))) : aLineIn[nL];
    nDepth += (sLine.match(rOpen) ?? []).length;
    nDepth -= (sLine.match(rClose) ?? []).length;
    if (nDepth <= 0) return nL;
  }
  return -1;
}

/** OUTPUT: the-0-based line of the-<section> that encloses line nLineIn, or -1. */
function fFindSectionOpen(aLineIn, nLineIn) {
  let nDepth = 0;
  for (let nL = nLineIn; nL >= 0; nL--) {
    const sLine = aLineIn[nL];
    nDepth += (sLine.match(/<\/section>/g) ?? []).length;
    const nOpen = (sLine.match(/<section\b/g) ?? []).length;
    if (nOpen > nDepth) return nL;
    nDepth -= nOpen;
  }
  return -1;
}

/**
 * OUTPUT: { bCnptPara, nClose }: is the-<p|div> sTagIn opened at line nAtIn (0-based) a-para-concept
 *   (a-title "Y::" that is NOT a-section's own, with McsLago names), and its 0-based closing line (-1 none).
 */
function fIsCnptPara(aLineIn, nAtIn, sTagIn) {
  const nClose = fFindClose(aLineIn, nAtIn, sTagIn);
  if (nClose === -1) return { bCnptPara: false, nClose };
  const sLineOpen = aLineIn[nAtIn];
  const sPara = [sLineOpen.slice(sLineOpen.search(new RegExp(`<${sTagIn}\\b`))), ...aLineIn.slice(nAtIn + 1, nClose + 1)].join('\n');
  const aTitle = sPara.match(new RegExp(`^<${sTagIn}\\b[^>]*>([^:\\n<]+)::`));
  const bCnptPara = !!aTitle && !rTitleOfSect.test(aTitle[1].trim()) && rName.test(sPara);
  return { bCnptPara, nClose };
}

/**
 * OUTPUT: the-id of the-concept at line nLineIn (0-based) of a-Mcsh file, for validate-concept
 *   from the-cursor: the-para-concept that holds the-line, else its enclosing section;
 *   '' = the-file-concept (idOverview, or outside any section).
 */
function fFindConceptIdAt(sRawIn, nLineIn) {
  const aLine = String(sRawIn ?? '').split('\n');
  const nLine = Math.max(0, Math.min(Number(nLineIn) || 0, aLine.length - 1));
  // a-para-concept: a-<p|div id> that is open at the-line, within the-same section
  const rOpenPara = /<(p|div)\b[^>]*\bid="([^"]+)"/;
  for (let nL = nLine; nL >= 0; nL--) {
    const sLine = aLine[nL];
    const aM = sLine.match(rOpenPara);
    if (aM) {
      const { bCnptPara, nClose } = fIsCnptPara(aLine, nL, aM[1].toLowerCase());
      if (nClose >= nLine) {
        if (bCnptPara) return aM[2];
        break;                                    // inside a-section's own para
      }
    }
    if (/<\/?section\b/.test(sLine)) break;

  }
  // the-section: on its </section> line, that section itself
  const nFrom = /^\s*<\/section>/.test(aLine[nLine]) && nLine > 0 ? nLine - 1 : nLine;
  const nOpen = fFindSectionOpen(aLine, nFrom);
  if (nOpen === -1) return '';
  const aId = aLine[nOpen].match(/<section\b[^>]*\bid="([^"]+)"/);
  if (!aId || aId[1] === 'idOverview') return '';
  return aId[1];
}

function fFindConceptRange(sRawIn, sIdIn) {
  const sId = String(sIdIn ?? '').trim();
  if (!sId || sId === 'idOverview') return null;
  const aLine = String(sRawIn ?? '').split('\n');
  const sIdEsc = sId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rId = new RegExp(`<(\\w+)\\b[^>]*\\bid="${sIdEsc}"`);
  let nAt = -1, sTag = '';
  for (let nL = 0; nL < aLine.length; nL++) {
    const aM = aLine[nL].match(rId);
    if (aM) { nAt = nL; sTag = aM[1].toLowerCase(); break; }
  }
  if (nAt === -1) return null;

  let nFrom = -1, nTo = -1;
  if (sTag === 'p' || sTag === 'div') {
    const { bCnptPara, nClose } = fIsCnptPara(aLine, nAt, sTag);
    if (bCnptPara) { nFrom = nAt; nTo = nClose; }
  }
  if (nFrom === -1) {
    const nOpen = sTag === 'section' ? nAt : fFindSectionOpen(aLine, nAt);
    if (nOpen === -1) return null;
    const nClose = fFindClose(aLine, nOpen, 'section');
    if (nClose === -1) return null;
    // the-file-concept's own section
    if (/\bid="idOverview"/.test(aLine[nOpen])) return null;
    nFrom = nOpen; nTo = nClose;
  }
  const oSetId = new Set();
  for (let nL = nFrom; nL <= nTo; nL++) for (const aM of aLine[nL].matchAll(/\bid="([^"]+)"/g)) oSetId.add(aM[1]);
  return { nLineFrom: nFrom + 1, nLineTo: nTo + 1, oSetId };
}

/**
 * DOING: it follows the-link-headings of concept sIdIn of file sRelIn: a-heading <h2..h6> with
 *   a-clsPreview link of an-attribute ("23_manager of Mcswv (link)") or a-part ("earth//sympan (link)")
 *   points to a-concept described elsewhere; its link-headings are followed too, to nDepthMaxIn levels.
 *   NOT followed: a-"(LAST_INHERITED)" heading (an-attribute of a-generic),
 *   a-specific ("Mcsmgr.Mcsh{2017} (link)"), a-link to a-whole file (no id, idOverview, a-range null),
 *   a-concept inside a-range already found, a-file fReadRawIn cannot read.
 * INPUT: sRelIn the-path of the-file from the-worldview root, '/'-separated (dirCor/McshCor000002.last.html);
 *   fReadRawIn(sRel) → the-text of a-file | null.
 * OUTPUT: [{ sRel, sId, nDepth, oRange }], without the-concept sIdIn itself, in the-order found (breadth first).
 */
function fFindConceptPart(sRelIn, sIdIn, fReadRawIn, nDepthMaxIn = 2) {
  const fNorm = sPathIn => {
    const aOut = [];
    for (const sPart of sPathIn.split('/')) {
      if (sPart === '..') aOut.pop();
      else if (sPart !== '.' && sPart !== '') aOut.push(sPart);
    }
    return aOut.join('/');
  };
  const rHeadLink = /<h[2-6]\b[^>]*>([^\n]*?)<a class="clsPreview" href="([^"]*)">/g;
  const aoOut = [];
  const oSetSeen = new Set([sRelIn + '#' + sIdIn]);
  const sRawIn = fReadRawIn(sRelIn);
  const oRangeIn = sRawIn === null ? null : fFindConceptRange(sRawIn, sIdIn);
  if (oRangeIn === null) return aoOut;
  const fIsInside = (sRel, oRange) => [{ sRel: sRelIn, oRange: oRangeIn }, ...aoOut].some(o => o.sRel === sRel &&
    oRange.nLineFrom >= o.oRange.nLineFrom && oRange.nLineTo <= o.oRange.nLineTo);
  let aoLevel = [{ sRel: sRelIn, sId: sIdIn }];
  for (let nDepth = 1; nDepth <= nDepthMaxIn && aoLevel.length; nDepth++) {
    const aoNext = [];
    for (const oC of aoLevel) {
      const sRaw = fReadRawIn(oC.sRel);
      const oRange = sRaw === null ? null : fFindConceptRange(sRaw, oC.sId);
      if (oRange === null) continue;
      const sText = sRaw.split('\n').slice(oRange.nLineFrom - 1, oRange.nLineTo).join('\n');
      for (const aM of sText.matchAll(rHeadLink)) {
        if (/\(LAST_INHERITED\)/.test(aM[1]) || !/ of |\/\//.test(aM[1])) continue;
        const [sHrefFile, sHrefId = ''] = aM[2].split('#');
        if (!sHrefId || sHrefId === 'idOverview') continue;
        const sDirC = oC.sRel.includes('/') ? oC.sRel.slice(0, oC.sRel.lastIndexOf('/')) : '';
        const sRelT = sHrefFile ? fNorm(sDirC + '/' + sHrefFile) : oC.sRel;
        const sKey = sRelT + '#' + sHrefId;
        if (oSetSeen.has(sKey)) continue;
        oSetSeen.add(sKey);
        const sRawT = /\.html$/.test(sRelT) ? fReadRawIn(sRelT) : null;
        const oRangeT = sRawT === null ? null : fFindConceptRange(sRawT, sHrefId);
        if (oRangeT === null || fIsInside(sRelT, oRangeT)) continue;
        aoOut.push({ sRel: sRelT, sId: sHrefId, nDepth, oRange: oRangeT });
        aoNext.push({ sRel: sRelT, sId: sHrefId });
      }
    }
    aoLevel = aoNext;
  }
  return aoOut;
}

export { fFindConceptRange, fFindConceptIdAt, fFindConceptPart, aVersion as aVersionConceptRange };
