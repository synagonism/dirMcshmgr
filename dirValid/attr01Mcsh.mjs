/**
 * attr01Mcsh.mjs - it collects the-attribute computations in 01_attribute ({2026-12-07}):
 *   (a) in every 01_attribute description:: with the-standard list
 *       "=== X'attributeChain, === X'attribute, === X:generic, ..." it writes
 *       "=== X'attributeChain, === X'attributeInherited, === X'attributeOwn, === X:genericChain, === X:generic, ...";
 *       a-description:: with another list is reported, NOT changed;
 *   (b) in every generic-tree:: the-closer "* ...entity:generic," becomes "* ...entity:genericChain,";
 *       a-"...entity:generic" outside a-generic-tree:: is reported, NOT changed.
 *   Only *.last.html are touched (never dirNamidx / dirNamurl json); each file keeps its CRLF / LF.
 * USAGE: node dirValid/attr01Mcsh.mjs <sNameDir> [--order] [--write] [--backup <dir>]
 * OUTPUT: dirValid/dirReport/attr01-migration.txt
 */
import * as mFs from 'fs';
import * as moPath from 'path';
import { fileURLToPath } from 'url';

const
  // contains the-versions of attr01Mcsh.mjs
  aVersion = [
    'attr01Mcsh.mjs.0-2-0.2026-12-07: --order: the-01_attribute list in the-order attributeInherited, attributeOwn, attributeChain, generic, genericChain, specific, whole, part, parent, child',
    'attr01Mcsh.mjs.0-1-0.2026-12-07: 01_attribute gets attributeInherited, attributeOwn (was attribute), genericChain; generic-tree:: closer ...entity:genericChain'
  ];

const fEsc = (sIn) => sIn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** OUTPUT: the-paths of the-*.last.html files under sDirIn (NOT dirNamidx, dirNamurl, *.files) */
function fListFiles(sDirIn) {
  const aOut = [];
  for (const oE of mFs.readdirSync(sDirIn, { withFileTypes: true })) {
    const sPath = moPath.join(sDirIn, oE.name);
    if (oE.isDirectory()) { if (!/^(\.git|dirNamidx|dirNamurl)$|\.files$/.test(oE.name)) aOut.push(...fListFiles(sPath)); }
    else if (/\.last\.html$/.test(oE.name)) aOut.push(sPath);
  }
  return aOut;
}

/**
 * DOING: (a) the-01_attribute description:: paras of a-text.
 * OUTPUT: { sText, aDone: [sId], aSkip: [sId: why] }
 */
function fFixAttr01(sTextIn, sEolIn) {
  const aDone = [], aSkip = [];
  const sText = sTextIn.replace(/<p id="([^"]+)">description::[\s\S]*?<\/p>/g, function (sPara, sId) {
    const aChain = sPara.match(/\n([ \t]*)<br>\*\s*([^\s'<]+)'attributeChain,[ \t]*\r?\n/);
    if (!aChain) return sPara;
    const sIn = aChain[1], sX = fEsc(aChain[2]);
    if (new RegExp(`${sX}'attributeInherited,|${sX}'attributeOwn,|${sX}:genericChain,`).test(sPara)) { aSkip.push(`${sId}: done already`); return sPara; }
    const rAttr = new RegExp(`(\\n[ \\t]*)<br>\\*\\s*${sX}'attribute,[ \\t]*(?=\\r?\\n)`, 'g');
    const rGen = new RegExp(`(\\n[ \\t]*)<br>\\*\\s*${sX}:generic,[ \\t]*(?=\\r?\\n)`, 'g');
    const nAttr = (sPara.match(rAttr) || []).length, nGen = (sPara.match(rGen) || []).length;
    if (nAttr !== 1 || nGen !== 1) { aSkip.push(`${sId}: not the-standard list (${aChain[2]}'attribute ×${nAttr}, ${aChain[2]}:generic ×${nGen})`); return sPara; }
    aDone.push(sId);
    return sPara
      .replace(rAttr, `$1<br>* ${aChain[2]}'attributeInherited,${sEolIn}${sIn}<br>===${sEolIn}${sIn}<br>* ${aChain[2]}'attributeOwn,`)
      .replace(rGen, `$1<br>* ${aChain[2]}:genericChain,${sEolIn}${sIn}<br>===${sEolIn}${sIn}<br>* ${aChain[2]}:generic,`);
  });
  return { sText, aDone, aSkip };
}

