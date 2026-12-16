/**
 * DOING: visits of the-dirMcsh webpages SINCE the-previous pull: the-difference of the-2 newest dated
 *   copies (dirPgm/dirCntr/dirCntrSnap/YYYY-MM-DD.json) written by mCntrPull.mjs.
 *   A-counter shared by 2+ pages (HitpEdu000, the-dirUcd blocks) is shown ONCE, by its first page.
 *   At the-end: the-other counters of the-server (pages NOT in dirMcsh), by counter id.
 * OUTPUT: dirValid/dirReport/visits-sincepull.txt
 * RUN: node mCntrSince.mjs [olderDate newerDate]   (dates YYYY-MM-DD; default the-2 newest days)
 *   ONE pull per day is recorded: many pulls the-same day keep only the-last (its dated copy).
 *   The-task "Report visits since previous pull" first pulls (task "Pull counters of synagonism.net").
 *   --open: opens the-report in VS Code.
 *
 * created: {2026-12-16}
 */

import moFs from 'fs'
import moPath from 'path'
import { fileURLToPath } from 'url'

const sDirMgr = moPath.dirname(fileURLToPath(import.meta.url))
const sRoot = moPath.join(sDirMgr, '..', 'dirMcsh')
const sDirSnap = moPath.join(sDirMgr, '..', 'dirPgm', 'dirCntr', 'dirCntrSnap')
const sOut = moPath.join(sDirMgr, 'dirValid', 'dirReport', 'visits-sincepull.txt')
const fStamp = (sIn) => new Date(sIn).toLocaleString('sv-SE').slice(0, 16)

const aSnap = moFs.existsSync(sDirSnap) ? moFs.readdirSync(sDirSnap).filter((s) => /^\d{4}-\d{2}-\d{2}\.json$/.test(s)).sort() : []
const aArg = process.argv.slice(2).filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s))
const fRead = (sIn) => JSON.parse(moFs.readFileSync(moPath.join(sDirSnap, sIn), 'utf8'))
// ONE recorded pull per day (the-last of the-day): the-newest day vs the-day before it
const aPick = aArg.length === 2 ? aArg.map((s) => s + '.json') : aSnap.slice(-2)
if (aPick.length < 2 || !aPick.every((s) => aSnap.includes(s))) {
  console.log('NEED 2 days of pulls in ' + sDirSnap + ' (have: ' + (aSnap.join(', ') || 'none') + '): run "Pull counters of synagonism.net" (mCntrPull.mjs) on another day')
  process.exit(1)
}
const [oOld, oNew] = aPick.map(fRead)
const nHours = (new Date(oNew.sTime) - new Date(oOld.sTime)) / 3600000

