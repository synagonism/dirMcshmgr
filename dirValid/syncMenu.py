# sync McshTchInf000009#idLMcshvmmenu with the menu of mcsh-visual/extension.js (idChrome)
import re, sys
sExt = open('C:/dirNodews/dirMcshmgr/mcsh-visual/extension.js', encoding='utf8').read()
sPath = 'C:/dirNodews/dirMcsh/dirTchInf/McshTchInf000009.last.html'
sText = open(sPath, encoding='utf8').read()
sDate = '2026-11-26'

# the-menu: tooltip and shortcut by data-cmd (or by button id)
nA = sExt.index('<div id="idChrome">'); nB = sExt.index('<input id="idUrl"', nA)
sMenu = sExt[nA:nB]
oTip, oKbd, oKind = {}, {}, {}
for aM in re.finditer(r'<div class="clsItem"([^>]*)>(.*?)</div>', sMenu):
    sAttr, sIn = aM.group(1), aM.group(2)
    aCmd = re.search(r'data-cmd="([^"]+)"', sAttr)
    if not aCmd: continue
    sCmd = aCmd.group(1)
    aT = re.search(r'title="([^"]*)"', sAttr); oTip[sCmd] = aT.group(1) if aT else ''
    aK = re.search(r'<span class="clsKbd">([^<]+)</span>', sIn); oKbd[sCmd] = aK.group(1) if aK else ''
    aD = re.search(r'data-kind="([^"]+)"', sAttr); oKind[sCmd] = aD.group(1) if aD else ''
aCmdMenu = re.findall(r'data-cmd="([^"]+)"', sMenu)

# the-old section
nS = sText.index('  <section id="idLMcshvmmenu">')
nD, nI = 0, nS
rTag = re.compile(r'<section\b|</section>')
for aM in rTag.finditer(sText, nS):
    nD += 1 if aM.group(0) == '<section' else -1
    if nD == 0: nE = aM.end(); break
sOld = sText[nS:nE]
def fPara(sId, sKind):
    aM = re.search(r'  <p id="%s%s">[\s\S]*?</p>' % (re.escape(sId), sKind), sOld)
    return aM.group(0) if aM else None

def fKbd(sK):
    return sK.replace('CA+', 'Ctrl+Alt+')

# the-tree: (id, heading, cmd|None, [names] | None (kept), [own description lines], [children])
def I(sId, sHead, sCmd, aName, aDsn=(), aoChild=()):
    return dict(sId=sId, sHead=sHead, sCmd=sCmd, aName=aName, aDsn=list(aDsn), aoChild=list(aoChild))
def fMenuNames(sWord, sMain, sParentDot):
    return [f'{sWord}-menu--of-Mcshvm!⇒{sMain}', f'{sMain}!={sWord}-menu--of-Mcshvm', f'{sParentDot}!⇒{sMain}']