// the-order of the-01_attribute list (user {2026-12-07})
const aOrder = ["'attributeInherited", "'attributeOwn", "'attributeChain", ':generic', ':genericChain', '.specific', '//whole', '/part', ';;parent', ';child'];

/**
 * DOING: (--order) the-01_attribute list of the-0-1-0 form in the-order aOrder: a-para whose
 *   "<br>===" / "<br>* X<rel>," lines (after its × Mcsh-creation line) are EXACTLY the-10 of aOrder
 *   is rewritten; any other line in between: reported, NOT changed.
 * OUTPUT: { sText, aDone: [sId], aSkip: [sId: why] }
 */
function fOrderAttr01(sTextIn, sEolIn) {
  const aDone = [], aSkip = [];
  const sText = sTextIn.replace(/<p id="([^"]+)">description::[\s\S]*?<\/p>/g, function (sPara, sId) {
    const aChain = sPara.match(/\n([ \t]*)<br>\*\s*([^\s'<]+)'attributeChain,[ \t]*\r?\n/);
    if (!aChain) return sPara;
    const sIn = aChain[1], sX = aChain[2];
    const aLine = sPara.split(/\r?\n/);
    const nFirst = aLine.findIndex((s) => s.trim() === '<br>===');
    const aWant = aOrder.map((sR) => `<br>* ${sX}${sR},`);
    // the-list ends at its last item; the-lines after it (a-"===", a-"· " text) are kept
    let nClose = -1;
    aLine.forEach((s, n) => { if (aWant.includes(s.trim())) nClose = n + 1; });
    if (nFirst < 0 || nClose < nFirst) { aSkip.push(`${sId}: no list`); return sPara; }
    const aItem = aLine.slice(nFirst, nClose).map((s) => s.trim()).filter((s) => s !== '<br>===');
    if (aItem.length !== aWant.length || !aWant.every((s) => aItem.includes(s))) { aSkip.push(`${sId}: not the-10 lines of the-list`); return sPara; }
    if (aItem.every((s, n) => s === aWant[n])) return sPara;
    aDone.push(sId);
    const aNew = aWant.flatMap((s) => [`${sIn}<br>===`, `${sIn}${s}`]);
    return aLine.slice(0, nFirst).concat(aNew, aLine.slice(nClose)).join(sEolIn);
  });
  return { sText, aDone, aSkip };
}

/**
 * DOING: (b) the-closer of the-generic-tree:: paras.
 * OUTPUT: { sText, nDone, aOther: [line numbers of '...entity:generic' outside a-gntr] }
 */
function fFixCloser(sTextIn) {
  let nDone = 0;
  const sText = sTextIn.replace(/<p id="[^"]+gntr">[\s\S]*?<\/p>/g, (sPara) =>
    // "<br>...entity:generic," (no "* ", McshNtr000010) gets its "* " too
    sPara.replace(/<br>(\*\s*)?\.\.\.entity:generic(?!Chain)(?=[,\s])/g, function (sM, sStar) { nDone++; return '<br>' + (sStar || '* ') + '...entity:genericChain'; }));
  const aOther = [];
  sText.split('\n').forEach((sLine, nL) => { if (/\.\.\.entity:generic(?!Chain)/.test(sLine)) aOther.push(nL + 1); });
  return { sText, nDone, aOther };
}

