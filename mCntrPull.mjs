/**
 * DOING: it DOWNLOADS the-counter-files of synagonism.net (one integer per page, <page>.txt)
 *   from the-server into dirPgm/dirCntr/dirCntrServer/ (NOT the-local dirCntrfiles, which the-local
 *   server.mjs counts), and writes a-dated copy dirPgm/dirCntr/dirCntrSnap/YYYY-MM-DD.json
 *   { sTime, sRemote, oCount: { page: count } }: the-difference of two copies = the-visits between them.
 *   It ONLY reads the-server: nothing there changes, NO visit is-counted.
 * AUTHENTICATION: as mSftp.mjs (fAuthSftp): ssh-agent, ssh-key, else the-password asked hidden.
 * RUN: node mCntrPull.mjs [sRemoteDir]   (default /var/www/vhosts/synagonism.net/httpdocs/dirPgm/dirCntr/dirCntrfiles)
 *
 * modified: {2026-12-15} faster: 8 downloads at once on one connection; a-file unchanged on the-server
 *   since the-last pull (its time and size, dirCntrServer/.list.json) is NOT downloaded again
 * created: {2026-12-15}
 */

import moFs from 'fs'
import moPath from 'path'
import { fileURLToPath } from 'url'
import mfClient from 'ssh2-sftp-client'
import { oSftp, fAuthSftp, fFileKeySftp } from './mSftp.mjs'

const sDirMgr = moPath.dirname(fileURLToPath(import.meta.url))
const sDirCntr = moPath.join(sDirMgr, '..', 'dirPgm', 'dirCntr')
const sDirServer = moPath.join(sDirCntr, 'dirCntrServer')
const sDirSnap = moPath.join(sDirCntr, 'dirCntrSnap')
const sFileList = moPath.join(sDirServer, '.list.json')   // name -> { nTime, nSize } on the-server at the-last pull
const nWorker = 8                                            // requests at once on the-one connection
const sRemoteRoot = '/var/www/vhosts/synagonism.net/httpdocs/'
// where the-counter-files may-be: server.mjs's place, then the-old PHPcount ones
const aRemoteTry = process.argv[2] ? [process.argv[2]] : [
  sRemoteRoot + 'dirPgm/dirCntr/dirCntrfiles',
  sRemoteRoot + 'program/counter/countfiles',
  sRemoteRoot + 'dirPgm/dirCntr/countfiles'
]

// the-local date YYYY-MM-DD
function fDateToday() {
  const oNow = new Date(), fTwo = (nIn) => String(nIn).padStart(2, '0')
  return oNow.getFullYear() + '-' + fTwo(oNow.getMonth() + 1) + '-' + fTwo(oNow.getDate())
}

