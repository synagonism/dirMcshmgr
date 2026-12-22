'use strict';
/*
 * Mcsh-visual-manager — a-visual-editor for Mcs*.last.html and Hitp*.last.html files.
 *
 * The editor is a VS Code custom editor that looks like a browser: an address bar
 * with back / forward / reload and a "..." overflow menu (File → Save; Format →
 * Bold, Color, Url), hosting an <iframe> that renders the page from the LOCAL
 * SERVER (so it looks exactly like the live site). A bridge served with the page
 * (Mcsmgr/mcsh-visual/src/mMcshVisual.js, loaded only when the URL carries ?mcshv=1) makes the
 * whole page editable and reports each change as (id, ordinal, text/markup).
 *
 * Editing model ("full", not surgical): every reported change is mirrored into
 * the in-memory document immediately (kept dirty, unsaved). On Save the ENTIRE
 * document is re-serialised to the canonical 2/4-space Mcsh format (format.js)
 * and written to disk; the iframe then reloads to show the canonical page.
 */

const vscode = require('vscode');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const moModel = require('./src/mModel');
const moFormat = require('./src/mFormat');
const moRelInsert = require('./src/mRelInsert');
const fFormat = moFormat.fFormat;

const sViewType = 'mcshv.editorVisual';
/** Uris that currently have a Mcsh-visual-manager editor open (so we reformat on save). */
const oSetUriManaged = new Set();
/** Uris mid-save: the canonical-format edit is ours, so don't treat it as external. */
const oSetUriSaving = new Set();
/** Cached parse of the user's keybindings.json (re-read when its mtime changes). */
let oShortcutsCache = { path: '', mtimeMs: -1, list: [] };
/** fsPath of the file currently shown in the active Mcsh-visual-manager editor (for ${command:mcshv.currentFile}). */
let sVisualFile = '';
/** The-#id of the-URL bar of the-active Mcsh-visual-manager editor ('' = none): the-concept of validate-concept. */
let sHashVisual = '';
/** OUTPUT: the-#id of a-URL, without '#', decoded; '' when none. */
const fHashOfHref = (sHrefIn) => {
  const nHash = String(sHrefIn || '').indexOf('#');
  if (nHash < 0) return '';
  try { return decodeURIComponent(sHrefIn.slice(nHash + 1)); } catch (oErr) { return sHrefIn.slice(nHash + 1); }
};
/** Navigate fn of the most-recently-active open Mcsh-visual-manager editor (null = none open). */
let fNavigateVisual = null;
// it reloads the-active visual editor (after files are written on disk, e.g. edit/inheritance)
let fReloadVisual = null;
/** Make-sect-file fn of the most-recently-active open Mcsh-visual-manager editor (null = none open). */
let fMakeSectVisual = null;