P = 'idLMcshvmmenu'
aoTree = [
  I(P+'Back', None, None, None, ['it goes back in the-history of the-visual.']),
  I(P+'Frwd', None, None, None, ['it goes forward in the-history of the-visual.']),
  I(P+'Reld', None, None, None, ['it reloads the-page of the-visual.']),
  I(P+'Ovfl', None, None, None, ['it opens the-menu of the-commands: file, edit, format, valid.']),
  I(P+'File', None, None, None, [], [
    I(P+'FileNew', None, 'cmdNewFile', None),
    I(P+'FileMkcf', 'Mhvmfile.make_McshSect_to_McshFile', 'cmdMakeSectFile', ['+Mhvmfile.make_McshSect_to_McshFile']),
    I(P+'FileOpen', None, 'cmdOpen', None),
    I(P+'FileSave', None, 'cmdSave', None, ['it saves the-current file.']),
    I(P+'FileOpsr', 'Mhvmfile.open_in_source', 'cmdOpenRaw', ['Mhvmfile.open_in_source'], ['it opens the-current file in a-source tab (the-html text).']),
    I(P+'FileIxau', None, 'cmdIndexUpload', None),
    I(P+'FileIxol', None, 'cmdIndexOnly', None),
  ]),
  I(P+'Edit', None, None, None, ['it edits the-current file: insert, inheritance, lines.'], [
    I(P+'EditInsr', 'Mhvmedit.insert', None, fMenuNames('insert', 'Mhvminsr', 'Mhvmedit.insert'),
      ['it inserts concepts, paras, sections and characters.'], [
      I(P+'EditInsrCnpt', 'Mhvminsr.concept', None, fMenuNames('concept', 'Mhvmcnpt', 'Mhvminsr.concept'),
        ['it inserts a-related concept of the-concept of the-clicked line.'], [
        I(P+'EditInsrCnptAttr', 'Mhvmcnpt.attribute', 'cmdInsertAttribute', ['Mhvmcnpt.attribute']),
        I(P+'EditInsrCnptAtt1', 'Mhvmcnpt.01_attribute', 'cmdInsertAttribute01', ['Mhvmcnpt.01_attribute']),
        I(P+'EditInsrCnptGenr', 'Mhvmcnpt.generic', 'cmdInsertGeneric', ['Mhvmcnpt.generic']),
        I(P+'EditInsrCnptSpcf', 'Mhvmcnpt.specific', 'cmdInsertSpecific', ['Mhvmcnpt.specific']),
        I(P+'EditInsrCnptWhol', 'Mhvmcnpt.whole', 'cmdInsertWhole', ['Mhvmcnpt.whole']),
        I(P+'EditInsrCnptPart', 'Mhvmcnpt.part', 'cmdInsertPart', ['Mhvmcnpt.part']),
        I(P+'EditInsrCnptPrnt', 'Mhvmcnpt.parent', 'cmdInsertParent', ['Mhvmcnpt.parent']),
        I(P+'EditInsrCnptChld', 'Mhvmcnpt.child', 'cmdInsertChild', ['Mhvmcnpt.child']),
      ]),
      I(P+'EditInsrSect', 'Mhvminsr.sect', None, fMenuNames('sect', 'Mhvmsect', 'Mhvminsr.sect'),
        ['it inserts the-tree sections of a-concept.'], [
        I(P+'EditInsrSectTrgs', 'Mhvmsect.tree_gen_spe', 'cmdInsertTreeGenSpe', ['Mhvmsect.tree_gen_spe']),
        I(P+'EditInsrSectTrwp', 'Mhvmsect.tree_whole_part', 'cmdInsertTreeWholePart', ['Mhvmsect.tree_whole_part']),
        I(P+'EditInsrSectTrpc', 'Mhvmsect.tree_parent_child', 'cmdInsertTreeParentChild', ['Mhvmsect.tree_parent_child']),
        I(P+'EditInsrSectDong', 'Mhvmsect.doing', 'cmdInsertDoing', ['Mhvmmenu.doing//sect//insert//edit', 'Mhvmmenu.edit/insert/sect/doing']),
      ]),
      I(P+'EditInsrPara', 'Mhvminsr.para', None, fMenuNames('para', 'Mhvmpara', 'Mhvminsr.para'),
        ['it inserts paragraphs.'], [
        I(P+'EditInsrParaDsnm', 'Mhvmpara.description_and_name', 'cmdInsertParaDsnNam', ['Mhvmpara.description_and_name']),
        I(P+'EditInsrParaGenr', 'Mhvmpara.generic', 'cmdInsertParaGeneric', ['Mhvmmenu.generic//para//insert//edit']),
      ]),
      I(P+'EditInsrElmt', 'Mhvminsr.element', None, ['element-menu--of-Mcshvm!⇒Mhvmelmt'], [], [
        I(P+'EditInsrElmtAudo', 'Mhvmelmt.audio', 'cmdInsertAudio', ['Mhvmmenu.audio//element//insert//edit']),
      ]),
      I(P+'EditInsrLine', 'Mhvminsr.line', None, ['line-menu--of-Mcshvm!⇒Mhvmline'], [], [
        I(P+'EditInsrLineBrek', 'Mhvmline.break', 'cmdInsertLineBreak', ['Mhvmmenu.break//line//insert//edit']),
        I(P+'EditInsrLineKval', 'Mhvmline.key-value', 'cmdInsertLineKeyValue', ['Mhvmmenu.key-value//line//insert//edit']),
        I(P+'EditInsrLineSntc', 'Mhvmline.sentence', 'cmdInsertLineSentence', ['Mhvmmenu.sentence//line//insert//edit']),
      ]),
      I(P+'EditChar', 'Mhvminsr.character', None,
        ['+character-menu--of-Mcshvm!⇒Mhvmchar', '+Mhvmchar!=character-menu--of-Mcshvm', '+Mhvminsr.character!⇒Mhvmchar', '~Mhvmedit.Character!⇒Mhvmchar'],
        ['it inserts a-character at the-cursor.'], [
        I(P+'EditCharArw1', 'Mhvmchar.arrow_1 ⭢', 'cmdCharArrow1', ['Mhvmchar.arrow_1'], ['it inserts the-arrow ⭢.']),
        I(P+'EditCharArw2', 'Mhvmchar.arrow_2 ⇒', 'cmdCharArrow2', ['Mhvmchar.arrow_2'], ['it inserts the-arrow ⇒.']),
        I(P+'EditCharHtgt', 'Mhvmchar.html_gt', 'cmdCharHtmlGt', ['Mhvmchar.html_gt'], ['it inserts the-html entity &amp;gt; (&gt;).']),
        I(P+'EditCharHtlt', 'Mhvmchar.html_lt', 'cmdCharHtmlLt', ['Mhvmchar.html_lt'], ['it inserts the-html entity &amp;lt; (&lt;).']),
        I(P+'EditCharHtsp', 'Mhvmchar.html_nbsp', 'cmdCharHtmlNbsp', ['Mhvmchar.html_nbsp'], ['it inserts the-html entity &amp;nbsp; (no-break space).']),
        I(P+'EditCharHpmn', 'Mhvmchar.hitP_Main !⇒', 'cmdCharHitpMain', ['Mhvmchar.hitP_Main'], ['it inserts the-hitP main-name mark !⇒.']),
      ]),
    ]),
    I(P+'EditInhr', 'Mhvmedit.inheritance', None, fMenuNames('inheritance', 'Mhvminhr', 'Mhvmedit.inheritance'),
      ['it edits the-inherited attributes of the-concept of the-clicked line, with dirValid/inheritEdit.mjs.',
       'its groups: numbering (renumber … reorder) | doing (generalize … rename) | going (go-generic … list-inherited).'], [
      I(P+'EditInhrRnum', 'Mhvminhr.renumber', 'cmdInhRenumber', ['Mhvminhr.renumber']),
      I(P+'EditInhrNmow', 'Mhvminhr.number_own', 'cmdInhNumberOwn', ['Mhvminhr.number_own']),
      I(P+'EditInhrNmgn', 'Mhvminhr.number_from_generic', 'cmdInhNumberGen', ['Mhvminhr.number_from_generic']),
      I(P+'EditInhrLast', 'Mhvminhr.last_update', 'cmdInhLast', ['Mhvminhr.last_update']),
      I(P+'EditInhrRord', 'Mhvminhr.reorder', 'cmdInhReorder', ['Mhvminhr.reorder']),
      I(P+'EditInhrGnrl', 'Mhvminhr.generalize', 'cmdInhGeneralize', ['Mhvminhr.generalize']),
      I(P+'EditInhrSpcl', 'Mhvminhr.specialize', 'cmdInhSpecialize', ['Mhvminhr.specialize']),
      I(P+'EditInhrSpjn', 'Mhvminhr.specialize_join', 'cmdInhSpecializeJoin', ['Mhvminhr.specialize_join']),
      I(P+'EditInhrDlem', 'Mhvminhr.delete_empty', 'cmdInhDeleteEmpty', ['Mhvminhr.delete_empty']),
      I(P+'EditInhrRnam', 'Mhvminhr.rename', 'cmdInhRename', ['Mhvminhr.rename']),
      I(P+'EditInhrGogn', 'Mhvminhr.go_generic', 'cmdInhGoGeneric', ['Mhvminhr.go_generic']),
      I(P+'EditInhrGosp', 'Mhvminhr.go_specific', 'cmdInhGoSpecific', ['Mhvminhr.go_specific']),
      I(P+'EditInhrLsin', 'Mhvminhr.list_inherited', 'cmdInhShow', ['Mhvminhr.list_inherited']),
    ]),
    I(P+'EditLnrm', None, 'cmdRemoveLine', None, ['it removes the-clicked line.']),
  ]),
  I(P+'Frmt', None, None, None, ['it formats the-selected text: bold, color, url.'], [
    I(P+'FrmtBold', None, 'cmdBold', None, ['it makes the-selected text bold.']),
    I(P+'FrmtColr', None, None,
      ['+color-menu--of-Mcshvm!⇒Mhvmcolr', '+Mhvmcolr!=color-menu--of-Mcshvm', '~Mhvmfrmt.Color!⇒Mhvmcolr'],
      ['it colors the-selected text.'], [
      I(P+'FrmtColrBlue', 'Mhvmcolr.blue', 'cmdBlue', ['Mhvmcolr.blue'], ['it makes the-selected text blue.']),
      I(P+'FrmtColrGren', 'Mhvmcolr.green', 'cmdGreen', ['Mhvmcolr.green'], ['it makes the-selected text green.']),
      I(P+'FrmtColrRed', 'Mhvmcolr.red', 'cmdRed', ['Mhvmcolr.red'], ['it makes the-selected text red (clsColorRed).']),
    ]),
    I(P+'FrmtUrl', None, 'cmdUrl', None, ['it makes the-selected text a-link: it asks the-url.']),
  ]),
  I(P+'Vald', None, None, None, ['it validates with dirValid/createMcsh.mjs: a-concept, a-file, a-directory, the-worldview or a-list.'], [
    I(P+'ValdCnpt', 'Mhvmmenu.validate_concept', 'cmdValidConcept', ['Mhvmmenu.validate_concept']),
    I(P+'ValdCnptRule', 'Mhvmmenu.validate_concept_with_rule', 'cmdValidConceptRule', ['Mhvmmenu.validate_concept_with_rule']),
    I(P+'ValdFile', None, 'cmdValidCurrent', None),
    I(P+'ValdFileRule', None, 'cmdValidRule', None),
    I(P+'ValdDir', 'Mhvmmenu.validate_directory', 'cmdValidDir', ['Mhvmmenu.validate_directory']),
    I(P+'ValdDirRule', 'Mhvmmenu.validate_directory_with_rule', 'cmdValidDirRule', ['Mhvmmenu.validate_directory_with_rule']),
    I(P+'ValdWrld', 'Mhvmmenu.validate_worldview', 'cmdValidWorld', ['Mhvmmenu.validate_worldview']),
    I(P+'ValdWrldRule', 'Mhvmmenu.validate_worldview_with_rule', 'cmdValidWorldRule', ['Mhvmmenu.validate_worldview_with_rule']),
    I(P+'ValdList', 'Mhvmmenu.validate_list', 'cmdValidList', ['Mhvmmenu.validate_list']),
    I(P+'ValdListRule', 'Mhvmmenu.validate_list_with_rule', 'cmdValidListRule', ['Mhvmmenu.validate_list_with_rule']),
  ]),
]

