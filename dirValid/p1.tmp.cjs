const fs=require('fs');const p='dirValid/inheritMcsh.mjs';let s=fs.readFileSync(p,'utf8');
const r=(a,b,bAll)=>{if(!s.includes(a))throw new Error('nf: '+a.slice(0,70)); s=bAll?s.split(a).join(b):s.replace(a,b)};
// 1. regexes
r(`  // the-marker of the-last inherited attribute in a-title: "22_mind_name (last_inherited) of X"
  rLastInh = /\s\(last_inherited\)/,`,
`  // the-markers in a-title: "21_mind_name (LAST_INHERITED) of X", "25_relation_to_logo (LAST_OWN) of X"
  //   (the-old "(last_inherited)" is read too, and rewritten)
  rLastInh = /\s\((?:last_inherited|LAST_INHERITED)\)/,
  rLastOwn = /\s\(LAST_OWN\)/,
  // a-name X'NN_last, X'NN_last_inherited, X'NN_last_own: NOT an-attribute-name
  rNameLast = /'\d{2,3}_last(?:_inherited|_own)?$/,`);
// 2. node fields
r(`    const bLastInhStub = bLastInh && bLinkStub;\n`, `    const bLastInhStub = bLastInh && bLinkStub;\n    const bLastOwn = rLastOwn.test(sTitle);\n`);
r(`      bLastInhStub,\n`, `      bLastInhStub,\n      bLastOwn,\n`);
// 3. key exclusions
r(`        if (/'\d{2,3}_last$/.test(sName)) continue;`, `        if (rNameLast.test(sName)) continue;`);
r(`      if (!sName.startsWith(sPre) || /'\d{2,3}_last$/.test(sName)) continue;`, `      if (!sName.startsWith(sPre) || rNameLast.test(sName)) continue;`);
fs.writeFileSync(p,s); console.log('ok');