function fActivate(context) {
  const oProvider = fCreateProvider(context);
  context.subscriptions.push(
    vscode.window.registerCustomEditorProvider(sViewType, oProvider, {
      webviewOptions: { retainContextWhenHidden: true },
      supportsMultipleEditorsPerDocument: false,
    })
  );
  // Open oUri as a source text editor in column One; when nLine > 0, put the cursor
  // at that 1-based line and scroll it into view. Reused by mcshv.open, openByCode
  // and openByCodeOnly.
  const fRevealSource = async (oUri, nLine) => {
    const oEd = await vscode.window.showTextDocument(oUri, { viewColumn: vscode.ViewColumn.One, preview: false });
    if (nLine > 0 && oEd) {
      const oPos = new vscode.Position(Math.max(0, nLine - 1), 0);
      oEd.selection = new vscode.Selection(oPos, oPos);
      oEd.revealRange(new vscode.Range(oPos, oPos), vscode.TextEditorRevealType.InCenter);
    }
    return oEd;
  };
  context.subscriptions.push(
    vscode.commands.registerCommand('mcshv.open', async (uri, nLine) => {
      const oTarget = uri || (vscode.window.activeTextEditor && vscode.window.activeTextEditor.document.uri);
      if (!oTarget) return;
      // Left column: the raw source text editor (positioned at nLine when given).
      await fRevealSource(oTarget, nLine);
      // Right column: the visual custom editor, which receives focus (default).
      await vscode.commands.executeCommand('vscode.openWith', oTarget, sViewType, {
        viewColumn: vscode.ViewColumn.Beside,
      });
      // Give the visual (right) 60% of the width, source (left) 40%.
      try {
        await vscode.commands.executeCommand('vscode.setEditorLayout', {
          orientation: 0, // side-by-side columns
          groups: [{ size: 0.39 }, { size: 0.61 }],
        });
      } catch (e) { /* layout is best-effort */ }
    })
  );
  // Task variables: ${command:mcshv.currentFile[Dirname|Basename]} resolve to the file the
  // Mcsh-visual-manager editor is currently showing (its navigated activeDoc) — because a task's
  // ${file} resolves from the active editor, which for the custom editor stays the ORIGINAL
  // bound document even after you navigate. Falls back to the active text editor when one
  // is focused, so the commands behave like ${file} outside the visual editor.
  const fTaskFile = () => {
    const oEd = vscode.window.activeTextEditor;
    const s = (oEd && oEd.document && oEd.document.uri.scheme === 'file') ? oEd.document.uri.fsPath : sVisualFile;
    // Match ${file}: on Windows VS Code's ${file} yields an UPPERCASE drive letter, but
    // uri.fsPath yields lowercase — and consumers (mNamidxFile.mjs) strip a hardcoded
    // 'C:/…/dirMcsh/' prefix case-sensitively, so uppercase the drive to stay a drop-in.
    return s.replace(/^([a-z]):/, (sM, sD) => sD.toUpperCase() + ':');
  };
  // ${command:mcshv.currentWorldview}: worldview ROOT of the current file — the
  // nearest ancestor folder holding a `dirNamidx` (every worldview has one). Lets a
  // task's cwd track the open file's worldview instead of ${workspaceFolder}, so the
  // manager scripts (which read/write dirNamidx/, dirManager/, Mcshqnt.root.json
  // relative to process.cwd()) work from any worldview in a multi-root workspace.
  const fTaskWorldview = () => {
    const s = fTaskFile();
    if (!s) return '';
    let sDir = path.dirname(s);
    const sStop = path.parse(sDir).root;
    for (;;) {
      try { if (fs.existsSync(path.join(sDir, 'dirNamidx'))) return sDir; } catch (e) { /* skip */ }
      const sUp = path.dirname(sDir);
      if (sUp === sDir || sDir === sStop) break;
      sDir = sUp;
    }
    return fWorldviewRoot(s, path.basename(s).replace(/\.last\.html$/i, ''));  // heuristic fallback
  };
  context.subscriptions.push(
    vscode.commands.registerCommand('mcshv.currentFile', () => fTaskFile()),
    vscode.commands.registerCommand('mcshv.currentFileDirname', () => { const s = fTaskFile(); return s ? path.dirname(s) : ''; }),
    vscode.commands.registerCommand('mcshv.currentFileBasename', () => { const s = fTaskFile(); return s ? path.basename(s) : ''; }),
    vscode.commands.registerCommand('mcshv.currentWorldview', () => fTaskWorldview())
  );
  // Double-click on a relation-line of a Mcsh source ("* Mcs'attribute,", "* Mcs:generic,"…)
  // inserts its findings after the line, like the browser (mMcsh2.js fSptrInsert).
  // VS Code has no double-click event, so: an empty mouse-selection followed quickly
  // by a whole-word mouse-selection around it.
  let oLastClick = { sUri: '', oPos: null, nTime: 0 };
  const fWholeWord = (oEd, oSel) => {
    const sSep = vscode.workspace.getConfiguration('editor', oEd.document.uri).get('wordSeparators') || '';
    const fIsSep = c => !c || /\s/.test(c) || sSep.indexOf(c) >= 0;
    const sLine = oEd.document.lineAt(oSel.start.line).text;
    const sWord = sLine.slice(oSel.start.character, oSel.end.character);
    return !Array.from(sWord).some(fIsSep)
      && fIsSep(sLine[oSel.start.character - 1]) && fIsSep(sLine[oSel.end.character]);
  };
  context.subscriptions.push(vscode.window.onDidChangeTextEditorSelection((e) => {
    if (e.kind !== vscode.TextEditorSelectionChangeKind.Mouse || e.selections.length !== 1) return;
    const oEd = e.textEditor, oDoc = oEd.document, oSel = e.selections[0];
    const sUri = oDoc.uri.toString();
    if (oSel.isEmpty) { oLastClick = { sUri, oPos: oSel.active, nTime: Date.now() }; return; }
    const bDouble = oLastClick.sUri === sUri && oLastClick.oPos && oSel.isSingleLine
      && Date.now() - oLastClick.nTime <= 500 && oSel.contains(oLastClick.oPos);
    oLastClick = { sUri: '', oPos: null, nTime: 0 };
    if (!bDouble || !fWholeWord(oEd, oSel)) return;
    if (oDoc.uri.scheme !== 'file' || !/^Mcsh.*\.last\.html$/i.test(path.basename(oDoc.uri.fsPath))) return;
    const oLine = oDoc.lineAt(oSel.start.line);
    const sEol = oDoc.eol === vscode.EndOfLine.CRLF ? '\r\n' : '\n';
    // 'search_for:X.': insert '===' and the-names that begin with X
    const sTerm = moRelInsert.fSearchFor(oLine.text);
    if (sTerm) {
      if (oLine.lineNumber + 1 < oDoc.lineCount && /^\s*<br>===/.test(oDoc.lineAt(oLine.lineNumber + 1).text)) {
        vscode.window.setStatusBarMessage('Mcsh: search results are already under this line.', 4000);
        return;
      }
      let sRootS = path.dirname(oDoc.uri.fsPath);
      while (!fs.existsSync(path.join(sRootS, 'dirNamidx'))) {
        const sUp = path.dirname(sRootS);
        if (sUp === sRootS) { vscode.window.showWarningMessage('Mcsh: no dirNamidx above this file.'); return; }
        sRootS = sUp;
      }
      let aFound;
      try { aFound = moRelInsert.fSearchLines(sRootS, sTerm); } catch (oErr) {
        vscode.window.showWarningMessage('Mcsh: name-index read failed: ' + oErr.message);
        return;
      }
      const sIndentS = oLine.text.match(/^\s*/)[0];
      oEd.edit((oB) => oB.insert(oLine.range.end, ['==='].concat(aFound).map(s => sEol + sIndentS + '<br>' + s).join('')));
      return;
    }
    // a '!@' reference-line goes to its target, like openByCodeOnly
    const sRef = moRelInsert.fRefOfLine(oLine.text);
    if (sRef) {
      const sCur = oDoc.uri.fsPath;
      const { sPath, nLine } = fResolveCode(sRef, sCur, path.basename(sCur).replace(/\.last\.html$/i, ''));
      // after the-mouse-up: a-held mouse would pull a-same-file selection back to the-click
      if (sPath) setTimeout(() => fRevealSource(vscode.Uri.file(sPath), nLine), 300);
      return;
    }
    // a-link '<a href="../dirX/McshX.last.html#idY">' under the-cursor goes to its concept, like '!@'
    const sHref = moRelInsert.fLinkAt(oLine.text, oSel.start.character);
    if (sHref) {
      const { sPath, nLine } = fResolveHref(sHref, oDoc.uri.fsPath, oDoc.getText());
      if (sPath) setTimeout(() => fRevealSource(vscode.Uri.file(sPath), nLine), 300);
      return;
    }
    // the-paragraph: the-head 'McshEngl.X:generic' of a-generic-tree:: gives X'attributeChain
    const sParaId = moRelInsert.fParaIdAt(oDoc.getText().split(/\r?\n/), oLine.lineNumber);
    const oTrig = moRelInsert.fTrigger(oLine.text, sParaId);
    if (!oTrig) return;
    const sGeneric = moRelInsert.fGenericName(oLine.text);
    if (oLine.lineNumber + 1 < oDoc.lineCount && /^\s*<br>(---|\* ===)/.test(oDoc.lineAt(oLine.lineNumber + 1).text)) {
      vscode.window.setStatusBarMessage('Mcsh: findings are already under this line.', 4000);
      return;
    }
    let sRoot = path.dirname(oDoc.uri.fsPath);
    while (!fs.existsSync(path.join(sRoot, 'dirNamidx'))) {
      const sUp = path.dirname(sRoot);
      if (sUp === sRoot) { vscode.window.showWarningMessage('Mcsh: no dirNamidx above this file.'); return; }
      sRoot = sUp;
    }
    const sIndent = oLine.text.match(/^\s*/)[0];
    // an-open document may hold unsaved text
    const fPageText = (sPath) => {
      const oOpen = vscode.workspace.textDocuments.find((oD) => oD.uri.scheme === 'file' && oD.uri.fsPath.toLowerCase() === sPath.toLowerCase());
      return oOpen ? oOpen.getText() : fs.readFileSync(sPath, 'utf8');
    };
    let aLine;
    try {
      // '...entity:genericChain' (the-old '...entity:generic') of a-generic-tree: the-generic-chain up to entity
      const aChain = /\*\s*\.\.\.entity:generic(Chain)?\b/.test(oLine.text)
        ? moRelInsert.fGntrChain(sRoot, path.basename(oDoc.uri.fsPath).replace(/\.last\.html$/i, ''),
            oDoc.getText().split(/\r?\n/), oLine.lineNumber, fPageText)
        : null;
      if (aChain) {
        aLine = aChain.map(s => sIndent + '<br>' + s);
      } else if (oTrig.sWord === 'genericChain') {
        // X:genericChain (01_attribute): the-chain up to entity per generic, as '...entity:genericChain'
        const aBody = moRelInsert.fGenericChain(sRoot, oTrig.sFmmn, fPageText);
        aLine = ['---'].concat(aBody).map(s => sIndent + '<br>' + s);
      } else if (oTrig.sWord === 'attributeChain') {
        // X'attributeChain (and the-head of generic-tree::): own + inherited per generic up to entity
        const aBody = moRelInsert.fAttrChain(sRoot, oTrig.sFmmn, fPageText);
        aLine = ['---'].concat(aBody.length ? aBody : ['* ?? (no finding)']).map(s => sIndent + '<br>' + s);
      } else if (['attribute', 'attributeInherited', 'attributeOwn'].includes(oTrig.sWord)) {
        // by the-number-space, as the-site: X'attribute (and X'NN_last_own): own + inherited, then the-others;
        //   X'attributeInherited (and X'NN_last_inherited): only the-inherited; X'attributeOwn: only the-own,
        //   "--- 19 join = 14 inherited, 5 own"; the-first line '--- ..' IS the-separator
        const sMode = { attribute: '', attributeInherited: 'inh', attributeOwn: 'own' }[oTrig.sWord];
        aLine = moRelInsert.fAttrFlat(sRoot, oTrig.sFmmn, fPageText, sMode).map(s => sIndent + '<br>' + s);
      } else if (sGeneric) {
        // '* X:generic,' is a-generic: insert the-generics of its generic-tree;
        // only the-head 'McshEngl.X:generic' lists from the-name-index
        const sTarget = moRelInsert.fNameRef(sRoot, sGeneric);
        if (!sTarget) { vscode.window.showWarningMessage('Mcsh: name “' + sGeneric + '” is not in the name-index.'); return; }
        const [sCode, sId] = sTarget.split('#');
        const sCur = oDoc.uri.fsPath;
        const { sPath } = fResolveCode(sCode, sCur, path.basename(sCur).replace(/\.last\.html$/i, ''));
        if (!sPath) return;
        const aBody = moRelInsert.fGenericsOfTree(fPageText(sPath), sId);
        aLine = ['---'].concat(aBody.length ? aBody : ['* ?? (no finding)']).map(s => sIndent + '<br>' + s);
      } else {
        aLine = moRelInsert.fFormatLines(moRelInsert.fFindRelated(sRoot, oTrig), sIndent);
      }
    } catch (oErr) {
      vscode.window.showWarningMessage('Mcsh: name-index read failed: ' + oErr.message);
      return;
    }
    oEd.edit((oB) => oB.insert(oLine.range.end, aLine.map(s => sEol + s).join('')));
  }));
  // Open a McsHitp page BY CODE: prompt a Mcs-code prefilled with the current file's
  // code, resolve it to dir<Cat>/<code>.last.html (Hitp → dir<Cat>/dirHitp/…) and open
  // it in Mcsh-visual-manager (source + visual). Works from the visual editor and from a raw
  // .last.html text editor (bound to Ctrl+Alt+P O in the user's keybindings).
  // Prompt for a Mcs-code (prefilled with the current file's code), optionally with a
  // trailing `:<line>` (e.g. McsCor000001:59), and resolve it to a
  // dir<Cat>/<code>.last.html path. Returns { sPath, nLine } — sPath '' when cancelled
  // or unresolved (a warning is shown for the latter), nLine 0 when no line was typed.
  // Shared by openByCode (source + visual) and openByCodeOnly (source text editor alone).
  const fPromptResolveCode = async () => {
    // Current McsHitp file (if any) — used only to prefill the prompt and as the
    // first root candidate. Absent when invoked cold (e.g. from index.html), which
    // is fine: the prompt opens empty and the root is inferred from the workspace.
    const oEd = vscode.window.activeTextEditor;
    const sCur = (oEd && oEd.document.uri.scheme === 'file' && /\.last\.html$/i.test(oEd.document.uri.fsPath))
      ? oEd.document.uri.fsPath : sVisualFile;
    const sCurCode = sCur ? path.basename(sCur).replace(/\.last\.html$/i, '') : '';
    const sInput = await vscode.window.showInputBox({
      prompt: 'Open McsHitp file by code (optionally :line or #id)',
      placeHolder: 'e.g. McsCor000001:59, McshLag000003#idInfHmnBrn, HitpStnEcon000',
      value: sCurCode,
      valueSelection: sCurCode ? [0, sCurCode.length] : undefined,
    });
    if (!sInput) return { sPath: '', nLine: 0, sId: '' };
    return fResolveCode(sInput, sCur, sCurCode);
  };
  // Resolve 'code', 'code:<line>' or 'code#<id>' to { sPath, nLine, sId }. Shared by the
  // prompt above and the double-click on a '!@' reference-line.
  const fResolveCode = (sInput, sCur, sCurCode) => {
    // Split off a trailing `:<line>`, then a trailing `#<id>`, BEFORE stripping
    // `.last.html`, so `code:59`, `code.last.html:59`, `code#idX` and
    // `code.last.html#idX` all parse.
    let sRaw = sInput.trim();
    let nLine = 0;
    const oMLine = sRaw.match(/:(\d+)\s*$/);
    if (oMLine) { nLine = parseInt(oMLine[1], 10); sRaw = sRaw.slice(0, oMLine.index); }
    let sId = '';
    const oMId = sRaw.match(/#([^#\s]+)\s*$/);
    if (oMId) { sId = oMId[1]; sRaw = sRaw.slice(0, oMId.index); }
    const sCode = sRaw.replace(/\.last\.html$/i, '');
    // Resolve across candidate roots: fast deterministic path first, recursive
    // search as the safety net. Handles the cold start (no current file).
    const aRoots = fRootCandidates(sCur, sCurCode);
    let sPath = '';
    for (const sRoot of aRoots) { const p = fPathForCode(sRoot, sCode); if (p && fs.existsSync(p)) { sPath = p; break; } }
    if (!sPath) for (const sRoot of aRoots) { const p = fSearchByCode(sRoot, sCode); if (p) { sPath = p; break; } }
    if (!sPath) { vscode.window.showWarningMessage('Mcsh-visual-manager: no file for code “' + sCode + '”.'); return { sPath: '', nLine: 0, sId: '' }; }
    // `#<id>` → the 1-based line of the element carrying id="<id>" (overrides `:line`).
    if (sId) {
      let sText = '';
      try { sText = fs.readFileSync(sPath, 'utf8'); } catch (e) { /* unreadable → no line */ }
      const rId = new RegExp('\\bid=["\']' + sId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '["\']');
      const oMatch = rId.exec(sText);
      if (oMatch) nLine = sText.slice(0, oMatch.index).split('\n').length;
      else vscode.window.showWarningMessage('Mcsh-visual-manager: id “' + sId + '” not found in ' + path.basename(sPath) + '.');
    }
    return { sPath, nLine, sId };
  };
  context.subscriptions.push(
    vscode.commands.registerCommand('mcshv.openByCode', async () => {
      const { sPath, nLine, sId } = await fPromptResolveCode();
      if (!sPath) return;
      // A visual editor is open → reuse its single tab: navigate its iframe (the
      // bridge `nav` retargets the edit doc + source pane). Else open a fresh pair.
      const sUrl = fNavigateVisual ? fDisplayUrlForPath(sPath) : '';
      if (fNavigateVisual && sUrl) {
        fNavigateVisual(sId ? sUrl + '#' + sId : sUrl);
        if (nLine > 0) await fRevealSource(vscode.Uri.file(sPath), nLine);  // position left source pane
      } else {
        await vscode.commands.executeCommand('mcshv.open', vscode.Uri.file(sPath), nLine);
      }
    })
  );
  // Open a McsHitp page BY CODE, source ONLY: resolve the code then open just the raw
  // .last.html text editor — no visual-manager pane. Because the custom editor is
  // contributed with priority "option" (not default), showTextDocument opens the
  // plain text editor. Bound to Ctrl+Alt+P O O in the user's keybindings.
  // From a file under dirMcshmgr/..., the code resolves in the sibling dirMcsh/ (fRootCandidates).
  context.subscriptions.push(
    vscode.commands.registerCommand('mcshv.openByCodeOnly', async () => {
      const { sPath, nLine } = await fPromptResolveCode();
      if (!sPath) return;
      await fRevealSource(vscode.Uri.file(sPath), nLine);   // nLine 0 → opens at top
    })
  );
  // Ctrl+Q in a-Mcsh source: the-selection (else the-word at the-cursor) is queried in the-English
  // name-index; its FIRST find opens in the-source, like the-'!@' double-click
  // (the-browser and the-visual Ctrl+Q preview the-same first find).
  context.subscriptions.push(
    vscode.commands.registerTextEditorCommand('mcshv.querySelection', (oEd) => {
      const oDoc = oEd.document, oSel = oEd.selection, sCur = oDoc.uri.fsPath;
      if (oDoc.uri.scheme !== 'file' || !/^Mcsh.*\.last\.html$/i.test(path.basename(sCur))) {
        vscode.window.setStatusBarMessage('Mcsh query: not a Mcsh source file.', 4000);
        return;
      }
      const sRaw = !oSel.isEmpty && oSel.isSingleLine ? oDoc.getText(oSel).trim()
        : moRelInsert.fWordAt(oDoc.lineAt(oSel.active.line).text, oSel.active.character);
      // an-'!@' reference ("@McshCor000002.last.html#idX"): its concept, as the-'!@' double-click
      const aRef = sRaw.match(/^@?((?:Mcsh|Mcs|Hitp)[A-Za-z]*\d+(?:\.last\.html)?(?:#\w+)?)$/);
      if (aRef) {
        const { sPath, nLine } = fResolveCode(aRef[1], sCur, path.basename(sCur).replace(/\.last\.html$/i, ''));
        if (sPath) setTimeout(() => fRevealSource(vscode.Uri.file(sPath), nLine), 0);
        return;
      }
      const sTerm = moRelInsert.fQueryClean(sRaw);
      if (!sTerm) { vscode.window.setStatusBarMessage('Mcsh query: select a name (or put the cursor on one).', 4000); return; }
      if (/^https?:\/\//i.test(sTerm)) { vscode.env.openExternal(vscode.Uri.parse(sTerm)); return; }
      let sRoot = path.dirname(sCur);
      while (!fs.existsSync(path.join(sRoot, 'dirNamidx'))) {
        const sUp = path.dirname(sRoot);
        if (sUp === sRoot) { vscode.window.showWarningMessage('Mcsh query: no dirNamidx above this file.'); return; }
        sRoot = sUp;
      }
      let oFind;
      try { oFind = moRelInsert.fQueryFirst(sRoot, sTerm); } catch (oErr) {
        vscode.window.showWarningMessage('Mcsh query: name-index read failed: ' + oErr.message);
        return;
      }
      if (!oFind) { vscode.window.setStatusBarMessage('Mcsh query: no name “' + sTerm + '” in the name-index.', 5000); return; }
      // the-index link is relative to the-worldview root: "dirCor/McshCor000002.last.html#idX"
      const { sPath, nLine } = fResolveHref(oFind.sUrl, path.join(sRoot, 'index.html'), '');
      if (!sPath) return;
      vscode.window.setStatusBarMessage('Mcsh query: ' + oFind.sName + ' → ' + oFind.sUrl.split('/').pop().replace('.last.html', ''), 6000);
      setTimeout(() => fRevealSource(vscode.Uri.file(sPath), nLine), 0);
    })
  );
  // Ctrl+Alt+F2 in a-Mcsh source (F2 there is rename): search an-English name. It prompts for the-name
  // (prefilled with the-selection | the-word at the-cursor), lists the-first 10 finds of the-name-index
  // (as Ctrl+Q finds them) and the-picked one opens in the-source, like the-'!@' double-click.
  // (The-browser and the-visual search English names with F2.)
  context.subscriptions.push(
    vscode.commands.registerTextEditorCommand('mcshv.searchNameEngl', async (oEd) => {
      const oDoc = oEd.document, oSel = oEd.selection, sCur = oDoc.uri.fsPath;
      if (oDoc.uri.scheme !== 'file' || !/\.last\.html$/i.test(sCur)) {
        vscode.window.setStatusBarMessage('Mcsh search: not a .last.html source file.', 4000);
        return;
      }
      let sRoot = path.dirname(sCur);
      while (!fs.existsSync(path.join(sRoot, 'dirNamidx'))) {
        const sUp = path.dirname(sRoot);
        if (sUp === sRoot) { vscode.window.showWarningMessage('Mcsh search: no dirNamidx above this file.'); return; }
        sRoot = sUp;
      }
      const sRaw = !oSel.isEmpty && oSel.isSingleLine ? oDoc.getText(oSel).trim()
        : moRelInsert.fWordAt(oDoc.lineAt(oSel.active.line).text, oSel.active.character);
      const sGuess = moRelInsert.fQueryClean(sRaw);
      const sInput = await vscode.window.showInputBox({
        prompt: 'Search an English name (the first 10 finds of the name-index)',
        placeHolder: 'e.g. system, Mcs\'time, concept',
        value: sGuess,
        valueSelection: [0, sGuess.length]
      });
      if (!sInput || !sInput.trim()) return;
      const sTerm = moRelInsert.fQueryClean(sInput);
      if (!sTerm) return;
      let aoFind;
      try { aoFind = moRelInsert.fQueryList(sRoot, sTerm, 10); } catch (oErr) {
        vscode.window.showWarningMessage('Mcsh search: name-index read failed: ' + oErr.message);
        return;
      }
      if (!aoFind.length) { vscode.window.showInformationMessage('Mcsh search: no name “' + sTerm + '” in the name-index.'); return; }
      const oPick = await vscode.window.showQuickPick(aoFind.map((oF) => ({
        label: oF.sName,
        description: oF.sUrl.split('/').pop().replace('.last.html', ''),
        oF
      })), {
        placeHolder: (aoFind[0].bExact ? '' : 'no exact name, names that begin with ') + '“' + sTerm + '”: ' +
          aoFind.length + (aoFind.length === 10 ? '+' : '') + ' finds — pick one to open its concept',
        matchOnDescription: true
      });
      if (!oPick) return;
      // the-index link is relative to the-worldview root: "dirCor/McshCor000002.last.html#idX"
      const { sPath, nLine } = fResolveHref(oPick.oF.sUrl, path.join(sRoot, 'index.html'), '');
      if (sPath) await fRevealSource(vscode.Uri.file(sPath), nLine);
    })
  );
  // Ctrl+Alt+V F F from a-source tab or the-visual's chrome: the-same as Valid → Validate-current.
  context.subscriptions.push(
    vscode.commands.registerCommand('mcshv.insertParaDsnNam', fInsertParaDsnNam),
    vscode.commands.registerCommand('mcshv.insertParaGeneric', fInsertParaGeneric),
    vscode.commands.registerCommand('mcshv.inhRenumber', () => fRunInheritSource('renumber')),
    vscode.commands.registerCommand('mcshv.inhNumberOwn', () => fRunInheritSource('number-own')),
    vscode.commands.registerCommand('mcshv.inhNumberGen', () => fRunInheritSource('number-generic')),
    vscode.commands.registerCommand('mcshv.inhLast', () => fRunInheritSource('last')),
    vscode.commands.registerCommand('mcshv.inhReorder', () => fRunInheritSource('reorder')),
    vscode.commands.registerCommand('mcshv.inhGeneralize', () => fRunInheritSource('generalize')),
    vscode.commands.registerCommand('mcshv.inhSpecialize', () => fRunInheritSource('specialize')),
    vscode.commands.registerCommand('mcshv.inhSpecializeJoin', () => fRunInheritSource('specialize-join')),
    vscode.commands.registerCommand('mcshv.inhDeleteEmpty', () => fRunInheritSource('delete-empty')),
    vscode.commands.registerCommand('mcshv.inhRename', () => fRunInheritSource('rename')),
    vscode.commands.registerCommand('mcshv.inhGoGeneric', () => fRunInheritSource('go-generic')),
    vscode.commands.registerCommand('mcshv.inhGoSpecific', () => fRunInheritSource('go-specific')),
    vscode.commands.registerCommand('mcshv.inhShow', () => fRunInheritSource('show')),
    vscode.commands.registerCommand('mcshv.insertTreeGenSpe', () => fInsertTree('gs')),
    vscode.commands.registerCommand('mcshv.insertTreeWholePart', () => fInsertTree('wp')),
    vscode.commands.registerCommand('mcshv.insertTreeParentChild', () => fInsertTree('pc')),
    vscode.commands.registerCommand('mcshv.insertDoing', fInsertDoing),
    vscode.commands.registerCommand('mcshv.insertLineBreak', () => fInsertLine('')),
    vscode.commands.registerCommand('mcshv.insertAudio', fInsertAudio),
    vscode.commands.registerCommand('mcshv.insertLineKeyValue', () => fInsertLine('× ')),
    vscode.commands.registerCommand('mcshv.insertLineSentence', () => fInsertLine('· ')),
    vscode.commands.registerCommand('mcshv.insertAttribute', () => fInsertAttrSource()),
    vscode.commands.registerCommand('mcshv.insertAttribute01', () => fInsertAttrSource('att01')),
    vscode.commands.registerCommand('mcshv.insertGeneric', () => fInsertGenSpeSource('gen')),
    vscode.commands.registerCommand('mcshv.insertSpecific', () => fInsertGenSpeSource('spe')),
    vscode.commands.registerCommand('mcshv.insertWhole', () => fInsertGenSpeSource('whl')),
    vscode.commands.registerCommand('mcshv.insertPart', () => fInsertGenSpeSource('prt')),
    vscode.commands.registerCommand('mcshv.insertParent', () => fInsertGenSpeSource('prn')),
    vscode.commands.registerCommand('mcshv.insertChild', () => fInsertGenSpeSource('chd')),
    vscode.commands.registerCommand('mcshv.validConcept', () =>
      fRunValidConcept((sIn) => vscode.window.setStatusBarMessage('Mcs: ' + sIn, 6000))),
    vscode.commands.registerCommand('mcshv.validConceptRule', () =>
      fRunValidRule((sIn) => vscode.window.setStatusBarMessage('Mcs: ' + sIn, 6000), 'concept')),
    vscode.commands.registerCommand('mcshv.validCurrent', () =>
      fRunValidCurrent((sIn) => vscode.window.setStatusBarMessage('Mcs: ' + sIn, 6000))),
    vscode.commands.registerCommand('mcshv.validRule', () =>
      fRunValidRule((sIn) => vscode.window.setStatusBarMessage('Mcs: ' + sIn, 6000))),
    vscode.commands.registerCommand('mcshv.validDir', () =>
      fRunValidRule((sIn) => vscode.window.setStatusBarMessage('Mcs: ' + sIn, 6000), 'dir', false)),
    vscode.commands.registerCommand('mcshv.validDirRule', () =>
      fRunValidRule((sIn) => vscode.window.setStatusBarMessage('Mcs: ' + sIn, 6000), 'dir')),
    vscode.commands.registerCommand('mcshv.validWorld', () =>
      fRunValidRule((sIn) => vscode.window.setStatusBarMessage('Mcs: ' + sIn, 6000), 'worldview', false)),
    vscode.commands.registerCommand('mcshv.validWorldRule', () =>
      fRunValidRule((sIn) => vscode.window.setStatusBarMessage('Mcs: ' + sIn, 6000), 'worldview')),
    vscode.commands.registerCommand('mcshv.validList', () =>
      fRunValidRule((sIn) => vscode.window.setStatusBarMessage('Mcs: ' + sIn, 6000), 'list', false)),
    vscode.commands.registerCommand('mcshv.validListRule', () =>
      fRunValidRule((sIn) => vscode.window.setStatusBarMessage('Mcs: ' + sIn, 6000), 'list'))
  );
  // file/version-major|minor|patch (CA+P V 1|2|3): the-<title> version +1, save, index DIR-LIST and upload
  context.subscriptions.push(
    vscode.commands.registerCommand('mcshv.versionMajor', () => fVersionBump('major')),
    vscode.commands.registerCommand('mcshv.versionMinor', () => fVersionBump('minor')),
    vscode.commands.registerCommand('mcshv.versionPatch', () => fVersionBump('patch'))
  );
  // Make the sect-concept of the address bar a McshFile-concept: only the visual editor
  // has an address bar, so without one we report.
  context.subscriptions.push(
    vscode.commands.registerCommand('mcshv.makeSectFile', () => {
      if (fMakeSectVisual) return fMakeSectVisual();
      vscode.window.showWarningMessage('Mcsh-visual-manager: open the visual editor, its address bar gives the sect-concept.');
    })
  );
  // Source -> Visual: when the active source tab becomes a different editable page
  // (e.g. closing a tab shifts focus to another Mcs/Hitp tab, or clicking one), the
  // open visual editor navigates to it — keeping the two panes mirrored. The reverse
  // (visual -> source) is already done by fOnNavigate's showTextDocument.
  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor((oEd) => {
      if (!oEd || oEd.document.uri.scheme !== 'file') return;   // focus moved into the visual (not a text editor)
      if (!fNavigateVisual) return;                             // no visual editor open
      const sFs = oEd.document.uri.fsPath;
      if (!/^(Mcs|Hitp).*\.last\.html$/i.test(path.basename(sFs))) return; // only editable pages
      const fNorm = (s) => (s || '').replace(/\\/g, '/').toLowerCase();
      if (fNorm(sFs) === fNorm(sVisualFile)) return;            // visual already shows it -> no loop
      const sUrl = fDisplayUrlForPath(sFs);
      if (sUrl) fNavigateVisual(sUrl);                          // visual follows the focused source tab
    })
  );
  // Canonicalise on EVERY save (File → Save, Ctrl+S, or programmatic) of a doc
  // that has a Mcsh-visual-manager editor open.
  context.subscriptions.push(
    vscode.workspace.onWillSaveTextDocument((e) => {
      const sUri = e.document.uri.toString();
      if (!oSetUriManaged.has(sUri)) return;
      oSetUriSaving.add(sUri);                     // the format edit below is ours, not external
      const sSrc = e.document.getText();
      const sOut = fFormat(sSrc);
      if (sOut === sSrc) return;
      const oFullRange = new vscode.Range(e.document.positionAt(0), e.document.positionAt(sSrc.length));
      e.waitUntil(Promise.resolve([vscode.TextEdit.replace(oFullRange, sOut)]));
    })
  );
}

/**
 * Build the custom-editor provider object. VS Code only needs an object with a
 * resolveCustomTextEditor(document, panel, token) method — no class required.
 * `context` is captured by the closure.
 */
function fCreateProvider(context) {
  /**
   * @param {vscode.TextDocument} document
   * @param {vscode.WebviewPanel} panel
   */
  const resolveCustomTextEditor = async (document, panel, _token) => {
    const oWebview = panel.webview;
    oWebview.options = { enableScripts: true, localResourceRoots: [context.extensionUri] };

    const sKey = document.uri.toString();
    oSetUriManaged.add(sKey);

    // The file currently being edited. Starts as the opened document, but the
    // visual is a browser: navigating (link-icon / URL bar) retargets this to the
    // page now shown, so edits/saves follow. `null` = a view-only page.
    let oActiveDoc = document;
    sVisualFile = document.uri.fsPath;           // seed ${command:mcshv.currentFile}
    panel.onDidChangeViewState(() => { if (panel.active) { if (oActiveDoc) sVisualFile = oActiveDoc.uri.fsPath; sHashVisual = fHashOfHref(sHrefCurrent); fNavigateVisual = fNavigate; fReloadVisual = fReloadFrame; fMakeSectVisual = fMakeSect; } });
    const oSetAddedKeys = new Set();             // docs we added to `oSetUriManaged` (cleanup on dispose)
    const sDocRootBase = fDocRootBase(document);

    const sUrl = fLocalhostUrl(document);
    oWebview.html = fBuildShell(oWebview, sUrl);

    let bSelfEditing = false;

    const fToChrome = (m) => oWebview.postMessage(Object.assign({ source: 'mcshv-host' }, m));
    const fSendIds = () => fToChrome({ type: 'ids', ids: oActiveDoc ? moModel.fCollectIds(oActiveDoc.getText()) : [] });
    const fStatus = (m) => fToChrome({ type: 'status', message: m });
    const fReloadFrame = () => fToChrome({ type: 'reload' });
    // Tell the chrome which file-kind is showing, so it shows/hides kind-tagged
    // menu items (e.g. File → Open only on Mcs pages).
    const fSendMenuKind = () => fToChrome({ type: 'menuKind', kind: fFileKind(oActiveDoc) });
    // Navigate THIS visual editor's iframe to another page (reuse the tab). The
    // resulting bridge `nav` retargets oActiveDoc + the source pane (fOnNavigate).
    const fNavigate = (sUrl) => { if (sUrl) fToChrome({ type: 'navigate', url: sUrl }); };
    fNavigateVisual = fNavigate;                 // this editor is the active one at resolve time
    fReloadVisual = () => fReloadFrame();

    // File → Open (and the Ctrl+Alt+P O chord): open a McsHitp page by code.
    const fOpenByCode = () => vscode.commands.executeCommand('mcshv.openByCode');
    // File → Index and upload (and Ctrl+Alt+P X U): run the workspace task that
    // name-indexes the current file and uploads the changed files.
    const fIndexUpload = () => vscode.commands.executeCommand('workbench.action.tasks.runTask', 'Index names of current-FILE and upload');
    // File → Index only (and Ctrl+Alt+P X O): name-index the current file, no upload.
    const fIndexOnly = () => vscode.commands.executeCommand('workbench.action.tasks.runTask', 'Index names ONLY of current-FILE');
    // File → New McsHitp (and Ctrl+Alt+P K N): run the task that creates a new page.
    const fNewFile = () => vscode.commands.executeCommand('workbench.action.tasks.runTask', 'Create new McsHitp file');
    // The address bar's URL, as the bridge last reported it (`nav` and `url` messages).
    let sHrefCurrent = '';
    // File → Make-sect-file (and Ctrl+Alt+P K F): the sect-concept of the address bar
    // becomes a new McshFile-concept. Asks like the 'Create new McsHitp file' task, runs
    // mMcshNew.mjs with the section to move, then navigates to the new file.
    const fMakeSect = async () => {
      const fReport = (sIn) => { vscode.window.showWarningMessage('Mcsh-visual-manager: ' + sIn); };
      if (!oActiveDoc) return fReport('this page is not an editable file.');
      const sFs = oActiveDoc.uri.fsPath;
      const sBase = path.basename(sFs);
      const nHash = sHrefCurrent.indexOf('#');
      const sId = nHash < 0 ? '' : decodeURIComponent(sHrefCurrent.slice(nHash + 1));
      const oSect = moModel.fFindSectConcept(oActiveDoc.getText(), sId);
      if (oSect.sWhy) return fReport(oSect.sWhy + '.');
      const sDir = path.basename(path.dirname(sFs));
      if (!/^Mcsh/.test(sBase) || !/^dir./.test(sDir)) return fReport(sBase + ' is not a Mcsh file of a dir<Cat>.');
      if (oActiveDoc.isDirty) await oActiveDoc.save();

      const oName = moModel.fParseNameFirst(oSect.sNameFirst);
      const fAsk = (sPrompt, sValue, bPassword) => vscode.window.showInputBox({ prompt: sPrompt, value: sValue, password: !!bPassword, ignoreFocusOut: true });
      const sInformal = oName.sInformal || await fAsk('Informal title, e.g. Ethereum--blockchain-net', oSect.sNameFirst.split('!')[0].trim());
      if (!sInformal) return;
      const sFmmn = oName.sFmmn || await fAsk('Formal short-name, e.g. Mcsmgr', oSect.sNameFirst.split('!')[0].trim());
      if (!sFmmn) return;
      const sIdNew = await fAsk('ID stem of the new file', sId);
      if (!sIdNew) return;
      const sAttrbase = await fAsk('Prefix for attribute Fmmns, e.g. Auto', sFmmn);
      if (!sAttrbase) return;
      // the-upload authenticates with the-ssh-key (<home>/.ssh/mcsh_upload).
      // Enter alone ⇒ no password, mSftp.mjs uses the-key; Esc ⇒ cancel.
      const sPassword = await fAsk('SFTP password — Enter alone to use the ssh-key', '', true);
      if (sPassword === undefined) return;

      // the worldview root, and the new file: its number as mMcshNew.mjs computes it
      const sRoot = path.dirname(path.dirname(sFs));
      let aPage = [];
      try { aPage = JSON.parse(fs.readFileSync(path.join(sRoot, 'SitePagesArr.json'), 'utf8')); }
      catch (oErr) { return fReport('cannot read SitePagesArr.json: ' + oErr.message); }
      const sDirShort = sDir.slice(3);
      const rPage = new RegExp('^Mcsh' + sDirShort + '[0-9]+\\.txt');
      const nFile = aPage.filter((aItem) => rPage.test(aItem[0])).length;
      const sFileNew = path.join(sRoot, sDir, 'Mcsh' + sDirShort + String(nFile).padStart(6, '0') + '.last.html');

      const oTask = new vscode.Task(
        { type: 'shell', task: 'Make-sect-file' }, vscode.TaskScope.Workspace, 'Make-sect-file', 'mcshv',
        new vscode.ShellExecution('node', ['../dirMcshmgr/mMcshNew.mjs', sDir, sInformal, sFmmn, sIdNew, sAttrbase, sDir + '/' + sBase, sId], { cwd: sRoot, env: sPassword ? { MCSH_SFTP_PASSWORD: sPassword } : {} })
      );
      const oExec = await vscode.tasks.executeTask(oTask);
      const oEnd = vscode.tasks.onDidEndTaskProcess((oEvt) => {
        if (oEvt.execution !== oExec) return;
        oEnd.dispose();
        if (oEvt.exitCode !== 0) return fReport('Make-sect-file failed, see the terminal.');
        const sUrl = fDisplayUrlForPath(sFileNew);
        if (sUrl) fNavigate(sUrl);
      });
    };
    fMakeSectVisual = fMakeSect;                 // this editor is the active one at resolve time

    // --- source <-> visual cursor sync ----------------------------------------
    // Flattened cores, cached per document version so cursor-move sync doesn't
    // re-parse the whole file each time.
    let oCoresCache = { version: -1, list: [] };
    const fCoresList = () => {
      if (oActiveDoc && oCoresCache.version !== oActiveDoc.version) {
        oCoresCache = { version: oActiveDoc.version, list: moModel.fFlattenCores(oActiveDoc.getText()) };
      }
      return oCoresCache.list;
    };
    // The left source is a real TextEditor (the custom editor isn't in this list).
    const fSourceEditor = () => vscode.window.visibleTextEditors.find(
      (ed) => oActiveDoc && ed.document.uri.toString() === oActiveDoc.uri.toString());
    let nSuppressSourceSyncUntil = 0;   // ignore selection events we cause ourselves
    let oSyncTimer = null;

    // The webview panel is bound to the ORIGINAL document, but after navigation we
    // edit a different `oActiveDoc`. So drive the tab title ourselves: show the file
    // now being edited, and — since the bound doc stays clean for navigated files —
    // prefix an unsaved marker when the navigated oActiveDoc is dirty. (For the
    // original file VS Code's own dirty dot still shows.)
    let bNavDirty = false;   // deterministic unsaved flag for the navigated oActiveDoc
    const fBaseName = (doc) => (doc ? doc.uri.path.split('/').pop() : '');
    const fIsNavigated = () => !!oActiveDoc && oActiveDoc.uri.toString() !== document.uri.toString();
    const fUpdateTitle = () => {
      panel.title = ((fIsNavigated() && bNavDirty) ? '● ' : '') + fBaseName(oActiveDoc || document);
    };

    // Mirror a bridge-reported change into the active document (unsaved). Returns ok.
    const fApplyReplace = async (msg, newText) => {
      if (!oActiveDoc) return false;
      const oLoc = moModel.fLocate(oActiveDoc.getText(), msg);
      if (!oLoc) return false;
      if (newText === oActiveDoc.getText().slice(oLoc.s, oLoc.e)) return true;
      const oRange = new vscode.Range(oActiveDoc.positionAt(oLoc.s), oActiveDoc.positionAt(oLoc.e));
      const oWe = new vscode.WorkspaceEdit();
      oWe.replace(oActiveDoc.uri, oRange, newText);
      bSelfEditing = true;
      const bOk = await vscode.workspace.applyEdit(oWe);
      bSelfEditing = false;
      if (bOk && fIsNavigated()) { bNavDirty = true; fUpdateTitle(); }   // mark visual tab unsaved
      return bOk;
    };

    // Valid → validate-concept (and Ctrl+Alt+V C C from the iframe)
    const fValidConcept = () => fRunValidConcept(fStatus);
    // Valid → validate-concept-with-rule (and Ctrl+Alt+V C R from the iframe)
    const fValidConceptRule = () => fRunValidRule(fStatus, 'concept');
    // Valid → Validate-current (and Ctrl+Alt+V F F from the iframe)
    const fValidCurrent = () => fRunValidCurrent(fStatus);
    // Valid → validate-file-with-rule
    const fValidRule = () => fRunValidRule(fStatus);
    // Valid → validate-directory (every rule)
    const fValidDir = () => fRunValidRule(fStatus, 'dir', false);
    // Valid → validate-directory-with-rule
    const fValidDirRule = () => fRunValidRule(fStatus, 'dir');
    // Valid → validate-worldview (every rule)
    const fValidWorld = () => fRunValidRule(fStatus, 'worldview', false);
    // Valid → validate-worldview-with-rule
    const fValidWorldRule = () => fRunValidRule(fStatus, 'worldview');
    // Valid → validate-list (every rule)
    const fValidList = () => fRunValidRule(fStatus, 'list', false);
    // Valid → validate-list-with-rule
    const fValidListRule = () => fRunValidRule(fStatus, 'list');

    // Retarget the edit file when the page navigates (bridge `nav` message).
    const fOnNavigate = async (href) => {
      sHrefCurrent = href || '';
      sHashVisual = fHashOfHref(sHrefCurrent);
      fToChrome({ type: 'setUrl', url: href });               // address bar
      const oUri = fPathFromUrl(href, sDocRootBase);
      if (oUri && fs.existsSync(oUri.fsPath)) {
        try {
          const oDoc = await vscode.workspace.openTextDocument(oUri);
          oActiveDoc = oDoc;
          sVisualFile = oUri.fsPath;                           // ${command:mcshv.currentFile} follows navigation
          bNavDirty = !!oDoc.isDirty;                          // fresh file's unsaved state
          const k = oUri.toString();
          oSetUriManaged.add(k); oSetAddedKeys.add(k);
          // Switch the LEFT source pane to the navigated file (keep focus on the visual).
          await vscode.window.showTextDocument(oUri, { viewColumn: vscode.ViewColumn.One, preserveFocus: true, preview: false });
          fSendIds();
          fToChrome({ type: 'shortcuts', list: fReadUserShortcuts() }); // auto-sync viewer chords
          fUpdateTitle();                                     // visual tab → navigated file name
          fSendMenuKind();                                    // menu adapts to Mcs/Hitp
          fStatus('editing ' + oUri.path.split('/').pop());
          return;
        } catch (e) { /* fall through to view-only */ }
      }
      oActiveDoc = null;                                      // external / not an editable Mcs page
      bNavDirty = false;
      fToChrome({ type: 'ids', ids: [] });
      fUpdateTitle();
      fSendMenuKind();                                        // view-only → hide kind-tagged items
      fStatus('view-only');
    };

    // Add / remove a <br> marker-line. Structural changes shift ordinals, so we
    // apply the surgical edit then save — canonicalising and reloading the frame
    // (via onDidSave) re-renders and re-annotates from one source of truth.
    const fApplyStructure = async (msg) => {
      if (!oActiveDoc) return false;
      const sText = oActiveDoc.getText();
      const nOff = moModel.fCoreStart(sText, msg);
      if (nOff == null) return false;
      let oEdit = null;
      if (msg.op === 'lineAfter') {
        const r = moModel.fBuildLineAfter(sText, nOff, msg.placeholder, msg.sMark);
        if (r) oEdit = { s: r.insertAt, e: r.insertAt, text: r.text };
      } else if (msg.op === 'audio') {
        const r = moModel.fBuildAudioAfter(sText, nOff);
        if (r) oEdit = { s: r.insertAt, e: r.insertAt, text: r.text };
      } else if (msg.op === 'lineDelete') {
        const r = moModel.fBuildLineDelete(sText, nOff);
        if (r) oEdit = { s: r.removeS, e: r.removeE, text: '' };
      } else if (msg.op === 'paraDsnNam') {
        // before the-line of the-clicked line's <p>
        const nP = sText.lastIndexOf('<p', nOff);
        const oPara = moModel.fBuildParaDsnNam(sText, sText.lastIndexOf('\n', nP) + 1, fDateToday());
        if (!oPara) { fStatus('no section above the clicked line'); return 'none'; }
        oEdit = { s: oPara.nAt, e: oPara.nAt, text: oPara.sInsert };
      } else if (msg.op === 'paraGeneric') {
        // after the-para of the-clicked line (moModel.fBuildParaGeneric)
        const oGen = moModel.fBuildParaGeneric(sText, nOff, path.basename(oActiveDoc.uri.fsPath).replace(/\.last\.html$/i, ''));
        if (oGen.sWhy) { fStatus(oGen.sWhy); return 'none'; }
        if (oGen.nAtExist != null) {
          fStatus('the generic-tree:: para exists');
          fToChrome({ type: 'gotoId', id: (sText.slice(oGen.nAtExist).match(/id="([^"]+)"/) || [])[1] });
          return 'none';
        }
        oEdit = { s: oGen.nAt, e: oGen.nAt, text: oGen.sInsert };
      } else if (msg.op === 'tree') {
        // the-automatic place in the-clicked line's concept (moModel.fBuildTree)
        const oTree = moModel.fBuildTree(sText, nOff, msg.sKind, fDateToday(), true,
          path.basename(oActiveDoc.uri.fsPath).replace(/\.last\.html$/i, ''));
        if (oTree.sWhy) { fStatus(oTree.sWhy); return 'none'; }
        if (oTree.nAtExist != null) {
          const sIdExist = (sText.slice(oTree.nAtExist).match(/id="([^"]+)"/) || [])[1];
          fStatus('the tree exists: #' + sIdExist);
          fToChrome({ type: 'gotoId', id: sIdExist });
          return 'none';
        }
        oEdit = { s: oTree.nAt, e: oTree.nAt, text: oTree.sInsert };
      } else if (msg.op === 'doing') {
        // the-DOING section of the-clicked line's concept (moModel.fBuildDoing)
        const oDoing = moModel.fBuildDoing(sText, nOff, fDateToday());
        if (oDoing.sWhy) { fStatus(oDoing.sWhy); return 'none'; }
        if (oDoing.nAtExist != null) {
          const sIdExist = (sText.slice(oDoing.nAtExist).match(/id="([^"]+)"/) || [])[1];
          fStatus('the DOING section exists: #' + sIdExist);
          fToChrome({ type: 'gotoId', id: sIdExist });
          return 'none';
        }
        oEdit = { s: oDoing.nAt, e: oDoing.nAt, text: oDoing.sInsert };
      }
      if (!oEdit) return false;
      const oRange = new vscode.Range(oActiveDoc.positionAt(oEdit.s), oActiveDoc.positionAt(oEdit.e));
      const oWe = new vscode.WorkspaceEdit();
      oWe.replace(oActiveDoc.uri, oRange, oEdit.text);
      bSelfEditing = true;
      const bOk = await vscode.workspace.applyEdit(oWe);
      bSelfEditing = false;
      if (bOk && fIsNavigated()) { bNavDirty = true; fUpdateTitle(); }
      return bOk;
    };

    const oChangeSub = vscode.workspace.onDidChangeTextDocument((e) => {
      if (!oActiveDoc || e.document.uri.toString() !== oActiveDoc.uri.toString()) return;
      fUpdateTitle();                        // reflect dirty on the visual tab (navigated files)
      if (bSelfEditing) return;              // our own live edit — iframe already shows it
      if (oSetUriSaving.has(e.document.uri.toString())) return; // our canonical-format-on-save edit
      if (e.contentChanges.length === 0) return;
      // Changed elsewhere (e.g. the raw editor). Refresh the id list; the iframe
      // still renders from disk, so only reload after it is saved.
      fSendIds();
    });

    const oSaveSub = vscode.workspace.onDidSaveTextDocument((doc) => {
      if (!oActiveDoc || doc.uri.toString() !== oActiveDoc.uri.toString()) return;
      oSetUriSaving.delete(doc.uri.toString());
      bNavDirty = false; fUpdateTitle();      // clear the unsaved marker on the visual tab
      fStatus('saved · ' + new Date().toLocaleTimeString());
      fReloadFrame();                         // reload re-renders + re-annotates from the written file
    });

    // Source -> visual: a cursor move in the source scrolls the visual to that core.
    const oSelSub = vscode.window.onDidChangeTextEditorSelection((e) => {
      if (!oActiveDoc || e.textEditor.document.uri.toString() !== oActiveDoc.uri.toString()) return;
      if (Date.now() < nSuppressSourceSyncUntil) return;             // our own programmatic move
      if (e.kind === vscode.TextEditorSelectionChangeKind.Command) return;
      const nOff = oActiveDoc.offsetAt(e.selections[0].active);
      if (oSyncTimer) clearTimeout(oSyncTimer);
      oSyncTimer = setTimeout(() => {
        const oHit = moModel.fCoreAtOffset(fCoresList(), nOff);
        if (oHit) fToChrome({ type: 'syncTo', id: oHit.id, ord: oHit.ord });
      }, 100);
    });

    const oMsgSub = oWebview.onDidReceiveMessage(async (msg) => {
      if (!msg) return;
      try {
        // --- messages from the browser chrome (address bar / ... menu) --------
        if (msg.source === 'mcshv-chrome') {
          switch (msg.type) {
            case 'ready': fToChrome({ type: 'setUrl', url: fDisplayUrl(document) }); fSendMenuKind(); break; // ids come from bridge `nav`
            case 'save': if (oActiveDoc) await oActiveDoc.save(); break;
            case 'open': fOpenByCode(); break;
            case 'indexUpload': fIndexUpload(); break;
            case 'indexOnly': fIndexOnly(); break;
            case 'versionMajor': await fVersionBump('major'); break;
            case 'versionMinor': await fVersionBump('minor'); break;
            case 'versionPatch': await fVersionBump('patch'); break;
            case 'newFile': fNewFile(); break;
            case 'makeSectFile': fMakeSect(); break;
            case 'validConcept': await fValidConcept(); break;
            case 'validConceptRule': await fValidConceptRule(); break;
            case 'validCurrent': await fValidCurrent(); break;
            case 'validRule': await fValidRule(); break;
            case 'validDir': await fValidDir(); break;
            case 'validDirRule': await fValidDirRule(); break;
            case 'validWorld': await fValidWorld(); break;
            case 'validWorldRule': await fValidWorldRule(); break;
            case 'validList': await fValidList(); break;
            case 'validListRule': await fValidListRule(); break;
            case 'cmd': fToChrome({ type: 'cmd', cmd: msg.cmd }); break; // relay to bridge
            case 'cmdPalette': vscode.commands.executeCommand('workbench.action.showCommands'); break; // Ctrl+Shift+P
            case 'openRaw': vscode.commands.executeCommand('vscode.openWith', (oActiveDoc || document).uri, 'default'); break;
          }
          return;
        }
        // --- messages from the page bridge -----------------------------------
        if (msg.source !== 'mcshv') return;
        switch (msg.type) {
          case 'ready': break;                       // ids are sent from `nav` (below)
          case 'save': if (oActiveDoc) await oActiveDoc.save(); break; // Ctrl+S from the iframe
          case 'open': fOpenByCode(); break;                           // Ctrl+Alt+P O from the iframe
          case 'indexUpload': fIndexUpload(); break;                   // Ctrl+Alt+P X U from the iframe
          case 'indexOnly': fIndexOnly(); break;                       // Ctrl+Alt+P X O from the iframe
          case 'versionMajor': await fVersionBump('major'); break;     // Ctrl+Alt+P V 1 from the iframe
          case 'versionMinor': await fVersionBump('minor'); break;     // Ctrl+Alt+P V 2 from the iframe
          case 'versionPatch': await fVersionBump('patch'); break;     // Ctrl+Alt+P V 3 from the iframe
          case 'newFile': fNewFile(); break;                           // Ctrl+Alt+P K N from the iframe
          case 'makeSectFile': fMakeSect(); break;                     // Ctrl+Alt+P K F from the iframe
          case 'validConcept': await fValidConcept(); break;           // Ctrl+Alt+V C C from the iframe
          case 'validConceptRule': await fValidConceptRule(); break;   // Ctrl+Alt+V C R from the iframe
          case 'validCurrent': await fValidCurrent(); break;           // Ctrl+Alt+V F F from the iframe
          case 'validRule': await fValidRule(); break;                 // Ctrl+Alt+V F R from the iframe
          case 'validDir': await fValidDir(); break;                   // Ctrl+Alt+V D D from the iframe
          case 'validDirRule': await fValidDirRule(); break;           // Ctrl+Alt+V D R from the iframe
          case 'validWorld': await fValidWorld(); break;               // Ctrl+Alt+V W W from the iframe
          case 'validWorldRule': await fValidWorldRule(); break;       // Ctrl+Alt+V W R from the iframe
          case 'validList': await fValidList(); break;                 // Ctrl+Alt+V L L from the iframe
          case 'validListRule': await fValidListRule(); break;         // Ctrl+Alt+V L R from the iframe
          case 'maximizeGroup': vscode.commands.executeCommand('workbench.action.toggleMaximizeEditorGroup'); break; // Ctrl+K Ctrl+M
          case 'cmdPalette': vscode.commands.executeCommand('workbench.action.showCommands'); break; // Ctrl+Shift+P from the iframe
          case 'nav': await fOnNavigate(msg.href); break;
          case 'url': sHrefCurrent = msg.href || ''; sHashVisual = fHashOfHref(sHrefCurrent); fToChrome({ type: 'setUrl', url: msg.href }); break; // hash jump: address bar only

          case 'edit': {
            const sPlain = String(msg.text == null ? '' : msg.text).replace(/\r?\n/g, ' ');
            const bOk = await fApplyReplace(msg, moModel.fEscapeText(sPlain));
            if (!bOk) { fStatus('edit out of sync — reloading'); fReloadFrame(); }
            else fStatus('edited · unsaved');
            break;
          }
          case 'replace': {
            const bOk = await fApplyReplace(msg, String(msg.text == null ? '' : msg.text));
            if (!bOk) { fStatus('format out of sync — reloading'); fReloadFrame(); }
            else fStatus('formatted · unsaved');
            break;
          }
          case 'inherit': {            // edit/inheritance/… from the-visual: the-clicked line, else the-URL bar's #id
            if (!oActiveDoc) { vscode.window.showWarningMessage('Mcs inheritance: the visual shows no editable file'); break; }
            const sTextInh = oActiveDoc.getText();
            let nOffInh = msg.id ? moModel.fCoreStart(sTextInh, msg) : null;
            // no clicked line: the-#id of the-URL bar; an-address ending .last.html (no #id) = the-file concept, idOverview
            if (nOffInh == null) {
              const nAtHash = sTextInh.indexOf(`id="${sHashVisual || 'idOverview'}"`);
              if (nAtHash >= 0) nOffInh = sTextInh.indexOf('>', nAtHash) + 1;
            }
            if (nOffInh == null) { vscode.window.showWarningMessage('Mcs inheritance: click a line of the concept first (or open it by #id)'); break; }
            try { await fRunInherit(msg.sOp, oActiveDoc, nOffInh, true); }
            catch (oErrInh) { vscode.window.showErrorMessage('Mcs inheritance: ' + (oErrInh && oErrInh.message || oErrInh)); }
            break;
          }
          case 'insertGeneric': {      // edit/insert/concept/generic | specific (msg.sKind) from the-visual: the-clicked line, else the-URL bar's #id
            if (!oActiveDoc) { vscode.window.showWarningMessage('Mcs insert-generic: the visual shows no editable file'); break; }
            const sTextGen = oActiveDoc.getText();
            let nOffGen = msg.id ? moModel.fCoreStart(sTextGen, msg) : null;
            // no clicked line: the-#id of the-URL bar; an-address ending .last.html (no #id) = the-file concept, idOverview
            if (nOffGen == null) {
              const nAtHash = sTextGen.indexOf(`id="${sHashVisual || 'idOverview'}"`);
              if (nAtHash >= 0) nOffGen = sTextGen.indexOf('>', nAtHash) + 1;
            }
            if (nOffGen == null) { vscode.window.showWarningMessage('Mcs insert-generic: click a line of the concept first'); break; }
            try {
              const sKindGen = ['spe', 'whl', 'prt', 'prn', 'chd'].includes(msg.sKind) ? msg.sKind : 'gen';
              const oGen = await fBuildGenSpeAt(oActiveDoc, nOffGen, sKindGen);
              if (!oGen) break;
              const oWe = new vscode.WorkspaceEdit();
              oWe.insert(oActiveDoc.uri, oActiveDoc.positionAt(oGen.nAt), oGen.sInsert);
              bSelfEditing = true;
              const bOkGen = await vscode.workspace.applyEdit(oWe);
              // the-generic | whole | parent gets the-current concept as specific | part | child (in this file too: still self-editing)
              const sAlso = bOkGen && ooReverseKind[sKindGen] ? await fAddReverseInOther(oActiveDoc, oGen, sKindGen) : '';
              bSelfEditing = false;
              if (bOkGen) { fStatus(oGen.sHow + (sAlso ? '; ' + sAlso : '')); await document.save(); }
            } catch (oErrGen) { bSelfEditing = false; vscode.window.showErrorMessage('Mcs insert-generic: ' + (oErrGen && oErrGen.message || oErrGen)); }
            break;
          }
          case 'insertAttr': {         // edit/insert/concept/attribute from the-visual: the-clicked line, else the-URL bar's #id
            if (!oActiveDoc) { vscode.window.showWarningMessage('Mcs insert-attribute: the visual shows no editable file'); break; }
            const sTextAttr = oActiveDoc.getText();
            let nOffAttr = msg.id ? moModel.fCoreStart(sTextAttr, msg) : null;
            // no clicked line: the-#id of the-URL bar; NO concept in the-address (no #id, an-#id not in the-file)
            //   = the-file concept, idOverview
            if (nOffAttr == null) {
              let nAtHash = sHashVisual ? sTextAttr.indexOf(`id="${sHashVisual}"`) : -1;
              if (nAtHash < 0) nAtHash = sTextAttr.indexOf('id="idOverview"');
              if (nAtHash >= 0) nOffAttr = sTextAttr.indexOf('>', nAtHash) + 1;
            }
            if (nOffAttr == null) { vscode.window.showWarningMessage('Mcs insert-attribute: click a line of the concept first'); break; }
            try {
              const oAttr = await fBuildAttrAt(oActiveDoc, nOffAttr, msg.sKind);
              if (!oAttr) break;
              const oWe = new vscode.WorkspaceEdit();
              for (const oE of oAttr.aoEdit) oWe.replace(oActiveDoc.uri, new vscode.Range(oActiveDoc.positionAt(oE.nStart), oActiveDoc.positionAt(oE.nEnd)), oE.sText);
              bSelfEditing = true;
              const bOkAttr = await vscode.workspace.applyEdit(oWe);
              bSelfEditing = false;
              if (bOkAttr) {
                await document.save();
                const sMark = oAttr.bNum ? await fMarkLastAfterAttr(oActiveDoc, oAttr.sIdNew) : '';
                fStatus(oAttr.sHow + sMark);
                if (sMark && fReloadVisual) fReloadVisual();
              }
            } catch (oErrAttr) { bSelfEditing = false; vscode.window.showErrorMessage('Mcs insert-attribute: ' + (oErrAttr && oErrAttr.message || oErrAttr)); }
            break;
          }
          case 'structure': {
            const bOk = await fApplyStructure(msg);
            if (bOk === 'none') break;      // nothing to insert (a-message is shown): no save
            if (bOk) await document.save(); // format + write + reload via onDidSave
            else { fStatus('line op out of sync — reloading'); fReloadFrame(); }
            break;
          }
          case 'sync': {                       // visual click -> move source caret + select line
            const oLoc = oActiveDoc && moModel.fLocate(oActiveDoc.getText(), msg);
            if (!oLoc) break;
            let oEd = fSourceEditor();
            if (!oEd) oEd = await vscode.window.showTextDocument(oActiveDoc.uri, { viewColumn: vscode.ViewColumn.One, preserveFocus: true, preview: false });
            const oStart = oEd.document.positionAt(oLoc.s), oEnd = oEd.document.positionAt(oLoc.e);
            nSuppressSourceSyncUntil = Date.now() + 250;   // don't bounce back as source->visual
            oEd.selection = new vscode.Selection(oStart, oEnd);
            oEd.revealRange(new vscode.Range(oStart, oEnd), vscode.TextEditorRevealType.InCenterIfOutsideViewport);
            break;
          }
          case 'status': fStatus(msg.message); break;
          case 'promptUrl': {   // cmdUrl: prompt via VS Code (window.prompt is blocked in the cross-origin iframe)
            const sHref = await vscode.window.showInputBox({ prompt: 'Preview-link target (href)', value: msg.value || '../dirCor/' });
            if (sHref) fToChrome({ type: 'applyUrl', href: sHref });
            break;
          }
          case 'openRaw': vscode.commands.executeCommand('vscode.openWith', (oActiveDoc || document).uri, 'default'); break;
          case 'bridgeError': console.error('[mcshv bridge]', msg.message); break;
        }
      } catch (err) {
        bSelfEditing = false;
        console.error('[mcshv]', err);
      }
    });

    panel.onDidDispose(() => {
      if (fNavigateVisual === fNavigate) { fNavigateVisual = null; fReloadVisual = null; }   // no visual reuse target once closed
      if (fMakeSectVisual === fMakeSect) fMakeSectVisual = null;
      oSetUriManaged.delete(sKey); oSetUriSaving.delete(sKey);
      oSetAddedKeys.forEach((k) => { oSetUriManaged.delete(k); oSetUriSaving.delete(k); }); // files we retargeted to while browsing
      if (oSyncTimer) clearTimeout(oSyncTimer);
      oChangeSub.dispose(); oSaveSub.dispose(); oSelSub.dispose(); oMsgSub.dispose();
    });
  };

  return { resolveCustomTextEditor };
}

// --- url helpers -----------------------------------------------------------

function fRelPath(document) {
  const oCfg = vscode.workspace.getConfiguration('mcshv');
  const sMarker = String(oCfg.get('docRootFolder') || 'htdocs');
  const sFsPath = document.uri.fsPath.replace(/\\/g, '/');
  const sNeedle = '/' + sMarker.replace(/^\/+|\/+$/g, '') + '/';
  const i = sFsPath.toLowerCase().indexOf(sNeedle.toLowerCase());
  if (i < 0) return null;
  return sFsPath.slice(i + sNeedle.length);
}

function fOrigin() {
  const oCfg = vscode.workspace.getConfiguration('mcshv');
  return String(oCfg.get('serverOrigin') || 'http://localhost').replace(/\/+$/, '');
}

// --- open-by-code helpers --------------------------------------------------

/**
 * Ordered, de-duplicated worldview-root candidates for open-by-code. The current
 * file's root comes first (fast path, preserves today's behaviour); the rest let
 * the command work cold (no current .last.html — e.g. invoked from index.html):
 *   - the active file's own folder (index.html at <root> → <root>);
 *   - each workspace folder, plus its dirMcsh subfolder when present (workspace
 *     opened at dirNodews → resolve inside dirNodews/dirMcsh).
 * fSearchByCode later recurses under whichever of these actually holds the code.
 */
function fRootCandidates(sCur, sCurCode) {
  const a = [];
  const fAdd = (s) => { if (s && !a.some((x) => x.toLowerCase() === s.toLowerCase())) a.push(s); };
  const oEd = vscode.window.activeTextEditor;
  // current file under <parent>/dirMcshmgr/... → resolve in <parent>/dirMcsh FIRST
  if (oEd && oEd.document.uri.scheme === 'file') fAdd(fMcshForMcshmgr(oEd.document.uri.fsPath));
  if (sCur) fAdd(fWorldviewRoot(sCur, sCurCode));
  if (oEd && oEd.document.uri.scheme === 'file') fAdd(path.dirname(oEd.document.uri.fsPath));
  for (const oWf of (vscode.workspace.workspaceFolders || [])) {
    const sWf = oWf.uri.fsPath;
    fAdd(sWf);
    const sMcsh = path.join(sWf, 'dirMcsh');
    try { if (fs.existsSync(sMcsh)) fAdd(sMcsh); } catch (e) { /* unreadable → skip */ }
  }
  return a;
}

/** A-path under <parent>/dirMcshmgr/... → <parent>/dirMcsh (if it exists), else ''. */
function fMcshForMcshmgr(sFsPath) {
  const aPart = sFsPath.split(/[\\/]/);
  const nI = aPart.findIndex((s) => s.toLowerCase() === 'dirmcshmgr');
  if (nI < 0) return '';
  const sMcsh = path.join(aPart.slice(0, nI).join(path.sep) + path.sep, 'dirMcsh');
  try { return fs.existsSync(sMcsh) ? sMcsh : ''; } catch (e) { return ''; }
}

/**
 * Worldview root (the folder that holds the dir<Cat> folders), inferred from the
 * CURRENT file's path and its code:
 *   <root>/<code>.last.html                         (root-level Mcs, no category)
 *   <root>/dir<Cat>/<code>.last.html                (Mcs)
 *   <root>/dir<Cat>/dirHitp/<code>.last.html         (Hitp)
 */
function fWorldviewRoot(sFsPath, sCode) {
  const sDir = path.dirname(sFsPath);
  if (/^Hitp/i.test(sCode)) return path.dirname(path.dirname(sDir)); // strip dirHitp + dir<Cat>
  const sAlpha = sCode.replace(/^Mcsh?/i, '').match(/^[A-Za-z]+/);    // has a category?
  return sAlpha ? path.dirname(sDir) : sDir;                          // strip dir<Cat>, else already root
}

/** Category names = dir<Cat> folders under root, minus the 'dir' prefix, longest first. */
function fCategories(sRoot) {
  let a = [];
  try {
    a = fs.readdirSync(sRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory() && /^dir./.test(d.name))
      .map((d) => d.name.slice(3));
  } catch (e) { /* unreadable root → empty */ }
  a.sort((x, y) => y.length - x.length);   // longest match wins (Stnlaw before Stn, TchInf before Tch)
  return a;
}

/**
 * Deterministic path for a code: Mcs → <root>/dir<Cat>/<code>.last.html;
 * Hitp → <root>/dir<Cat>/dirHitp/<code>.last.html; category-less Mcs → <root>/<code>.last.html.
 * The category is the longest known dir<Cat> that prefixes the code's letters
 * (Hitp codes carry extra sub-category letters, e.g. HitpStnEcon → dirStn). null if unknown.
 */
function fPathForCode(sRoot, sCode) {
  const bHitp = /^Hitp/i.test(sCode);
  const sAlpha = (sCode.replace(/^(Mcsh|Mcs|Hitp)/i, '').match(/^[A-Za-z]+/) || [''])[0];
  if (!bHitp && !sAlpha) return path.join(sRoot, sCode + '.last.html');   // e.g. Mcs000000
  const sCat = fCategories(sRoot).find((c) => sAlpha.toLowerCase().indexOf(c.toLowerCase()) === 0);
  if (!sCat) return null;
  const sSub = bHitp ? path.join('dir' + sCat, 'dirHitp') : 'dir' + sCat;
  return path.join(sRoot, sSub, sCode + '.last.html');
}

/**
 * DOING: it resolves a-file written in the-validate-file prompt:
 *   "descr!@file#id" | "file#id" | "McshLag000005.last.html#idOverview" |
 *   "dirLag/McshLag000005.last.html#idOverview" | "McshLag000005".
 * OUTPUT: fResolveFileIdValid: { sFile, sId }, sFile the-absolute path of the-.last.html file
 *   ('' unknown), sId the-#id ('' none); fResolveFileValid: sFile.
 */
function fResolveFileIdValid(sInputIn, sRootIn) {
  let sRaw = String(sInputIn ?? '');
  const nRef = sRaw.lastIndexOf('!@');
  if (nRef >= 0) sRaw = sRaw.slice(nRef + 2);
  sRaw = sRaw.trim().replace(/,\s*$/, '');
  sRaw = sRaw.replace(/:\d+\s*$/, '');
  const aId = sRaw.match(/#([^#\s]*)\s*$/);
  const sId = aId ? aId[1] : '';
  if (aId) sRaw = sRaw.slice(0, aId.index);
  sRaw = sRaw.replace(/\\/g, '/').replace(/\.last\.html$/i, '').replace(/^\.\//, '');
  if (!sRaw) return { sFile: '', sId };
  if (sRaw.includes('/')) {
    const sPath = path.join(sRootIn, sRaw + '.last.html');
    return { sFile: fs.existsSync(sPath) ? sPath : '', sId };
  }
  const sPath = fPathForCode(sRootIn, sRaw);
  if (sPath && fs.existsSync(sPath)) return { sFile: sPath, sId };
  return { sFile: fSearchByCode(sRootIn, sRaw) || '', sId };
}
/**
 * DOING: it resolves the-href of a-link in a-.last.html source to its concept:
 *   "#idX" (this file), "../dirHmn/McshHmn000003.last.html#idOverview", "McshCor000002.last.html".
 *   A-url (https:, mailto:, …), a-non-.last.html file or a-missing file → no target.
 * INPUT: sHrefIn, sFileCurIn: the-absolute path of the-source, sTextCurIn: its (maybe unsaved) text
 * OUTPUT: { sPath, nLine }: sPath '' when no target, nLine the-1-based line of id="X" (0 none)
 */
function fResolveHref(sHrefIn, sFileCurIn, sTextCurIn) {
  const oNone = { sPath: '', nLine: 0 };
  const sHref = String(sHrefIn ?? '').trim();
  if (!sHref || /^[a-z][a-z0-9+.-]*:/i.test(sHref)) {
    if (sHref) vscode.window.setStatusBarMessage('Mcsh: “' + sHref + '” is not a worldview concept.', 4000);
    return oNone;
  }
  const nHash = sHref.indexOf('#');
  let sFileRel = nHash >= 0 ? sHref.slice(0, nHash) : sHref;
  let sId = nHash >= 0 ? sHref.slice(nHash + 1) : '';
  try { sFileRel = decodeURIComponent(sFileRel); sId = decodeURIComponent(sId); } catch (oErr) { /* keep it raw */ }
  const sPath = sFileRel ? path.resolve(path.dirname(sFileCurIn), sFileRel.split('?')[0]) : sFileCurIn;
  if (!/\.last\.html$/i.test(sPath) || !fs.existsSync(sPath)) {
    vscode.window.showWarningMessage('Mcsh: the link “' + sHref + '” is not a worldview file.');
    return oNone;
  }
  if (!sId) return { sPath, nLine: 0 };
  let sText = sPath.toLowerCase() === sFileCurIn.toLowerCase() ? sTextCurIn : '';
  if (!sText) { try { sText = fs.readFileSync(sPath, 'utf8'); } catch (oErr) { /* unreadable → no line */ } }
  const rId = new RegExp('\\bid=["\']' + sId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '["\']');
  const aM = rId.exec(sText);
  if (!aM) vscode.window.showWarningMessage('Mcsh: id “' + sId + '” not found in ' + path.basename(sPath) + '.');
  return { sPath, nLine: aM ? sText.slice(0, aM.index).split('\n').length : 0 };
}

function fResolveFileValid(sInputIn, sRootIn) {
  return fResolveFileIdValid(sInputIn, sRootIn).sFile;
}

/** Fallback: recursively find <code>.last.html under root (skipping *.files asset dirs). */
function fSearchByCode(sRoot, sCode) {
  const sTarget = (sCode + '.last.html').toLowerCase();
  const aStack = [sRoot];
  while (aStack.length) {
    const sDir = aStack.pop();
    let aEnt;
    try { aEnt = fs.readdirSync(sDir, { withFileTypes: true }); } catch (e) { continue; }
    for (const oE of aEnt) {
      if (oE.isDirectory()) { if (!/\.files$/i.test(oE.name)) aStack.push(path.join(sDir, oE.name)); }
      else if (oE.name.toLowerCase() === sTarget) return path.join(sDir, oE.name);
    }
  }
  return null;
}

/** File-kind of a document by basename: 'mcs' | 'hitp' | 'none' (view-only). */
function fFileKind(doc) {
  if (!doc) return 'none';
  const sBase = doc.uri.path.split('/').pop() || '';
  if (/^Mcs/i.test(sBase)) return 'mcs';
  if (/^Hitp/i.test(sBase)) return 'hitp';
  return 'none';
}

/** Absolute fs path of the server document-root (up to and incl. the marker). */
function fDocRootBase(document) {
  const oCfg = vscode.workspace.getConfiguration('mcshv');
  const sMarker = String(oCfg.get('docRootFolder') || 'htdocs');
  const sFsPath = document.uri.fsPath.replace(/\\/g, '/');
  const sNeedle = '/' + sMarker.replace(/^\/+|\/+$/g, '') + '/';
  const i = sFsPath.toLowerCase().indexOf(sNeedle.toLowerCase());
  if (i < 0) return null;
  return sFsPath.slice(0, i + sNeedle.length); // e.g. "C:/xampp/htdocs/"
}

/**
 * Reverse of fDisplayUrl: map a page URL back to the workspace file, but only
 * when it is a real, in-doc-root, editable Mcs*.last.html or Hitp*.last.html. Returns a Uri or null
 * (null → treat the page as view-only). Guards origin, path-traversal, pattern.
 */
function fPathFromUrl(href, docRootBase) {
  if (!href || !docRootBase) return null;
  const sOrigin = fOrigin();
  if (href.slice(0, sOrigin.length + 1) !== sOrigin + '/') return null; // external
  let sRel = href.slice(sOrigin.length + 1).split('#')[0].split('?')[0];
  try { sRel = decodeURIComponent(sRel); } catch (e) { return null; }
  sRel = sRel.replace(/\\/g, '/');
  if (/(^|\/)\.\.(\/|$)/.test(sRel)) return null;           // reject .. path traversal
  const sFsPath = docRootBase + sRel;
  if (sFsPath.toLowerCase().indexOf(docRootBase.toLowerCase()) !== 0) return null;
  const sBase = sFsPath.split('/').pop();
  if (!/^(Mcs|Hitp).*\.last\.html$/i.test(sBase)) return null; // only editable Mcs/Hitp pages
  return vscode.Uri.file(sFsPath);
}

/** Clean URL shown in the address bar (no editor flag). */
function fDisplayUrl(document) {
  const sRel = fRelPath(document);
  if (!sRel) return '';
  return `${fOrigin()}/${sRel.split('/').map(encodeURIComponent).join('/')}`;
}

/** URL actually loaded in the iframe (carries ?mcshv=1 so the bridge loads). */
function fLocalhostUrl(document) {
  const sDisp = fDisplayUrl(document);
  return sDisp ? sDisp + '?mcshv=1' : null;
}

/** Clean address-bar URL for an arbitrary fs path (like fDisplayUrl, path-based). */
function fDisplayUrlForPath(sFsPath) {
  const oCfg = vscode.workspace.getConfiguration('mcshv');
  const sMarker = String(oCfg.get('docRootFolder') || 'htdocs');
  const sP = sFsPath.replace(/\\/g, '/');
  const sNeedle = '/' + sMarker.replace(/^\/+|\/+$/g, '') + '/';
  const i = sP.toLowerCase().indexOf(sNeedle.toLowerCase());
  if (i < 0) return '';
  const sRel = sP.slice(i + sNeedle.length);
  return `${fOrigin()}/${sRel.split('/').map(encodeURIComponent).join('/')}`;
}

  // --- webview shell: the browser chrome + iframe ----------------------------

function fBuildShell(webview, url) {
  const sNonce = fMakeNonce();
  const sOrigin = fOrigin();
  const sFrameSrc = [sOrigin, 'http://localhost', 'http://127.0.0.1', 'https://localhost'].join(' ');

  if (!url) {
    return `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${sNonce}';">
<style>body{font:13px system-ui;padding:20px;color:#ddd;background:#1e1e1e}code{background:#333;padding:1px 5px;border-radius:3px}button{margin-top:8px}</style>
</head><body>
<h3>Mcsh-visual-manager</h3>
<p>This file isn't under your server document-root, so the live view can't load.</p>
<p>Expected the path to contain <code>/htdocs/</code> (configurable via <code>mcshv.docRootFolder</code> / <code>mcshv.serverOrigin</code>).</p>
<button id="idRaw">Open the raw text editor</button>
<script nonce="${sNonce}">const v=acquireVsCodeApi();document.getElementById('idRaw').onclick=()=>v.postMessage({source:'mcshv-chrome',type:'openRaw'});</script>
</body></html>`;
  }

  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; frame-src ${sFrameSrc}; style-src 'unsafe-inline'; script-src 'nonce-${sNonce}';">
<style>
  :root{--bar:#2d2d2d;--bar2:#3a3a3a;--line:#1a1a1a;--fg:#ddd;--accent:#2b6cb0;--menu:#2b313c;--menuLine:#7a8496;--menuSep:#545c6c}
  html,body{margin:0 !important;padding:0 !important;height:100%;background:#1e1e1e;overflow:hidden;font:13px system-ui}
  #idChrome{display:flex;align-items:stretch;gap:1px;height:26px;padding:2px 0;background:var(--bar);border-bottom:1px solid var(--line);box-sizing:border-box}
  .clsNavbtn{width:22px;border:0;border-radius:4px;background:transparent;color:var(--fg);cursor:pointer;font-size:13px;line-height:1;display:flex;align-items:center;justify-content:center}
  .clsNavbtn:hover{background:var(--bar2)}
  .clsNavbtn:disabled{opacity:.35;cursor:default;background:transparent}
  /* URL bar: compact (≈ VS Code tab height), grows to fill all remaining width */
  #idUrl{flex:1 1 auto;min-width:120px;align-self:stretch;box-sizing:border-box;border:1px solid var(--line);border-radius:4px;background:#1e1e1e;color:var(--fg);padding:0 8px;font:12px ui-monospace,monospace;outline:none}
  #idUrl:focus{border-color:var(--accent)}
  #idMenuWrap{position:relative;display:flex}
  #idMenu{position:absolute;left:0;top:calc(100% + 2px);width:max-content;background:var(--menu);border:1px solid var(--menuLine);border-radius:6px;box-shadow:0 6px 24px rgba(0,0,0,.75);padding:4px;display:none;z-index:20}
  #idMenu.clsOpen{display:block}
  .clsGrp{font:600 10px system-ui;text-transform:uppercase;letter-spacing:.04em;opacity:.55;padding:6px 10px 2px}
  .clsItem{position:relative;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:2px 10px;border-radius:4px;color:var(--fg);cursor:pointer;white-space:nowrap}
  .clsItem:hover{background:var(--accent);color:#fff}
  .clsItem .clsKbd{opacity:.65;font:11px ui-monospace,monospace;white-space:nowrap;flex:none}
  .clsItem.clsHasSub>.clsCaret{opacity:.6}
  .clsSubmenu{position:absolute;left:100%;top:-5px;width:max-content;background:var(--menu);border:1px solid var(--menuLine);border-radius:6px;box-shadow:0 6px 24px rgba(0,0,0,.75);padding:4px;display:none}
  .clsItem.clsHasSub:hover>.clsSubmenu{display:block}
  .clsSep{height:1px;background:var(--menuSep);margin:4px 2px}
  #idStatus{position:absolute;left:8px;bottom:6px;font:11px system-ui;color:#bbb;background:rgba(0,0,0,.45);padding:3px 8px;border-radius:10px;z-index:15;pointer-events:none;opacity:0;transition:opacity .2s}
  #idStatus.clsShow{opacity:1}
  #idHint{position:absolute;left:0;right:0;bottom:0;font:12px system-ui;color:#eee;background:#5a1e1e;padding:8px 12px;display:none;z-index:16}
  #idHint button{color:#fff;background:#333;border:1px solid #555;border-radius:3px;padding:2px 8px;cursor:pointer}
  #idFrameWrap{position:absolute;left:0;right:0;top:26px;bottom:0;background:#1e1e1e}
  iframe{border:0;width:100%;height:100%;display:block}
</style>
</head><body>
<div id="idChrome">
  <button class="clsNavbtn" id="idBack" title="Back">&#8592;</button>
  <button class="clsNavbtn" id="idFwd" title="Forward">&#8594;</button>
  <button class="clsNavbtn" id="idReload" title="Reload">&#8635;</button>
  <div id="idMenuWrap">
    <button class="clsNavbtn" id="idMore" title="Commands">&#8943;</button>
    <div id="idMenu">
      <div class="clsItem clsHasSub">file<span class="clsCaret">&#9656;</span>
        <div class="clsSubmenu">
          <div class="clsItem" title="create new McshFile-concept" data-cmd="cmdNewFile">new-McsHitp<span class="clsKbd">CA+P K N</span></div>
          <div class="clsItem" title="transform current-McshSect-concept to McshFile" data-cmd="cmdMakeSectFile">make-McshSect-to-McshFile<span class="clsKbd">CA+P K F</span></div>
          <div class="clsItem" title="open file by name" data-cmd="cmdOpen" data-kind="mcs" style="display:none">open<span class="clsKbd">CA+P O</span></div>
          <div class="clsItem" data-cmd="cmdSave">save<span class="clsKbd">Ctrl+S</span></div>
          <div class="clsItem" data-cmd="cmdOpenRaw">open-in-source</div>
          <div class="clsItem" title="index names of current file and upload" data-cmd="cmdIndexUpload" data-kind="edit" style="display:none">index-and-upload<span class="clsKbd">CA+P X U</span></div>
          <div class="clsItem" title="index names ONLY of current file (no upload)" data-cmd="cmdIndexOnly" data-kind="edit" style="display:none">index-only<span class="clsKbd">CA+P X O</span></div>
          <div class="clsItem" title="version of the title +1 major (X+1-0-0, date today), save, index names of DIR-LIST and upload" data-cmd="cmdVersionMajor" data-kind="edit" style="display:none">version-major<span class="clsKbd">CA+P V 1</span></div>
          <div class="clsItem" title="version of the title +1 minor (X-Y+1-0, date today), save, index names of DIR-LIST and upload" data-cmd="cmdVersionMinor" data-kind="edit" style="display:none">version-minor<span class="clsKbd">CA+P V 2</span></div>
          <div class="clsItem" title="version of the title +1 patch (X-Y-Z+1, date today), save, index names of DIR-LIST and upload" data-cmd="cmdVersionPatch" data-kind="edit" style="display:none">version-patch<span class="clsKbd">CA+P V 3</span></div>
        </div>
      </div>
      <div class="clsItem clsHasSub">edit<span class="clsCaret">&#9656;</span>
        <div class="clsSubmenu">
          <div class="clsItem clsHasSub">insert<span class="clsCaret">&#9656;</span>
            <div class="clsSubmenu">
              <div class="clsItem clsHasSub">concept<span class="clsCaret">&#9656;</span>
                <div class="clsSubmenu">
                  <div class="clsItem" title="an attribute (asked: own-numbered | unnumbered | specific, and its name) of the clicked line's concept: after its last numbered, in its MISC-ATTRIBUTE, or at its end" data-cmd="cmdInsertAttribute">attribute<span class="clsKbd">CA+P C A</span></div>
                  <div class="clsItem" title="01_attribute of the clicked line's concept, as in a file concept: its first sub-section, id Xattr, description:: the computations attributeInherited, attributeOwn, attributeChain, generic, genericChain, then specific … child, name::" data-cmd="cmdInsertAttribute01">01_attribute<span class="clsKbd">CA+P C 1</span></div>
                  <div class="clsItem" title="a generic (asked: McshX#idY) of the clicked line's concept: in its generic-tree, or × generic of a para-concept" data-cmd="cmdInsertGeneric">generic<span class="clsKbd">CA+P C G</span></div>
                  <div class="clsItem" title="a specific (asked: McshX#idY) of the clicked line's concept: in its specific-tree, or × specific of a para-concept" data-cmd="cmdInsertSpecific">specific<span class="clsKbd">CA+P C S</span></div>
                  <div class="clsItem" title="a whole (asked: McshX#idY) of the clicked line's concept: in its whole-tree, or × whole of a para-concept" data-cmd="cmdInsertWhole">whole<span class="clsKbd">CA+P C W</span></div>
                  <div class="clsItem" title="a part (asked: McshX#idY) of the clicked line's concept: in its part-tree, or × part of a para-concept" data-cmd="cmdInsertPart">part<span class="clsKbd">CA+P C P</span></div>
                  <div class="clsItem" title="a parent (asked: McshX#idY) of the clicked line's concept: in its parent-tree, or × parent of a para-concept" data-cmd="cmdInsertParent">parent<span class="clsKbd">CA+P C N</span></div>
                  <div class="clsItem" title="a child (asked: McshX#idY) of the clicked line's concept: in its child-tree, or × child of a para-concept" data-cmd="cmdInsertChild">child<span class="clsKbd">CA+P C C</span></div>
                </div>
              </div>
              <div class="clsItem clsHasSub">sect<span class="clsCaret">&#9656;</span>
                <div class="clsSubmenu">
                  <div class="clsItem" title="the GENERIC-SPECIFIC-TREE section of the clicked line's concept, at its place; a specific Gen.spe: its whole Gen in its generic-tree, before ...entity:genericChain" data-cmd="cmdInsertTreeGenSpe">tree-gen-spe<span class="clsKbd">CA+P T G</span></div>
                  <div class="clsItem" title="the WHOLE-PART-TREE section of the clicked line's concept, at its place" data-cmd="cmdInsertTreeWholePart">tree-whole-part<span class="clsKbd">CA+P T W</span></div>
                  <div class="clsItem" title="the PARENT-CHILD-TREE section of the clicked line's concept, at its place" data-cmd="cmdInsertTreeParentChild">tree-parent-child<span class="clsKbd">CA+P T P</span></div>
                  <div class="clsItem" title="the DOING section of the clicked line's concept: after its info-resource, before its evoluting" data-cmd="cmdInsertDoing">doing<span class="clsKbd">CA+P T D</span></div>
                </div>
              </div>
              <div class="clsItem clsHasSub">para<span class="clsCaret">&#9656;</span>
                <div class="clsSubmenu">
                  <div class="clsItem" title="before the para of the clicked line: the description:: and name:: of its section" data-cmd="cmdInsertParaDsnNam">description-name<span class="clsKbd">CA+P P P</span></div>
                  <div class="clsItem" title="after the para of the clicked line: the generic-tree:: para of its concept (Fmmn:generic, ...entity:genericChain)" data-cmd="cmdInsertParaGeneric">generic<span class="clsKbd">CA+P P G</span></div>
                </div>
              </div>
              <div class="clsItem clsHasSub">element<span class="clsCaret">&#9656;</span>
                <div class="clsSubmenu">
                  <div class="clsItem" title="an audio element (span clsAudio, button, audio src) after the clicked line; the source cursor before .mp3" data-cmd="cmdInsertAudio">audio<span class="clsKbd">CA+P E A</span></div>
                </div>
              </div>
              <div class="clsItem clsHasSub">line<span class="clsCaret">&#9656;</span>
                <div class="clsSubmenu">
                  <div class="clsItem" title="a new line &lt;br&gt; after the clicked line" data-cmd="cmdInsertLineBreak">break<span class="clsKbd">CA+L B</span></div>
                  <div class="clsItem" title="a new line &lt;br&gt;× (key-value) after the clicked line" data-cmd="cmdInsertLineKeyValue">key-value<span class="clsKbd">CA+L K</span></div>
                  <div class="clsItem" title="a new line &lt;br&gt;· (sentence) after the clicked line" data-cmd="cmdInsertLineSentence">sentence<span class="clsKbd">CA+L S</span></div>
                </div>
              </div>
              <div class="clsItem clsHasSub">character<span class="clsCaret">&#9656;</span>
                <div class="clsSubmenu">
                  <div class="clsItem" data-cmd="cmdCharArrow1">arrow 1 &#11106;<span class="clsKbd">CA+C A 1</span></div>
                  <div class="clsItem" data-cmd="cmdCharArrow2">arrow 2 &#8658;<span class="clsKbd">CA+C A 2</span></div>
                  <div class="clsItem" data-cmd="cmdCharHtmlGt">html &amp;gt;<span class="clsKbd">CA+C H G</span></div>
                  <div class="clsItem" data-cmd="cmdCharHtmlLt">html &amp;lt;<span class="clsKbd">CA+C H L</span></div>
                  <div class="clsItem" data-cmd="cmdCharHtmlNbsp">html &amp;nbsp;<span class="clsKbd">CA+C H S</span></div>
                  <div class="clsItem" data-cmd="cmdCharHitpMain">hitP Main !&#8658;<span class="clsKbd">CA+C P M</span></div>
                </div>
              </div>
            </div>
          </div>
          <div class="clsItem clsHasSub">inheritance<span class="clsCaret">&#9656;</span>
            <div class="clsSubmenu">
              <div class="clsItem" title="the numbered attribute gets another number, the others shift, its specifics follow" data-cmd="cmdInhRenumber">renumber<span class="clsKbd">CA+P I N R</span></div>
              <div class="clsItem" title="the own attributes of the concept get their numbers after the chain" data-cmd="cmdInhNumberOwn">number-own<span class="clsKbd">CA+P I N W</span></div>
              <div class="clsItem" title="the inherited attributes of the concept get the numbers of their generic" data-cmd="cmdInhNumberGen">number-from-generic<span class="clsKbd">CA+P I N F</span></div>
              <div class="clsItem" title="the name Fmmn'NN_last of the concept" data-cmd="cmdInhLast">last-update<span class="clsKbd">CA+P I N L</span></div>
              <div class="clsItem" title="the numbers of the concept without duplicates or gaps, its names as its titles, its sections in number order, its NN_last (the specifics follow)" data-cmd="cmdInhReorder">reorder<span class="clsKbd">CA+P I N O</span></div>
              <div class="clsSep"></div>
              <div class="clsItem" title="the attribute is copied to a generic as NN_x of G; this one is numbered NN_" data-cmd="cmdInhGeneralize">generalize<span class="clsKbd">CA+P I D G</span></div>
              <div class="clsItem" title="an inherited attribute (chosen) is written into the concept as NN_x of C" data-cmd="cmdInhSpecialize">specialize<span class="clsKbd">CA+P I D S</span></div>
              <div class="clsItem" title="a join (generic-tree with 2+ numbered generics) writes every attribute it renumbers, then its NN_last" data-cmd="cmdInhSpecializeJoin">specialize-join<span class="clsKbd">CA+P I D J</span></div>
              <div class="clsItem" title="the inherited attributes of the concept that say nothing are deleted" data-cmd="cmdInhDeleteEmpty">delete-empty<span class="clsKbd">CA+P I D D</span></div>
              <div class="clsItem" title="the word of the attribute, here and in the specifics that inherit it" data-cmd="cmdInhRename">rename<span class="clsKbd">CA+P I D R</span></div>
              <div class="clsSep"></div>
              <div class="clsItem" title="the generic attribute (or generic concept)" data-cmd="cmdInhGoGeneric">go-generic<span class="clsKbd">CA+P I G G</span></div>
              <div class="clsItem" title="the same attribute in the specifics (or the specific concepts)" data-cmd="cmdInhGoSpecific">go-specific<span class="clsKbd">CA+P I G S</span></div>
              <div class="clsItem" title="the attributes the concept inherits, and which it writes" data-cmd="cmdInhShow">list-inherited<span class="clsKbd">CA+P I G L</span></div>
            </div>
          </div>
          <div class="clsItem" data-cmd="cmdRemoveLine">remove line</div>
        </div>
      </div>
      <div class="clsItem clsHasSub">format<span class="clsCaret">&#9656;</span>
        <div class="clsSubmenu">
          <div class="clsItem" data-cmd="cmdBold"><b>bold</b></div>
          <div class="clsItem clsHasSub">color<span class="clsCaret">&#9656;</span>
            <div class="clsSubmenu">
              <div class="clsItem" data-cmd="cmdBlue"><span style="color:#4af">blue</span><span class="clsKbd">CA+P F C B</span></div>
              <div class="clsItem" data-cmd="cmdGreen"><span style="color:#3c3">green</span><span class="clsKbd">CA+P F C G</span></div>
              <div class="clsItem" data-cmd="cmdRed"><span style="color:#e06">red</span><span class="clsKbd">CA+P F C R</span></div>
            </div>
          </div>
          <div class="clsItem" data-cmd="cmdUrl">url&#8230;</div>
        </div>
      </div>
      <div class="clsItem clsHasSub">valid<span class="clsCaret">&#9656;</span>
        <div class="clsSubmenu">
          <div class="clsItem" title="validate the concept of the cursor | URL bar (or another): report, or fix unambiguous inside it and report" data-cmd="cmdValidConcept">validate-concept<span class="clsKbd">CA+V C C</span></div>
          <div class="clsItem" title="validate the concept of the cursor | URL bar (or another) with one rule: report, or fix inside it and report" data-cmd="cmdValidConceptRule">validate-concept-with-rule<span class="clsKbd">CA+V C R</span></div>
          <div class="clsItem" title="validate current file: report, or fix unambiguous and report" data-cmd="cmdValidCurrent">validate-file<span class="clsKbd">CA+V F F</span></div>
          <div class="clsItem" title="validate current file with one rule: report, or fix and report" data-cmd="cmdValidRule">validate-file-with-rule<span class="clsKbd">CA+V F R</span></div>
          <div class="clsItem" title="validate a directory (the current one, or chosen), every rule: report, or fix unambiguous and report" data-cmd="cmdValidDir">validate-directory<span class="clsKbd">CA+V D D</span></div>
          <div class="clsItem" title="validate a directory (the current one, or chosen) with one rule: report, or fix and report" data-cmd="cmdValidDirRule">validate-directory-with-rule<span class="clsKbd">CA+V D R</span></div>
          <div class="clsItem" title="validate the whole worldview, every rule: report, or fix unambiguous and report" data-cmd="cmdValidWorld">validate-worldview<span class="clsKbd">CA+V W W</span></div>
          <div class="clsItem" title="validate the whole worldview with one rule: report, or fix and report" data-cmd="cmdValidWorldRule">validate-worldview-with-rule<span class="clsKbd">CA+V W R</span></div>
          <div class="clsItem" title="validate the files and dirs of dirManager/validate.txt, every rule: report, or fix unambiguous and report" data-cmd="cmdValidList">validate-list<span class="clsKbd">CA+V L L</span></div>
          <div class="clsItem" title="validate the files and dirs of dirManager/validate.txt with one rule: report, or fix and report" data-cmd="cmdValidListRule">validate-list-with-rule<span class="clsKbd">CA+V L R</span></div>
        </div>
      </div>
    </div>
  </div>
  <input id="idUrl" spellcheck="false" value="">
</div>
<div id="idFrameWrap"><iframe id="idF" data-url="${fEscapeAttr(url)}" src="" allow="clipboard-read; clipboard-write"></iframe></div>
<div id="idStatus"></div>
<div id="idHint"></div>

<script nonce="${sNonce}">
  const vscode = acquireVsCodeApi();
  const f = document.getElementById('idF');
  const url = document.getElementById('idUrl');
  const oMenu = document.getElementById('idMenu');
  const oStatusEl = document.getElementById('idStatus');
  const oHint = document.getElementById('idHint');
  const oBack = document.getElementById('idBack');
  const oFwd = document.getElementById('idFwd');
  let bReady = false, nStatusT = null, nHintT = null;
  const sEditFlag = '?mcshv=1';

  function fToChrome(m){ m.source='mcshv-chrome'; vscode.postMessage(m); }
  // Show items tagged data-kind only for the matching file-kind (mcs/hitp/none);
  // untagged items always show.
  function fApplyMenuKind(sKind){
    document.querySelectorAll('#idMenu [data-kind]').forEach(el => {
      var k = el.getAttribute('data-kind');
      var bShow = (k === sKind) || (k === 'edit' && (sKind === 'mcs' || sKind === 'hitp'));
      el.style.display = bShow ? '' : 'none';
    });
  }
  function fShowStatus(m){ oStatusEl.textContent=m||''; oStatusEl.classList.add('clsShow'); if(nStatusT)clearTimeout(nStatusT); nStatusT=setTimeout(()=>oStatusEl.classList.remove('clsShow'),2600); }
  // the-flag ?mcshv=1 goes BEFORE the-#hash: after it, the-hash "idX?mcshv=1" names no element
  function fLoadUrl(u){ if(!u)return; var h='',i=u.indexOf('#'); if(i>=0){h=u.slice(i);u=u.slice(0,i);} if(!/[?&]mcshv=/.test(u)) u += (u.indexOf('?')<0?'?':'&')+'mcshv=1'; f.src=u+h; }
  // Fresh cache-buster (keeps ?mcshv=1, strips old _r, preserves #hash) so a load that
  // failed while the server was down is never re-served from cache.
  function bust(u){ var h='',i=u.indexOf('#'); if(i>=0){h=u.slice(i);u=u.slice(0,i);} u=u.replace(/[?&]_r=\d+/g,''); if(!/[?&]mcshv=/.test(u)) u+=(u.indexOf('?')<0?'?':'&')+'mcshv=1'; u+=(u.indexOf('?')<0?'?':'&')+'_r='+Date.now(); return u+h; }
  // Re-armable "server down?" hint (shows only if the bridge hasn't announced itself).
  function armHint(){ if(nHintT)clearTimeout(nHintT); nHintT=setTimeout(function(){ if(bReady) return; oHint.style.display='block'; oHint.innerHTML='The live view did not load. Is your local server (XAMPP) running? <button id="idReloadb">Reload</button> <button id="idRawb">Open raw editor</button>'; var r=document.getElementById('idReloadb'); if(r) r.onclick=hardReload; var b=document.getElementById('idRawb'); if(b) b.onclick=function(){ fToChrome({type:'openRaw'}); }; }, 6000); }
  // Reload the iframe from the chrome (no bridge needed) — recovers after the server
  // was started, since the bridge relay can't work when nothing loaded.
  function hardReload(){ bReady=false; oHint.style.display='none'; f.src=bust(f.getAttribute('data-url')||f.src); armHint(); }

  // history.back()/forward() are cross-origin from here (they throw), so relay to
  // the bridge inside the iframe, which is same-origin and can drive its history.
  function fToFrame(type, extra){ try{ f.contentWindow.postMessage(Object.assign({source:'mcshv-host', type}, extra||{}), '*'); }catch(_){} }

  // address bar
  url.addEventListener('keydown', e => { if(e.key==='Enter'){ e.preventDefault(); fLoadUrl(url.value.trim()); } });
  // Ctrl+S / Cmd+S from the chrome (address bar / toolbar) → save via the host.
  window.addEventListener('keydown', e => {
    if((e.ctrlKey||e.metaKey) && !e.shiftKey && (e.key==='s'||e.key==='S')){ e.preventDefault(); fToChrome({type:'save'}); }
    else if((e.ctrlKey||e.metaKey) && e.shiftKey && (e.key==='p'||e.key==='P')){ e.preventDefault(); fToChrome({type:'cmdPalette'}); }
  });
  // Reload the CURRENT page: the bridge reloads its live location.href — the iframe's
  // src attribute is stale after in-frame navigation, so it would refetch the first file.
  document.getElementById('idReload').onclick = () => { if (bReady) fToFrame('reloadPage', {keepPlace:false}); else hardReload(); };  // ⟳ → bridge reload (honor #hash) or, if no bridge, hard-reload the iframe
  oBack.onclick = () => fToFrame('histBack');
  oFwd.onclick  = () => fToFrame('histFwd');

  // ... menu — never steal focus/selection from the iframe (preventDefault on
  // mousedown), so Format commands still see the caret when the menu is clicked.
  const oMore = document.getElementById('idMore');
  oMore.addEventListener('mousedown', e => e.preventDefault());
  oMenu.addEventListener('mousedown', e => e.preventDefault());
  oMore.onclick = (e) => { e.stopPropagation(); oMenu.classList.toggle('clsOpen'); };
  document.addEventListener('click', () => oMenu.classList.remove('clsOpen'));
  window.addEventListener('blur', () => oMenu.classList.remove('clsOpen'));   // clicking into the iframe closes the menu
  oMenu.addEventListener('click', (e) => {
    const oItem = e.target.closest('.clsItem[data-cmd]');
    if(!oItem) return;
    e.stopPropagation();
    const sCmd = oItem.getAttribute('data-cmd');
    oMenu.classList.remove('clsOpen');
    if(sCmd==='cmdSave') fToChrome({type:'save'});
    else if(sCmd==='cmdOpen') fToChrome({type:'open'});
    else if(sCmd==='cmdNewFile') fToChrome({type:'newFile'});
    else if(sCmd==='cmdMakeSectFile') fToChrome({type:'makeSectFile'});
    else if(sCmd==='cmdValidConcept') fToChrome({type:'validConcept'});
    else if(sCmd==='cmdValidConceptRule') fToChrome({type:'validConceptRule'});
    else if(sCmd==='cmdValidCurrent') fToChrome({type:'validCurrent'});
    else if(sCmd==='cmdValidRule') fToChrome({type:'validRule'});
    else if(sCmd==='cmdValidDir') fToChrome({type:'validDir'});
    else if(sCmd==='cmdValidDirRule') fToChrome({type:'validDirRule'});
    else if(sCmd==='cmdValidWorld') fToChrome({type:'validWorld'});
    else if(sCmd==='cmdValidWorldRule') fToChrome({type:'validWorldRule'});
    else if(sCmd==='cmdValidList') fToChrome({type:'validList'});
    else if(sCmd==='cmdValidListRule') fToChrome({type:'validListRule'});
    else if(sCmd==='cmdIndexUpload') fToChrome({type:'indexUpload'});
    else if(sCmd==='cmdVersionMajor') fToChrome({type:'versionMajor'});
    else if(sCmd==='cmdVersionMinor') fToChrome({type:'versionMinor'});
    else if(sCmd==='cmdVersionPatch') fToChrome({type:'versionPatch'});
    else if(sCmd==='cmdIndexOnly') fToChrome({type:'indexOnly'});
    else if(sCmd==='cmdOpenRaw') fToChrome({type:'openRaw'});
    else fToChrome({type:'cmd', cmd: sCmd});      // cmdBold / cmdBlue / cmdRed / cmdGreen / cmdUrl -> bridge
  });

  // relay: iframe(bridge) <-> extension
  window.addEventListener('message', (e) => {
    const d = e.data || {};
    if (d.source === 'mcshv') {
      if (d.type === 'closeMenu') { oMenu.classList.remove('clsOpen'); return; }   // iframe click dismisses the ... menu
      if(d.type==='ready'){ bReady=true; oHint.style.display='none'; }              // bridge loaded → clear the server-down hint
      vscode.postMessage(d);
      return;
    }
    if (d.source === 'mcshv-host') {
      // Post-save reload: do it inside the bridge (location.replace → no new
      // history entry, so Back still steps through pages, not reload-states). The
      // bridge is always present here (we only reload after editing a loaded page).
      if (d.type === 'reload') { fToFrame('reloadPage', {keepPlace:true}); return; }  // post-save/structural → keep edit line
      if (d.type === 'setUrl') { url.value = d.url || ''; return; }
      if (d.type === 'navigate') { fLoadUrl(d.url); return; }   // reuse this tab: load another page
      if (d.type === 'menuKind') { fApplyMenuKind(d.kind); return; }
      if (d.type === 'status') { fShowStatus(d.message); return; }
      try { f.contentWindow.postMessage(d, '*'); } catch(_){}
    }
  });

  fToChrome({type:'ready'});

  // Load the page (cache-busted so a prior server-down failure isn't re-served), and
  // arm the "server down?" hint in case it doesn't come up.
  f.src = bust(f.getAttribute('data-url'));
  armHint();
</script>
</body></html>`;
}

// --- auto-sync viewer chord shortcuts from the user's keybindings.json --------

/** Default path of the user's keybindings.json for this OS (overridable by config). */
function fKeybindingsPath() {
  const oCfg = vscode.workspace.getConfiguration('mcshv');
  const sCustom = oCfg.get('keybindingsPath');
  if (sCustom) return String(sCustom).replace(/\\/g, '/');
  if (process.platform === 'win32' && process.env.APPDATA) {
    return process.env.APPDATA.replace(/\\/g, '/') + '/Code/User/keybindings.json';
  }
  const sHome = os.homedir().replace(/\\/g, '/');
  if (process.platform === 'darwin') return sHome + '/Library/Application Support/Code/User/keybindings.json';
  return sHome + '/.config/Code/User/keybindings.json';
}

/** Strip // and /* *\/ comments (string-aware) and trailing commas → strict JSON. */
function fStripJsonc(sText) {
  let sOut = '', bInStr = false, bEsc = false;
  for (let i = 0; i < sText.length; i++) {
    const c = sText[i], c2 = sText[i + 1];
    if (bInStr) {
      sOut += c;
      if (bEsc) bEsc = false;
      else if (c === '\\') bEsc = true;
      else if (c === '"') bInStr = false;
      continue;
    }
    if (c === '"') { bInStr = true; sOut += c; continue; }
    if (c === '/' && c2 === '/') { while (i < sText.length && sText[i] !== '\n') i++; sOut += '\n'; continue; }
    if (c === '/' && c2 === '*') { i += 2; while (i < sText.length && !(sText[i] === '*' && sText[i + 1] === '/')) i++; i++; continue; }
    sOut += c;
  }
  return sOut.replace(/,(\s*[}\]])/g, '$1');
}

/** Keep only the wrap/insert bindings and shape them for the bridge. */
function fTransformBindings(aBindings) {
  const oSeen = {};
  const aList = [];
  if (!Array.isArray(aBindings)) return aList;
  for (const oB of aBindings) {
    if (!oB || typeof oB.key !== 'string' || !oB.command) continue;
    const sChord = oB.key.toLowerCase().replace(/\s+/g, ' ').trim();
    if (!/^ctrl\+alt\+/.test(sChord)) continue;   // the viewer matcher only starts on ctrl+alt
    if (oSeen[sChord]) continue;                  // first winning binding for a chord
    const oArgs = oB.args || {};
    if (oB.command === 'type' && typeof oArgs.text === 'string') {
      oSeen[sChord] = 1; aList.push({ chord: sChord, kind: 'insert', text: oArgs.text });
    } else if (oB.command === 'editor.action.insertSnippet' && typeof oArgs.snippet === 'string') {
      oSeen[sChord] = 1;
      if (oArgs.snippet.indexOf('${TM_SELECTED_TEXT}') >= 0) aList.push({ chord: sChord, kind: 'wrap', tpl: oArgs.snippet });
      else aList.push({ chord: sChord, kind: 'insert', text: oArgs.snippet });
    }
    // runCommands / findWithArgs / clipboard macros → not representable, skipped.
  }
  return aList;
}

/** Parsed wrap/insert chords from keybindings.json (cached by path+mtime). */
function fReadUserShortcuts() {
  try {
    const sPath = fKeybindingsPath();
    const oStat = fs.statSync(sPath);
    if (sPath === oShortcutsCache.path && oStat.mtimeMs === oShortcutsCache.mtimeMs) return oShortcutsCache.list;
    const aList = fTransformBindings(JSON.parse(fStripJsonc(fs.readFileSync(sPath, 'utf8'))));
    oShortcutsCache = { path: sPath, mtimeMs: oStat.mtimeMs, list: aList };
    return aList;
  } catch (err) {
    console.error('[mcshv] keybindings.json read/parse failed:', err && err.message || err);
    return [];   // bridge keeps its built-in default
  }
}

function fEscapeAttr(s) {
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}
function fMakeNonce() {
  let s = '';
  const sChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < 24; i++) s += sChars.charAt(Math.floor(Math.random() * sChars.length));
  return s;
}

/** OUTPUT: true when the-local server answers. */
function fIsServerUp() {
  return new Promise((fResolve) => {
    const oReq = http.get(fOrigin() + '/', (oRes) => { oRes.resume(); fResolve(true); });
    oReq.setTimeout(1000, () => oReq.destroy());
    oReq.on('error', () => fResolve(false));
  });
}

/**
 * created: {2026-12-09}
 * DOING: file/version-major|minor|patch (CA+P V 1|2|3): the-version of the-<title> of the-current file
 *   '(McshCor000012.2-5-0.2026-12-08)' increases by 1 (major: X+1-0-0, minor: X-Y+1-0, patch: X-Y-Z+1),
 *   its date becomes today; then the-file is-saved and the-task 'Index names of DIR-LIST and upload' runs.
 * INPUT: sPartIn: 'major' | 'minor' | 'patch'
 */
async function fVersionBump(sPartIn) {
  const oEd = vscode.window.activeTextEditor;
  const sFile = (oEd && oEd.document.uri.scheme === 'file') ? oEd.document.uri.fsPath : sVisualFile;
  if (!sFile || !/\.last\.html$/i.test(sFile)) {
    vscode.window.showWarningMessage('Mcsh version: the current file is not a .last.html');
    return;
  }
  const oDoc = await vscode.workspace.openTextDocument(vscode.Uri.file(sFile));
  const sText = oDoc.getText();
  const rVersion = /(<title>[\s\S]*?\((?:Mcs|Hitp)[^\s()]*?\.)(\d+)-(\d+)-(\d+)\.(\d{4}-\d{2}-\d{2})((?:\s[^()]*)?\)[\s\S]*?<\/title>)/;
  const aM = sText.match(rVersion);
  if (!aM) {
    vscode.window.showWarningMessage('Mcsh version: no "(McshXxx.N-N-N.YYYY-MM-DD)" in the <title> of ' + path.basename(sFile));
    return;
  }
  let nMajor = Number(aM[2]), nMinor = Number(aM[3]), nPatch = Number(aM[4]);
  if (sPartIn === 'major') { nMajor++; nMinor = 0; nPatch = 0; }
  else if (sPartIn === 'minor') { nMinor++; nPatch = 0; }
  else nPatch++;
  const oNow = new Date(), fTwo = (n) => String(n).padStart(2, '0');
  const sDate = oNow.getFullYear() + '-' + fTwo(oNow.getMonth() + 1) + '-' + fTwo(oNow.getDate());
  const sVersionOld = aM[2] + '-' + aM[3] + '-' + aM[4] + '.' + aM[5];
  const sVersionNew = nMajor + '-' + nMinor + '-' + nPatch + '.' + sDate;
  // only the-version part changes: from the-end of aM[1] to the-start of aM[6]
  const nStart = aM.index + aM[1].length;
  const oRange = new vscode.Range(oDoc.positionAt(nStart), oDoc.positionAt(nStart + sVersionOld.length));
  const oEdit = new vscode.WorkspaceEdit();
  oEdit.replace(oDoc.uri, oRange, sVersionNew);
  if (!(await vscode.workspace.applyEdit(oEdit))) {
    vscode.window.showWarningMessage('Mcsh version: the edit failed');
    return;
  }
  await oDoc.save();
  vscode.window.setStatusBarMessage('Mcsh version: ' + sVersionOld + ' → ' + sVersionNew + ', saved; index DIR-LIST and upload…', 8000);
  vscode.commands.executeCommand('workbench.action.tasks.runTask', 'Index names of DIR-LIST and upload');
}

/**
 * DOING: it runs a-task of tasks.json by its label and waits for its end.
 * OUTPUT: the-exit-code of the-task.
 */
function fRunTaskWait(sLabelIn) {
  return new Promise((fResolve) => {
    const oEnd = vscode.tasks.onDidEndTaskProcess((oEvt) => {
      if (oEvt.execution.task.name !== sLabelIn) return;
      oEnd.dispose();
      fResolve(oEvt.exitCode);
    });
    vscode.commands.executeCommand('workbench.action.tasks.runTask', sLabelIn);
  });
}

/**
 * DOING: an-input box of the-valid commands that ALSO accepts with a-mouse click: a-quick-pick
 *   whose one line shows the-value as typed and the-explanation; a-click on it = Enter.
 * INPUT: oOptIn: { prompt, value } (as showInputBox).
 * OUTPUT: the-value, or undefined (Escape).
 */
function fInputClickValid(oOptIn) {
  const sPrompt = oOptIn.prompt || '';
  const oQp = vscode.window.createQuickPick();
  const fItem = (sIn) => [{
    label: '$(check) ' + (sIn.trim() || '(empty)'),
    detail: sPrompt + ' · click or Enter',
    alwaysShow: true
  }];
  oQp.placeholder = sPrompt;
  oQp.value = oOptIn.value || '';
  if (oQp.value) oQp.valueSelection = [0, oQp.value.length];
  oQp.items = fItem(oQp.value);
  oQp.ignoreFocusOut = true;
  oQp.onDidChangeValue((sIn) => { oQp.items = fItem(sIn); });
  return new Promise((fResolve) => {
    let bDone = false;
    oQp.onDidAccept(() => { bDone = true; fResolve(oQp.value); oQp.hide(); });
    oQp.onDidHide(() => { if (!bDone) fResolve(undefined); oQp.dispose(); });
    oQp.show();
  });
}

/**
 * DOING: it asks the-file to validate: the-current one prefilled (relative to the-worldview),
 *   any other can be written (fResolveFileValid).
 * OUTPUT: the-absolute path, or '' (Escape, or no such file: a-message).
 */
async function fPromptFileValid(sRootIn, sCmdIn, fStatusIn) {
  const sFileCur = await vscode.commands.executeCommand('mcshv.currentFile');
  const sFileCurRel = sFileCur ? path.relative(sRootIn, sFileCur).split(path.sep).join('/') : '';
  const sInput = await fInputClickValid({
    prompt: sCmdIn + ': the current file, or another: descr!@file#id | file#id | dirLag/McshLag000005.last.html | McshLag000005',
    value: sFileCurRel,
    valueSelection: sFileCurRel ? [0, sFileCurRel.length] : undefined,
    ignoreFocusOut: true
  });
  if (!sInput) return '';                                 // Escape: nothing
  const sFile = fResolveFileValid(sInput, sRootIn);
  if (!sFile) fStatusIn('no file for "' + sInput.trim() + '"');
  return sFile;
}

/** OUTPUT: the-worldview of a-path: the-nearest folder (itself or above) that holds a-dirNamidx, or ''. */
function fFindWorldview(sPathIn) {
  let sDir = sPathIn;
  for (let nGuard = 0; sDir && nGuard < 50; nGuard++) {
    try { if (fs.existsSync(path.join(sDir, 'dirNamidx'))) return sDir; } catch (oErr) { /* skip */ }
    const sUp = path.dirname(sDir);
    if (sUp === sDir) break;
    sDir = sUp;
  }
  return '';
}

/**
 * DOING: it asks the-worldview to validate: the-current one prefilled (its folder name);
 *   any other as a-folder name next to it (dirMcsh), a-path, or a-file of it in any form of
 *   fResolveFileValid (McshLag000005, dirLag/McshLag000005.last.html#id, descr!@file#id).
 * OUTPUT: the-absolute path of the-worldview, or '' (Escape, or none: a-message).
 */
async function fPromptWorldviewValid(sRootIn, sCmdIn, fStatusIn) {
  const sName = path.basename(sRootIn);
  const sInput = await fInputClickValid({
    prompt: sCmdIn + ': the current worldview, or another: dirMcsh | C:/dirNodews/dirMcsh | a file of it (McshLag000005, descr!@file#id)',
    value: sName,
    valueSelection: [0, sName.length],
    ignoreFocusOut: true
  });
  if (!sInput) return '';                                 // Escape: nothing
  const sIn = sInput.trim().replace(/[\\/]+$/, '');
  // a-folder: a-path, or a-name next to the-current worldview
  for (const sDir of [path.isAbsolute(sIn) ? sIn : '', path.join(path.dirname(sRootIn), sIn), path.join(sRootIn, sIn)]) {
    if (!sDir) continue;
    try { if (fs.existsSync(path.join(sDir, 'dirNamidx'))) return sDir; } catch (oErr) { /* skip */ }
  }
  // a-file: its worldview
  const sFile = fResolveFileValid(sIn, sRootIn);
  const sRoot = sFile ? fFindWorldview(path.dirname(sFile)) : '';
  if (!sRoot) fStatusIn('no worldview for "' + sInput.trim() + '"');
  return sRoot;
}

/**
 * DOING: validate-file: it asks the-file (the-current one prefilled; any other as
 *   "descr!@file#id" | "file#id" | "dirLag/McshLag000005.last.html#id" | "McshLag000005"),
 *   saves it and asks
 *   a) report: only report,
 *   b) fix: the-task 'fix current-FILE' (createMcsh.mjs --auto --file: the-unambiguous
 *      fixes), then report.
 *   The-report: the-task 'validate current-FILE', then the-report in the-default
 *   browser, which gets the-focus. Every run opens a-new tab and the-older tabs stay
 *   open with their report, to compare before and after a-fix; the-tab title has the-time
 *   of the-run (see reporter.js). The-validator writes the-report on every run, findings
 *   or not, next to itself.
 * INPUT: fStatusIn: it shows a-message.
 */
async function fRunValidCurrent(fStatusIn) {
  const sRoot = await vscode.commands.executeCommand('mcshv.currentWorldview');
  if (!sRoot) return fStatusIn('no current file to validate');
  const sFile = await fPromptFileValid(sRoot, 'validate-file', fStatusIn);
  if (!sFile) return;
  await fRunValidFile(fStatusIn, sRoot, sFile, '');
}

/**
 * DOING: validate-concept: it asks the-concept (the-one of the-cursor (text editor: its para-concept, else its section) | of the-URL bar prefilled,
 *   dirLag/McshLag000005.last.html#idX; any other as validate-file, with its #id), then as
 *   validate-file, ONLY for that concept (its section | paragraph):
 *   a) report: validatorMcsh --id, with its parts described elsewhere (link-headings, 2 levels); the-fix leaves them,
 *   b) fix: createMcsh --auto --id (the-unambiguous fixes inside it), then inheritEdit --op reorder
 *      (its numbers without gaps or duplicates, the-specifics follow), then report.
 *   No #id, or #idOverview: the-same as validate-file.
 * INPUT: fStatusIn: it shows a-message.
 */
async function fRunValidConcept(fStatusIn) {
  const sRoot = await vscode.commands.executeCommand('mcshv.currentWorldview');
  if (!sRoot) return fStatusIn('no current concept to validate');
  const oConcept = await fPromptConceptValid(sRoot, 'validate-concept', fStatusIn);
  if (!oConcept) return;
  await fRunValidFile(fStatusIn, sRoot, oConcept.sFile, oConcept.sId);
}

/**
 * DOING: it asks the-concept to validate: the-one of the-cursor (text editor) | of the-URL bar prefilled
 *   (dirLag/McshLag000005.last.html#idX, when the-visual editor shows the-current file; else the-current
 *   file alone); any other as validate-file, with its #id.
 * OUTPUT: { sFile, sId } (sId '' = the-whole file: no #id, or #idOverview), or null (Escape, or no file: a-message).
 */
async function fPromptConceptValid(sRootIn, sCmdIn, fStatusIn) {
  const sFileCur = await vscode.commands.executeCommand('mcshv.currentFile');
  const fNorm = (sIn) => String(sIn || '').replace(/\\/g, '/').toLowerCase();
  let sHash = sHashVisual && fNorm(sFileCur) === fNorm(sVisualFile) ? '#' + sHashVisual : '';
  // a-text editor of the-file (a-focused visual editor has none): the-concept of the-cursor
  const oEd = vscode.window.activeTextEditor;
  if (oEd && oEd.document.uri.scheme === 'file' && fNorm(oEd.document.uri.fsPath) === fNorm(sFileCur)) {
    const sId = await fConceptIdAtCursor(sRootIn, oEd);
    if (sId !== null) sHash = sId ? '#' + sId : '';
  }
  const sValue = sFileCur ? path.relative(sRootIn, sFileCur).split(path.sep).join('/') + sHash : '';
  const sInput = await fInputClickValid({
    prompt: sCmdIn + ': the concept of the cursor | URL bar, or another: descr!@file#id | file#id | dirLag/McshLag000005.last.html#id',
    value: sValue,
    valueSelection: sValue ? [0, sValue.length] : undefined,
    ignoreFocusOut: true
  });
  if (!sInput) return null;                               // Escape: nothing
  const { sFile, sId } = fResolveFileIdValid(sInput, sRootIn);
  if (!sFile) { fStatusIn('no file for "' + sInput.trim() + '"'); return null; }
  return { sFile, sId: sId === 'idOverview' ? '' : sId };
}

/**
 * DOING: the-concept at the-cursor of a-text editor, by dirMcshmgr/dirValid/conceptRange.js
 *   (the-same rule as validatorMcsh --id): a-para-concept (para with name), else its section.
 * OUTPUT: the-id, '' (the-file-concept), or null (conceptRange.js not loaded).
 */
async function fConceptIdAtCursor(sRootIn, oEdIn) {
  try {
    const sPath = path.join(path.dirname(sRootIn), 'dirMcshmgr', 'dirValid', 'conceptRange.js');
    const oMod = await import(require('url').pathToFileURL(sPath).href);
    return oMod.fFindConceptIdAt(oEdIn.document.getText(), oEdIn.selection.active.line);
  } catch (oErr) {
    return null;
  }
}

/**
 * DOING: it validates sFileIn, or only its concept sIdIn ('' = the-whole file): it asks
 *   report | fix, saves the-file, fixes (createMcsh --auto [--id], then the-gaps: inheritEdit
 *   --op reorder --id | --op reorder-file) and reports (validatorMcsh [--id]).
 */
async function fRunValidFile(fStatusIn, sRootIn, sFileIn, sIdIn) {
  const sBase = path.basename(sFileIn);
  const sWhat = sIdIn ? sBase + '#' + sIdIn : sBase;
  const sCmd = sIdIn ? 'validate-concept' : 'validate-file';
  const oPick = await vscode.window.showQuickPick([
    { label: 'report', description: 'only report' + (sIdIn ? ' the concept' : ''), sMode: 'report' },
    { label: 'fix', description: (sIdIn ? 'fix unambiguous inside #' + sIdIn : 'fix unambiguous') + ', fill the number gaps (reorder), then report', sMode: 'fix' }
  ], { placeHolder: sCmd + ': ' + sWhat });
  if (!oPick) return;                                     // Escape: nothing
  const oDoc = vscode.workspace.textDocuments.find((oIn) => oIn.isDirty && oIn.uri.fsPath.toLowerCase() === sFileIn.toLowerCase());
  if (oDoc) await oDoc.save();
  const sDirValid = path.join(path.dirname(sRootIn), 'dirMcshmgr', 'dirValid');
  const aArgId = sIdIn ? ['--id', sIdIn] : [];

  if (oPick.sMode === 'fix') {
    // 1. the-numbers without gaps or duplicates (inheritance/reorder): consecutive, the-specifics follow;
    //   validate-concept: its concept; validate-file: every concept of the-file (reorder-file).
    //   BEFORE createMcsh: its inheritance fix then renews the-markers (LAST_INHERITED) the-reorder left in the-file
    let sReorder = '';
    const oRe = await fRunInheritEdit(sFileIn, sIdIn ? ['--op', 'reorder', '--id', sIdIn] : ['--op', 'reorder-file']);
    const nNum = oRe.bOk ? (oRe.aLine || []).filter((sL) => /^(NUMBER|FOLLOW) /.test(sL)).length : 0;
    if (oRe.bOk) sReorder = ' · reorder: ' + nNum + ' renumbered' + (sIdIn ? '' : ' in ' + (oRe.nConcept || 0) + ' concepts');
    else sReorder = /without gaps/.test(oRe.sWhy || '') ? ' · reorder: no gaps' : ' · reorder: ' + (oRe.sWhy || 'not done');
    // 2. the-arguments of the-task 'fix current-FILE', for any file (and concept)
    const nExit = await fRunShellWait('fix ' + sWhat,
      ['../dirMcshmgr/dirValid/createMcsh.mjs', sRootIn, '--auto', '--file', sBase, ...aArgId, '--fix'], sRootIn);
    if (nExit !== 0) return fStatusIn('fix failed, see the terminal' + sReorder);
    // createMcsh.txt line 4: "  N files written · dupname 3 · nest 0 · …"
    let sTotal = '';
    try { sTotal = fs.readFileSync(path.join(sDirValid, 'createMcsh.txt'), 'utf8').split('\n')[3].trim(); } catch (oErr) { /* no report */ }
    fStatusIn('fix: ' + (sTotal || 'done') + ' (createMcsh.txt)' + sReorder);
  }

  const nStart = Date.now();
  // the-arguments of the-task 'validate current-FILE', for any file (and concept)
  await fRunShellWait('validate ' + sWhat,
    ['../dirMcshmgr/dirValid/validatorMcsh', path.dirname(sFileIn), '--file', sBase, ...aArgId], sRootIn);
  await fOpenReport(sDirValid, nStart, fStatusIn, oPick.sMode === 'fix');
}

/**
 * DOING: it opens the-validator-report of a-run that started at nStartIn, in the-default
 *   browser, in a-new tab. An-older report is NOT opened: the-run wrote none.
 *   After a-fix (bFixIn), the-fix report createMcsh.txt is added at the-report's end:
 *   what was fixed and skipped, under what the-validator found after it.
 */
async function fOpenReport(sDirValidIn, nStartIn, fStatusIn, bFixIn = false) {
  const sReport = path.join(sDirValidIn, 'validator-report.html');
  // an old report must not pass as this run's: mtime has at least 1s resolution here
  let nMtime = 0;
  try { nMtime = fs.statSync(sReport).mtimeMs; } catch (oErr) { /* no report */ }
  if (nMtime < nStartIn - 1000) return fStatusIn('validator wrote no report, see the terminal');
  if (bFixIn) {
    try {
      const sFixLog = fs.readFileSync(path.join(sDirValidIn, 'createMcsh.txt'), 'utf8');
      const sEsc = sFixLog.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const sHtml = fs.readFileSync(sReport, 'utf8');
      const sAdd = `<h2 id="idFix">the fix: createMcsh.txt</h2>\n<pre class="log">${sEsc.trim()}</pre>\n`;
      fs.writeFileSync(sReport, sHtml.includes('</body>') ? sHtml.replace('</body>', sAdd + '</body>') : sHtml + sAdd);
    } catch (oErr) { /* no fix report: the-validator report alone */ }
  }
  // a-new ?_r per run: a-new URL, so the-browser opens a-new tab
  const sUrl = await fIsServerUp() ? fDisplayUrlForPath(sReport) : '';
  vscode.env.openExternal(sUrl ? vscode.Uri.parse(sUrl + '?_r=' + Date.now()) : vscode.Uri.file(sReport));
}

/**
 * DOING: it runs `node aArgIn` in sCwdIn as a-task in the-shared task-terminal and waits.
 * OUTPUT: the-exit-code.
 */
function fRunShellWait(sNameIn, aArgIn, sCwdIn) {
  return new Promise((fResolve) => {
    const oTask = new vscode.Task({ type: 'shell', task: sNameIn }, vscode.TaskScope.Workspace, sNameIn, 'mcshv',
      new vscode.ShellExecution('node', aArgIn, { cwd: sCwdIn }));
    oTask.presentationOptions = { reveal: vscode.TaskRevealKind.Always, panel: vscode.TaskPanelKind.Shared };
    // listen BEFORE the-start: a-fast failure can end before executeTask resolves
    const oEnd = vscode.tasks.onDidEndTaskProcess((oEvt) => {
      if (oEvt.execution.task.name !== sNameIn || oEvt.execution.task.source !== 'mcshv') return;
      oEnd.dispose();
      fResolve(oEvt.exitCode);
    });
    vscode.tasks.executeTask(oTask);
  });
}

// the-rules with their own createMcsh.mjs mode (see its --help; the-same modes --auto runs);
// every other rule is fixed by createMcsh.mjs --code <rule> (its ooFixCode: a-fix, or why none)
const oModeFixByCode = {
  MvreName01_duplicate_line: 'dupname', Hvrw08: 'nest', Hvrw07: 'headgap',
  MvrwSect01_description_miss: 'missing', MvrwSect03_name_miss: 'name', MvreFmmn01_char: 'mainname', MvrwId13_suffix_srtr: 'srtr'
};
// OUTPUT: the-createMcsh.mjs arguments that fix a-rule
const fArgFix = (sCodeIn) => oModeFixByCode[sCodeIn] ? ['--' + oModeFixByCode[sCodeIn]] : ['--code', sCodeIn];
// the-rule chosen last: highlighted in the-list next time
let sCodeLast = '';

/**
 * OUTPUT: [{sCode, sDesc}] the-validator rules, from the-header comments of
 *   structuralMcsh.js (Mvr..) and structuralHitp.js (Hvr..): " *  MvrwSect01_description_miss  CnptSect ...".
 */
function fReadRuleAll(sDirValidIn) {
  const aoRule = [];
  for (const sName of ['structuralMcsh.js', 'structuralHitp.js']) {
    let sText = '';
    try { sText = fs.readFileSync(path.join(sDirValidIn, sName), 'utf8'); } catch (oErr) { continue; }
    const sHead = sText.slice(0, sText.indexOf('*/'));
    // a-code is "MvrwId13_suffix_srtr" (Mcsh, with its name) or "Hvre06" (Hitp)
    for (const aM of sHead.matchAll(/^ \*\s+((?:Mvr|Hvr)[A-Za-z]*\d+(?:_\w+)?)\s+(.+)$/gm)) {
      if (!aoRule.some((oRule) => oRule.sCode === aM[1])) aoRule.push({ sCode: aM[1], sDesc: aM[2].trim() });
    }
  }
  return aoRule;
}

/**
 * OUTPUT: the-dirs of a-worldview that hold .last.html files, relative ('dirCor',
 *   'dirStn/dirHitp'), alphabetically; '.' for the-worldview's own files.
 */
function fReadDirAll(sRootIn) {
  const aDir = [];
  const fWalk = (sDirIn) => {
    let aoEnt = [];
    try { aoEnt = fs.readdirSync(sDirIn, { withFileTypes: true }); } catch (oErr) { return; }
    if (aoEnt.some((oEnt) => oEnt.isFile() && oEnt.name.endsWith('.last.html'))) {
      aDir.push(path.relative(sRootIn, sDirIn).split(path.sep).join('/') || '.');
    }
    for (const oEnt of aoEnt) {
      if (oEnt.isDirectory() && !['.git', 'node_modules'].includes(oEnt.name) && !/\.files$/i.test(oEnt.name)) {
        fWalk(path.join(sDirIn, oEnt.name));
      }
    }
  };
  fWalk(sRootIn);
  return aDir.sort((sA, sB) => sA.localeCompare(sB, 'en'));
}
// the-dir chosen last in validate-directory-with-rule
let sDirLast = '';

/**
 * DOING: validate-file-with-rule | validate-directory-with-rule | validate-worldview-with-rule:
 *   it asks (the-dir,) a-rule, then
 *   a) report: only report that rule,
 *   b) fix and report: the-rule's createMcsh.mjs mode with --file | --dir | --all and --fix, then report.
 *   The-report is validatorMcsh --code <rule> on the-current file | the-dir | the-worldview,
 *   in a-new browser tab.
 *   The-dir: the-current file's dir is highlighted, any dir of the-worldview can be chosen.
 *   validate-concept-with-rule: as validate-file-with-rule, with --id: the-concept of the-cursor | URL bar (asked),
 *   fixed and reported only inside it.
 *   validate-directory | validate-worldview | validate-list (bRuleIn false): every rule, no rule
 *   asked; the-fix is createMcsh --auto (the-unambiguous fixes).
 * INPUT: fStatusIn: it shows a-message; sScopeIn: 'concept' | 'file' | 'dir' | 'worldview' | 'list';
 *   bRuleIn: one rule (asked) | every rule.
 */
async function fRunValidRule(fStatusIn, sScopeIn = 'file', bRuleIn = true) {
  const sRootCur = await vscode.commands.executeCommand('mcshv.currentWorldview');
  if (!sRootCur) return fStatusIn('no current file to validate');
  // concept | file | directory | list | worldview, -with-rule or not
  const sCmd = `validate-${sScopeIn === 'dir' ? 'directory' : sScopeIn}${bRuleIn ? '-with-rule' : ''}`;
  // the-worldview: asked for validate-worldview(-with-rule), the-current one prefilled
  const sRoot = sScopeIn === 'worldview'
    ? await fPromptWorldviewValid(sRootCur, sCmd, fStatusIn)
    : sRootCur;
  if (!sRoot) return;
  const sDirValid = path.join(path.dirname(sRoot), 'dirMcshmgr', 'dirValid');
  // the-concept: asked, the-one of the-cursor | URL bar prefilled ('' id = the-whole file)
  const oConcept = sScopeIn === 'concept' ? await fPromptConceptValid(sRoot, sCmd, fStatusIn) : null;
  if (sScopeIn === 'concept' && !oConcept) return;
  const aArgId = oConcept && oConcept.sId ? ['--id', oConcept.sId] : [];
  // the-file: asked, the-current one prefilled; the-other scopes use the-current file
  const sFile = oConcept ? oConcept.sFile
    : sScopeIn === 'file' ? await fPromptFileValid(sRoot, sCmd, fStatusIn)
    : await vscode.commands.executeCommand('mcshv.currentFile');
  if (sScopeIn === 'file' && !sFile) return;
  // the-worldview is the-dir '' of itself: the-same report and save as a-dir
  const bDirIn = sScopeIn !== 'file' && sScopeIn !== 'concept';

  // the-dir: current file's dir first highlighted (else the-last chosen), any other can be chosen
  let sDirRel = '';
  if (sScopeIn === 'dir') {
    const sDirCur = path.relative(sRoot, path.dirname(sFile || sRoot)).split(path.sep).join('/') || '.';
    const oQpDir = vscode.window.createQuickPick();
    oQpDir.items = fReadDirAll(sRoot).map((sIn) => ({ label: sIn, description: sIn === sDirCur ? 'current' : '' }));
    oQpDir.placeholder = sCmd + ': choose directory (the-current one is highlighted)';
    const oItemCur = oQpDir.items.find((oIn) => oIn.label === sDirCur) ?? oQpDir.items.find((oIn) => oIn.label === sDirLast);
    if (oItemCur) oQpDir.activeItems = [oItemCur];
    const oDir = await new Promise((fResolve) => {
      oQpDir.onDidAccept(() => { fResolve(oQpDir.selectedItems[0]); oQpDir.hide(); });
      oQpDir.onDidHide(() => { fResolve(undefined); oQpDir.dispose(); });
      oQpDir.show();
    });
    if (!oDir) return;
    sDirRel = sDirLast = oDir.label;
  }
  // the-list: dirManager/validate.txt of the-worldview, files and dirs; missing or empty → it is
  // created (with the-current file) and opened, to write it
  const sListRel = 'dirManager/validate.txt';
  const sListAbs = path.join(sRoot, sListRel);
  const fOpenList = async () => { await vscode.window.showTextDocument(vscode.Uri.file(sListAbs), { preview: false }); };
  let nListEntry = 0;
  if (sScopeIn === 'list') {
    if (!fs.existsSync(sListAbs)) {
      const sFileRel = sFile ? path.relative(sRoot, sFile).split(path.sep).join('/') : 'dirCor/McshCor000003.last.html';
      fs.mkdirSync(path.dirname(sListAbs), { recursive: true });
      fs.writeFileSync(sListAbs, '# validate-list-with-rule: one entry per line, relative to the worldview\n' +
        '#   a file:  dirCor/McshCor000003.last.html\n#   a dir:   dirHmn/   (its files and sub-dirs)\n' + sFileRel + '\n');
    }
    nListEntry = fs.readFileSync(sListAbs, 'utf8').split(/\r?\n/).filter((sLine) => sLine.trim() && !sLine.trim().startsWith('#')).length;
    if (nListEntry === 0) {
      await fOpenList();
      return fStatusIn(sListRel + ' is empty: write its files and dirs, then run again');
    }
  }
  // what the-run is on: the-file, the-dir, the-list or the-worldview
  const sBase = sScopeIn === 'worldview' ? path.basename(sRoot)
    : sScopeIn === 'list' ? `${sListRel} (${nListEntry} entries)`
    : bDirIn ? sDirRel : path.basename(sFile || '') + (aArgId.length ? '#' + aArgId[1] : '');

  // every rule (bRuleIn false): no rule asked, the-fix is --auto
  const oRule = bRuleIn ? await fPickRuleValid(sDirValid, sCmd + ': ' + sBase, fStatusIn) : { sCode: '' };
  if (!oRule) return;                                     // Escape | no rules: nothing
  const sWhatRule = oRule.sCode || 'every rule';
  const aArgFix = bRuleIn ? fArgFix(oRule.sCode) : ['--auto'];
  const aArgCode = bRuleIn ? ['--code', oRule.sCode] : [];
  const aoPick = [
    { label: 'report', description: 'only report ' + sWhatRule, bFix: false },
    { label: 'fix and report', description: 'createMcsh ' + aArgFix.join(' ') + (bRuleIn ? '' : ' (unambiguous)') + ', then report' +
      (sScopeIn === 'worldview' ? ' · EVERY file of the worldview' : '') +
      (aArgId.length ? ' · only inside #' + aArgId[1] : ''), bFix: true }
  ];
  if (sScopeIn === 'list') aoPick.push({ label: 'edit list', description: 'open ' + sListRel, bEdit: true });
  const oPick = await vscode.window.showQuickPick(aoPick, { placeHolder: sCmd + ': ' + sWhatRule + ': ' + sBase });
  if (!oPick) return;
  if (oPick.bEdit) return fOpenList();

  // save what the-run reads: the-file, or every open file of the-dir
  const sDirAbs = path.join(sRoot, sDirRel);
  for (const oDoc of vscode.workspace.textDocuments.filter((oIn) => oIn.isDirty)) {
    const bIn = bDirIn ? (oDoc.uri.fsPath + path.sep).toLowerCase().startsWith((sDirAbs + path.sep).toLowerCase())
      : oDoc.uri.fsPath.toLowerCase() === sFile.toLowerCase();
    if (bIn) await oDoc.save();
  }
  const aArgWhere = sScopeIn === 'worldview' ? ['--all'] : sScopeIn === 'list' ? ['--list', sListRel]
    : bDirIn ? ['--dir', sDirRel] : ['--file', path.basename(sFile), ...aArgId];

  if (oPick.bFix) {
    const nExit = await fRunShellWait('fix ' + sWhatRule + ' ' + sBase,
      ['../dirMcshmgr/dirValid/createMcsh.mjs', sRoot, ...aArgFix, ...aArgWhere, '--fix'], sRoot);
    if (nExit !== 0) return fStatusIn('fix failed, see the terminal');
    // createMcsh.txt line 4: "  N files written · …"
    let sTotal = '';
    try { sTotal = fs.readFileSync(path.join(sDirValid, 'createMcsh.txt'), 'utf8').split('\n')[3].trim(); } catch (oErr) { /* no report */ }
    fStatusIn('fix ' + sWhatRule + ': ' + (sTotal || 'done') + ' (createMcsh.txt)');
  }

  const nStart = Date.now();
  await fRunShellWait('validate ' + sWhatRule + ' ' + sBase, sScopeIn === 'list'
    ? ['../dirMcshmgr/dirValid/validatorMcsh', sRoot, '--list', sListRel, ...aArgCode]
    : bDirIn
    ? ['../dirMcshmgr/dirValid/validatorMcsh', sDirAbs, ...aArgCode]
    : ['../dirMcshmgr/dirValid/validatorMcsh', path.dirname(sFile), '--file', path.basename(sFile), ...aArgId, ...aArgCode], sRoot);
  await fOpenReport(sDirValid, nStart, fStatusIn, oPick.bFix);
}

/**
 * DOING: it asks a-rule of the-validator: alphabetically by code, the-last chosen highlighted, not moved.
 * OUTPUT: { sCode, … } | null (Escape, or no rules: a-message).
 */
async function fPickRuleValid(sDirValid, sWhatIn, fStatusIn) {
  const aoRule = fReadRuleAll(sDirValid);
  if (!aoRule.length) { fStatusIn('no rules found in dirValid/structural*.js'); return null; }
  aoRule.sort((oA, oB) => oA.sCode.localeCompare(oB.sCode, 'en'));
  const oQp = vscode.window.createQuickPick();
  oQp.items = aoRule.map((oIn) => ({
    label: oIn.sCode, description: oIn.sDesc, sCode: oIn.sCode
  }));
  oQp.placeholder = sWhatIn + ': choose rule';
  oQp.matchOnDescription = true;
  const nItemLast = oQp.items.findIndex((oIn) => oIn.sCode === sCodeLast);
  const oRule = await new Promise((fResolve) => {
    oQp.onDidAccept(() => { fResolve(oQp.selectedItems[0]); oQp.hide(); });
    oQp.onDidHide(() => { fResolve(undefined); oQp.dispose(); });
    oQp.show();
    if (nItemLast === -1) return;
    // the-last chosen in the-MIDDLE of the-list: the-quick-pick scrolls only as far as
    //   needed, so the-item half a-page BELOW is made active first (that scrolls it to
    //   the-bottom), then the-chosen one (already visible: no scroll)
    const nRowHalf = 5;
    oQp.activeItems = [oQp.items[Math.min(nItemLast + nRowHalf, oQp.items.length - 1)]];
    setTimeout(() => { oQp.activeItems = [oQp.items[nItemLast]]; }, 50);
  });
  if (!oRule) return null;                                // Escape: nothing
  sCodeLast = oRule.sCode;
  return oRule;
}

/** OUTPUT: today as YYYY-MM-DD, local time (as the-snippet ${CURRENT_YEAR}-${CURRENT_MONTH}-${CURRENT_DATE}). */
function fDateToday() {
  const oNow = new Date();
  const fTwo = (nIn) => String(nIn).padStart(2, '0');
  return `${oNow.getFullYear()}-${fTwo(oNow.getMonth() + 1)}-${fTwo(oNow.getDate())}`;
}

/**
 * DOING: edit/insert/para/description-and-name (Ctrl+Alt+P P P) in a-source tab: before the-cursor
 *   line, the-description:: and name:: paragraphs of its section (moModel.fBuildParaDsnNam), in one edit,
 *   no clipboard; the-cursor after "<br>· " to write the-description.
 *   The-visual editor does it by its bridge (structure op paraDsnNam).
 */
async function fInsertParaDsnNam() {
  const oEd = vscode.window.activeTextEditor;
  if (!oEd) return vscode.window.setStatusBarMessage('Mcs: no text editor', 4000);
  const oDoc = oEd.document;
  const nOffLine = oDoc.offsetAt(new vscode.Position(oEd.selection.active.line, 0));
  const oPara = moModel.fBuildParaDsnNam(oDoc.getText(), nOffLine, fDateToday());
  if (!oPara) return vscode.window.setStatusBarMessage('Mcs: no section above the cursor', 4000);
  const bOk = await oEd.edit((oBuilder) => oBuilder.insert(oDoc.positionAt(oPara.nAt), oPara.sInsert));
  if (!bOk) return;
  const oPos = oDoc.positionAt(oPara.nAt + oPara.nCursor);
  oEd.selection = new vscode.Selection(oPos, oPos);
  oEd.revealRange(new vscode.Range(oPos, oPos), vscode.TextEditorRevealType.InCenterIfOutsideViewport);
}

/**
 * DOING: edit/insert/para/generic (Ctrl+Alt+P P G) in a-source tab: AFTER the-para of the-cursor, the-generic-tree::
 *   para of its concept (moModel.fBuildParaGeneric); the-cursor at the-end of its "<br>===" line.
 *   It exists: the-cursor goes to it.
 */
async function fInsertParaGeneric() {
  const oEd = vscode.window.activeTextEditor;
  if (!oEd) return vscode.window.setStatusBarMessage('Mcs: no text editor', 4000);
  const oDoc = oEd.document;
  const oGen = moModel.fBuildParaGeneric(oDoc.getText(), oDoc.offsetAt(oEd.selection.active),
    path.basename(oDoc.uri.fsPath).replace(/\.last\.html$/i, ''));
  if (oGen.sWhy) return vscode.window.setStatusBarMessage('Mcs: ' + oGen.sWhy, 6000);
  const fGo = (nIn) => {
    const oPos = oDoc.positionAt(nIn);
    oEd.selection = new vscode.Selection(oPos, oPos);
    oEd.revealRange(new vscode.Range(oPos, oPos), vscode.TextEditorRevealType.InCenterIfOutsideViewport);
  };
  if (oGen.nAtExist != null) {
    vscode.window.setStatusBarMessage('Mcs: the generic-tree:: para exists', 4000);
    return fGo(oGen.nAtExist);
  }
  const bOk = await oEd.edit((oBuilder) => oBuilder.insert(oDoc.positionAt(oGen.nAt), oGen.sInsert));
  if (bOk) fGo(oGen.nAt + oGen.nCursor);
}

/**
 * DOING: edit/insert/sect/tree-gen-spe | tree-whole-part | tree-parent-child (Ctrl+Alt+P T G|W|P) in
 *   a-source tab: before the-cursor line, the-tree section of the-cursor's concept (moModel.fBuildTree),
 *   in one edit, no clipboard; the-cursor at the-end of its first "<br>===" line.
 *   The-tree exists: the-cursor goes to it. No Fmmn: a-message, nothing inserted.
 *   The-visual editor does it by its bridge (structure op tree, the-automatic place).
 * INPUT: sKindIn: 'gs' | 'wp' | 'pc'.
 */
async function fInsertTree(sKindIn) {
  const oEd = vscode.window.activeTextEditor;
  if (!oEd) return vscode.window.setStatusBarMessage('Mcs: no text editor', 4000);
  const oDoc = oEd.document;
  const nOffLine = oDoc.offsetAt(new vscode.Position(oEd.selection.active.line, 0));
  const oTree = moModel.fBuildTree(oDoc.getText(), nOffLine, sKindIn, fDateToday(), false,
    path.basename(oDoc.uri.fsPath).replace(/\.last\.html$/i, ''));
  if (oTree.sWhy) return vscode.window.setStatusBarMessage('Mcs: ' + oTree.sWhy, 6000);
  const fGo = (nIn) => {
    const oPos = oDoc.positionAt(nIn);
    oEd.selection = new vscode.Selection(oPos, oPos);
    oEd.revealRange(new vscode.Range(oPos, oPos), vscode.TextEditorRevealType.InCenterIfOutsideViewport);
  };
  if (oTree.nAtExist != null) {
    vscode.window.setStatusBarMessage('Mcs: the tree exists', 4000);
    return fGo(oTree.nAtExist);
  }
  const bOk = await oEd.edit((oBuilder) => oBuilder.insert(oDoc.positionAt(oTree.nAt), oTree.sInsert));
  if (bOk) fGo(oTree.nAt + oTree.nCursor);
}

/**
 * DOING: edit/insert/element/audio (Ctrl+Alt+P E A) in a-source tab: AFTER the-cursor line, at its indentation
 *   (a-"<br>" line's, else 4 spaces): <span class="clsAudio"> <button class="clsAudioBtn">🗣</button>
 *   <audio src=".mp3"></audio> </span>, one per line; the-cursor before ".mp3".
 */
async function fInsertAudio() {
  const oEd = vscode.window.activeTextEditor;
  if (!oEd) return vscode.window.setStatusBarMessage('Mcs: no text editor', 4000);
  const oDoc = oEd.document;
  const oLine = oDoc.lineAt(oEd.selection.active.line);
  const aIndent = oLine.text.match(/^([ \t]*)</);
  const sIndent = aIndent ? aIndent[1] : '    ';
  const sEol = oDoc.eol === vscode.EndOfLine.CRLF ? '\r\n' : '\n';
  const bOk = await oEd.edit((oBuilder) => oBuilder.insert(oLine.range.end, moModel.aAudioLine.map((sL) => sEol + sIndent + sL).join('')));
  if (!bOk) return;
  const nAudio = moModel.aAudioLine.findIndex((sL) => sL.startsWith(moModel.sAudioCursor));
  const oPos = new vscode.Position(oLine.lineNumber + 1 + nAudio, sIndent.length + moModel.sAudioCursor.length);
  oEd.selection = new vscode.Selection(oPos, oPos);
  oEd.revealRange(new vscode.Range(oPos, oPos), vscode.TextEditorRevealType.InCenterIfOutsideViewport);
}

/**
 * DOING: edit/insert/line/break | key-value | sentence (Ctrl+Alt+L B | K | S) in a-source tab: a-new line AFTER
 *   the-cursor line: "<br>" | "<br>× " | "<br>· ", with the-indentation of a-"<br>" cursor line (else 4 spaces);
 *   the-cursor at its end.
 * INPUT: sMarkIn: '' | '× ' | '· '.
 */
async function fInsertLine(sMarkIn) {
  const oEd = vscode.window.activeTextEditor;
  if (!oEd) return vscode.window.setStatusBarMessage('Mcs: no text editor', 4000);
  const oDoc = oEd.document;
  const oLine = oDoc.lineAt(oEd.selection.active.line);
  const aIndent = oLine.text.match(/^([ \t]*)<br/);
  const sNew = (aIndent ? aIndent[1] : '    ') + '<br>' + sMarkIn;
  const sEol = oDoc.eol === vscode.EndOfLine.CRLF ? '\r\n' : '\n';
  const bOk = await oEd.edit((oBuilder) => oBuilder.insert(oLine.range.end, sEol + sNew));
  if (!bOk) return;
  const oPos = new vscode.Position(oLine.lineNumber + 1, sNew.length);
  oEd.selection = new vscode.Selection(oPos, oPos);
  oEd.revealRange(new vscode.Range(oPos, oPos), vscode.TextEditorRevealType.InCenterIfOutsideViewport);
}

/**
 * DOING: edit/insert/sect/doing (Ctrl+Alt+P T D) in a-source tab: the-DOING section of the-cursor's concept,
 *   after its info-resource, before its evoluting (moModel.fBuildDoing); the-cursor at the-end of its date line.
 *   It exists: the-cursor goes to it.
 */
async function fInsertDoing() {
  const oEd = vscode.window.activeTextEditor;
  if (!oEd) return vscode.window.setStatusBarMessage('Mcs: no text editor', 4000);
  const oDoc = oEd.document;
  const oDoing = moModel.fBuildDoing(oDoc.getText(), oDoc.offsetAt(oEd.selection.active), fDateToday());
  if (oDoing.sWhy) return vscode.window.setStatusBarMessage('Mcs: ' + oDoing.sWhy, 6000);
  const fGo = (nIn) => {
    const oPos = oDoc.positionAt(nIn);
    oEd.selection = new vscode.Selection(oPos, oPos);
    oEd.revealRange(new vscode.Range(oPos, oPos), vscode.TextEditorRevealType.InCenterIfOutsideViewport);
  };
  if (oDoing.nAtExist != null) {
    vscode.window.setStatusBarMessage('Mcs: the DOING section exists', 4000);
    return fGo(oDoing.nAtExist);
  }
  const bOk = await oEd.edit((oBuilder) => oBuilder.insert(oDoc.positionAt(oDoing.nAt), oDoing.sInsert));
  if (bOk) { fGo(oDoing.nAt + oDoing.nCursor); vscode.window.setStatusBarMessage('Mcs: DOING #' + oDoing.sId, 6000); }
}

const oLastGenSpe = { gen: '', spe: '', whl: '', prt: '', prn: '', chd: '' };                  // the-last generic | specific asked (edit/insert/concept/…)

/**
 * DOING: edit/insert/concept/generic | specific (Ctrl+Alt+P C G | S): it asks the-generic | specific
 *   (McshTchInf000009#idLMcshuser, McshTchInf000009.last.html#idLMcshuser, dirTchInf/…, name!@file#id), reads its
 *   names (descriptive-main-name) and builds the-insert at nOffIn of oDocIn (moModel.fBuildGenSpe).
 * INPUT: sKindIn: 'gen' | 'spe' | 'whl' | 'prt' | 'prn' | 'chd'.
 * OUTPUT: { nAt, sInsert, nCursor, sHow }, or null (Escape, or a-message shown).
 */
async function fBuildGenSpeAt(oDocIn, nOffIn, sKindIn) {
  const sWord = { spe: 'specific', whl: 'whole', prt: 'part', prn: 'parent', chd: 'child' }[sKindIn] || 'generic';
  const fWarn = (sIn) => { vscode.window.showWarningMessage('Mcs insert-' + sWord + ': ' + sIn); return null; };
  const sRoot = fFindWorldview(path.dirname(oDocIn.uri.fsPath));
  if (!sRoot) return fWarn('the file is not in a worldview (no dirNamidx above it)');
  const sInput = await fInputClickValid({
    prompt: 'insert-' + sWord + ': the ' + sWord + ' concept: McshTchInf000009#idLMcshuser | McshTchInf000009.last.html#idLMcshuser | McshTchInf000009 (= #idOverview)',
    value: oLastGenSpe[sKindIn]
  });
  if (!sInput || !sInput.trim()) return null;              // Escape: nothing
  oLastGenSpe[sKindIn] = sInput.trim();
  const { sFile, sId: sIdIn } = fResolveFileIdValid(sInput, sRoot);
  if (!sFile) return fWarn('no file for "' + sInput.trim() + '"');
  const sId = sIdIn || 'idOverview';                        // no #id: the-file concept
  const oDocGen = vscode.workspace.textDocuments.find((oIn) => oIn.uri.fsPath.toLowerCase() === sFile.toLowerCase());
  const sTextGen = oDocGen ? oDocGen.getText() : fs.readFileSync(sFile, 'utf8');
  const { sName, sDescr, sWhy } = moModel.fFindNameOfConcept(sTextGen, sId);
  if (sWhy) return fWarn(sWhy);
  const bSame = sFile.toLowerCase() === oDocIn.uri.fsPath.toLowerCase();
  const sHref = (bSame ? '' : path.relative(path.dirname(oDocIn.uri.fsPath), sFile).split(path.sep).join('/')) + '#' + sId;
  const oGen = moModel.fBuildGenSpe(oDocIn.getText(), nOffIn,
    { sName, sDescr, sCode: path.basename(sFile).replace(/\.last\.html$/i, ''), sId, sHref }, fDateToday(), sKindIn);
  if (oGen.sWhy) return fWarn(oGen.sWhy);
  return { ...oGen, sFileOther: sFile, sIdOther: sId };
}

// the-reverse relation written in the-other concept: a-generic gets the-current as specific (and back), a-whole
//   as part (and back), a-parent as child (and back)
const ooReverseKind = {
  gen: { sKind: 'spe', sWord: 'specific' }, spe: { sKind: 'gen', sWord: 'generic' },
  whl: { sKind: 'prt', sWord: 'part' }, prt: { sKind: 'whl', sWord: 'whole' },
  prn: { sKind: 'chd', sWord: 'child' }, chd: { sKind: 'prn', sWord: 'parent' }
};

/**
 * DOING: after edit/insert/concept/…: the-current concept (its id from oGenIn.sHow "#id: …")
 *   is written as the-reverse relation (ooReverseKind) of the-other concept (moModel.fBuildGenSpe at its element); it is there
 *   already: nothing. The-other in another file: that file is saved (unless it had unsaved changes before); in the-same file: not.
 * INPUT: oDocCurIn: the-current document, AFTER the-first insert; oGenIn: of fBuildGenSpeAt; sKindIn: a-key of ooReverseKind.
 * OUTPUT: a-message of what happened.
 */
async function fAddReverseInOther(oDocCurIn, oGenIn, sKindIn) {
  const { sKind: sKindRev, sWord: sWordRev } = ooReverseKind[sKindIn];
  const sIdCur = (oGenIn.sHow.match(/^#([^\s:]+):/) || [])[1];
  if (!sIdCur) return '';
  const sFileCur = oDocCurIn.uri.fsPath;
  const sCodeOther = path.basename(oGenIn.sFileOther).replace(/\.last\.html$/i, '');
  const sWhere = sCodeOther + '#' + oGenIn.sIdOther;
  const oName = moModel.fFindNameOfConcept(oDocCurIn.getText(), sIdCur);
  if (oName.sWhy) return 'not a ' + sWordRev + ' in ' + sWhere + ': ' + oName.sWhy;
  const bSame = oGenIn.sFileOther.toLowerCase() === sFileCur.toLowerCase();
  const oDocGen = bSame ? oDocCurIn : await vscode.workspace.openTextDocument(vscode.Uri.file(oGenIn.sFileOther));
  const sTextGen = oDocGen.getText();
  const nAtId = sTextGen.indexOf(`id="${oGenIn.sIdOther}"`);
  if (nAtId < 0) return 'not a ' + sWordRev + ': no #' + oGenIn.sIdOther + ' in ' + sCodeOther;
  const sHref = (bSame ? '' : path.relative(path.dirname(oGenIn.sFileOther), sFileCur).split(path.sep).join('/')) + '#' + sIdCur;
  const oSpe = moModel.fBuildGenSpe(sTextGen, sTextGen.indexOf('>', nAtId) + 1,
    { sName: oName.sName, sDescr: oName.sDescr, sCode: path.basename(sFileCur).replace(/\.last\.html$/i, ''), sId: sIdCur, sHref },
    fDateToday(), sKindRev);
  if (oSpe.sWhy) return /already/.test(oSpe.sWhy) ? 'already a ' + sWordRev + ' in ' + sWhere : 'not a ' + sWordRev + ' in ' + sWhere + ': ' + oSpe.sWhy;
  const bDirtyBefore = oDocGen.isDirty;
  const oWe = new vscode.WorkspaceEdit();
  oWe.insert(oDocGen.uri, oDocGen.positionAt(oSpe.nAt), oSpe.sInsert);
  if (!await vscode.workspace.applyEdit(oWe)) return 'not a ' + sWordRev + ' in ' + sWhere + ': the edit failed';
  if (!bSame && !bDirtyBefore) await oDocGen.save();
  return sWordRev + ' in ' + sWhere + (!bSame && bDirtyBefore ? ' (unsaved)' : '');
}

/** DOING: edit/insert/concept/generic | specific (sKindIn 'gen' | 'spe') in a-source tab: the-concept of the-cursor; the-cursor at the-end of the-new line. */
async function fInsertGenSpeSource(sKindIn) {
  const oEd = vscode.window.activeTextEditor;
  if (!oEd) return vscode.window.setStatusBarMessage('Mcs: no text editor', 4000);
  const oDoc = oEd.document;
  const oGen = await fBuildGenSpeAt(oDoc, oDoc.offsetAt(oEd.selection.active), sKindIn);
  if (!oGen) return;
  const bOk = await oEd.edit((oBuilder) => oBuilder.insert(oDoc.positionAt(oGen.nAt), oGen.sInsert));
  if (!bOk) return;
  const oPos = oDoc.positionAt(oGen.nAt + oGen.nCursor);
  oEd.selection = new vscode.Selection(oPos, oPos);
  oEd.revealRange(new vscode.Range(oPos, oPos), vscode.TextEditorRevealType.InCenterIfOutsideViewport);
  const sAlso = ooReverseKind[sKindIn] ? await fAddReverseInOther(oDoc, oGen, sKindIn) : '';
  vscode.window.setStatusBarMessage('Mcs: ' + oGen.sHow + (sAlso ? '; ' + sAlso : ''), 8000);
}

let sLastAttrKind = 'num';                                    // the-last kind of edit/insert/concept/attribute

/**
 * DOING: edit/insert/concept/attribute (Ctrl+Alt+P C A): it asks the-kind (own-numbered | unnumbered | specific)
 *   and the-name, and builds the-edits for the-concept at nOffIn of oDocIn (moModel.fBuildAttr).
 * OUTPUT: { aoEdit, sIdNew, sHow }, or null (Escape, or a-message shown).
 */
async function fBuildAttrAt(oDocIn, nOffIn, sKindIn) {
  // edit/insert/concept/01_attribute: nothing to ask
  if (sKindIn === 'att01') {
    const oOut01 = moModel.fBuildAttr(oDocIn.getText(), nOffIn, 'att01', 'attribute', fDateToday(),
      path.basename(oDocIn.uri.fsPath).replace(/.last.html$/i, ''));
    if (oOut01.sWhy) { vscode.window.showWarningMessage('Mcs insert-01_attribute: ' + oOut01.sWhy); return null; }
    return oOut01;
  }
  const aoPick = [
    { label: 'own-numbered', description: 'NN_word of Fmmn: after its last numbered attribute; NN = its NN_last + 1', sKind: 'num' },
    { label: 'unnumbered', description: 'word of Fmmn: at the end of its MISC-ATTRIBUTE (created if missing)', sKind: 'misc' },
    { label: 'specific', description: 'Fmmn.word: at the end of the concept, and in its specific-tree', sKind: 'spe' }
  ].sort((oA, oB) => (oB.sKind === sLastAttrKind) - (oA.sKind === sLastAttrKind));
  const oPick = await vscode.window.showQuickPick(aoPick, { placeHolder: 'insert-attribute: own-numbered | unnumbered | specific' });
  if (!oPick) return null;
  sLastAttrKind = oPick.sKind;
  const sWord = await vscode.window.showInputBox({ prompt: 'insert-attribute (' + oPick.label + '): its name, e.g. mapping relation' });
  if (!sWord || !sWord.trim()) return null;
  // {2026-12-14} the-last inherited number from the-generics (the-number-space), NOT only its Fmmn'NN_last_inherited
  const sStem = path.basename(oDocIn.uri.fsPath).replace(/\.last\.html$/i, '');
  const fLastInh = (sFmmnIn, sIdGntrIn) => {
    const sRoot = fFindWorldview(path.dirname(oDocIn.uri.fsPath));
    if (!sRoot) return 0;
    // an-open document may hold unsaved text
    const fPageText = (sPath) => {
      const oOpen = vscode.workspace.textDocuments.find((oD) => oD.uri.scheme === 'file' && oD.uri.fsPath.toLowerCase() === sPath.toLowerCase());
      return oOpen ? oOpen.getText() : fs.readFileSync(sPath, 'utf8');
    };
    return moRelInsert.fNumSpace(sRoot, fPageText).fLastInhOf(sFmmnIn, sStem, sIdGntrIn);
  };
  const oOut = moModel.fBuildAttr(oDocIn.getText(), nOffIn, oPick.sKind, sWord, fDateToday(), sStem, fLastInh);
  if (oOut.sWhy) { vscode.window.showWarningMessage('Mcs insert-attribute: ' + oOut.sWhy); return null; }
  return oOut;
}

/** DOING: edit/insert/concept/attribute in a-source tab: the-concept of the-cursor; the-cursor after the-"<br>· " of the-new description. */
async function fInsertAttrSource(sKindIn) {
  const oEd = vscode.window.activeTextEditor;
  if (!oEd) return vscode.window.setStatusBarMessage('Mcs: no text editor', 4000);
  const oDoc = oEd.document;
  const oAttr = await fBuildAttrAt(oDoc, oDoc.offsetAt(oEd.selection.active), sKindIn);
  if (!oAttr) return;
  const bOk = await oEd.edit((oBuilder) => {
    for (const oE of oAttr.aoEdit) oBuilder.replace(new vscode.Range(oDoc.positionAt(oE.nStart), oDoc.positionAt(oE.nEnd)), oE.sText);
  });
  if (!bOk) return;
  const sMark = oAttr.bNum ? await fMarkLastAfterAttr(oDoc, oAttr.sIdNew) : '';
  const sText = oDoc.getText();
  // the-cursor in the-new section: after the-"<br>· " of its description, else (01_attribute) at the-end of its date line
  const nDsn = sText.indexOf(`id="${oAttr.sIdNew}dsn"`);
  const nDsnEnd = nDsn < 0 ? -1 : sText.indexOf('</p>', nDsn);
  const nDot = nDsn < 0 ? -1 : sText.indexOf('<br>· ', nDsn);
  const nDate = nDsn < 0 ? -1 : sText.indexOf('<br>× Mcsh-creation:', nDsn);
  const nCur = nDot >= 0 && nDot < nDsnEnd ? nDot + '<br>· '.length
    : nDate >= 0 && nDate < nDsnEnd ? sText.indexOf('}', nDate) + 1 : -1;
  if (nCur > 0) {
    const oPos = oDoc.positionAt(nCur);
    oEd.selection = new vscode.Selection(oPos, oPos);
    oEd.revealRange(new vscode.Range(oPos, oPos), vscode.TextEditorRevealType.InCenterIfOutsideViewport);
  }
  vscode.window.setStatusBarMessage('Mcs: ' + oAttr.sHow + sMark, 8000);
}

/**
 * DOING: after insert-attribute own-numbered: last-update (inheritEdit --op last) of its concept: the-names
 *   Fmmn'NN_last_inherited, Fmmn'NN_last_own and the-TOC markers (LAST_INHERITED) (LAST_OWN), e.g. the-link-stub
 *   "02_expression (LAST_INHERITED) of Modelarcho" before its first own attribute. The-document is saved first;
 *   after the-write it waits for it to reload from disk.
 * OUTPUT: '' (nothing changed) or "; last-update: N changes".
 */
async function fMarkLastAfterAttr(oDocIn, sIdNewIn) {
  if (oDocIn.isDirty) await oDocIn.save();
  const sBefore = oDocIn.getText();
  const oOut = await fRunInheritEdit(oDocIn.uri.fsPath, ['--op', 'last', '--id', sIdNewIn]);
  if (!oOut.bOk) return '';
  for (let nI = 0; nI < 40 && oDocIn.getText() === sBefore; nI++) await new Promise((fResolve) => setTimeout(fResolve, 50));
  return `; last-update: ${(oOut.aLine || []).length} changes`;
}

/**
 * DOING: it runs dirValid/inheritEdit.mjs on the-worldview of sFileIn (it reads the-whole worldview, ~5 s).
 * OUTPUT: its JSON { bOk, sWhy?, … }.
 */
function fRunInheritEdit(sFileIn, aArgIn) {
  const sRoot = fFindWorldview(path.dirname(sFileIn));
  const sScript = path.join(path.dirname(sRoot), 'dirMcshmgr', 'dirValid', 'inheritEdit.mjs');
  const aArg = [sScript, sRoot, '--file', path.basename(sFileIn).replace(/\.last\.html$/, ''), ...aArgIn];
  return vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'Mcs inheritance: reading the worldview…' },
    () => new Promise((fResolve) => {
      require('child_process').execFile('node', aArg,
        { cwd: sRoot, maxBuffer: 1 << 26, windowsHide: true }, (oErr, sOut) => {
          const sLast = String(sOut || '').trim().split('\n').pop();
          try { fResolve(JSON.parse(sLast)); } catch (oErrJson) { fResolve({ bOk: false, sWhy: String(oErr ? oErr.message : sLast).slice(0, 300) }); }
        });
    }));
}

/**
 * DOING: it opens a-file in the-source column at the-element with id sIdIn (bKeepFocusIn: the-focus stays, on the-visual).
 *   a-file just written on disk: an-open tab reloads it a-moment later, so it waits (≤3 s) for the-id.
 *   bDescIn (a-new section, specialize): the-cursor at the-end of its description line "<br>· ", to write it.
 */
async function fOpenAtId(sPathIn, sIdIn, bKeepFocusIn = false, bDescIn = false) {
  const oDoc = await vscode.workspace.openTextDocument(vscode.Uri.file(sPathIn));
  const oEd = await vscode.window.showTextDocument(oDoc, { viewColumn: vscode.ViewColumn.One, preview: false, preserveFocus: bKeepFocusIn });
  const sMark = `id="${sIdIn}"`;
  for (let nI = 0; nI < 30 && oDoc.getText().indexOf(sMark) < 0; nI++) await new Promise((fRes) => setTimeout(fRes, 100));
  const sText = oDoc.getText(), nAt = sText.indexOf(sMark);
  if (nAt < 0) return;
  let oPos = oDoc.positionAt(nAt);
  if (bDescIn) {
    // the-line "    <br>· " after '<p id="<id>dsn">description::': the-cursor at its end;
    //   none (01_attribute, its markers): at the-end of its "× Mcsh-creation:" date line
    const nDsn = sText.indexOf(`id="${sIdIn}dsn"`, nAt);
    const nDsnEnd = nDsn < 0 ? -1 : sText.indexOf('</p>', nDsn);
    const nDot = nDsn < 0 ? -1 : sText.indexOf('<br>· ', nDsn);
    const nDate = nDsn < 0 ? -1 : sText.indexOf('<br>× Mcsh-creation:', nDsn);
    const nLine = nDot >= 0 && nDot < nDsnEnd ? nDot : nDate >= 0 && nDate < nDsnEnd ? nDate : -1;
    if (nLine >= 0) oPos = oDoc.lineAt(oDoc.positionAt(nLine).line).range.end;
  }
  oEd.selection = new vscode.Selection(oPos, oPos);
  oEd.revealRange(new vscode.Range(oPos, oPos), bDescIn ? vscode.TextEditorRevealType.InCenter : vscode.TextEditorRevealType.AtTop);
}

// the-ops of edit/inheritance: the-op of inheritEdit.mjs, its menu label, what its confirmation adds
const ooInhOp = {
  renumber: { sLabel: 'renumber', sNote: 'The specifics that inherit these numbers follow, in every file of the worldview. 00: out of the numbering, into its MISC-ATTRIBUTE (its copies in the specifics too).' },
  'number-own': { sLabel: 'number-own', sNote: 'The specifics that inherit these numbers follow, in every file of the worldview.' },
  'number-generic': { sLabel: 'number-from-generic', sNote: 'The specifics that inherit these numbers follow, in every file of the worldview.' },
  last: { sLabel: 'last-update', sNote: '' },
  reorder: { sLabel: 'reorder', sNote: 'Duplicate or gap numbers become consecutive; the specifics that inherit them follow.' },
  generalize: { sLabel: 'generalize', sNote: 'The own numbers of the specifics of the generic shift up, in every file of the worldview.' },
  specialize: { sLabel: 'specialize', sNote: '' },
  'specialize-join': { sLabel: 'specialize-join', sNote: 'Each attribute gets a description:: with today\'s date and its names; then the NN_last of the concept.' },
  'delete-empty': { sLabel: 'delete-empty', sNote: 'A linked section, or one with names of another McsLago, is kept.' },
  rename: { sLabel: 'rename', sNote: 'Its titles and names, in every specific that inherits it.' },
  'go-generic': { sLabel: 'go-generic' },
  'go-specific': { sLabel: 'go-specific' },
  show: { sLabel: 'list-inherited' }
};

/**
 * DOING: edit/inheritance/… on the-section at nOffIn of oDocIn (the-cursor of a-source tab, the-clicked line
 *   of the-visual editor), by dirValid/inheritEdit.mjs (it reads the-whole worldview):
 *   - number: renumber (the-number asked: a-move), number-own, number-generic (from the-generic), last
 *     (Fmmn'NN_last), reorder: the-specifics follow a-moved number;
 *   - do: generalize (copy to a-generic), specialize (an-inherited attribute chosen, written here),
 *     delete-empty, rename (the-word asked: here and in the-specifics);
 *   - go: go-generic, go-specific, show (list-inherited): a-choice goes to it.
 *   An-edit shows its changes and writes (all the-worldview) after "Write"; the-list in dirValid/inheritEdit.txt.
 *   An-inherited number or word is changed at its generic: the-message says where.
 * INPUT: sOpIn: a-key of ooInhOp; bVisualIn: from the-visual editor (a-go moves the-visual too).
 */
async function fRunInherit(sOpIn, oDocIn, nOffIn, bVisualIn = false) {
  const sLabel = ooInhOp[sOpIn].sLabel;
  const fWarn = (sIn) => vscode.window.showWarningMessage(`${sLabel}: ${sIn}`);
  const sId = moModel.fFindSectIdAt(oDocIn.getText(), nOffIn);
  if (!sId) return fWarn('no section here');
  if (oDocIn.isDirty) await oDocIn.save();
  const sFile = oDocIn.uri.fsPath;
  const aArgId = ['--id', sId];
  // from the-visual: the-visual goes there too (as open-by-code), the-source pane follows; else the-source tab
  // bDescIn: a-new section (specialize): the-cursor in its description, to write it
  const fGo = async (sPathIn, sIdIn, bDescIn = false) => {
    const sPathAbs = path.isAbsolute(sPathIn) ? sPathIn : path.join(fFindWorldview(path.dirname(sFile)), sPathIn);
    const sUrlGo = bVisualIn && fNavigateVisual ? fDisplayUrlForPath(sPathAbs) : '';
    if (sUrlGo) fNavigateVisual(sUrlGo + '#' + sIdIn);
    await fOpenAtId(sPathAbs, sIdIn, !!sUrlGo, bDescIn);
  };

  // ── go: list-inherited, go-generic, go-specific ──
  if (sOpIn === 'show') {
    const oOut = await fRunInheritEdit(sFile, ['--op', 'show', ...aArgId]);
    if (!oOut.bOk) return fWarn(oOut.sWhy);
    const oPick = await vscode.window.showQuickPick(oOut.aoItem.map((oI) => ({
      label: `${oI.sNum || '··'} ${oI.sWord}`,
      description: oI.sGen ? '← ' + oI.sGen : 'own',
      detail: oI.sIdOwn ? '✓ ' + oI.sTitleOwn : 'inherited, not written here: goes to the generic',
      oI
    })), { placeHolder: `list-inherited: ${oOut.sConcept}${oOut.aChain.length ? ' · chain ' + oOut.aChain.join(' > ') : ''}`, matchOnDescription: true });
    if (oPick) await fGo(oPick.oI.sIdOwn ? oPick.oI.sPathOwn : oPick.oI.sPathGen, oPick.oI.sIdOwn || oPick.oI.sIdGen);
    return;
  }
  if (sOpIn === 'go-generic' || sOpIn === 'go-specific') {
    const oOut = await fRunInheritEdit(sFile, ['--op', sOpIn, ...aArgId]);
    if (!oOut.bOk) return fWarn(oOut.sWhy);
    const oT = oOut.aoTarget.length === 1 ? oOut.aoTarget[0]
      : (await vscode.window.showQuickPick(oOut.aoTarget.map((oI) => ({ label: oI.sLabel, description: oI.sDetail, oI })),
        { placeHolder: `${sLabel}: ${oOut.aoTarget.length} — choose` }) || {}).oI;
    if (oT) await fGo(oT.sPath, oT.sId);
    return;
  }

  // ── edits: the-input they need, the-plan, "Write", the-edit ──
  let aArgOp = [];
  // the-title of the-section sId: "NN_word (MARK) of Fmmn"
  const fTitleOfSect = () => {
    const aHead = new RegExp(`<h[1-6]\\b[^>]*\\bid="${sId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}H[1-6]"[^>]*>([^\\n<]*)`).exec(oDocIn.getText());
    return aHead ? aHead[1].trim() : '';
  };
  if (sOpIn === 'renumber') {
    // the-existing attribute: its title shown, its number given to edit
    const sTitleNum = fTitleOfSect();
    const aNumOld = sTitleNum.match(/^(\d{2,3}[a-z]?)_/);
    const sTo = await fInputClickValid({ prompt: `renumber: the new number (NN, or NNa: right after NN, a specific of it) of this attribute; the others shift; 00: out of the numbering, into its MISC-ATTRIBUTE (and in its specifics); now: ${sTitleNum || '?'}`, value: aNumOld ? aNumOld[1] : '' });
    if (!sTo) return;
    aArgOp = ['--to', String(sTo).trim()];
  } else if (sOpIn === 'rename') {
    // the-old name: the-word of its title "NN_word of Fmmn", shown and given to edit
    const sTitleOld = fTitleOfSect();
    const aWordOld = sTitleOld.match(/^\d{2,3}[a-z]?_(\S+?)(?:\s\([A-Za-z_]+\))*\s+of\s/);
    const sOld = aWordOld ? aWordOld[1] : sTitleOld;
    const sWord = await fInputClickValid({ prompt: `rename: the new name of this attribute (here and in its specifics); old: ${sOld || '?'}${sTitleOld ? ' — ' + sTitleOld : ''}`, value: sOld });
    if (!sWord) return;
    aArgOp = ['--word', String(sWord).trim()];
  } else if (sOpIn === 'specialize') {
    // the-inherited attributes this concept does NOT write
    const oShow = await fRunInheritEdit(sFile, ['--op', 'show', ...aArgId]);
    if (!oShow.bOk) return fWarn(oShow.sWhy);
    const aoFree = oShow.aoItem.filter((oI) => oI.sGen && !oI.sIdOwn);
    if (!aoFree.length) return fWarn(`${oShow.sConcept} writes every attribute it inherits`);
    // one or MORE: the-checkboxes (click | Space toggles one, the-top box all)
    const aoPick = await vscode.window.showQuickPick(aoFree.map((oI) => ({ label: oI.sTitleGen || `${oI.sNum}_${oI.sWord} of ${oI.sGen}`, oI })),
      { placeHolder: `specialize: which inherited attributes to write into ${oShow.sConcept}? (click | Space: check; Enter: done)`, canPickMany: true });
    if (!aoPick || !aoPick.length) return;
    const fGenOf = (oIIn) => path.basename(oIIn.sPathGen).replace(/\.last\.html$/, '') + '#' + oIIn.sIdGen;
    if (aoPick.length > 1) {
      // MANY: one confirmation, then written one by one (each reads the-worldview again), by number
      const aoSort = aoPick.slice().sort((oA, oB) => parseFloat(oA.oI.sNum) - parseFloat(oB.oI.sNum));
      const sAnswerMany = await vscode.window.showInformationMessage(`specialize ${aoSort.length} attributes into ${oShow.sConcept}:`, {
        modal: true, detail: aoSort.map((oP) => `"${oP.label}" → "${oP.oI.sNum}_${oP.oI.sWord} of ${oShow.sConcept}"`).join('\n')
      }, 'Write');
      if (sAnswerMany !== 'Write') return;
      const aLineAll = [], aWhy = [];
      let oFirst = null;
      for (const oP of aoSort) {
        const oOne = await fRunInheritEdit(sFile, ['--op', 'specialize', ...aArgId, '--gen', fGenOf(oP.oI)]);
        if (!oOne.bOk) { aWhy.push(`${oP.label}: ${oOne.sWhy}`); continue; }
        aLineAll.push(...(oOne.aLine || []));
        if (!oFirst && oOne.sId) oFirst = oOne;
      }
      // the-cursor: in the-description of the-first written
      if (oFirst) await fGo(oFirst.sPath, oFirst.sId, true);
      else if (fReloadVisual) fReloadVisual();
      if (aWhy.length) vscode.window.showWarningMessage(`specialize: ${aWhy.length} not written — ${aWhy.join('; ')}`);
      vscode.window.showInformationMessage(`specialize: ${aLineAll.length} of ${aoSort.length} attributes written into ${oShow.sConcept}`);
      return;
    }
    aArgOp = ['--gen', fGenOf(aoPick[0].oI)];
  }
  let oPlan = await fRunInheritEdit(sFile, ['--op', 'plan-' + sOpIn, ...aArgId, ...aArgOp]);
  if (sOpIn === 'generalize' && oPlan.bOk && oPlan.aoGen) {
    const oGen = await vscode.window.showQuickPick(oPlan.aoGen.map((oG) => ({ label: oG.sFmmn, description: oG.sFile, oG })),
      { placeHolder: `generalize "${fTitleOfSect() || sId}": to which generic?` });
    if (!oGen) return;
    aArgOp = ['--gen', oGen.oG.sKey];
    oPlan = await fRunInheritEdit(sFile, ['--op', 'plan-generalize', ...aArgId, ...aArgOp]);
  }
  // rename of an-inherited attribute: from the-generic (the-same word only) or this concept and its specifics
  if (sOpIn === 'rename' && !oPlan.bOk && oPlan.bAskScope) {
    const aoScope = [
      ...(oPlan.bSameWord ? [{ label: 'from the generic', description: `${oPlan.sGen} and every specific with this word`, sScope: 'origin' }] : []),
      { label: 'this concept and its specifics', description: `same number; it keeps the old word as a name, so it still matches ${oPlan.sGen}`, sScope: 'here' }
    ];
    const oScope = await vscode.window.showQuickPick(aoScope, { placeHolder: `rename "${fTitleOfSect() || sId}" → ${aArgOp[1]}: inherited from ${oPlan.sGen} — where?` });
    if (!oScope) return;
    aArgOp = [...aArgOp, '--scope', oScope.sScope];
    oPlan = await fRunInheritEdit(sFile, ['--op', 'plan-rename', ...aArgId, ...aArgOp]);
  }
  if (!oPlan.bOk) return fWarn(oPlan.sWhy);
  const sYes = 'Write';
  // the-old title of the-section, and the-new number or word asked
  const sTitleWrite = fTitleOfSect();
  const sTo = sOpIn === 'renumber' || sOpIn === 'rename' ? ' → ' + aArgOp[1] : '';
  const sAnswer = await vscode.window.showInformationMessage(sLabel + (sTitleWrite ? ` "${sTitleWrite}"` + sTo : '') + ':', {
    modal: true, detail: oPlan.aChange.join('\n') + (ooInhOp[sOpIn].sNote ? '\n\n' + ooInhOp[sOpIn].sNote : '')
  }, sYes);
  if (sAnswer !== sYes) return;
  const oOut = await fRunInheritEdit(sFile, ['--op', sOpIn, ...aArgId, ...aArgOp]);
  if (!oOut.bOk) return fWarn(oOut.sWhy);
  // specialize: to the-new section (a-load shows the-edit); else the-visual reloads: the-files changed on disk
  if ((sOpIn === 'specialize' || sOpIn === 'specialize-join') && oOut.sId) await fGo(oOut.sPath, oOut.sId, true);
  else if (fReloadVisual) fReloadVisual();
  const nFile = new Set((oOut.aLine || []).map((sL) => (sL.match(/\s(Mcsh\w+)[: ]/) || [])[1]).filter(Boolean)).size;
  const sOpen = 'Open the list';
  const sDone = await vscode.window.showInformationMessage(`${sLabel}: ${(oOut.aLine || []).length} changes in ${nFile} files (inheritEdit.txt)`, sOpen);
  if (sDone === sOpen) {
    const sRoot = fFindWorldview(path.dirname(sFile));
    await vscode.window.showTextDocument(vscode.Uri.file(path.join(path.dirname(sRoot), 'dirMcshmgr', 'dirValid', 'inheritEdit.txt')), { preview: false });
  }
}

/** DOING: edit/inheritance/… from a-source tab: the-cursor's section. */
function fRunInheritSource(sOpIn) {
  const oEd = vscode.window.activeTextEditor;
  if (!oEd) return vscode.window.setStatusBarMessage('Mcs: no text editor', 4000);
  return fRunInherit(sOpIn, oEd.document, oEd.document.offsetAt(oEd.selection.active))
    .catch((oErr) => vscode.window.showErrorMessage('Mcs inheritance: ' + (oErr && oErr.message || oErr)));
}

function fDeactivate() {}

module.exports = { activate: fActivate, deactivate: fDeactivate };