// the-pages of dirMcsh, one per counter (the-first by path)
const oMapCntr = new Map()
;(function fWalk(sDir) {
  for (const oE of moFs.readdirSync(sDir, { withFileTypes: true }).sort((oA, oB) => oA.name.localeCompare(oB.name))) {
    const sP = moPath.join(sDir, oE.name)
    if (oE.isDirectory()) { if (!/^(dirNamidx|dirNamurl|node_modules|\.git)$/.test(oE.name)) fWalk(sP); continue }
    if (!/\.last\.html$/.test(oE.name)) continue
    const sText = moFs.readFileSync(sP, 'utf8')
    const aC = sText.match(/counter\?page=([A-Za-z0-9._-]+)/)
    if (!aC) continue
    if (oMapCntr.has(aC[1])) { oMapCntr.get(aC[1]).nShare++; continue }
    const sTitle = ((sText.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '').replace(/\s+/g, ' ').trim()
    oMapCntr.set(aC[1], { sId: aC[1], sRel: moPath.relative(sRoot, sP).replace(/\\/g, '/'), sTitle, nShare: 0 })
  }
})(sRoot)

const fDiff = (sIdIn) => (oNew.oCount[sIdIn] || 0) - (oOld.oCount[sIdIn] || 0)
const aoPage = [...oMapCntr.values()].map((oP) => ({ ...oP, nDiff: fDiff(oP.sId), nNow: oNew.oCount[oP.sId] || 0 }))
aoPage.sort((oA, oB) => oB.nDiff - oA.nDiff || oA.sRel.localeCompare(oB.sRel))
const nTotal = aoPage.reduce((nSum, oP) => nSum + oP.nDiff, 0)
const aIdOther = Object.keys(oNew.oCount).filter((s) => !oMapCntr.has(s))
const nOther = aIdOther.reduce((nSum, s) => nSum + fDiff(s), 0)
const aoOther = aIdOther.map((s) => ({ sId: s, nDiff: fDiff(s), nNow: oNew.oCount[s] || 0 }))
  .sort((oA, oB) => oB.nDiff - oA.nDiff || oA.sId.localeCompare(oB.sId))

// the-local files of the-other visited pages (under ../ = the-site root): by file-name = counter id,
//   only the-names are walked; a-candidate is read only if it holds "counter?page=ID"
const sRootSite = moPath.join(sDirMgr, '..')
const oSetWant = new Set(aoOther.filter((oC) => oC.nDiff !== 0).map((oC) => oC.sId))
const oMapCand = new Map()
;(function fWalkName(sDir) {
  let aoE = []
  try { aoE = moFs.readdirSync(sDir, { withFileTypes: true }) } catch (oE) { return }
  for (const oE of aoE) {
    const sP = moPath.join(sDir, oE.name)
    if (oE.isDirectory()) {
      if (!/^(dirMcsh|dirMcshmgr|dirMcshTest|dirNamidx|dirNamurl|dirPgm|node_modules|\.git|\.vscode|\.claude)$/.test(oE.name)) fWalkName(sP)
      continue
    }
    const sStem = oE.name.replace(/(\.last)?\.html?$/, '')
    if (sStem === oE.name || !oSetWant.has(sStem)) continue
    if (!oMapCand.has(sStem)) oMapCand.set(sStem, [])
    oMapCand.get(sStem).push(sP)
  }
})(sRootSite)
for (const oC of aoOther) {
  for (const sP of (oMapCand.get(oC.sId) || []).sort((sA, sB) => /\.last\.html$/.test(sB) - /\.last\.html$/.test(sA) || sA.length - sB.length)) {
    const sText = moFs.readFileSync(sP, 'utf8')
    if (!sText.includes('counter?page=' + oC.sId)) continue
    oC.sRel = moPath.relative(sRootSite, sP).replace(/\\/g, '/')
    oC.sTitle = ((sText.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '').replace(/\s+/g, ' ').trim()
    break
  }
}
const oDir = {}
aoPage.forEach((oP) => {
  const sD = oP.sRel.split('/')[0]
  oDir[sD] = oDir[sD] || { nDiff: 0, nVisited: 0, nCntr: 0 }
  oDir[sD].nCntr++; oDir[sD].nDiff += oP.nDiff
  if (oP.nDiff > 0) oDir[sD].nVisited++
})
const fF = (sIn, nW) => String(sIn).padStart(nW)
const fRate = (nIn) => (nHours > 0 ? nIn / nHours * 24 : 0).toFixed(1)
const aoVisited = aoPage.filter((oP) => oP.nDiff !== 0)
const aOut = [
  '=== visits of dirMcsh webpages since the previous pull',
  '  from ' + fStamp(oOld.sTime) + ' (' + aPick[0] + ') to ' + fStamp(oNew.sTime) + ' (' + aPick[1] + '): ' + nHours.toFixed(1) + ' hours',
  '  dirMcsh: ' + nTotal + ' visits (' + fRate(nTotal) + ' per 24h), counters visited: ' + aoVisited.filter((oP) => oP.nDiff > 0).length + ' of ' + aoPage.length,
  '  other counters on the server (dirHitp, dirMcs ...): ' + nOther + ' visits in ' + aIdOther.length + ' counters',
  '  a counter shared by several pages is shown once, by its first page: "(+N share)"',
  '',
  '=== per directory (visits, per 24h, counters visited / counters)',
  ...Object.entries(oDir).sort((aA, aB) => aB[1].nDiff - aA[1].nDiff || aA[0].localeCompare(aB[0]))
    .map(([sD, oD]) => '  ' + sD.padEnd(22) + fF(oD.nDiff, 7) + fF(fRate(oD.nDiff), 9) + fF(oD.nVisited + '/' + oD.nCntr, 10)),
  '',
  '=== per page (visits since the previous pull, count now, page, title)',
  ...aoVisited.map((oP) => '  ' + fF(oP.nDiff, 6) + fF(oP.nNow, 8) + '  ' + oP.sRel.padEnd(46) + ' ' + oP.sTitle +
    (oP.nShare ? '  (+' + oP.nShare + ' share)' : '') + (oP.nDiff < 0 ? '  (count went DOWN)' : '')),
  ...(aoVisited.length ? [] : ['  (no visits)']),
  '',
  '=== other pages, not dirMcsh (visits since the previous pull, count now, counter): ' + nOther + ' visits, ' +
    aoOther.filter((oC) => oC.nDiff > 0).length + ' of ' + aoOther.length + ' counters visited',
  ...aoOther.filter((oC) => oC.nDiff !== 0).map((oC) => '  ' + fF(oC.nDiff, 6) + fF(oC.nNow, 8) + '  ' +
    (oC.sRel ? oC.sRel.padEnd(46) + ' ' + oC.sTitle : oC.sId.padEnd(46) + ' (no local page with this counter)') +
    (oC.nDiff < 0 ? '  (count went DOWN)' : '')),
  ...(nOther ? [] : ['  (no visits)'])
]
moFs.mkdirSync(moPath.dirname(sOut), { recursive: true })
moFs.writeFileSync(sOut, aOut.join('\n') + '\n')
console.log(aOut.slice(0, 30).join('\n'))
console.log('>>> ' + sOut)
// --open: open the-report in the-current VS Code window
if (process.argv.includes('--open')) {
  const { spawn: fSpawn } = await import('child_process')
  fSpawn('code --reuse-window "' + sOut + '"', { shell: true, stdio: 'ignore', detached: true }).unref()
}