function fMain() {
  const aArg = process.argv.slice(2);
  const sNameDir = aArg.find((sA, nI) => !sA.startsWith('--') && aArg[nI - 1] !== '--backup');
  if (!sNameDir) {
    console.log('attr01Mcsh.mjs - 01_attribute computations, generic-tree:: closer ...entity:genericChain');
    console.log('  ' + aVersion[0]);
    console.log('USAGE: node dirValid/attr01Mcsh.mjs <sNameDir> [--order] [--write] [--backup <dir>]');
    process.exit(1);
  }
  const bWrite = aArg.includes('--write'), bOrder = aArg.includes('--order');
  const nBak = aArg.indexOf('--backup'), sDirBak = nBak >= 0 ? aArg[nBak + 1] : '';
  if (bWrite && !sDirBak) { console.log('--write needs --backup <dir>'); process.exit(1); }
  const sRoot = moPath.resolve(sNameDir);
  const aoFile = [];
  let nAttr = 0, nCloser = 0, nSkip = 0, nOther = 0, nFile = 0;
  for (const sPath of fListFiles(sRoot)) {
    const sOld = mFs.readFileSync(sPath, 'utf8');
    const sEol = sOld.includes('\r\n') ? '\r\n' : '\n';
    const oA = bOrder ? fOrderAttr01(sOld, sEol) : fFixAttr01(sOld, sEol);
    const oC = bOrder ? { sText: oA.sText, nDone: 0, aOther: [] } : fFixCloser(oA.sText);
    const sRel = moPath.relative(sRoot, sPath).replace(/\\/g, '/');
    nAttr += oA.aDone.length; nCloser += oC.nDone; nSkip += oA.aSkip.length; nOther += oC.aOther.length;
    if (oA.aDone.length || oA.aSkip.length || oC.nDone || oC.aOther.length) aoFile.push({ sRel, oA, oC });
    if (oC.sText !== sOld) {
      nFile++;
      if (bWrite) {
        const sBak = moPath.join(sDirBak, sRel);
        mFs.mkdirSync(moPath.dirname(sBak), { recursive: true });
        mFs.writeFileSync(sBak, sOld);
        mFs.writeFileSync(sPath, oC.sText);
      }
    }
  }
  const aOut = [
    `=== attr01Mcsh.mjs ${bWrite ? 'WRITE' : 'dry run'} {${new Date().toISOString().slice(0, 10)}}: ${sRoot}`,
    `  ${aVersion[0]}`,
    `  01_attribute changed: ${nAttr}; not standard (unchanged): ${nSkip}`,
    `  generic-tree:: closers → ...entity:genericChain: ${nCloser}; "...entity:generic" outside a-generic-tree (unchanged): ${nOther}`,
    `  files changed: ${nFile}${bWrite ? '; backup: ' + sDirBak : ''}`,
    '',
    '=== 01_attribute NOT standard (unchanged)'
  ];
  aoFile.forEach((oF) => oF.oA.aSkip.forEach((s) => aOut.push(`  ${oF.sRel}#${s}`)));
  aOut.push('', '=== "...entity:generic" outside a-generic-tree:: (unchanged)');
  aoFile.forEach((oF) => oF.oC.aOther.forEach((nL) => aOut.push(`  ${oF.sRel}:${nL}`)));
  aOut.push('', '=== per file: 01_attribute changed, closers changed');
  aoFile.forEach((oF) => { if (oF.oA.aDone.length || oF.oC.nDone) aOut.push(`  ${oF.sRel}: ${oF.oA.aDone.length}, ${oF.oC.nDone}`); });
  const sReport = moPath.join(moPath.dirname(fileURLToPath(import.meta.url)), 'dirReport', bOrder ? 'attr01-order.txt' : 'attr01-migration.txt');
  mFs.writeFileSync(sReport, aOut.join('\n') + '\n');
  console.log(aOut.slice(0, 5).join('\n'));
  console.log('report: ' + sReport);
}

fMain();