async function fPull() {
  await fAuthSftp()
  const oClient = new mfClient()
  oClient.on('keyboard-interactive', (sName, sInstr, sLang, aPrompt, fFinish) => { fFinish([oSftp.password]) })
  let sRemote = '', aoFile = [], sErrorConn = ''
  const aFailed = [], oCount = {}
  try {
    await oClient.connect(oSftp)
    // the-remote dir of the-counters
    for (const sTry of aRemoteTry) {
      if ((await oClient.exists(sTry)) === 'd') { sRemote = sTry; break }
    }
    if (!sRemote) {
      console.log('NO counter dir on the server; tried:')
      aRemoteTry.forEach((s) => console.log('  ' + s))
      // a-help to find it: what dirPgm holds
      for (const sLook of [sRemoteRoot + 'dirPgm', sRemoteRoot + 'dirPgm/dirCntr']) {
        if ((await oClient.exists(sLook)) === 'd') {
          console.log(sLook + '/:  ' + (await oClient.list(sLook)).map((o) => o.name + (o.type === 'd' ? '/' : '')).join('  '))
        }
      }
      console.log('give the right dir:  node mCntrPull.mjs <remote-dir>')
      return false
    }
    aoFile = (await oClient.list(sRemote)).filter((o) => o.type === '-' && /\.txt$/.test(o.name))
    console.log('>>> ' + aoFile.length + ' counter files in ' + sRemote)
    moFs.mkdirSync(sDirServer, { recursive: true })
    // {2026-12-15} SKIP an-unchanged file: its server time (modifyTime) and size as at the-last pull, and its
    //   local copy exists: its count is the-local one (a-page NOT visited since)
    const fCountOf = (sNameIn, sTextIn) => {
      const sText = sTextIn.trim(), nCount = parseInt(sText, 10)
      oCount[sNameIn.replace(/\.txt$/, '')] = isNaN(nCount) ? sText : nCount
    }
    let oListOld = {}
    try { oListOld = JSON.parse(moFs.readFileSync(sFileList, 'utf8')) } catch (oE) { oListOld = {} }
    const aoGet = []
    for (const oF of aoFile) {
      const oOld = oListOld[oF.name], sLocal = moPath.join(sDirServer, oF.name)
      if (oOld && oOld.nTime === oF.modifyTime && oOld.nSize === oF.size && moFs.existsSync(sLocal)) fCountOf(oF.name, moFs.readFileSync(sLocal, 'utf8'))
      else aoGet.push(oF)
    }
    console.log('>>> ' + (aoFile.length - aoGet.length) + ' unchanged since the last pull, ' + aoGet.length + ' to download')
    // {2026-12-15} PARALLEL: nWorker requests at once on the-ONE connection (the-latency, NOT the-line,
    //   was the-cost: 828 files one by one took 8 minutes); a-failed one is retried after, one by one
    const fGetOne = async (sNameIn) => {
      const oBuf = await oClient.get(sRemote + '/' + sNameIn)
      moFs.writeFileSync(moPath.join(sDirServer, sNameIn), oBuf)
      fCountOf(sNameIn, oBuf.toString('utf8'))
    }
    const aRetry = []
    let nNext = 0, nDone = 0
    const fWorker = async () => {
      while (nNext < aoGet.length) {
        const sName = aoGet[nNext++].name
        try { await fGetOne(sName) } catch (oErr) { aRetry.push(sName) }
        nDone++
        if (nDone % 100 === 0 || nDone === aoGet.length) console.log(nDone + '/' + aoGet.length)
      }
    }
    await Promise.all(Array.from({ length: Math.min(nWorker, aoGet.length) }, fWorker))
    // the-failed: sequential, reconnecting first (the-shared host may have reset the-socket)
    if (aRetry.length) {
      console.log('>>> retry ' + aRetry.length + ' one by one')
      try { await oClient.end() } catch (oE) {}
      await oClient.connect(oSftp)
      for (const sName of aRetry) {
        let bDone = false
        for (let nTry = 1; nTry <= 3 && !bDone; nTry++) {
          try { await fGetOne(sName); bDone = true } catch (oErr) {
            console.log('  ' + sName + ' attempt ' + nTry + ' failed: ' + oErr.message)
            if (nTry < 3) { try { await oClient.end() } catch (oE) {} await oClient.connect(oSftp) }
          }
        }
        if (!bDone) aFailed.push(sName)
      }
    }
    // the-server times of THIS pull, for the-next one (a-failed file: NOT written, so downloaded next time)
    const oListNew = {}
    aoFile.forEach((oF) => { if (!aFailed.includes(oF.name)) oListNew[oF.name] = { nTime: oF.modifyTime, nSize: oF.size } })
    moFs.writeFileSync(sFileList, JSON.stringify(oListNew) + '\n')
  } catch (oErr) {
    sErrorConn = oErr.message
    console.log('connection error: ' + sErrorConn)
    if (oSftp.agent && sErrorConn.indexOf('authentication') >= 0) {
      console.log('   the-ssh-agent holds NO key for this server; unlock it ONCE per boot:  ssh-add ' + fFileKeySftp())
    }
  } finally {
    try { await oClient.end() } catch (oE) {}
  }
  if (sErrorConn) { console.log('FAILED: no connection'); return false }
  if (!sRemote) return false

  // the-dated copy: a-second pull the-same day replaces it (the-latest counts)
  moFs.mkdirSync(sDirSnap, { recursive: true })
  const sSnap = moPath.join(sDirSnap, fDateToday() + '.json')
  // the-previous pull (the-newest dated copy) -> .prev.json, before a-same-day pull replaces it (mCntrSince.mjs)
  const aSnapOld = moFs.readdirSync(sDirSnap).filter((s) => /^\d{4}-\d{2}-\d{2}\.json$/.test(s)).sort()
  if (aSnapOld.length) moFs.copyFileSync(moPath.join(sDirSnap, aSnapOld[aSnapOld.length - 1]), moPath.join(sDirSnap, '.prev.json'))
  const oCountSorted = Object.fromEntries(Object.keys(oCount).sort().map((s) => [s, oCount[s]]))
  moFs.writeFileSync(sSnap, JSON.stringify({ sTime: new Date().toISOString(), sRemote, oCount: oCountSorted }, null, 1) + '\n')
  const nTotal = Object.values(oCount).reduce((nSum, nV) => nSum + (typeof nV === 'number' ? nV : 0), 0)
  const aOdd = Object.entries(oCount).filter(([, nV]) => typeof nV !== 'number')
  console.log('>>> ' + Object.keys(oCount).length + ' counters, total ' + nTotal + ' visits')
  console.log('>>> files: ' + sDirServer)
  console.log('>>> copy:  ' + sSnap)
  if (aOdd.length) console.log('NOT a number (' + aOdd.length + '): ' + aOdd.slice(0, 5).map(([s]) => s).join(', '))
  if (aFailed.length) console.log('FAILED (' + aFailed.length + '): ' + aFailed.join(', '))
  else console.log({ message: 'OK' })
  return aFailed.length === 0
}

fPull().then((bOk) => { process.exitCode = bOk ? 0 : 1 })
