/*
 * mNamidxDirList.mjs - creates name-indexes of the-Mcs-files of the-directories in namidxDir.txt and uploads changed-files
 * The MIT License (MIT)
 *
 * Copyright (c) 2026 Kaseluris.Nikos.1959 (hmnSngu)
 * kaseluris.nikos@gmail.com
 * https:// synagonism.net/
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
 * DOING: indexes the-CHANGED .last.html files of the-directories (non-recursive)
 *   listed in a-list-file (default dirManager/namidxDir.txt) and uploads changed-files.
 *   CHANGED: its sha256 differs from dirManager/oHash.json, which we update after a-successful upload.
 * INPUT: the-list-file, one directory per line, eg 'dirCor/'
 *   lines starting with '//' are comments, text after ';' is comment
 * OUTPUT:
 * RUN from worldview: node ../dirMcshmgr/mNamidxDirList.mjs [dirManager/namidxDirAll.txt]
 *
 */

import moFs from 'fs'
import {fNamidx} from './mNamidx.mjs'
import {fSftp} from './mSftp.mjs'
import {fChangedFile, fWriteHash} from './mUtil.mjs'

const
  // contains the-versions of mNamidxDirList.mjs
  aVersion = [
    'mNamidxDirList.mjs.0-4-0.2026-12-29: optional list-file argument',
    'mNamidxDirList.mjs.0-3-0.2026-11-29: only changed files (dirManager/oHash.json)',
    'mNamidxDirList.mjs.0-2-0.2026-11-03: ssh-key, no password prompt',
    'mNamidxDirList.mjs.0-1-0.2026-10-27: creation'
  ]

let
  sFileList = process.argv[2] || 'dirManager/namidxDir.txt',
  aLine = moFs.readFileSync(sFileList).toString().split('\n'),
  aDir = [],
  aFilename = []

// find the-directories: remove comments and empty-lines
for (let n = 0; n < aLine.length; n++) {
  let sLn = aLine[n].trim()
  if (sLn.startsWith('//') || sLn.length === 0) continue
  // remove comments after ;
  if (sLn.indexOf(';') > 0) sLn = sLn.substring(0, sLn.lastIndexOf(';')).trim()
  // namidx-files not accept '\'
  sLn = sLn.replace(/\\/g, '/').replace(/\/+$/, '')
  if (sLn.length !== 0) aDir.push(sLn)
}

// find the-Mcs-files of each directory
for (let n = 0; n < aDir.length; n++) {
  let sDir = aDir[n]
  if (!moFs.existsSync(sDir) || !moFs.statSync(sDir).isDirectory()) {
    console.log('this is NOT a-directory: ' + sDir + ', skip')
    continue
  }
  let aFilenameDir = moFs.readdirSync(sDir)
    .filter(sFilename => sFilename.endsWith('.last.html'))
    .sort()
    .map(sFilename => sDir + '/' + sFilename)
  console.log(sDir + ': ' + aFilenameDir.length + ' files')
  aFilename.push(...aFilenameDir)
}

if (aFilename.length === 0) {
  console.log('NO Mcsh|Hitp-files in ' + sFileList + ', exit')
  process.exit()
}

// ONLY the-changed files: same content gives same names, nothing to index or upload
let {aFileChanged, oHash, oHashNew} = fChangedFile(aFilename)

console.log(aFileChanged.length + ' changed of ' + aFilename.length + ' files in ' + aDir.length + ' dirs')
if (aFileChanged.length === 0) {
  console.log('NO changed file, exit')
  process.exit()
}
console.log(aFileChanged)

// fSftp authenticates with the-ssh-key, or asks the-password when there is none.
// we store the-new hashes ONLY after a-successful upload, so a-failed run retries them.
async function fSftpHash() {
  if (await fSftp()) {
    fWriteHash(Object.assign(oHash, oHashNew))
  } else {
    console.log('upload FAILED: dirManager/oHash.json NOT updated, re-run the-task')
  }
}

fNamidx(aFileChanged, fSftpHash)
