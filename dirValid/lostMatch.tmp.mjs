// temporary: the-attributes that matched a-generic-attribute before the-renames (sRootOld) and not now
import { fFindFile_all, fReadFile, fCheck } from './inheritMcsh.mjs';
const [sRootOld, sRootNow] = process.argv.slice(2);
function fMatches(sRootIn) {
  const aoFile = fFindFile_all(sRootIn).map(fReadFile);
  const oRes = fCheck(aoFile, 3);
  const oMap = new Map(), oNodeByKey = new Map();
  for (const oFile of aoFile) for (const oN of oFile.aoNode) {
    oNodeByKey.set(oN.sKey, oN);
    if (!oN.bAttr || oN.bTree || !oN.oWholeNode) continue;
    const oM = oRes.fMatchAttr(oN, oRes.fFindNumSpace(oN.oWholeNode));
    if (oM) oMap.set(oN.sKey, oM.oGenAttr.sKey);
  }
  return { oMap, oNodeByKey };
}
const oOld = fMatches(sRootOld), oNow = fMatches(sRootNow);
const aoLost = [];
for (const [sKey, sGenKey] of oOld.oMap) {
  const oN = oNow.oNodeByKey.get(sKey), oG = oNow.oNodeByKey.get(sGenKey);
  if (!oN || !oG || oNow.oMap.get(sKey) === sGenKey) continue;
  aoLost.push({ sKey, sTitle: oN.sTitle, sGen: oG.sTitle, sNow: oNow.oMap.get(sKey) ?? '(none)', sFmmn: oN.oWholeNode?.sFmmn, sWordGen: oG.sAttrWord });
}
console.log(JSON.stringify(aoLost, null, 1));
