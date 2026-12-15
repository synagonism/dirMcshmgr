/**
 * DOING: visits per day of the-dirMcsh webpages: the-count of a-page divided by the-days since the-
 *   "times since {date}" of the-page (an-average: a-counter keeps NO daily history).
 *   The-counts: the-SERVER counters pulled by mCntrPull.mjs (dirPgm/dirCntr/dirCntrServer), the-time of
 *   that pull from its dated copy (dirCntrSnap); --local: the-counters of the-local server.mjs (dirCntrfiles).
 *   A-counter shared by 2+ pages (HitpEdu000, the-dirUcd blocks) counts ONCE in the-totals.
 * OUTPUT: dirValid/dirReport/visits-perday.txt
 * RUN: node mCntrVisits.mjs [--local]
 *
 * created: {2026-12-15}
 */

import moFs from 'fs'
import moPath from 'path'
import { fileURLToPath } from 'url'

const sDirMgr = moPath.dirname(fileURLToPath(import.meta.url))
const sRoot = moPath.join(sDirMgr, '..', 'dirMcsh')
const sDirCntr = moPath.join(sDirMgr, '..', 'dirPgm', 'dirCntr')
const bLocal = process.argv.includes('--local')
const sDirCount = moPath.join(sDirCntr, bLocal ? 'dirCntrfiles' : 'dirCntrServer')
const sOut = moPath.join(sDirMgr, 'dirValid', 'dirReport', 'visits-perday.txt')
const fTwo = (nIn) => String(nIn).padStart(2, '0')
const fDate = (oIn) => oIn.getFullYear() + '-' + fTwo(oIn.getMonth() + 1) + '-' + fTwo(oIn.getDate())

if (!moFs.existsSync(sDirCount)) {
  console.log('NO counters in ' + sDirCount + (bLocal ? '' : ': run "Pull counters of synagonism.net" (mCntrPull.mjs) first'))
  process.exit(1)
}
// the-day of the-counts: the-time of the-last pull (its newest dated copy); local: today
let oDay = new Date(), sWhen = 'today'
if (!bLocal) {
  const sDirSnap = moPath.join(sDirCntr, 'dirCntrSnap')
  const aSnap = moFs.existsSync(sDirSnap) ? moFs.readdirSync(sDirSnap).filter((s) => /^\d{4}-\d{2}-\d{2}\.json$/.test(s)).sort() : []
  if (aSnap.length) {
    const oSnap = JSON.parse(moFs.readFileSync(moPath.join(sDirSnap, aSnap[aSnap.length - 1]), 'utf8'))
    oDay = new Date(oSnap.sTime)
    sWhen = 'the pull of ' + oDay.toLocaleString('sv-SE').slice(0, 16)
  }
}
const oDay0 = new Date(oDay); oDay0.setHours(0, 0, 0, 0)

const aoPage = []
;(function fWalk(sDir) {
  for (const oE of moFs.readdirSync(sDir, { withFileTypes: true })) {
    const sP = moPath.join(sDir, oE.name)
    if (oE.isDirectory()) { if (!/^(dirNamidx|dirNamurl|node_modules|\.git)$/.test(oE.name)) fWalk(sP); continue }
    if (!/\.last\.html$/.test(oE.name)) continue
    const sText = moFs.readFileSync(sP, 'utf8')
    const aC = sText.match(/counter\?page=([A-Za-z0-9._-]+)[\s\S]{0,200}?times since \{(\d{4}-\d{2}-\d{2})\}/)
    if (!aC) continue
    const sFileCount = moPath.join(sDirCount, aC[1] + '.txt')
    const bHasFile = moFs.existsSync(sFileCount)
    const nCount = bHasFile ? (parseInt(moFs.readFileSync(sFileCount, 'utf8'), 10) || 0) : 0
    const nDays = Math.max(1, Math.round((oDay0 - new Date(aC[2] + 'T00:00:00')) / 86400000))
    const sTitle = ((sText.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '').replace(/\s+/g, ' ').trim()
    aoPage.push({ sRel: moPath.relative(sRoot, sP).replace(/\\/g, '/'), sId: aC[1], sSince: aC[2], nDays, nCount, bHasFile, nPerDay: nCount / nDays, sTitle })
  }
})(sRoot)

aoPage.sort((oA, oB) => oB.nPerDay - oA.nPerDay || oB.nCount - oA.nCount)
const oSetCntr = new Set()
aoPage.forEach((oP) => { oP.bDup = oSetCntr.has(oP.sId); oSetCntr.add(oP.sId) })
const aoOnce = aoPage.filter((oP) => !oP.bDup)
const nTotal = aoOnce.reduce((nSum, oP) => nSum + oP.nCount, 0)
const nSumPerDay = aoOnce.reduce((nSum, oP) => nSum + oP.nPerDay, 0)
const oDir = {}
aoPage.forEach((oP) => {
  const sD = oP.sRel.split('/')[0]
  oDir[sD] = oDir[sD] || { nCount: 0, nPerDay: 0, nPages: 0 }
  oDir[sD].nPages++
  if (oP.bDup) return
  oDir[sD].nCount += oP.nCount; oDir[sD].nPerDay += oP.nPerDay
})
const fF = (sIn, nW) => String(sIn).padStart(nW)
const aoNoFile = aoPage.filter((oP) => !oP.bHasFile && !oP.bDup)
const aOut = [
  '=== visits per day of dirMcsh webpages, ' + fDate(oDay),
  '  source: ' + (bLocal ? 'the LOCAL counters ' : 'the SERVER counters (synagonism.net) ') + sDirCount.replace(/\\/g, '/') + ', as at ' + sWhen,
  '  per-day = count / days since the "times since {date}" of the page (an average; the counter keeps no daily history)',
  '  pages with a counter: ' + aoPage.length + ', counters: ' + aoOnce.length + ', visited (count > 0): ' + aoOnce.filter((oP) => oP.nCount > 0).length +
    ', NO counter file: ' + aoNoFile.length,
  '  total visits: ' + nTotal + ', all pages per day: ' + nSumPerDay.toFixed(2),
  '',
  '=== per directory (visits/day, visits, pages)',
  ...Object.entries(oDir).sort((aA, aB) => aB[1].nPerDay - aA[1].nPerDay)
    .map(([sD, oD]) => '  ' + sD.padEnd(22) + fF(oD.nPerDay.toFixed(2), 8) + fF(oD.nCount, 8) + fF(oD.nPages, 6)),
  '',
  '=== per page (visits/day, visits, days, since, page, title)',
  ...aoPage.map((oP) => '  ' + fF(oP.nPerDay.toFixed(3), 8) + fF(oP.nCount, 7) + fF(oP.nDays, 6) + '  ' + oP.sSince + '  ' +
    oP.sRel.padEnd(42) + oP.sTitle + (oP.bDup ? '  (shares the counter ' + oP.sId + ')' : '') + (oP.bHasFile ? '' : '  (no counter file)'))
]
moFs.mkdirSync(moPath.dirname(sOut), { recursive: true })
moFs.writeFileSync(sOut, aOut.join('\n') + '\n')
console.log(aOut.slice(0, 26).join('\n'))
console.log('>>> ' + sOut)