# every menu command once
aCmdTree = []
def fCmds(ao):
    for o in ao:
        if o['sCmd']: aCmdTree.append(o['sCmd'])
        fCmds(o['aoChild'])
fCmds(aoTree)
assert sorted(aCmdTree) == sorted(aCmdMenu), (set(aCmdMenu) ^ set(aCmdTree))

ooKind = {'mcs': 'shown only for a-Mcs file.', 'edit': 'shown only for an-editable (Mcs or Hitp) file.'}
def fDsnLines(o):
    a = list(o['aDsn'])
    sC = o['sCmd']
    if sC and oTip.get(sC): a.insert(0, oTip[sC] + '.')
    if sC and oKbd.get(sC): a.append('shortcut: ' + fKbd(oKbd[sC]) + '.')
    if sC and oKind.get(sC): a.append(ooKind[oKind[sC]])
    return a

aOut = []
def fWrite(o, nLevel):
    sId = o['sId']
    sDsnOld, sNamOld = fPara(sId, 'dsn'), fPara(sId, 'nam')
    aHeadOld = re.search(r'<h\d id="%sH\d">([^\n]*)' % re.escape(sId), sOld)
    sHead = o['sHead'] or aHeadOld.group(1)
    h = 'h%d' % nLevel
    aOut.append(f'  <section id="{sId}">')
    aOut.append(f'  <{h} id="{sId}H{nLevel}">{sHead}')
    aOut.append(f'    </{h}>')
    aNew = fDsnLines(o)
    if sDsnOld:
        aL = sDsnOld.split('\n')
        aKeep = [s for s in aL if s.strip() not in ('<br>·', '<br>· ')]
        sBody = '\n'.join(aKeep)
        sBody = sBody.replace('shortcut: Ctrl+Alt+P V V.', 'shortcut: Ctrl+Alt+V F F.')
        aAdd = [s for s in aNew if s not in sBody and not (s.startswith('shortcut:') and 'shortcut:' in sBody)]
        # an-own old description: the-tooltip is NOT added again
        if any(s.strip().startswith('<br>· ') for s in aKeep): aAdd = [s for s in aAdd if s != oTip.get(o['sCmd'] or '', '') + '.']
        aKeep2 = sBody.split('\n')
        aOut.extend(aKeep2[:-1] + [f'    <br>· {s}' for s in aAdd] + aKeep2[-1:])
    else:
        aOut.append(f'  <p id="{sId}dsn">description::')
        aOut.append(f'    <br>× Mcsh-creation: {{{sDate}}}')
        aOut.extend(f'    <br>· {s}' for s in aNew)
        aOut.append(f'    <a class="clsHide" href="#{sId}dsn"></a></p>')
    if sNamOld:
        aL = sNamOld.split('\n')
        for sN in o['aName'] or []:
            if sN.startswith('+'):   # an-added name, before the-close
                aL.insert(len(aL) - 1, f'    <br>* McshEngl.{sN[1:]},')
            elif sN.startswith('~'):  # an-old name gets a-target
                sBase = sN[1:].split('!')[0]
                aL = [f'    <br>* McshEngl.{sN[1:]},' if s.strip() == f'<br>* McshEngl.{sBase},' else s for s in aL]
        # the-added names first, then the-old ones (a-main-name first)
        aOut.extend(aL)
    else:
        aOut.append(f'  <p id="{sId}nam">name::')
        aOut.extend(f'    <br>* McshEngl.{sN},' for sN in o['aName'])
        aOut.append(f'    <a class="clsHide" href="#{sId}nam"></a></p>')
    for oC in o['aoChild']:
        aOut.append('')
        fWrite(oC, nLevel + 1)
    aOut.append('  </section>')

# the-root section: its head and paras as they are
aRoot = sOld.split('\n')
nFirstChild = next(i for i, s in enumerate(aRoot) if i > 0 and s.startswith('  <section id='))
aOut.extend(aRoot[:nFirstChild])
for nI, o in enumerate(aoTree):
    if nI: aOut.append('')
    fWrite(o, 4)
aOut.append('  </section>')
sNew = '\n'.join(aOut)

# every old id still there, every new id once in the-file
aIdOld = re.findall(r'id="([^"]+)"', sOld)
for sId in aIdOld: assert f'id="{sId}"' in sNew or re.search(r'H\d$', sId), sId
sTextNew = sText[:nS] + sNew + sText[nE:]
aIdAll = re.findall(r'\bid="([^"]+)"', sTextNew)
aDup = sorted({s for s in aIdAll if aIdAll.count(s) > 1})
assert not aDup, aDup
sTextNew = sTextNew.replace('(McshTchInf000009.1-98-0.2026-11-25)', '(McshTchInf000009.1-99-0.2026-11-26)', 1)
if '--write' in sys.argv:
    open(sPath, 'w', encoding='utf8', newline='').write(sTextNew)
    print('written')
else:
    open(sys.argv[1] if len(sys.argv) > 1 else 'menuNew.html', 'w', encoding='utf8', newline='').write(sNew)
print(len(aCmdTree), 'commands;', sNew.count('<section'), 'sections')
