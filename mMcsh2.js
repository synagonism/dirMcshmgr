/*
 * mMcsh2.js - module McsHitp webpage-format code.
 * The MIT License (MIT)
 *
 * Copyright (c) 2010-2026 Kaseluris.Nikos.1959 (hmnSngu)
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

 * name-languages:
 * 0 English (Engl, F2)
 * 1 Sinagu (Sngu, Shift+F2)
 * 2 Greek (Elln, Ctrl+F2)
 * 3 Chinese (Zhon, Alt+F2)
 * 4 ---
 * 5 Albanian (Sqip)
 * 6 Arabic (Arab)
 * 7 Esperanto (Espo)
 * 8 French (Frac)
 * 9 German (Deut)
 * 10 GreekAncient (Ella)
 * 11 Hindi (Hind)
 * 12 Italian (Itln)
 * 13 Japanese (Jpns)
 * 14 Khmer (Khmr)
 * 15 Korean (Kora)
 * 16 Romanian (Romn)
 * 17 SlavoBosnian (Sbos)
 * 18 SlavoCroatian (Shrv)
 * 19 SlavoMondenegrin (Scnr)
 * 20 SlavoSerbian (Ssrp)
 * 21 SlavoBulgarian (Sbul)
 * 22 SlavoMacedonian (Smkd)
 * 23 SlavoRussian (Srus)
 * 24 SlavoSlovenian (Sslv)
 * 25 Spanish (Span)
 * 26 Turkish (Turk)
 * 27 Vietnamese (Vnma)
 */

const
  // contains the-versions of mMcsh2.js
  aVersion = [
    'mMcsh2.js.27-47-0.2026-12-20: FIX - fFindNamidxfile / fSearchName no longer THROW ("endsWith of undefined") when no Namidx-file matches the-lag/first-char (eg a-wrong lag-token like lagoElln, or a-char outside every range with no rest-file): they yield no results instead',
    'mMcsh2.js.27-46-0.2026-12-17: FIX - the-site-menu / worldview-apps fetch injects the-body ONLY on an-ok reply (was: any reply but 404); a-host that returns 403-Forbidden for a-missing file no longer injects its 403 body, which had surfaced as an "Error 403 - Forbidden" entry in the-TOC',
    'mMcsh2.js.27-45-1.2026-12-17: a-join generic in the-chain of another generic counts, if the-other LOST attributes of it (Mapgmodelsyst = Mapgmodel + system: Mapgmodel\'03_archetype keeps out system\'03_part)',
    'mMcsh2.js.27-44-1.2026-12-13: X\'attribute, X\'attributeInherited, X\'attributeOwn, X\'attributeChain count NUMBERS, not entries: several generic-attributes at one number count once (Mindcnpt\'03 = preconcept\'03_stimulus + Brainconcept\'03_archetype: 22 join = 21 inherited, 1 own)',
    'mMcsh2.js.27-44-0.2026-12-12: dblclick drops a-leading article an- too (an-X searches X)',
    'mMcsh2.js.27-43-1.2026-12-10: a-JOIN: an-own attribute may BE several entries at its number (Hmdlmdvw\'03_stimulus, named Hmdlmdvw\'archetype too, is Mapgsystarchomodel\'03_archetype also: NOT 30_), as inheritMcsh.mjs',
    'mMcsh2.js.27-43-0.2026-12-08: a-JOIN: every inherited line of X\'attribute, X\'attributeInherited, X\'attributeChain shows the-join\'s number "01 ← Mindcnpt\'01_attribute" (a-chain only when it differs); X\'attributeOwn its own numbered lines "19 ← X\'19_member"',
    'mMcsh2.js.27-42-0.2026-12-07: X\'attributeChain: each "=== inherited from G" level shows ALL the-numbered attributes of G (own + inherited, as G\'attribute), its head "(10 = 8 inherited, 2 own)"',
    'mMcsh2.js.27-41-0.2026-12-07: X\'attributeChain of a-join: "* 13 ← G\'06_x" the-number the-join gives (no "→" then); a-generic "(see N)" is still walked hidden, so its numbers block the-farther generics',
    'mMcsh2.js.27-40-0.2026-12-07: X\'attributeChain ordered as genericChain (nearest generic first, entity last); several generics: a-colored "====== N) generic: G" head per generic, its chain under it, a-generic already shown "(see N)"',
    'mMcsh2.js.27-39-0.2026-12-07: X:genericChain and ...entity:genericChain: EVERY generic by its name (Humnlago:generic, the-first too), no "* ===" on top ("---" for the-closer); X:genericChain has "* ===" only BETWEEN the-chains of its generics',
    'mMcsh2.js.27-38-0.2026-12-07: X\'attributeInherited (and X\'NN_last_inherited) shows the-count as X\'attributeOwn: "--- 19 join = 14 inherited, 5 own"',
    'mMcsh2.js.27-37-0.2026-12-07: X\'attributeOwn lists ONLY the-own attributes, the-count "--- 19 join = 14 inherited, 5 own" (a-join), "--- 19 = 14 inherited, 5 own"; fGenOf reads the-closer ...entity:genericChain as entity',
    'mMcsh2.js.27-36-0.2026-12-07: X:genericChain (01_attribute) shows the-chain as ...entity:genericChain does (fChainLines), one per generic, no levels',
    'mMcsh2.js.27-35-0.2026-12-07: 01_attribute triggers X\'attributeInherited (only the-inherited), X\'attributeOwn (as X\'attribute), X:genericChain (the-generics breadth-first up to entity); the-closer \'...entity:genericChain\' (the-old \'...entity:generic\' too)',
    'mMcsh2.js.27-34-0.2026-12-05: the-attribute lists show a-COUNT on the-separator: X\'NN_last_inherited "--- 27 inherited", X\'NN_last_own "--- 27 inherited, 5 own" (a-join: own numbers in between are NOT inherited)',
    'mMcsh2.js.27-33-0.2026-12-05: SLASH-RULE: a-closed pair "/…/" before !,_ or end is a-pronunciation, removed before reading "/" as whole/part (Hnmdsent/séntence/ is NOT a-part; day/morning/mórning/ is day/morning)',
    'mMcsh2.js.27-32-0.2026-12-05: dblclick on "X/partTree" inserts the-RECURSIVE whole-part-tree of X (X/part names, followed through their !⇒ Fmmn), indented; ↻ = a-part that repeats an-ancestor (recursion), ↑ = already expanded above',
    'mMcsh2.js.27-31-0.2026-12-05: SUB-NUMBERS X\'09a_argu_name: the-attribute lists (dblclick on X\'NN_last_inherited, X\'NN_last_own, X\'attributeChain) order 09 < 09a < 10; X\'19c_last_own is a-trigger',
    'mMcsh2.js.27-30-0.2026-12-05: Ctrl+Q (Query-Selection) without selection: the-word at the-caret (as in the-source), else the-search box',
    'mMcsh2.js.27-30-0.2026-12-09: TOC relation-node FIX - build the-surviving nodes BEFORE touching the-concept\'s li, so a-section whose only relations live on this page (all dropped) stays a-leaf: no false expand-icon / empty sub-ul (regression from the-nesting + cross-page rules)',
    'mMcsh2.js.27-29-0.2026-12-03: TOC relation-node - show a-relation ONLY when it lives on ANOTHER page (its own page ≠ this page): drops the-self-referential nodes on a-relation\'s own page (eg every "doing — …" on the-doing-page), keeps cross-page ones (eg RltnMapping from the-model-page)',
    'mMcsh2.js.27-28-0.2026-12-03: TOC relation-node - a-FILE-concept (the-overview) node sits at the-H1 level (the-title\'s child-list, after the-overview entry), not nested inside the-overview; section-concepts still nest inside their entry',
    'mMcsh2.js.27-27-0.2026-12-03: TOC relation-node refinements - the-node NESTS under its concept (at its level, not a-sibling); the-green bar moved AFTER the-circle (on the-label) so the-tree-guides stay; the-relation families broadened beyond Rltn to BodyNo + Dong/Actg/Fctg (doing/acting/functing)',
    'mMcsh2.js.27-26-0.2026-12-03: PROTOTYPE - EVERY concept-section of the-TOC (overview + section-concepts) gets, under its entry, a-collapsible node per RELATION X (Rltn… prefix) it is a-place of (McshEngl.X\'place!⇒self): X + its OTHER numbered places, links (fTocRelationsAdd)',
    'mMcsh2.js.27-25-0.2026-12-03: dblclick on a-name:: relation-place alias "McshEngl.X\'place!⇒self" pivots to X: lists X itself + its OTHER NUMBERED places (this place dropped), so the-relation shows from ANY place (fSptrInsert pivot)',
    'mMcsh2.js.27-24-0.2026-12-01: dblclick on X\'NN_last_inherited lists ONLY the-inherited attributes; on X\'NN_last_own (and the-old X\'NN_last) all, own + inherited, then the-others',
    'mMcsh2.js.27-23-0.2026-12-01: dblclick on X\'NN_last (X\'attribute) lists the-number-space as inheritMcsh: a-join shows ALL it inherits, renumbered "21 ← model\'03_archetype" (fSpaceOf, fAttrFlat)',
    'mMcsh2.js.27-22-0.2026-11-29: Mmn → Fmmn (formal main-mind-name) in names and comments',
    'mMcsh2.js.27-21-0.2026-11-28: !@ references are-written "!@McshCor000002.last.html#idX" (was "!@McshCor000002#idX"); both are-read',
    'mMcsh2.js.27-20-1.2026-11-27: no idSearch',
    'mMcsh2.js.27-20-0.2026-11-22: 3rd info-page tab "Ask" - an-English question returns the-worldview concepts it is about (mAsk.js, first-form name-finding, no LLM)',
    'mMcsh2.js.27-19-0.2026-11-22: a-generic X!@File#idOverview uses the-generic-tree of the-TOP "GENERIC-SPECIFIC-TREE of M" section, NOT the-first gntr of the-file',
    'mMcsh2.js.27-18-0.2026-11-19: dblclick on "X\'NN_last" (name::) gives X\'attribute, NOT X\'attributeChain (the-head of generic-tree:: still gives it)',
    'mMcsh2.js.27-17-0.2026-11-19: dblclick on Mmn\'attribute: the-numbered attributes, own and inherited, 01, 02, .. (nearer wins), then the-others',
    'mMcsh2.js.27-16-0.2026-11-19: attributeChain is-ordered 01, 02, ..: the-generics from entity to the-nearest; a-closing ===; no arrow for the-same NN_name',
    'mMcsh2.js.27-15-0.2026-11-19: attributeChain skips the X\'NN_last markers (system\'06_last no longer overrides whole\'06_environment)',
    'mMcsh2.js.27-14-0.2026-11-17: dblclick on "X\'NN_last" (name::) and on the-head "McshEngl.X:generic" (generic-tree::) inserts X\'attributeChain',
    'mMcsh2.js.27-13-0.2026-11-16: attributeChain walks EVERY === group (all generics), breadth-first, entity last',
    'mMcsh2.js.27-12-0.2026-11-16: the-generic-chain stops at entity ALONE, NOT at entity.bodyNo!@.. (attributeChain, ...entity:generic)',
    'mMcsh2.js.27-11-0.2026-11-16: attributeChain shows the-overridden inherited attributes as G\'NN_x → S\'NN_y',
    'mMcsh2.js.27-10-0.2026-11-16: attributeChain: NO own, only numbered direct attributes, per level only the-numbers it adds (key = number: a-specific overrides the-name, not the-number)',
    'mMcsh2.js.27-9-0.2026-11-16: dblclick on Mmn\'attributeChain inserts own + inherited attributes per generic up to entity (nearer wins)',
    'mMcsh2.js.27-8-0.2026-11-14: X.specific (and other relation) listing prefers the-canonical opposite-bearing name conceptNo(logo) over an-ordered/plain alias of the-same concept, so the-opposite stays visible',
    'mMcsh2.js.27-7-0.2026-11-14: X:generic listing keeps an-already-baked Y:generic!@ref line as-is (no re-resolve); generic-trees now carry baked refs',
    'mMcsh2.js.27-6-0.2026-11-14: X:generic listing links the-concept (!@<stem>#<id>, generic-tree anchor minus gntr; #idOverview when concept is the-file) and omits ...entity:generic',
    'mMcsh2.js.27-5-0.2026-11-14: dblclick on a-non-head X:generic lists ITS generic-tree generics in !@ format (preview/go-to), like X.specific',
    'mMcsh2.js.27-4-0.2026-11-05: dblclick on see_by_dbclick:X. searches X (prefix removed like articles)',
    'mMcsh2.js.27-3-0.2026-11-02: dblclick on the-head McshEngl.X:generic lists the-generics of its own generic-tree (links from the-name-index), no X:Y names',
    'mMcsh2.js.27-2-0.2026-11-02: dblclick on search_for:X. searches X',
    'mMcsh2.js.27-1-0.2026-11-01: dblclick on * X:generic inserts the-generics of its generic-tree',
    'mMcsh2.js.27-0-0.2026-10-31: generic-tree names X:generic (was X_Gntr), dblclick on generic expands left, only the-head lists generics',
    'mMcsh2.js.26-1-0.2026-10-23: dblclick ...entity_Gntr inserts generic-chain',
    'mMcsh2.js.26-0-0.2026-10-18: !@ concept-reference preview + go-to',
    'mMcsh2.js.25-0-3.2026-09-13: configMcshapp.json',
    'mMcsh2.js.25-0-2.2026-09-02: Site-Menu',
    'mMcsh2.js.25-0-1.2026-09-01: Site-Home',
    'mMcsh2.js.25-0-0.2026-08-30: dirMcshmgr',
    'mMcsh2.js.24-10-0.2026-08-28: dblclick trim',
    'mMcsh2.js.24-9-0.2026-08-21: claude-code eval',
    'mMcsh2.js.24-8-3.2026-08-17: ooFile_cnpt',
    'mMcsh2.js.24-8-2.2026-08-09: web-apps',
    'mMcsh2.js.24-8-1.2026-07-31: search-selected',
    'mMcsh2.js.24-8-0.2026-07-01: aoFile_cnpt',
    'mMcsh2.js.24-7-0.2026-02-03: Khmer-language',
    'mMcsh2.js.24-6-1.2026-01-31: currencies',
    'mMcsh2.js.24-6-0.2026-01-21: Kora fron Korn',
    'mMcsh2.js.24-5-0.2026-01-19: menu Japanese-Korean',
    'mMcsh2.js.24-4-0.2026-01-15: Korean-language',
    'mMcsh2.js.24-3-0.2025-12-28: Japanese-language',
    'mMcsh2.js.24-2-0.2025-12-15: oEltCnrTopTitleP listener',
    'mMcsh2.js.24-1-0.2025-12-13: cyan-link',
    'mMcsh2.js.24-0-0.2025-12-06: dark mode',
    'mMcsh2.js.23-1-0.2025-12-03: title search',
    'mMcsh2.js.23-0-0.2025-11-29: audio players',
    'mMcsh2.js.22-7-0.2025-11-21: language apps',
    'mMcsh2.js.22-6-1.2025-11-08: δ,θ',
    'mMcsh2.js.22-6-0.2025-11-06: EnglVerbFormFinder',
    'mMcsh2.js.22-5-0.2025-11-05: insert no keyboard chars',
    'mMcsh2.js.22-4-0.2025-11-02: oEltTabSearchIpt with arrow down|up, EnglNounFormFinder',
    'mMcsh2.js.22-3-3.2025-10-30: fSearchName',
    'mMcsh2.js.22-3-2.2025-10-29: clean-name-search',
    'mMcsh2.js.22-3-1.2025-10-26: TitleP, SearchIcn, fFetchSiteMenu',
    'mMcsh2.js.22-2-1.2025-10-25: fFetchSiteMenu',
    'mMcsh2.js.22-2-0.2025-10-23: WebApps',
    'mMcsh2.js.22-1-0.2025-10-20: fixes, more menu languages',
    'mMcsh2.js.22-0-0.2025-10-20: fCmdQueryInput, fExpandSelectionRight',
    'mMcsh2.js.21-4-0.2025-10-19: fChooseInputLanguage not working',
    'mMcsh2.js.21-3-1.2025-10-18: wait first suggestion',
    'mMcsh2.js.21-2-0.2025-10-17: double-click query name and preview first, esc remove',
    'mMcsh2.js.21-1-0.2025-10-16: parent-child names',
    'mMcsh2.js.21-0-0.2025-10-15: open http',
    'mMcsh2.js.20-3-0.2025-10-14: expand selection',
    'mMcsh2.js.20-2-0.2025-10-12: one-click on non-preview links',
    'mMcsh2.js.20-1-0.2025-10-08: enter on search',
    'mMcsh2.js.20-0-0.2025-10-06: menu, query-selection, one-click',
    'mMcsh.js.19-24-0.2025-08-03: SlavoBcms',
    'mMcsh.js.19-23-0.2025-08-02: SlavoMacedonian',
    'mMcsh.js.19-22-0.2025-08-01: SlavoSlovenian',
    'mMcsh.js.19-21-0.2025-07-27: Slovenian',
    'mMcsh.js.19-20-0.2025-07-26: Romanian',
    'mMcsh.js.19-19-0.2025-06-04: Russian',
    'mMcsh.js.19-18-0.2025-05-10: [ escaped for search',
    'mMcsh.js.19-17-0.2025-05-07: Hindi',
    'mMcsh.js.19-16-0.2025-04-30: Arabic',
    'mMcsh.js.19-15-0.2025-04-20: Spanish',
    'mMcsh.js.19-14-0.2025-04-17: Toc on CLICK content: remove line 1575 fEvtMouseoverContent',
    'mMcsh.js.19-13-0.2025-03-16: Albanian, Bulgarian',
    'mMcsh.js.19-12-0.2025-02-24: German',
    'mMcsh.js.19-11-3.2025-02-10: Chinese Alt+F2',
    'mMcsh.js.19-11-2.2025-02-06: lang shortcuts',
    'mMcsh.js.19-11-1.2025-02-04: lang shortcuts',
    'mMcsh.js.19-11-0.2025-02-02: Italian',
    'mMcsh.js.19-10-0.2025-01-29: lagVnma',
    'mMcsh.js.19-9-3.2024-03-10: suggest on space -',
    'mMcsh.js.19-9-2.2023-08-28: suggest on space @',
    'mMcsh.js.19-9-1.2023-08-17: suggest on space ;',
    'mMcsh.js.19-9-0.2023-07-14: suggest on space',
    'mMcsh.js.19-8-1.2023-07-01: navigation-animation',
    'mMcsh.js.19-8-0.2022-12-11: TriUl',
    'mMcsh.js.19-7-0.2022-12-10: fTreeUlExpandLevel1',
    'mMcsh.js.19-6-0.2022-10-24: Turk-Alt+F3',
    'mMcsh.js.19-5-0.2022-10-17: lagEspo',
    'mMcsh.js.19-4-0.2022-10-16: lagTurk',
    'mMcsh.js.19-3-0.2022-04-19: Ella-Alt+F2',
    'mMcsh.js.19-2-0.2022-04-04: fSearchname',
    'mMcsh.js.19-1-0.2022-03-21: charRest-reference',
    'mMcsh.js.19-0-0.2022-03-20: Mcsh',
    'mHitp.js.18-10-0.2022-03-19: phoneme-events',
    'mHitp.js.18-9-1.2022-03-14: phonemes',
    'mHitp.js.18-9-0.2022-01-30: codepoints',
    'mHitp.js.18-8-1.2022-01-15: name-language',
    'mHitp.js.18-8-0.2022-01-07: lagElla',
    'mHitp.js.18-7-0.2021-12-31: lagEspo',
    'mHitp.js.18-6-0.2021-11-25: popup on content',
    'mHitp.js.18-5-1.2021-11-19: popup left',
    'mHitp.js.18-5-0.2021-11-19: create treeUl on preview',
    'mHitp.js.18-4-0.2021-11-17: Shift+1 codepoint',
    'mHitp.js.18-3-1.2021-11-16: supplementary-chars',
    'mHitp.js.18-3-0.2021-11-14: Chinese codepoints',
    'mHitp.js.18-2-1.2021-11-10: index without ;',
    'mHitp.js.18-2-0.2021-11-07: root-char sequence or not',
    'mHitp.js.18-1-1.2021-08-13: // total NAMES',
    'mHitp.js.18-1-0.2021-05-30: ctrl+F3',
    'mHitp.js.18-0-0.2021-05-25: module',
    'hitp.js.17-7-7.2021-04-28: dirMcsh',
    'hitp.js.17-7-6.2021-04-02: dirMcsh',
    'hitp.js.17-7-5.2021-04-02: lagLang',
    'hitp.js.17-7-4.2021-04-01: langoSinago-path',
    'hitp.js.17-7-3.2021-01-04: langoSinago',
    'hitp.js.17-7-2.2020-05-24: Greek search accents',
    'hitp.js.17-7-1.2020-05-05: F2, ctrl+F2',
    'hitp.js.17-6-2.2019-12-14: site-search',
    'hitp.js.17-6-1.2019-09-09: search-info',
    'hitp.js.17-6-0.2019-09-08: langoKomo-sensorial-concept',
    'hitp.js.17-5-0.2019-09-01: langoKamo',
    'hitp.js.17-4-0.2019-08-28: scrollTop',
    'hitp.js.17-3-0.2019-02-19.2019-03-05: main-name-searching',
    'hitp.js.17-2-1.2018-10-08: filMcs.last.html',
    'hitp.js.17-2-0.2018-09-21: name-notation',
    'hitp.js.17-1-0.2018-09-16: location.hash',
    'hitp.js.17-0-1.2018-09-15: home-icon',
    'hitp.js.17-0-0.2018-09-15: search-scalability',
    'hitp.js.16-5-2.2018-01-23',
    'hitp.js.16-5-1.2018-01-06: Đchain-network',
    'hitp.js.16-5-0.2017-11-10: arrow keys in search',
    'hitp.js.16-4-2.2017-10-17: no type-ahead in search',
    'hitp.js.16-4-1.2017-06-23: greek search',
    'hitp.js.16-3-5.2017-06-18: type after type-ahead, title-help, cnrInf-width',
    'hitp.js.16-2-0.2017-06-07: search-toc-show-easy',
    'hitp.js.16-1-2.2017-06-07: search-icon',
    'hitp.js.16.2017-06-05.search (15-6): hitp.16.2017-06-05.js',
    'hitp.js.15.2016-10-27.any-machine (14-9): hitp.15.2016-10-27.js',
    'hitp.js.14.2016-06-09.table-content-tree (13): hitp.14.2016-06-09.js',
    'hitp.js.13.2016-06-07.preview (12-11): hitp.13.2016-06-07.js',
    'hitp.js.12.2016-01-24.toc-icn-img (11.9): hitp.2016.01.24.12.js',
    'hitp.js.11.2015-10-26.preferences: hitp.2015.10.26.11.js',
    'hitp.js.10.2014-08-05.valuenames: hitp.2014.08.05.10.js',
    'hitp.js.9.2014-08-02.no-jQuery: hitp.2014.08.02.9.js',
    'hitp.js.8.2014-01-09.toc-on-hovering: hitp.2014.01.09.8.js',
    'hitp.js.7.2013-11-06.tabs: hitp.2013.11.06.7.js',
    'hitp.js.6.2013-08-21.site-structure: hitp.2013.08.21.6.js',
    'hitp.js.previous: hitp.2013.07.15.js (toc-ul-specific, hitp-obj)',
    'hitp.js.previous: /hitp/hitp.2013.06.29.js (hitp-dir)',
    'hitp.js.previous: toc.2013.05.30.js (section id)',
    'hitp.js.previous: toc.2013.04.19.js (JSLint ok)',
    'hitp.js.previous: toc.2013.04.14.js (preview links)',
    'hitp.js.previous: toc.2013.04.07.js (button expand|collapse)',
    'hitp.js.previous: toc.2013.04.05.js (toc scrolls to highlited)',
    'hitp.js.previous: toc.2013.04.04.js (goes click location)',
    'hitp.js.previous: toc.2013.04.01.js (toc on any browser)',
    'hitp.js.previous: 2010.12.06 (toc on chrome)'
  ],
  bEdge = navigator.userAgent.indexOf('Edg/') > -1,
  bFirefox = navigator.userAgent.indexOf('Firefox/') > -1

let
  // contains the-array of the-array of the-name-index-files of all languages of the-names
  // of senso-concepts [["lagEngl01ei","A|a"]]
  aaNamidxfileRoot,
  aaSuggestions = [[]],
  ooFile_cnpt = {}, // {sNameIdRela: oFile_cnpt}

  // % of window width of pageinfo-container
  nCfgPageinfoWidth = 30,

  // info|content splitter drag-state (mouse drag / touch long-press)
  bSplitDrag = false,
  nSplitPressTimer = 0,
  nSplitDownX = 0,

  // holds the-object of the-Html-element a-user clicks on
  oEltClicked =  document.body,
  // holds the-site-structure
  sEltSitemenuUl,
  // holds the per-worldview web-apps menu (fetched from <worldview>/configWorldview.html)
  sEltWorldviewApps,
  oEltCnrPreviewDiv = document.createElement('div'),

  // the-index-file to search first
  sIdxfile,
  // current search-index
  sIdxFrom,
  // next search-index
  sIdxTo,
  sPathSite,
  sPathSitemenu,
  // worldview-agnostic: the worldview = the first URL path segment (e.g. /dirMcsh/... -> 'dirMcsh').
  // Shared /dirMcshmgr/mMcsh2.js works for any worldview (dirMcs..., dirHitp...) without editing.
  // A SITE-ROOT page (e.g. /index.html) has a file as its first segment, not a worldview folder, so
  // it declares which worldview's name-indexes to use with <meta name="Mcsh-worldview" content="dirMcsh">.
  // pathname "/dirMcsh/dirCor/McshCor000005.last.html" -> "dirMcsh"; "/index.html" -> meta -> "dirMcsh".
  sWorldview = (function () {
    var sSeg = location.pathname.split('/').filter(Boolean)[0] || ''
    if (sSeg && sSeg.indexOf('.') === -1) return sSeg            // a real worldview folder in the URL
    var oMeta = document.querySelector('meta[name="Mcsh-worldview"]')  // site-root page declares it
    return (oMeta && oMeta.getAttribute('content')) || sSeg
  })(),
  // search-UI intro-list html + dep-bag shared with the extracted fSearchSuggest
  sTabSearchOl,
  oSrchCtx = {},
  // selector for elements with clsClickCnt
  sQrslrAClk,
  sQrslrAClkLast,
  // '!@'-reference preview: dir-code->full-path map (lazy, cached), its build-promise,
  // and the target-url of the active reference-preview (for go-to on Enter/click).
  oDirByCode = null,
  oDirByCodeP = null,
  sPreviewRefHref = ''

/**
 * Creates new containers and inserts them in the-body-element:
 * - Top-cnr for title and menus.
 * - Main-cnr for page-info and page-content.
 * - Width-cnr for managing the-width of page-info.
 * - Site-cnr for containing the-site-strucute.
 * - Preview-cnr to display link-previews.
 */
let fContainersInsert = function () {
  let
    fEvtLink,
    fEvtContentClick,
    fEvtMouseoverContent,
    oEltBody = document.body,
    // top-container with menu, home, title, search and width subcontainers,
    oEltCnrTopDiv = document.createElement('div'),
    oEltCnrTopTitleP = document.createElement('p'),
    oEltCnrTopWidthIcnI = document.createElement('i'),
    oEltCnrTopHomeIcnI = document.createElement('i'),
    oEltCnrTopMenuIcnI = document.createElement('i'),
    oEltCnrTopSearchIcnI,
    // main-container with page-content and page-info sub-containers,
    oEltCnrMainDiv = document.createElement('div'),
    oEltCnrMainContentDiv = document.createElement('div'),
    oEltCnrMainInfoDiv = document.createElement('div'),
    // draggable vertical splitter between info and content,
    oEltCnrSplitDiv = document.createElement('div'),
    // extra containers,
    oEltCnrWidthDiv = document.createElement('div'),
    // Page-info-cnr: PathP, TabHeadersUl, TabCntDiv,
    oEltInfoPathP = document.createElement('p'),
    oEltTabHeaderUl = document.createElement('ul'),
    // Tab-content contains: TabCntToc, TabCntSrch,
    oEltTabContentDiv = document.createElement('div'),
    oEltTabTocDiv = document.createElement('div'),
    oEltTabTocExpBtn = document.createElement('input'),
    oEltTabTocCpsBtn = document.createElement('input'),
    oEltTabTocPrfDiv = document.createElement('div'),
    oEltTabTocNotP = document.createElement('p'),
    // Ask-tab: an-English question -> the-worldview concepts it is about
    oEltTabAskDiv = document.createElement('div'),
    oEltTabAskIpt = document.createElement('textarea'),
    oEltTabAskBtn = document.createElement('input'),
    oEltTabAskStatusP = document.createElement('p'),
    oEltTabAskResultsDiv = document.createElement('div'),
    oAskModuleP = null, // lazy dynamic-import promise of mAsk.js (avoids an-import-cycle)
    oEltTabSearchDiv,
    oEltTabSearchLbl,
    oEltTabSearchSlct,
    oEltTabSearchP,
    oEltTabSearchLblChk,
    oEltTabSearchPPnm,
    oEltTabSearchIpt,
    oEltTabSearchOl,
    oEltCnrMenuDiv = document.createElement('div'),
    oEltMenuUl = document.createElement('ul'),
    sContentOriginal = oEltBody.innerHTML,
    sIdTabActive

  function fCnrSearchShow() {
    // Remove active-class from whichever header currently holds it (3+ tabs safe)
    const oActiveS = document.querySelector('#idPginfTabHeadersUl .clsTabActive')
    if (oActiveS) oActiveS.classList.remove('clsTabActive')
    // Add active-class on second-child-element of PginfTabHeaders
    document.getElementById('idPginfTabHeadersUl')
      .childNodes[1].classList.add('clsTabActive')
    // Hide all tab-contents, then show TabCntSrch
    Array.prototype.slice.call(document.getElementsByClassName('clsTabCnt'))
      .forEach(function (oEltCnt) { oEltCnt.style.display = 'none' })
    document.getElementById('idTabCntSrchDiv').style.display = 'block'
    // on TabCntSrch focus input-element
    oEltTabSearchIpt.focus()
    oEltCnrMainInfoDiv.scrollTo(0, 0)
  }

  // localhost or online,
  sTabSearchOl =
    '<li>SEE ' +
      '<a class="clsPreview" href="' + sPathSite + 'dirMcsh/dirCor/McshCor000002.last.html#idMcsattNamcvn">name-notation--of-Mcs</a>.</li>' +
    '<li>TYPE a-name of ' +
      '<a class="clsPreview" href="' + sPathSite + 'dirMcsh/dirCor/McshCor000002.last.html#idOverview">a-senso-concept-Mcs</a> of ' +
      '<a class="clsPreview" href="' + sPathSite + 'dirMcsh/dirHmn/McshHmn000003.last.html#idOverview">Kaseluris.Nikos.1959-WORLDVIEW</a>.</li>' +
    '<li>some important concepts are: "<strong>char</strong>", ' +
      '"<strong>javascript</strong>", "<strong>human-language</strong>", ' +
      '"<strong>chain-net</strong>", ...</li>' +
    '<li>senso-concept-searching demonstrates THE-POWER of senso-concepts.' +
      '<br>· compare them with Google-WORD-search and Wikipedia-TEXT-entries.</li>' +
    '<li><a class="clsPreview" href="' + sPathSite + 'dirMcsh/dirHmn/McshHmn000003.last.html#idOverview">Kaseluris.Nikos.1959</a> works more than 30 years on senso-concepts. ' +
      '<br>· <a class="clsPreview" href="' + sPathSite + '#idSupport">support him</a> to continue publishing.</li>' +
    '<li>this site uses 3 types of searching:' +
      '<br>- word--site-search from Menu,' +
      '<br>- word--page-search by hitting Ctrl+F and' +
      '<br>- senso-concept--search here.</li>'

  oEltCnrTopSearchIcnI = document.createElement('i')
  oEltTabSearchDiv = document.createElement('div')
  oEltTabSearchLbl = document.createElement('label')
  oEltTabSearchSlct = document.createElement('select')
  oEltTabSearchP = document.createElement('p')
  oEltTabSearchLblChk = document.createElement('label')
  oEltTabSearchPPnm = document.createElement('p')
  oEltTabSearchIpt = document.createElement('input')
  oEltTabSearchOl = document.createElement('ol')
  sIdxfile = 'lagRoot' // the-index-file to search first
  sIdxFrom = '' // current search-index
  sIdxTo = '' // next search-index
  oEltCnrTopTitleP.setAttribute('title', 'clicking GREEN-BAR shows search-tab, clicking CONTENT shows Toc-tab')
  oEltCnrTopSearchIcnI.setAttribute('title', 'search-selected')
  oEltCnrTopSearchIcnI.setAttribute('class', 'clsFa clsFaSearch clsTopIcn clsColorWhite clsFloatRight clsPosRight')
  oEltCnrTopSearchIcnI.addEventListener('pointerdown', function (oEvtIn) {
    oEvtIn.preventDefault()
    fCmdQuerySelection()
  })
  oEltCnrTopDiv.id = 'idCnrTopDiv'
  oEltCnrMainDiv.id = 'idCnrMainDiv'

  // top-title-text
  oEltCnrTopTitleP.innerHTML = document.getElementsByTagName('title')[0].innerHTML
  oEltCnrTopTitleP.id = 'idTopTitleP'

  // width-icon
  oEltCnrTopWidthIcnI.setAttribute('title', 'width of page-info')
  oEltCnrTopWidthIcnI.setAttribute('class', 'clsFa clsFaArrowsH clsTopIcn clsColorWhite clsFloatRight clsTtp clsPosRight')
  // to show a-tooltip on an-element:
  // - set clsTtp on element
  // - set tooltip (<span class="clsTtp">Width of Page-Info</span>) inside the-element
  // - on element click add clsClicked and clsTtpShow
  oEltCnrTopWidthIcnI.innerHTML = '<span class="clsTtp">width of page-info</span>'
  oEltCnrTopWidthIcnI.addEventListener('click', function () {
    if (oEltCnrTopWidthIcnI.className.indexOf('clsClicked') > -1) {
      oEltCnrWidthDiv.style.display = 'none'
      oEltClicked.classList.remove('clsClicked', 'clsTtpShow', 'clsTriClicked')
    } else {
      oEltClicked.classList.remove('clsClicked', 'clsTtpShow', 'clsTriClicked')
      oEltClicked = oEltCnrTopWidthIcnI
      oEltCnrTopWidthIcnI.classList.add('clsClicked')
      oEltCnrWidthDiv.style.display = 'block'
    }
  })
  // width-content
  oEltCnrWidthDiv.id = 'idCnrWidthDiv'
  const aWidths = [0, 10, 20, 25, 30, 40, 50, 100]
  oEltCnrWidthDiv.innerHTML =
    '<fieldset><legend>Page-Info-width:</legend>' +
    aWidths.map(function (nW) {
      return '<input type="radio" id="idRdbWidth' + nW + '" name="nameRdbWidth">' + nW + ' %<br>'
    }).join('') +
    '</fieldset>'
  oEltCnrTopDiv.appendChild(oEltCnrTopTitleP)
  oEltCnrTopDiv.appendChild(oEltCnrTopWidthIcnI)
  oEltCnrTopDiv.appendChild(oEltCnrTopSearchIcnI)
  oEltCnrTopTitleP.addEventListener('pointerdown', function (oEvtIn) {
    oEvtIn.preventDefault()
    oEltTabSearchIpt.value = ''
    oEltTabSearchOl.innerHTML = sTabSearchOl
    oEltTabSearchP.innerHTML = sTabSearchPSetText()
    sIdxfile = 'lagRoot'
    fCnrSearchShow()
    fCnrOntopRemove()
    //oEvtIn.preventDefault()
    //fCmdQuerySelection()
  })

  function fCnrOntopRemove() {
    oEltCnrPreviewDiv.style.display = 'none' // remove popup-cnr
    oEltCnrWidthDiv.style.display = 'none' // remove width-cnr
    oEltCnrMenuDiv.style.display = 'none' // remove menu-cnr
    oEltClicked.classList.remove('clsClicked', 'clsTtpShow', 'clsTriClicked') // remove tooltip clicks
    sPreviewRefHref = '' // no active '!@'-reference preview
  }

  // show toc-tab
  function fCnrTocShow() {
    // Remove active-class from whichever header currently holds it (3+ tabs safe)
    const oActiveT = document.querySelector('#idPginfTabHeadersUl .clsTabActive')
    if (oActiveT) oActiveT.classList.remove('clsTabActive')
    // Add active-class on first-child-element of TabHeaders
    document.getElementById('idPginfTabHeadersUl')
      .childNodes[0].classList.add('clsTabActive')
    // Hide all tab-contents, then show TabCntToc
    Array.prototype.slice.call(document.getElementsByClassName('clsTabCnt'))
      .forEach(function (oEltCnt) { oEltCnt.style.display = 'none' })
    document.getElementById('idTabCntTocDiv').style.display = 'block'
  }

  oEltBody.innerHTML = ''
  oEltBody.setAttribute('class', 'clsDark')
  oEltBody.appendChild(oEltCnrTopDiv)
  oEltBody.appendChild(oEltCnrMainDiv)
  oEltBody.appendChild(oEltCnrWidthDiv)
  aWidths.forEach(function (nW) {
    const oRdb = document.getElementById('idRdbWidth' + nW)
    oRdb.addEventListener('click', function () {
      fWidthPageinfo(nW)
      nCfgPageinfoWidth = nW
    })
    if (nCfgPageinfoWidth === nW) oRdb.checked = true
  })

  // adds click event, other than default, on input link-elements
  fEvtLink = function (oEltIn) {
    oEltIn.addEventListener('click', function (oEvtIn) {
      oEvtIn.preventDefault()

      if (oEltIn.className.indexOf('clsClicked') > -1) {
        oEltIn.classList.remove('clsClicked')
        fCnrOntopRemove()
        location.href = oEltIn.href
      } else {
        oEltClicked.classList.remove('clsClicked', 'clsTtpShow', 'clsTriClicked')
        oEltClicked = oEltIn
        oEltIn.classList.add('clsClicked')
        fEvtPreview(oEvtIn)
      }
    })
  }

  // menu-icon
  oEltCnrTopMenuIcnI.setAttribute('title', 'Site-Menu')
  oEltCnrTopMenuIcnI.setAttribute('class', 'clsFa clsFaMenu clsTopIcn clsColorWhite clsFloatLeft')
  oEltCnrTopMenuIcnI.addEventListener('pointerdown', function (oEvtIn) {
    oEvtIn.preventDefault()
    // allready clicked, remove menu
    if (oEltCnrTopMenuIcnI.className.indexOf('clsClicked') > -1) {
      oEltCnrMenuDiv.style.display = 'none'
      oEltClicked.classList.remove('clsClicked', 'clsTtpShow', 'clsTriClicked')
      oEltCnrPreviewDiv.style.display = 'none'
      oEltCnrWidthDiv.style.display = 'none'
    } else {
      oEltClicked.classList.remove('clsClicked', 'clsTtpShow', 'clsTriClicked')
      oEltClicked = oEltCnrTopMenuIcnI
      oEltCnrTopMenuIcnI.classList.add('clsClicked')
      oEltCnrMenuDiv.style.display = 'block'
      oEltCnrPreviewDiv.style.display = 'none'
      oEltCnrWidthDiv.style.display = 'none'
    }
  })
  oEltCnrTopDiv.insertBefore(oEltCnrTopHomeIcnI, oEltCnrTopDiv.firstChild)
  // home-icn
  oEltCnrTopHomeIcnI.setAttribute('title', 'Site-Home')
  oEltCnrTopHomeIcnI.setAttribute('class', 'clsFa clsFaHome clsTopIcn clsColorWhite clsFloatLeft')
  oEltCnrTopHomeIcnI.addEventListener('click', function () {
    oEltClicked.classList.remove('clsClicked', 'clsTtpShow', 'clsTriClicked')
    oEltClicked = oEltCnrTopHomeIcnI
    location.href = sPathSite + 'index.html' //nnnFv
  })
  oEltCnrTopDiv.insertBefore(oEltCnrTopMenuIcnI, oEltCnrTopDiv.firstChild)

  // menu-content
  oEltCnrMenuDiv.id = 'idCnrMenuDiv'
  oEltCnrMenuDiv.addEventListener('pointerdown', e => e.preventDefault())
  oEltMenuUl.setAttribute('id', 'idMenuUl')
  oEltMenuUl.classList.add('clsTreeUl')
  // site-structure menu
  if (sEltSitemenuUl) {
    oEltMenuUl.innerHTML = sEltSitemenuUl
    // configSite.html links are authored relative to the SITE ROOT, but the menu is injected on
    // pages at any depth, so a bare 'dirMcsh/...' would resolve against the current page. Make each
    // site-relative link absolute (sPathSite = origin + '/'); leave protocol/root/hash links alone.
    oEltMenuUl.querySelectorAll('a[href]').forEach(function (oEltA) {
      var sHref = oEltA.getAttribute('href')
      if (sHref && !/^([a-z][a-z0-9+.-]*:|\/\/|\/|#)/i.test(sHref)) {
        oEltA.setAttribute('href', sPathSite + sHref.replace(/^\.?\//, ''))
      }
    })
  }

  // command Search
  const oEltCmdSrch = document.createElement('li')
  oEltCmdSrch.innerHTML = 'Name-Search:'
  oEltMenuUl.appendChild(oEltCmdSrch)
  const oEltCmdSrchUl = document.createElement('ul')
  oEltCmdSrch.appendChild(oEltCmdSrchUl)
  // query selection and preview
  // the-word at the-caret (a-click without selection), as Ctrl+Q in the-source: letters, numbers and
  //   the-symbols - _ ' . : / ; @ # +; '' when none
  function fWordAtCaret() {
    const oSel = getSelection()
    if (!oSel || oSel.rangeCount === 0 || !oSel.isCollapsed) return ''
    const oRange = oSel.getRangeAt(0)
    const oNode = oRange.startContainer
    if (!oNode || oNode.nodeType !== Node.TEXT_NODE) return ''
    const sText = oNode.textContent
    const fIsWord = sCh => !!sCh && (/[\p{L}\p{N}]/u.test(sCh) || "-_'.:/;@#+".includes(sCh))
    let nAt = oRange.startOffset
    if (!fIsWord(sText[nAt]) && fIsWord(sText[nAt - 1])) nAt--
    if (!fIsWord(sText[nAt])) return ''
    let nB = nAt, nE = nAt
    while (nB > 0 && fIsWord(sText[nB - 1])) nB--
    while (nE + 1 < sText.length && fIsWord(sText[nE + 1])) nE++
    return sText.slice(nB, nE + 1)
  }
  async function fCmdQuerySelection(){
    // the-selection, else the-word at the-caret
    let sSelection = getSelection().toString().trim() || fWordAtCaret().trim()
    fCnrOntopRemove()
    if (sSelection !== '')  {
      sSelection = fSelectionModify(sSelection)
      if (sSelection.startsWith('http')) {
        window.open(sSelection, '_blank')
      } else {
        oEltTabSearchIpt.value = sSelection
        oEltTabSearchP.innerHTML = sTabSearchPSetText()
        //clear suggestions
        oEltTabSearchOl.innerHTML = ''
        sIdxfile = 'lagRoot'
        await fSearchSuggest()
        await fPreviewFirstSuggestion()
        fCnrSearchShow()
      }
    } else {
      fCnrSearchShow()
    }
  }
  // query input and preview
  async function fCmdQueryInput(){
    fCnrOntopRemove()
    if (oEltTabSearchIpt.value !== '')  {
      //clear suggestions
      oEltTabSearchOl.innerHTML = ''
      await fSearchSuggest()
      await fPreviewFirstSuggestion()
      fCnrSearchShow()
    } else {
     oEltTabSearchP.innerHTML = sTabSearchPSetText()
     fCnrSearchShow()
    }
  }
  // English
  const oEltCmdSrchEngl = document.createElement('li')
  oEltCmdSrchEngl.innerHTML = '<button class="clsCmdBtn2">English-name (F2, Engl)</button>'
  oEltCmdSrchEngl.addEventListener('pointerdown', async function (oEvtIn) {
    oEvtIn.preventDefault()
    oEltTabSearchSlct.options[0].selected = true
    if (getSelection().toString().trim() !== '') {
      await fCmdQuerySelection()
    } else {
      await fCmdQueryInput()
    }
    oEltClicked = oEltCmdSrchEngl
  })
  addEventListener('keydown', async function (oEvtIn) {
    if (oEvtIn.key === 'F2') {
      oEvtIn.preventDefault()
      oEltTabSearchSlct.options[0].selected = true
      if (getSelection().toString().trim() !== '') {
        await fCmdQuerySelection()
      } else {
        await fCmdQueryInput()
      }
    }
  })
  oEltCmdSrchUl.appendChild(oEltCmdSrchEngl)
  // Sinagu
  const oEltCmdSrchSngu = document.createElement('li')
  oEltCmdSrchSngu.innerHTML = '<button class="clsCmdBtn2">Sinagu-name (Shift+F2, Sngu)</button>'
  oEltCmdSrchSngu.addEventListener('pointerdown', async function (oEvtIn) {
    oEvtIn.preventDefault()
    oEltTabSearchSlct.options[1].selected = true
    if (getSelection().toString().trim() !== '') {
      await fCmdQuerySelection()
    } else {
      await fCmdQueryInput()
    }
    oEltClicked = oEltCmdSrchSngu
  })
  addEventListener('keydown', async function (oEvtIn) {
    if (oEvtIn.shiftKey && oEvtIn.key === 'F2') {
      oEvtIn.preventDefault()
      oEltTabSearchSlct.options[1].selected = true
      if (getSelection().toString().trim() !== '') {
        await fCmdQuerySelection()
      } else {
        await fCmdQueryInput()
      }
    }
  })
  oEltCmdSrchUl.appendChild(oEltCmdSrchSngu)
  // Greek
  const oEltCmdSrchElln = document.createElement('li')
  oEltCmdSrchElln.innerHTML = '<button class="clsCmdBtn2">Greek-name (Ctrl+F2, Elln)</button>'
  oEltCmdSrchElln.addEventListener('pointerdown', async function (oEvtIn) {
    oEvtIn.preventDefault()
    oEltTabSearchSlct.options[2].selected = true
    if (getSelection().toString().trim() !== '') {
      await fCmdQuerySelection()
    } else {
      await fCmdQueryInput()
    }
    oEltClicked = oEltCmdSrchElln
  })
  addEventListener('keydown', async function (oEvtIn) {
    if (oEvtIn.ctrlKey && oEvtIn.key === 'F2') {
      oEvtIn.preventDefault()
      oEltTabSearchSlct.options[2].selected = true
      if (getSelection().toString().trim() !== '') {
        await fCmdQuerySelection()
      } else {
        await fCmdQueryInput()
      }
    }
  })
  oEltCmdSrchUl.appendChild(oEltCmdSrchElln)
  //Chinese nnnFv:Esperanto
  const oEltCmdSrchZhon = document.createElement('li')
  oEltCmdSrchZhon.innerHTML = '<button class="clsCmdBtn2">Chinese-name (Alt+F2, Zhon)</button>'
  oEltCmdSrchZhon.addEventListener('pointerdown', async function (oEvtIn) {
    oEvtIn.preventDefault()
    oEltTabSearchSlct.options[3].selected = true
    if (getSelection().toString().trim() !== '') {
      await fCmdQuerySelection()
    } else {
      await fCmdQueryInput()
    }
    oEltClicked = oEltCmdSrchZhon
  })
  addEventListener('keydown', async function (oEvtIn) {
    if (oEvtIn.altKey && oEvtIn.key === 'F2') {
      oEvtIn.preventDefault()
      oEltTabSearchSlct.options[3].selected = true
      if (getSelection().toString().trim() !== '') {
        await fCmdQuerySelection()
      } else {
        await fCmdQueryInput()
      }
    }
  })
  oEltCmdSrchUl.appendChild(oEltCmdSrchZhon)

  const oEltCmdSrchMisc = document.createElement('li')
  oEltCmdSrchMisc.innerHTML = 'More Names:'
  oEltCmdSrchUl.appendChild(oEltCmdSrchMisc)
  const oEltCmdSrchUl2 = document.createElement('ul')
  oEltCmdSrchMisc.appendChild(oEltCmdSrchUl2)

  // More Names: [button-label, name-lang option-index]
  const aMore_names = [
    ['Albanian (Sqip)', 5],
    ['Arabic (Arab)', 6],
    ['Esperanto (Espo)', 7],
    ['French (Frac)', 8],
    ['German (Deut)', 9],
    ['GreekAncient (Ella)', 10],
    ['Hindi (Hind)', 11],
    ['Italian (Itln)', 12],
    ['Japanese (Jpns)', 13],
    ['Khmer (Khmr)', 14],
    ['Korean (Kora)', 15],
    ['Romanian (Romn)', 16],
    ['SlavoBosnian (Sbos)', 17],
    ['SlavoCroatian (Shrv)', 18],
    ['SlavoMondenegrin (Scnr)', 19],
    ['SlavoSerbian (Ssrp)', 20],
    ['SlavoBulgarian (Sbul)', 21],
    ['SlavoMacedonian (Smkd)', 22],
    ['SlavoRussian (Srus)', 23],
    ['SlavoSlovenian (Sslv)', 24],
    ['Spanish (Span)', 25],
    ['Turkish (Turk)', 26],
    ['Vietnamese (Vnma)', 27]
  ]
  aMore_names.forEach(function ([sLabel, nOption]) {
    const oLi = document.createElement('li')
    oLi.innerHTML = '<button class="clsCmdBtn3">' + sLabel + '</button>'
    oLi.addEventListener('pointerdown', async function (oEvtIn) {
      oEltTabSearchSlct.options[nOption].selected = true
      if (getSelection().toString().trim() !== '') {
        await fCmdQuerySelection()
      } else {
        await fCmdQueryInput()
      }
      oEltClicked = oLi
    })
    oEltCmdSrchUl2.appendChild(oLi)
  })

  // command SearchSelection
  const oEltCmdQurySlct = document.createElement('li')
  oEltCmdQurySlct.innerHTML = '<button class="clsCmdBtn">Query-Selection (Ctrl+Q)</button>'
  oEltCmdQurySlct.addEventListener('pointerdown', async function (oEvtIn) {
    await fCmdQuerySelection()
    oEltClicked = oEltCmdQurySlct
  })
  addEventListener('keyup', async function (oEvtIn) {
    if (oEvtIn.ctrlKey && oEvtIn.key.toLowerCase() === 'q') {
      oEvtIn.preventDefault()
      fCnrOntopRemove()
      await fCmdQuerySelection()
    }
  })
  oEltMenuUl.appendChild(oEltCmdQurySlct)

  // command dblclick
  const oEltCmdDblclck = document.createElement('li')
  oEltCmdDblclck.innerHTML = 'Double-Click (Query-Selected)'
  oEltMenuUl.appendChild(oEltCmdDblclck)
  // on content expand selection of dblclick, query it, and preview first suggestion
  oEltCnrMainContentDiv.addEventListener('dblclick', async function (oEvtIn) {
    // Skip inputs/textareas
    const sTag = (oEvtIn.target.closest('input, textarea, [contenteditable="true"]') || {}).tagName
    if (sTag === 'INPUT' || sTag === 'TEXTAREA') return
    // '...entity:generic' of a-generic-tree: NO search, insert the-generic-chain up to entity
    if (await fGntrChainInsert()) return
    // '<Fmmn>.specific' / '<Fmmn>_Sptr' of a-specific-tree: NO search, insert direct-specifics
    if (await fSptrInsert()) return

    // '!@'-concept-reference: set by fExpandSelectionRight when the clicked word
    // is followed by '!@McshDir000000#id' (the reference after '!@', name ignored).
    let bDblRef = false, sDblRef = ''

    // Define what counts as “word” letters, numbers, symbols.
    const rWORD = /[\p{L}\p{N}]/u // letters & numbers
    // :. generic-specific, // / whoel-part, - _ polyword, @ view, ' attribute,
    const oSetSymbols = new Set(['-', '_', '\'', '.', ':', '/', ';', '@', '#', '+'])

    // sChIn: is a word char or expandable-symbol
    function fIsWord(sChIn) {
      if (!sChIn) return false
      return rWORD.test(sChIn) || oSetSymbols.has(sChIn)
    }

    // Expand selection inside a Text node
    function fExpandSelectionRight() {
      const oSel = window.getSelection()
      if (!oSel || oSel.rangeCount === 0) {
        return ''
      } else {
        const oRange = oSel.getRangeAt(0)
        const oNode = oRange.startContainer
        // Rebuild the word from the START text node. This also covers a word at the END
        // of a line: there the double-click can extend the selection's END into the next
        // node (across a collapsed "\n    " run), which the old single-node check bailed
        // on, leaving the trailing space selected. We ignore that messy end.
        if (oNode.nodeType !== Node.TEXT_NODE) {
          return oSel.toString().trim()
        } else {
          const sText = oNode.textContent
          let nStart = oRange.startOffset
          // click on 'generic' of 'X:generic': the-browser selects only 'generic', take X too
          if (sText.startsWith('generic', nStart) && sText[nStart - 1] === ':') {
            nStart--
            while (nStart > 0 && fIsWord(sText[nStart - 1])) nStart--
          }
          let nEnd
          if (oNode === oRange.endContainer) {
            nEnd = oRange.endOffset
            // Drop any trailing whitespace (space, NBSP, newline) from the selection end.
            while (nEnd > nStart && /\s/.test(sText[nEnd - 1])) nEnd--
          } else {
            nEnd = nStart                    // selection spilled into another node → recompute from the word start
          }
          // Expand right over word / symbol chars, all within this text node.
          while (nEnd < sText.length && fIsWord(sText[nEnd])) nEnd++
          if (nEnd <= nStart) return oSel.toString().trim()   // no word char here — leave selection as is
          // '!@'-reference: the clicked word (name) is followed by '!@<reference>';
          // select ONLY the reference (McshDir000000#id) and preview it, name ignored.
          if (sText.substr(nEnd, 2) === '!@') {
            let nRefStart = nEnd + 2, nRefEnd = nRefStart
            while (nRefEnd < sText.length && fIsWord(sText[nRefEnd])) nRefEnd++
            if (nRefEnd > nRefStart) {
              bDblRef = true
              sDblRef = sText.substring(nRefStart, nRefEnd)
              const oRangeRef = document.createRange()
              oRangeRef.setStart(oNode, nRefStart)
              oRangeRef.setEnd(oNode, nRefEnd)
              oSel.removeAllRanges()
              oSel.addRange(oRangeRef)
              return sDblRef
            }
          }
          const oRangeNew = document.createRange()
          oRangeNew.setStart(oNode, nStart)
          oRangeNew.setEnd(oNode, nEnd)
          oSel.removeAllRanges()
          oSel.addRange(oRangeNew)
          return oSel.toString().trim()
        }
      }
    }
    let sSelection = fExpandSelectionRight().trim()
    if (bDblRef) {
      // concept-reference: preview the referenced page#id directly, ignoring the name
      sDblRef = sDblRef.replace(/[.:/;@+'-]+$/, '') // clears trailing separators
      if (!await fPreviewReference(sDblRef)) console.warn('unresolved reference: ' + sDblRef)
      return
    }
    // double-click directly on a 'McshDir...' file-stem (optionally with #id):
    // preview it like the name — '!@' prefix not required. Falls through to
    // name-search when the stem is not a resolvable McshDir reference.
    const sWvPrefix = sWorldview.substring(3) // 'dirMcsh' -> 'Mcsh'
    if (sSelection.startsWith(sWvPrefix) && /^[A-Za-z]/.test(sSelection.slice(sWvPrefix.length))) {
      if (await fPreviewReference(sSelection.replace(/[.:/;@+'-]+$/, ''))) return
    }
    // 'search_for:Mvre.': search the-term after ':' and before '.'
    // (a-click on 'search_for' selects 'search_for:Mvre.', a-click on 'Mvre' selects 'Mvre.')
    const
      oSelSF = window.getSelection(),
      aLineSF = oSelSF && oSelSF.rangeCount ? oSelSF.getRangeAt(0).startContainer.textContent.match(/search_for:([^\s.,<]+)/) : null,
      aSearchFor = sSelection.match(/search_for:([^\s.,<]+)/) ||
        (aLineSF && sSelection.replace(/\.+$/, '') === aLineSF[1] ? aLineSF : null)
    if (aSearchFor) sSelection = aSearchFor[1]
    if (sSelection !== '') {
      sSelection = sSelection.replace(/[-_'.:/;@+]*$/, '')
      // drop a-leading English article so 'the-name'/'a-name'/'an-name' search as 'name'
      if (sSelection.startsWith('the-'))  sSelection = sSelection.slice(4)
      else if (sSelection.startsWith('a-'))  sSelection = sSelection.slice(2)
      else if (sSelection.startsWith('an-'))  sSelection = sSelection.slice(3)
      // drop the-hint 'see_by_dbclick:' so 'see_by_dbclick:X' searches X
      if (sSelection.startsWith('see_by_dbclick:'))  sSelection = sSelection.slice(15)
      if (sSelection.startsWith('_'))  sSelection = sSelection.slice(1) //_DESCRIPTION
      if (sSelection.startsWith('cpt'))  sSelection = 'concept' + sSelection.slice(3)
      // a-trailing space searches whole names; search_for searches names that begin with the-term
      oEltTabSearchIpt.value = sSelection + (aSearchFor ? '' : ' ')
      if (sSelection.startsWith('http')) {
        window.open(sSelection, '_blank')
      } else {
        fCmdQueryInput()
      }
    }
  }, true)
  // command CodePoints
  const oEltCmdCodepoints = document.createElement('li')
  oEltCmdCodepoints.innerHTML = '<button class="clsCmdBtn">Selection-Codepoints (Ctrl+0)</button>'
  function fCmdCodePoint(){
    let
      s = getSelection().toString().trim(),
      sOut = '',
      n
    for (n = 0; n < s.length; n++) {
      if (s.charCodeAt(n) >= 55296 && s.charCodeAt(n) <= 56319) {
        //on high-surrogates do not count the low-surrogate
        sOut = sOut + s.codePointAt(n) + '-'
        n = n+1
      } else {
        sOut = sOut + s.codePointAt(n) + '-'
      }
    }
    oEltCnrPreviewDiv.innerHTML = '► chars: '+s +'<br>► codepoints: ' + sOut.substring(0, sOut.length-1)
    oEltCnrPreviewDiv.style.display = 'block'
    oEltCnrPreviewDiv.style.top = 59 + 'px'
    oEltCnrPreviewDiv.style.left = 59 + 'px'
  }
  oEltCmdCodepoints.addEventListener('pointerdown', function (oEvtIn) {
    oEvtIn.preventDefault()
    fCmdCodePoint()
    oEltCnrMenuDiv.style.display = 'none'
    oEltClicked.classList.remove('clsClicked', 'clsTtpShow', 'clsTriClicked')
    oEltClicked = oEltCmdCodepoints
  })
  addEventListener('keyup', function (oEvtIn) {
    if (oEvtIn.ctrlKey && oEvtIn.key.toLowerCase() === '0') {
      oEvtIn.preventDefault()
      fCmdCodePoint()
    }
  })
  oEltMenuUl.appendChild(oEltCmdCodepoints)

  // command web-apps — per-worldview, injected from <worldview>/configWorldview.html (was hardcoded here)
  if (sEltWorldviewApps) {
    var oTmpApps = document.createElement('ul')
    oTmpApps.innerHTML = sEltWorldviewApps
    // links are authored relative to the worldview root; make them absolute (leave protocol/root/hash alone)
    oTmpApps.querySelectorAll('a[href]').forEach(function (oEltA) {
      var sHref = oEltA.getAttribute('href')
      if (sHref && !/^([a-z][a-z0-9+.-]*:|\/\/|\/|#)/i.test(sHref)) {
        oEltA.setAttribute('href', sPathSite + sWorldview + '/' + sHref.replace(/^\.?\//, ''))
      }
    })
    while (oTmpApps.firstChild) oEltMenuUl.appendChild(oTmpApps.firstChild)
  }

  // command Esc
  addEventListener('keyup', function (oEvtIn) {
    if (oEvtIn.key === 'Escape') {
      oEvtIn.preventDefault()
      fCnrOntopRemove()
    }
  })
  // style commands
  Array.prototype.slice.call(oEltMenuUl.querySelectorAll('.clsCmdBtn')).forEach(function (oEltIn) {
    oEltIn.style.cursor = 'pointer'
    oEltIn.style.width = "222px"
    oEltIn.style.fontSize = '14px'
  })
  Array.prototype.slice.call(oEltMenuUl.querySelectorAll('.clsCmdBtn2')).forEach(function (oEltIn) {
    oEltIn.style.cursor = 'pointer'
    oEltIn.style.width = "197px"
    oEltIn.style.fontSize = '12px'
  })
  Array.prototype.slice.call(oEltMenuUl.querySelectorAll('.clsCmdBtn3')).forEach(function (oEltIn) {
    oEltIn.style.cursor = 'pointer'
    oEltIn.style.width = "172px"
    oEltIn.style.fontSize = '12px'
  })
  oEltCnrMenuDiv.appendChild(oEltMenuUl)
  oEltBody.appendChild(oEltCnrMenuDiv)
  // on a-links, first highlight
  Array.prototype.slice.call(document.querySelectorAll('#idMenuUl a')).forEach(function (oEltIn) {
    fEvtLink(oEltIn)
  })

  /**
   * 'purifies' selection
   */
  function fSelectionModify(sSelectionIn) {
    sSelectionIn = sSelectionIn.replace(/[-_'.:/;@+]*$/, '') // clears end
    // drop a-leading English article so 'the-name'/'a-name'/'an-name' search as 'name'
    if (sSelectionIn.startsWith('the-'))  sSelectionIn = sSelectionIn.slice(4)
    else if (sSelectionIn.startsWith('a-'))  sSelectionIn = sSelectionIn.slice(2)
    else if (sSelectionIn.startsWith('an-'))  sSelectionIn = sSelectionIn.slice(3)
    // drop the-hint 'see_by_dbclick:' so 'see_by_dbclick:X' searches X
    if (sSelectionIn.startsWith('see_by_dbclick:'))  sSelectionIn = sSelectionIn.slice(15)
    if (sSelectionIn.startsWith('_'))  sSelectionIn = sSelectionIn.slice(1) //_DESCRIPTION
    if (sSelectionIn.startsWith('cpt'))  sSelectionIn = 'concept' + sSelectionIn.slice(3)
    sSelectionIn = sSelectionIn + ' ' // for exact searching
    return sSelectionIn
  }

  // set on page-content-cnr the original-body content
  oEltCnrMainContentDiv.id = 'idCnrMainContentDiv'
  oEltCnrMainContentDiv.innerHTML = sContentOriginal
  oEltCnrMainDiv.appendChild(oEltCnrMainContentDiv)

  // insert page-info-cnr
  oEltCnrMainInfoDiv.id = 'idCnrMainInfoDiv'
  // insert content on TabCntToc
  oEltTabTocDiv.id = 'idTabCntTocDiv'
  oEltTabTocDiv.setAttribute('class', 'clsTabCnt')
  oEltTabTocDiv.innerHTML = fTocTreeCreate()
  fTocRelationsAdd() // PROTOTYPE: adds relation-place nodes to the-TOC (async, self-defers)
  // insert collaplse-button
  oEltTabTocCpsBtn.setAttribute('id', 'idBtnCollapse_All')
  oEltTabTocCpsBtn.setAttribute('type', 'button')
  oEltTabTocCpsBtn.setAttribute('value', 'collapse-all')
  oEltTabTocCpsBtn.setAttribute('class', 'clsBtn')
  oEltTabTocCpsBtn.addEventListener('click', function () {
    oTreeUl.fTreeUlCollapseAll('idTocTri')
  })
  oEltTabTocDiv.insertBefore(oEltTabTocCpsBtn, oEltTabTocDiv.firstChild)
  // insert expand-button
  oEltTabTocExpBtn.setAttribute('id', 'idBtnExp_All')
  oEltTabTocExpBtn.setAttribute('type', 'button')
  oEltTabTocExpBtn.setAttribute('value', 'expand-all')
  oEltTabTocExpBtn.setAttribute('class', 'clsBtn')
  oEltTabTocExpBtn.addEventListener('click', function () {
    oTreeUl.fTreeUlExpandAll('idTocTri')
  })
  oEltTabTocDiv.insertBefore(oEltTabTocExpBtn, oEltTabTocDiv.firstChild)
  // TabCntToc: preferences
  oEltTabTocDiv.appendChild(document.createElement('p'))
  oEltTabTocPrfDiv.innerHTML = '<span class="clsColorGreen clsB">PREFERENCES</span>:<br>' +
    '<fieldset><legend><span class="clsColorGreen">fonts</span>:</legend>' +
    '<input type="radio" id="idRdbFontMono" name="nameRdbFont" checked/>Mono (default)<br>' +
    '<input type="radio" id="idRdbFontSerif" name="nameRdbFont"/>Serif<br>' +
    '<input type="radio" id="idRdbFontSSerif" name="nameRdbFont"/>Sans-serif' +
    '</fieldset>' +
    '<fieldset><legend><span class="clsColorGreen">mode</span>:</legend>' +
    '<input type="radio" id="idRdbModeDark" name="nameRdbMode" checked/>Dark (default)<br>' +
    '<input type="radio" id="idRdbModeLight" name="nameRdbMode"/>Light<br>' +
    '</fieldset>'
  oEltTabTocDiv.appendChild(oEltTabTocPrfDiv)
  // TabCntToc: end-note
  oEltTabTocNotP.innerHTML = '<span class="clsColorGreen clsB">notes</span>:<br>' +
    '🥺 SEE <a href="' + sPathSite + 'index.html#idNvgtn">site-navigation-animation</a>.<br>' +
    'a) clicking on CONTENT, shows its Toc position, the-links, the-address-link-icon <i class="clsFa clsFaLink clsImgLnkIcn"></i>, and removes ontop windows and highlights.<br>' +
    'b) clicking on TITLE or SEARCH-icon, shows SEARCH-tab.<br>' +
    'c) clicking on ADDRESS-LINK-ICON or on Toc, you see the-address of that text on address-bar.<br>' +
    'd) clicking <span style="color:#00ffff">a-CYAN-LINK</span> shows a-preview.<br>' +
    'e) SECOND-CLICK, usually, does the-events attached to components in-order-to work well on touch-screens.'
  oEltTabTocDiv.appendChild(oEltTabTocNotP)
  // insert TabCntToc in TabCnt
  oEltTabContentDiv.id = 'idTabCntDiv'
  oEltTabContentDiv.appendChild(oEltTabTocDiv)

  // insert tab-cnr IN page-info-cnr
  oEltCnrMainInfoDiv.appendChild(oEltTabContentDiv)

  // insert TabHeaders IN page-info-cnr
  oEltTabHeaderUl.id = 'idPginfTabHeadersUl'
  oEltTabHeaderUl.innerHTML =
    '<li class="clsTabActive"><a href="#idTabCntTocDiv">page-Toc</a></li>' +
    '<li><a href="#idTabCntSrchDiv">name-search</a></li>' +
    '<li><a href="#idTabCntAskDiv">Ask</a></li>'
  oEltCnrMainInfoDiv.insertBefore(oEltTabHeaderUl, oEltCnrMainInfoDiv.firstChild)

  // insert page-path-elt IN page-info-cnr
  oEltInfoPathP.id = 'idPginfPathP'
  oEltInfoPathP.setAttribute('title', '© 2010-2026 Kaseluris.Nikos.1959') // nnn
  if (!document.getElementById('idMetaWebpage_path')) {
    oEltInfoPathP.innerHTML = 'Toc: ' + document.title
  } else {
    oEltInfoPathP.innerHTML = document.getElementById('idMetaWebpage_path').innerHTML
  }
  oEltCnrMainInfoDiv.insertBefore(oEltInfoPathP, oEltCnrMainInfoDiv.firstChild)

  // TabCntSrch
  oEltTabSearchDiv.id = 'idTabCntSrchDiv'
  oEltTabSearchDiv.setAttribute('class', 'clsTabCnt')
  oEltTabSearchLbl.innerHTML = 'name-lang:'
  oEltTabSearchLbl.for = 'idTabCntSrchSlt'
  oEltTabSearchSlct.id = 'idTabCntSrchSlt'
  //let oEltTabSearchOpn1 = document.createElement('option')
  //oEltTabSearchOpn1.value = 'lagALL'
  //oEltTabSearchOpn1.text = 'ALL'
  //oEltTabSearchSlct.add(oEltTabSearchOpn1)
  let oEltTabSearchOpn2 = document.createElement('option')
  oEltTabSearchOpn2.value = 'lagEngl'
  oEltTabSearchOpn2.text = 'English (Engl - F2)'
  oEltTabSearchSlct.add(oEltTabSearchOpn2)
  let oEltTabSearchOpn3 = document.createElement('option')
  oEltTabSearchOpn3.value = 'lagSngu'
  oEltTabSearchOpn3.text = 'Sinagu (Sngu - Shift+F2)'
  oEltTabSearchSlct.add(oEltTabSearchOpn3)
  let oEltTabSearchOpn4 = document.createElement('option')
  oEltTabSearchOpn4.value = 'lagElln'
  oEltTabSearchOpn4.text = 'Greek (Elln - Ctrl+F2)'
  oEltTabSearchSlct.add(oEltTabSearchOpn4)
  let oEltTabSearchOpn5 = document.createElement('option')
  oEltTabSearchOpn5.value = 'lagZhon'
  oEltTabSearchOpn5.text = 'Chinese (Zhon - Alt+F2)'
  oEltTabSearchSlct.add(oEltTabSearchOpn5)
  let oEltTabSearchOpn6 = document.createElement('option')
  oEltTabSearchOpn6.value = ''
  oEltTabSearchOpn6.text = '---'
  oEltTabSearchSlct.add(oEltTabSearchOpn6)

  // More Names options: [value, text]
  const aMore_name_opts = [
    ['lagSqip', 'Albanian (Sqip)'],
    ['lagArab', 'Arabic (Arab)'],
    ['lagEspo', 'Esperanto (Espo)'],
    ['lagFrac', 'French (Frac)'],
    ['lagDeut', 'German (Deut)'],
    ['lagElla', 'GreekAncient (Ella)'],
    ['lagHind', 'Hindi (Hind)'],
    ['lagItln', 'Italian (Itln)'],
    ['lagJpns', 'Japanese (Jpns)'],
    ['lagKhmr', 'Khmer (Khmr)'],
    ['lagKora', 'Korean (Kora)'],
    ['lagRomn', 'Romanian (Romn)'],
    ['lagSbos', 'SlavoBosnian (Sbos)'],
    ['lagShrv', 'SlavoCroatian (Shrv)'],
    ['lagScnr', 'SlavoMondenegrin (Scnr)'],
    ['lagSsrp', 'SlavoSerbian (Ssrp)'],
    ['lagSbul', 'SlavoBulgarian (Sbul)'],
    ['lagSmkd', 'SlavoMacedonian (Smkd)'],
    ['lagSrus', 'SlavoRussian (Srus)'],
    ['lagSslv', 'SlavoSlovenian (Sslv)'],
    ['lagSpan', 'Spanish (Span)'],
    ['lagTurk', 'Turkish (Turk)'],
    ['lagVnma', 'Vietnamese (Vnma)']
  ]
  aMore_name_opts.forEach(function ([sValue, sText]) {
    let oOpn = document.createElement('option')
    oOpn.value = sValue
    oOpn.text = sText
    oEltTabSearchSlct.add(oOpn)
  })
  oEltTabSearchSlct.options[0].selected = true
  oEltTabSearchP.id = 'idTabCntSrchP'
  oEltTabSearchP.setAttribute('class', 'clsCenter')
  oEltTabSearchP.innerHTML = sTabSearchPSetText()
  oEltTabSearchLblChk.innerHTML =
    '<input type="checkbox" id="idTabCntSrchChk">show All, not 999 (slow)'
  oEltTabSearchPPnm.id = 'idTabCntSrchPPnm'
  oEltTabSearchPPnm.innerHTML =
    '<span class="clsSrchpnm"> ā </span><span class="clsSrchpnm">á </span><span class="clsSrchpnm">ǎ </span><span class="clsSrchpnm">à </span>' +
    '<span class="clsSrchpnm">ē </span><span class="clsSrchpnm">é </span><span class="clsSrchpnm">ě </span><span class="clsSrchpnm">è </span>' +
    '<span class="clsSrchpnm">ī </span><span class="clsSrchpnm">í </span><span class="clsSrchpnm">ǐ </span><span class="clsSrchpnm">ì </span>' +
    '<span class="clsSrchpnm">ō </span><span class="clsSrchpnm">ó </span><span class="clsSrchpnm">ǒ </span><span class="clsSrchpnm">ò </span>' +
    '<span class="clsSrchpnm">ū </span><span class="clsSrchpnm">ú </span><span class="clsSrchpnm">ǔ </span><span class="clsSrchpnm">ù </span>' +
    '<span class="clsSrchpnm">ç </span><span class="clsSrchpnm">ğ </span><span class="clsSrchpnm">ı </span><span class="clsSrchpnm">ö </span><span class="clsSrchpnm">ş </span><span class="clsSrchpnm">ü </span>' +
    '<span class="clsSrchpnm">ĉ </span><span class="clsSrchpnm">ĝ </span><span class="clsSrchpnm">ĥ </span><span class="clsSrchpnm">ĵ </span><span class="clsSrchpnm">ŝ </span><span class="clsSrchpnm">ŭ </span>' +
    '<span class="clsSrchpnm">δ </span><span class="clsSrchpnm">θ </span>'
  oEltTabSearchLblChk.id = 'idTabCntSrchLblChk'
  oEltTabSearchIpt.id = 'idTabCntSrchIpt'

  oEltTabSearchSlct.addEventListener('change', async function () {
    fCmdQueryInput()
  })
  // on enter, go to concept
  // on typing, suggest
  oEltTabSearchIpt.addEventListener('keyup', function (oEvtIn) {
    let
      n,
      aLi, // list of elements of suggestion,
      sLoc = '',
      sTxt = ''
    if (oEvtIn.code === 'Enter') {
      // go to highlighted item
      aLi = oEltTabSearchOl.getElementsByClassName('clsClicked')
      if (aLi.length > 0) {
        // <a class="clsPreviw" href="...">concept-name</a>
        sLoc = aLi[0].href
        if (sLoc === undefined) {
          // li contains no a-element
          let
            sI = aLi[0].innerHTML,
            // char..chas : 126924 (lagEngl03si_2_0),
            sNif = sI.substring(sI.indexOf(' (lag') + 2, sI.lastIndexOf(')')),
            // lagEngl03si_2_0,
            a = sI.substring(0, sI.indexOf(' ')).split('..')
          oEltTabSearchIpt.value = a[0]
          fSearchSuggest(sNif)
        } else if (sLoc !== '') {
          sTxt = aLi[0].text
          if (sTxt.indexOf('!⇒') > 0) {
            // found main-name, search for this
            oEltTabSearchIpt.value = sTxt.substring(sTxt.indexOf('!⇒') + 2)
            oEltTabSearchSlct.options[0].selected = true // main-name is English
            fSearchSuggest()
          } else {
            // go to name's address
            location.href = sLoc
          }
        }
      } else {
        // no clicked elements, go to first
        let
          oLi = oEltTabSearchOl.getElementsByTagName('li')[0]
        if (oLi.innerHTML.indexOf(' (lag') === -1) {
          let
            oLiA = oLi.children[0],
            sLoc = oLiA.href
          if (sLoc !== '') {
            sTxt = oLiA.text
            if (sTxt.indexOf('!⇒') > 0) {
              // found main-name, search for this
              oEltTabSearchIpt.value = sTxt.substring(sTxt.indexOf('!⇒') + 2)
              oEltTabSearchSlct.options[0].selected = true // main-name is English
              fSearchSuggest()
            } else {
              // go to name's address
              location.href = sLoc
            }
          }
        }
      }
    } else if ((oEvtIn.code !== 'ArrowDown' && oEvtIn.code !== 'ArrowUp' &&
         oEvtIn.code !== 'ArrowLeft' && oEvtIn.code !== 'ArrowRight' &&
         oEvtIn.code !== 'PageDown' && oEvtIn.code !== 'PageUp' &&
         oEvtIn.code !== 'ShiftLeft' && oEvtIn.code !== 'ShiftRight' &&
         oEvtIn.code !== 'ControlLeft' && oEvtIn.code !== 'ControlRight') ) {
      fSearchSuggest()
    } else if (oEvtIn.code === 'ArrowDown') {
      let bClicked = false
      oEvtIn.preventDefault()
      aLi = oEltTabSearchOl.getElementsByTagName('li')
      for (n = 0; n < aLi.length; n++) {
        let oLi = aLi[n]
        if (oLi.innerHTML.indexOf(' (lag') > 0) { //stdR..t : 13120 (lagEngl19es_2) index-file
          if (oLi.className.indexOf('clsClicked') >= 0 && n + 1 < aLi.length) {
            oLi.classList.remove('clsClicked')
            oEltClicked = aLi[n + 1]
            aLi[n + 1].classList.add('clsClicked')
            bClicked = true
            break
          } else if (oLi.className.indexOf('clsClicked') >= 0 && n + 1 === aLi.length) {
            bClicked = true
          }
        } else if (oLi.children[0] && oLi.children[0].className.indexOf('clsClicked') >= 0 && n + 1 < aLi.length) {
          oLi.children[0].classList.remove('clsClicked')
          oEltCnrPreviewDiv.style.display = 'none'
          oEltClicked = aLi[n + 1].children[0]
          aLi[n + 1].children[0].classList.add('clsClicked')
          bClicked = true
          oEltTabSearchIpt.value = aLi[n + 1].children[0].innerHTML
          break
        } else if (oLi.children[0] && oLi.children[0].className.indexOf('clsClicked') >= 0 && n + 1 === aLi.length) {
          bClicked = true
          oEltTabSearchIpt.value = oLi.children[0].innerHTML
        }
      }
      if (!bClicked) {
        //if no click found, click first
        if (aLi[0].innerHTML.indexOf(' (lag') > 0) { //stdR..t : 13120 (lagEngl19es_2) index-file
          oEltClicked = aLi[0]
          aLi[0].classList.add('clsClicked')
        } else {
          oEltClicked = aLi[0].children[0]
          aLi[0].children[0].classList.add('clsClicked')
          oEltTabSearchIpt.value = aLi[0].children[0].innerHTML
        }
      }
    } else if (oEvtIn.code === 'ArrowUp') {
      oEvtIn.preventDefault()
      aLi = oEltTabSearchOl.getElementsByTagName('li')
      for (n = 0; n < aLi.length; n++) {
        let oLi = aLi[n]
        if (oLi.innerHTML.indexOf(' (lag') > 0) {
          if (oLi.className.indexOf('clsClicked') >= 0 && n - 1 >= 0) {
            oLi.classList.remove('clsClicked')
            oEltClicked = aLi[n - 1]
            aLi[n - 1].classList.add('clsClicked')
            break
          }
       } else if (oLi.children[0] && oLi.children[0].className.indexOf('clsClicked') > -1 &&
            n - 1 >= 0) {
          oLi.children[0].classList.remove('clsClicked')
          oEltCnrPreviewDiv.style.display = 'none'
          oEltClicked = aLi[n - 1].children[0]
          aLi[n - 1].children[0].classList.add('clsClicked')
          oEltTabSearchIpt.value = aLi[n - 1].children[0].innerHTML
          break
        }
      }
    }
  })

  /**
   * DOING: suggests names of senso-concepts,
   *   that BEGIN with input-search-string.
   * INPUT: nothing or string of index-file to search: lagEngl03si_2_0, lagRoot, ...
   */

  /**
   * created: {2025-10-16}
   * preview first suggestion
   */
  async function fPreviewFirstSuggestion() {
    const nStart = Date.now()
    const nMaxWait = 1200 // miliseconds max
    let oLi
    while (!oLi && (Date.now() - nStart < nMaxWait)) {
      oLi = oEltTabSearchOl.getElementsByTagName('li')[0]
      if (!oLi) {
        await new Promise(fResolve => setTimeout(fResolve, 70)) // Poll every 70ms
      }
    }
    if (oLi && oLi.children[0]) {
      sPreviewRefHref = oLi.children[0].href // click-preview / Enter now go to the concept
      fPreviewUrl(oLi.children[0].href)
    } else {
      console.warn('No first suggestion found')
    }
  }

  /**
   * DOING: previews a-full-url in the-preview-cnr.
   *   IF the-url is the-current-page, shows its #id element,
   *   ELSE fetches the-page and shows its #id element (or <body>).
   * INPUT: sUrlIn = full href, maybe with #id
   */
  function fPreviewUrl(sUrlIn) {
    let
      sLoc = location.href,
      sId1 = sUrlIn,
      sId2 = ''
    if (sId1.indexOf('#') > 0) {
      sId2 = sId1.substring(sId1.indexOf('#') + 1)
      sId1 = sId1.substring(0, sId1.indexOf('#'))
    }
    if (sLoc.indexOf('#') > 0) {
      sLoc = sLoc.substring(0, sLoc.indexOf('#'))
    }
    // internal-link
    if (sLoc === sId1) {
      fPreviewSetNode(document.getElementById(sId2))
    } else {
      oEltCnrPreviewDiv.replaceChildren()
      fetch(sId1)
      .then(oRes => oRes.text())
      .then(sTxt => {
        const oDoc = (new DOMParser()).parseFromString(sTxt, 'text/html')
        // IF #fragment url, display only that element, else whole <body>.
        fPreviewSetNode(sId2 ? oDoc.getElementById(sId2) : oDoc.body)
      })
      .catch(oErr => console.warn(oErr))
    }
    oEltCnrPreviewDiv.style.top = '33px'
    oEltCnrPreviewDiv.style.left = '25%'
    oEltCnrPreviewDiv.style.width = '70%'
    oEltCnrPreviewDiv.style.height = '40%'
    oEltCnrPreviewDiv.style.display = 'block'
  }

  /**
   * DOING: builds (once, cached) a-map dir-code -> full-worldview-path
   *   by walking the-Mcshqnt-tree: Mcshqnt.root.json lists top-dirs,
   *   each dir's Mcshqnt.json lists its child-dirs as full-paths.
   * OUTPUT: promise of {Cor:'dirCor', Ucd:'dirTchInf/dirUcd'}
   */
  function fBuildDirMap() {
    if (oDirByCode) return Promise.resolve(oDirByCode)
    if (oDirByCodeP) return oDirByCodeP
    oDirByCodeP = (async function () {
      const
        oMap = {},
        oSetVisited = new Set(),
        aQueue = []
      // the-dir-entries of a-Mcshqnt-array: not meta (;..), not a-page (.last.html).
      // root-entries are bare ('dirCor'); child-entries are full-paths ('dirTchInf/dirUcd');
      // both are worldview-root-relative, so queue the-entry as-is.
      function fAddDirs(aMcshqnt) {
        for (let n = 1; n < aMcshqnt.length; n++) {
          const sEntry = aMcshqnt[n][0]
          if (sEntry.startsWith(';') || sEntry.endsWith('.last.html')) continue
          if (!oSetVisited.has(sEntry)) aQueue.push(sEntry)
        }
      }
      try {
        const oResRoot = await fetch(sPathSite + sWorldview + '/Mcshqnt.root.json') // nnnFv
        fAddDirs(await oResRoot.json())
      } catch (oErr) { console.warn(oErr) }
      while (aQueue.length) {
        const sDirFull = aQueue.shift()
        if (oSetVisited.has(sDirFull)) continue
        oSetVisited.add(sDirFull)
        // code = letters after 'dir' of the-last path-segment (dirTchInf/dirUcd -> Ucd)
        const sLast = sDirFull.substring(sDirFull.lastIndexOf('/') + 1)
        if (sLast.startsWith('dir')) oMap[sLast.slice(3)] = sDirFull
        try {
          const oRes = await fetch(sPathSite + sWorldview + '/' + sDirFull + '/Mcshqnt.json') // nnnFv
          fAddDirs(await oRes.json())
        } catch (oErr) { console.warn(oErr) }
      }
      oDirByCode = oMap
      return oMap
    })()
    return oDirByCodeP
  }

  /**
   * DOING: turns a-'!@'-reference into a-full-preview-url, resolving nested dirs
   *   and hex file-numbers (McshUcdU2B00) by matching known dir-codes.
   * INPUT: sRefIn = 'McshDir000000.last.html#id' | 'McshDir000000#id' | 'McshDir000000' (then #idOverview)
   * OUTPUT: promise of full-url, or '' if the-stem is-not resolvable
   */
  async function fRefToUrl(sRefIn) {
    let
      sStem = sRefIn,
      sHash = '#idOverview' // default id when none given
    const nH = sRefIn.indexOf('#')
    if (nH >= 0) {
      sStem = sRefIn.substring(0, nH)
      if (sRefIn.substring(nH + 1)) sHash = sRefIn.substring(nH)
    }
    sStem = sStem.replace(/\.last\.html$/, '') // the-written form has it, the-short one not
    const sWvPrefix = sWorldview.substring(3) // 'dirMcsh' -> 'Mcsh'
    if (!sStem.startsWith(sWvPrefix)) return ''
    // The dir-code is the-letters after the-prefix, BUT a file-number can itself
    // start with / contain letters (dirUcd uses hex: McshUcd'U2B00'), so a regex
    // cannot split code from number. Match against the-KNOWN dir-codes instead,
    // longest first (so 'TchInf' beats 'Tch'). Empty code => a-root-page.
    const
      sRest = sStem.slice(sWvPrefix.length),
      oMap = await fBuildDirMap()
    let sCode = '', sDirFull = ''
    for (const sK in oMap) {
      if (sRest.startsWith(sK) && sK.length > sCode.length) { sCode = sK; sDirFull = oMap[sK] }
    }
    if (!sCode && !/^[0-9]/.test(sRest)) return '' // unknown dir-code, not a-root-page
    return sPathSite + sWorldview + '/' +
      (sDirFull ? sDirFull + '/' : '') + sStem + '.last.html' + sHash // nnnFv
  }

  /**
   * DOING: previews a-'!@'-concept-reference and remembers its url for go-to.
   * INPUT: sRefIn = 'McshDir000000#id'
   */
  async function fPreviewReference(sRefIn) {
    const sHref = await fRefToUrl(sRefIn)
    if (!sHref) return false // caller decides (warn, or fall through to name-search)
    sPreviewRefHref = sHref // enables go-to on Enter / preview-click
    fPreviewUrl(sHref)
    return true
  }

  // --- shared generic-tree helpers (used by fGntrChainInsert and fSptrInsert) ---
  const oDocs = {} // url-without-hash -> parsed Document (session cache)
  // the-lines of a-paragraph (html between <br>s), trimmed
  function fLines(oPIn) {
    return oPIn.innerHTML.split(/<br\s*\/?>/i).map(s => s.trim())
  }
  // parsed Document for a-url (the-current page is served directly; others fetched+cached)
  async function fDoc(sUrlIn) {
    const sU = sUrlIn.split('#')[0]
    if (sU === location.href.split('#')[0]) return document
    if (!oDocs[sU]) {
      const oRes = await fetch(sU)
      oDocs[sU] = (new DOMParser()).parseFromString(await oRes.text(), 'text/html')
    }
    return oDocs[sU]
  }
  // the-url of the-concept of a-name from the-English name-index, '' if none
  async function fNameUrl(sNameIn) {
    try {
      const aaNu = await fSearchName(sNameIn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'lagEngl')
      const aNu = aaNu.find(aIn => aIn[0] === sNameIn)
      return aNu ? sPathSite + sWorldview + '/' + aNu[1] : ''
    } catch (oErr) { console.warn(oErr); return '' }
  }
  // the-gntr-paragraph a-url points to: #id..gntr, #id..nam -> ..gntr, #section -> section+gntr,
  // #idOverview -> the-root gntr (the-gntr whose concept has no ..nam paragraph)
  async function fGntrOfUrl(sUrlIn) {
    const
      oDoc = await fDoc(sUrlIn),
      sId = sUrlIn.includes('#') ? sUrlIn.split('#')[1] : 'idOverview'
    let oGntr = sId.endsWith('gntr') ? oDoc.getElementById(sId) : null
    if (!oGntr && sId.endsWith('nam')) oGntr = oDoc.getElementById(sId.slice(0, -3) + 'gntr')
    if (!oGntr) oGntr = oDoc.getElementById(sId + 'gntr')
    if (!oGntr && sId === 'idOverview') {
      const aoP = [...oDoc.querySelectorAll('p[id$="gntr"]')]
      // the-file-concept's generic-tree is in the-TOP "GENERIC-SPECIFIC-TREE of M" section (h1),
      //   NOT the-first gntr of the-file (McshLag000007: input1 of Hnmdlago comes first)
      oGntr = aoP.find(function (oPIn) {
        const oSect = oPIn.closest('section')
        if (!oSect || (oSect.parentElement && oSect.parentElement.closest('section'))) return false
        const oH = oSect.querySelector('h1')
        return !!oH && /^\s*GENERIC-SPECIFIC-TREE\b/.test(oH.textContent)
      }) || aoP.find(oPIn => !oDoc.getElementById(oPIn.id.slice(0, -4) + 'nam')) || null
    }
    return oGntr ? {oGntr: oGntr, sUrl: sUrlIn.split('#')[0] + '#' + oGntr.id} : null
  }
  // the-gntr-paragraph a-generic-line points to: <a href>, name!@Ref, X:generic, name
  async function fGntrOfLine(sLineIn, sUrlBaseIn) {
    const sL = sLineIn.replace(/^\*\s*/, '')
    let aM = sL.match(/href="([^"]+)"/)
    if (aM) return fGntrOfUrl(new URL(aM[1].replace(/&amp;/g, '&'), sUrlBaseIn).href)
    aM = sL.match(/!@(Mcsh\w+(?:\.last\.html)?(#\w+)?)/)
    if (aM) {
      const sUrl = await fRefToUrl(aM[1])
      return sUrl ? fGntrOfUrl(sUrl) : null
    }
    const sName = sL.replace(/,.*$/, '').trim()
    const sUrl = sName ? await fNameUrl(sName) : ''
    return sUrl ? fGntrOfUrl(sUrl) : null
  }
  // the-first generic line after '===' of a-gntr-paragraph
  function fLevel1(oGntrIn) {
    const aL = fLines(oGntrIn), n = aL.indexOf('===')
    return n < 0 ? '' : (aL.slice(n + 1).find(s => s.startsWith('*')) || '')
  }

  /**
   * created: {2026-12-07} (from fGntrChainInsert)
   * DOING: the-generic-chain from a-first generic line up to entity, as '...entity:genericChain' shows it:
   *   that line, then the-name of each reached generic-tree (a-preview-link), then
   *   'entity:generic (the-most-generic)'; a-'??' line where it breaks.
   * INPUT: sLineIn '* system!@McshCor000011.last.html#idOverview,' ('===': the-generic is entity),
   *   sUrlBaseIn the-url its link is relative to, oSetSeenIn the-gntr urls already walked (a-cycle)
   * OUTPUT: promise of array of html, without '* ' and ','
   */
  //   bNameFirstIn (X:genericChain): the-first generic too by the-name of its generic-tree (Humnlago:generic)
  async function fChainLines(sLineIn, sUrlBaseIn, oSetSeenIn, bNameFirstIn) {
    const aOut = [], fClean = s => s.replace(/^\*\s*/, '').replace(/,\s*$/, '')
    // 'entity' ALONE ('entity,', 'entity!@..', '...entity:generic(Chain)'), NOT 'entity.bodyNo!@..'
    const fIsEntity = s => /^\*\s*(\.\.\.\s*)?entity(:generic(Chain)?)?(?=[,!\s]|$)/.test(s)
    let sLine = sLineIn, sUrlBase = sUrlBaseIn
    if (!bNameFirstIn && sLine.startsWith('*') && !fIsEntity(sLine)) aOut.push(fClean(sLine))
    for (let n = 0; n < 30 && sLine.startsWith('*') && !fIsEntity(sLine); n++) {
      if (!fClean(sLine)) {
        aOut.push('?? (empty generic line in <a class="clsPreview" href="' + sUrlBase + '">' + sUrlBase.split('#')[1] + '</a>)')
        break
      }
      const o = await fGntrOfLine(sLine, sUrlBase)
      if (!o) {
        // n === 0: the-line is already written
        aOut.push((n > 0 || bNameFirstIn ? fClean(sLine) + ' ' : '') + '?? (no generic-tree found)')
        break
      }
      if (oSetSeenIn.has(o.sUrl)) { aOut.push('?? cycle at ' + o.oGntr.id); break }
      oSetSeenIn.add(o.sUrl)
      if (n > 0 || bNameFirstIn) {
        // the-name of the-reached gntr: its first line '* McshEngl.X:generic,'
        const mN = (fLines(o.oGntr).find(s => /McshEngl\.\S+:generic/.test(s)) || '').match(/McshEngl\.(\S+:generic)/)
        aOut.push('<a class="clsPreview" href="' + o.sUrl + '">' + (mN ? mN[1] : o.oGntr.id) + '</a>')
      }
      sLine = fLevel1(o.oGntr)
      sUrlBase = o.sUrl
    }
    // reached entity ('===' above the-closer: the-generic is entity) -> it is the-last line
    if (fIsEntity(sLine) || sLine === '===') aOut.push('entity:generic (the-most-generic)')
    return aOut
  }

  /**
   * created: {2026-10-23}
   * DOING: on double-click on '...entity:generic' of a-generic-tree (p#id..gntr),
   *   shows after it '* ===', the-first generic of its group and the-chain computed from it
   *   up to entity, to compare with the-written chain.
   *   The-chain lives in the-page only (until reload or another page).
   *   A-second double-click (on '...entity:generic' or on the-inserted entity line) removes it.
   * OUTPUT: promise of true if it handled the-double-click, else false (caller searches)
   */
  async function fGntrChainInsert() {
    const
      sEnt = '...entity:generic',
      oSel = window.getSelection()
    if (!oSel || oSel.rangeCount === 0) return false
    const
      oRange = oSel.getRangeAt(0),
      oNode = oRange.startContainer
    if (oNode.nodeType !== Node.TEXT_NODE) return false
    // remove an-inserted chain
    function fChainRemove(oChainIn) {
      oChainIn.remove()
    }
    const oChainClicked = oNode.parentElement.closest('.clsGntrChain')
    if (oChainClicked && oNode.textContent.includes(sEntTop)) {
      oSel.removeAllRanges()
      fChainRemove(oChainClicked)
      return true
    }
    const nIdx = oNode.textContent.indexOf(sEnt)
    // the-closer is '...entity:genericChain' ({2026-12-07}), the-old '...entity:generic' too
    const nEntLen = sEnt.length + (oNode.textContent.startsWith('Chain', nIdx + sEnt.length) ? 5 : 0)
    if (nIdx < 0 || oRange.startOffset < nIdx || oRange.startOffset > nIdx + nEntLen) return false
    const oP = oNode.parentElement.closest('p')
    if (!oP || !oP.id.endsWith('gntr')) return false
    oSel.removeAllRanges()
    // the-chain of THIS '...entity:generic' is right after it; other '===' groups keep theirs
    const oOld = oNode.nextSibling
    if (oOld && oOld.classList && oOld.classList.contains('clsGntrChain')) { fChainRemove(oOld); return true }
    // k: which '...entity:generic' of the-paragraph was clicked (0-based)
    let k = 0
    const oWalk = document.createTreeWalker(oP, NodeFilter.SHOW_TEXT)
    for (let o = oWalk.nextNode(); o && o !== oNode; o = oWalk.nextNode()) {
      if (o.textContent.includes(sEnt)) k++
    }

    const
      sUrlPage = location.href.split('#')[0],
      oSetSeen = new Set([sUrlPage + '#' + oP.id]),
      oSpan = document.createElement('span')
    oSpan.className = 'clsGntrChain'
    oSpan.style.fontStyle = 'italic'
    oSpan.style.opacity = '0.8'

    function fAddLine(sHtmlIn) {
      oSpan.appendChild(document.createElement('br'))
      oSpan.insertAdjacentHTML('beforeend', '* ' + sHtmlIn + (sHtmlIn === '===' ? '' : ','))
    }

    // start from level1 (the-first generic of the-'===' group of '...entity:generic') and compute
    // the-whole chain, so it can be compared with the-written one
    // lines of the-paragraph WITHOUT chains inserted by other double-clicks
    const oPClean = oP.cloneNode(true)
    oPClean.querySelectorAll('.clsGntrChain').forEach(o => o.remove())
    const aL = fLines(oPClean)
    // the-line of the-k-th '...entity:generic'
    let nEnt = -1
    for (let n = 0, nK = 0; n < aL.length; n++) {
      if (aL[n].includes(sEnt) && nK++ === k) { nEnt = n; break }
    }
    const nSep = aL.lastIndexOf('===', nEnt)
    const
      sLine = nSep < 0 ? '' : (aL.slice(nSep + 1, nEnt).find(s => s.startsWith('*')) || '==='),
      sUrlBase = sUrlPage
    // as X:genericChain: a-'---', then EVERY generic by its name (the-first too)
    oSpan.appendChild(document.createElement('br'))
    oSpan.insertAdjacentHTML('beforeend', '---')
    ;(await fChainLines(sLine, sUrlBase, oSetSeen, true)).forEach(fAddLine)
    // insert after the-'...entity:generic,' text
    oNode.splitText(nIdx + nEntLen + (oNode.textContent[nIdx + nEntLen] === ',' ? 1 : 0))
    oNode.after(oSpan)
    return true
  }

  /**
   * created: {2026-10-30}
   * DOING: on double-click on a-relation-trigger line '* <Fmmn><mark><word>,'
   *   (a-legacy 'McshEngl.' prefix is-optional), finds the-concept's DIRECT-related
   *   concepts and inserts them right under the-trigger-line, below a-'---', as
   *   '* <Fmmn><mark><child>!@file#id,' lines (page-only). Triggers:
   *   '<Fmmn>.specific' (.), "<Fmmn>'attribute" ('), '<Fmmn>:generic' (:),
   *   '<Fmmn>/part' (/), '<Fmmn>//whole' (//), '<Fmmn>;child' (;), '<Fmmn>;;parent' (;;)
   *   find from the-English name-index. "<Fmmn>'attributeChain" lists the-own attributes
   *   and, per generic up to entity, the-inherited ones (fAttrChain); the-head "McshEngl.X:generic"
   *   of generic-tree:: does the-same. "<Fmmn>/partTree" lists the-parts recursively (fPartTree).
   *   "X'NN_last" of name:: gives "X'attribute". Attribute-opposites (open/openNo) that point
   *   the-same concept are-both kept.
   *   A-second double-click on the-line removes the-inserted list.
   * OUTPUT: promise of true if it handled the-double-click, else false (caller searches)
   */
  async function fSptrInsert() {
    const oSel = window.getSelection()
    if (!oSel || oSel.rangeCount === 0) return false
    const oRange = oSel.getRangeAt(0), oNode = oRange.startContainer
    if (oNode.nodeType !== Node.TEXT_NODE) return false
    const oP = oNode.parentElement.closest('p')
    if (!oP || !oP.id) return false // any relation-paragraph; the-trigger-word below decides
    // which trigger? parse the-clicked line's text. relation-markers map to a-word:
    const
      sTxt = oNode.textContent,
      fEscMark = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      aoRel = [
        // BEFORE 'attribute': '<Fmmn>'attributeChain' lists own + inherited attributes
        { sWord: 'attributeChain', sMark: "'" },
        // 01_attribute: "<Fmmn>'attributeInherited" (only the-inherited), "<Fmmn>'attributeOwn" (as 'attribute')
        { sWord: 'attributeInherited', sMark: "'" },
        { sWord: 'attributeOwn', sMark: "'", bHoldOpp: true },
        { sWord: 'specific', sMark: '.' },
        { sWord: 'attribute', sMark: "'", bHoldOpp: true }, // opposites (open/openNo) kept
        // BEFORE 'generic': '<Fmmn>:genericChain' lists the-generics up to entity (fGenericChain)
        { sWord: 'genericChain', sMark: ':' },
        { sWord: 'generic', sMark: ':' },
        { sWord: 'whole', sMark: '//' },
        // BEFORE 'part': '<Fmmn>/partTree' lists the-parts recursively (fPartTree)
        { sWord: 'partTree', sMark: '/' },
        { sWord: 'part', sMark: '/' },
        { sWord: 'parent', sMark: ';;' },
        { sWord: 'child', sMark: ';' }
      ]
    let sFmmn = '', sMark = '.', sWord = 'specific', bHoldOpp = false, aM = null,
      bPivot = false, sPivotSelfId = '', sPivotRole = ''
    // a-trigger-line is '* <Fmmn><mark><word>,' (a-legacy 'McshEngl.' prefix is-optional)
    for (let n = 0; n < aoRel.length; n++) {
      // a-trailing '!' is excluded: '<word>!@<ref>' is a-reference-line (preview), not a-trigger
      aM = sTxt.match(new RegExp('\\*\\s*(?:McshEngl\\.)?(.+?)' + fEscMark(aoRel[n].sMark) + aoRel[n].sWord + '(?=[,\\s]|$)'))
      if (aM) { sFmmn = aM[1]; sMark = aoRel[n].sMark; sWord = aoRel[n].sWord; bHoldOpp = !!aoRel[n].bHoldOpp; break }
    }
    // "* McshEngl.X'NN_last," (name:: of a-generic) and the-head "* McshEngl.X:generic," of a-generic-tree::
    //   are triggers too (X'attribute, X'attributeChain): every section-concept has them, NOT an-attribute:: para
    const aLast = sTxt.match(/\*\s*(?:McshEngl\.)?(.+?)'\d{2,3}[a-z]?_last(_inherited|_own)?(?=[,\s]|$)/)
    // X'NN_last_own (and the-old X'NN_last) gives X'attribute (numbered own + inherited, then the-others);
    //   X'NN_last_inherited gives ONLY the-inherited ones; the-head gives X'attributeChain
    if (aLast) { sFmmn = aLast[1]; sMark = "'"; sWord = aLast[2] === '_inherited' ? 'attributeInherited' : 'attribute'; bHoldOpp = true }
    else if (sWord === 'genericChain') sFmmn = sFmmn.replace(/^\.\.\./, '')
    else if (sWord === 'generic' && /\*\s*McshEngl\./.test(sTxt) && oP.id.endsWith('gntr')) sWord = 'attributeChain'
    // PIVOT (relation-place): on a-member, a name:: redirect-alias
    //   '* McshEngl.<X>'<place>!⇒<self>,' declares THIS concept is the-<place> of relation <X>.
    //   a-double-click on the-alias (the part before '!⇒') lists X itself and its OTHER places as
    //   preview-links (this place dropped), so the-same relation is-shown from ANY of its places.
    //   created: {2026-12-03}
    if (!sFmmn) {
      const
        nRedir = sTxt.indexOf('!⇒'),
        aPvt = sTxt.match(/\*\s*McshEngl\.([^\s'’!,]+)'([^\s!,]+)!⇒/)
      // only when the-click is on the-alias (before '!⇒'), not on the-target-name after it
      if (aPvt && nRedir >= 0 && oRange.startOffset <= nRedir) {
        bPivot = true; sFmmn = aPvt[1]; sMark = "'"; sWord = 'relationPlaces'; sPivotRole = aPvt[2]
        const oSect = oP.closest('section')
        sPivotSelfId = oSect && oSect.id ? oSect.id : ''
      }
    }
    if (!sFmmn) return false
    const
      // '* X:generic,' is a-generic: insert the-generics of ITS generic-tree;
      // the-head 'McshEngl.X:generic' lists the-generics of its OWN generic-tree (fGenericOwn)
      bGeneric = sWord === 'generic' && !/\*\s*McshEngl\./.test(sTxt),
      oNext = oNode.nextElementSibling
    // toggle off: a-findings-list already sits right under THIS trigger-line
    if (oNext && oNext.classList.contains('clsSptrList')) { oSel.removeAllRanges(); oNext.remove(); return true }
    let aGeneric = []
    if (bGeneric) {
      const sUrlName = await fNameUrl(sFmmn.replace(/^\.\.\./, '') + ':generic')
      const oGntr = sUrlName ? await fGntrOfUrl(sUrlName) : null
      if (!oGntr) return false // unknown name: the-caller searches it
      // list ITS direct-generics in '!@' format (preview-able / go-to), like the-head does
      aGeneric = await fGenericOwn(oGntr.oGntr)
    }
    oSel.removeAllRanges()

    // the-direct-related concepts from the-English name-index: names
    // '<Fmmn><mark><child>' for the-given relation-marker (sMarkIn: '.' specific,
    // "'" attribute, ':' generic, '/' part, '//' whole, ';' child, ';;' parent),
    // ONE level only. sWordIn is the-trigger keyword on the-line (such as 'specific'),
    // skipped in results. bHoldOppIn: keep a-positive and a-'No'-negated value per
    // target-concept, so an X/XNo pair (open/openNo) survives while same-concept aliases collapse.
    // bKeepNumIn: keep the-leading NN_ of the-child (attributeChain shows the-numbers)
    // slash-rule: '/' is whole/part AND pronunciation. a-pronunciation is a-CLOSED pair '/…/' (no '/'
    //   inside) before '!', ',', '_' or the-end; the-LAST such pair of the-name (before its first '!')
    //   is-removed, so 'Hnmdsent/séntence/!⇒Hnmdsent' is NOT a-part and 'day/morning/mórning/' is day/morning
    function fNameNoPron(sNameIn) {
      const
        nBang = sNameIn.indexOf('!'),
        sHead = nBang >= 0 ? sNameIn.slice(0, nBang) : sNameIn,
        sTail = nBang >= 0 ? sNameIn.slice(nBang) : '',
        aoPair = [...sHead.matchAll(/\/[^/\s,]+\/(?=[,_]|$)/g)]
      if (!aoPair.length) return sNameIn
      const oPair = aoPair[aoPair.length - 1]
      return sHead.slice(0, oPair.index) + sHead.slice(oPair.index + oPair[0].length) + sTail
    }
    async function fSpecNamidx(sFmmnIn, sMarkIn, sWordIn, bHoldOppIn, bKeepNumIn) {
      const
        fEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        sPrefix = sFmmnIn + sMarkIn,
        sMarkChar = sMarkIn[0] // primary char; a-repeat of it is the-nested variant (/ vs //, ; vs ;;)
      let aaNu = []
      try { aaNu = await fSearchName(fEsc(sFmmnIn) + fEsc(sMarkIn), 'lagEngl') } catch (oErr) { console.warn(oErr) }
      const
        // other relation-markers: a-child starting with one belongs to another relation
        rSep = new RegExp('^[' + ".'/:;@".replace(sMarkChar, '') + ']'),
        oByKey = new Map() // sKey -> { sInformal, sRef, bOpp }: one entry per target-concept
      aaNu.forEach(function (aNu) {
        const sName = fNameNoPron(aNu[0]), sUrl = aNu[1]
        if (!sName.startsWith(sPrefix)) return
        let sChild = sName.slice(sPrefix.length)
        const nR = sChild.search(/!(⇒|=|~|⇨)/) // cut at main-name/translation/pos/other-main
        if (nR >= 0) sChild = sChild.slice(0, nR)
        sChild = sChild.trim()
        if (!sChild || sChild === sWordIn || sChild === sWordIn + 'Tree') return // the-triggers X/part, X/partTree
        if (sChild.indexOf(sMarkChar) >= 0) return // deeper / nested variant (// or ;;)
        if (rSep.test(sChild)) return              // starts with another relation-marker
        const
          sHash = sUrl.indexOf('#') >= 0 ? sUrl.slice(sUrl.indexOf('#')) : '',
          sFile = sUrl.split('#')[0],
          sStem = sFile.slice(sFile.lastIndexOf('/') + 1).replace(/\.last\.html$/, ''),
          // the-!@ reference as written: 'McshCor000002.last.html#idX'
          sRef = sStem + '.last.html' + sHash
        // full relation-name '<Fmmn><mark><child>' (only a-leading NNN_ ordering-number removed)
        const sClean = sPrefix + (bKeepNumIn ? sChild : sChild.replace(/^\d+_/, ''))
        // a-parenthetical in the-child names the-opposite, such as 'conceptNo' with opposite
        // 'logo' written 'conceptNo' then '(logo)'; keep that opposite visible in the-list
        const bOpp = /\([^)]+\)/.test(sChild)
        // one line per target-concept; for opposite-holding relations split each concept into
        // a-positive and a-'No'-negated bucket so an X/XNo pair (open/openNo) survives. among
        // same-concept aliases prefer the-canonical opposite-bearing name over an-ordered/plain one
        const sKey = bHoldOppIn ? (sRef + (sClean.endsWith('No') ? '#No' : '#')) : sRef
        const oPrev = oByKey.get(sKey)
        // with bKeepNumIn, among same-concept aliases the-numbered one (X'03_y) beats the-plain one (X'y)
        const bNumBetter = bKeepNumIn && oPrev && bOpp === oPrev.bOpp &&
          /^\d+_/.test(sChild) && !/^\d+_/.test(oPrev.sInformal.slice(sPrefix.length))
        // the-Fmmn the-name points to ('X/y!⇒Fmmn'), '' when none (fPartTree follows it)
        const aTarget = /!⇒([^\s,!]+)/.exec(sName)
        if (!oPrev || (bOpp && !oPrev.bOpp) || bNumBetter) oByKey.set(sKey, { sInformal: sClean, sRef: sRef, bOpp: bOpp, sTarget: aTarget ? aTarget[1] : '' })
      })
      return [...oByKey.values()].map(oV => ({ sInformal: oV.sInformal, sRef: oV.sRef, sTarget: oV.sTarget }))
    }

    // lists the-direct-generics of a-generic-tree (the-lines after the-first '===', up to a-labeled
    // group), each 'Y:generic' as a-concept-link 'Y:generic!@<stem>#<id>' where <id> is the-name-index
    // generic-tree anchor without its 'gntr' suffix (or '#idOverview' when that concept IS the-whole
    // file). '...entity:generic' chain-markers are-NOT listed.
    async function fGenericOwn(oPIn) {
      const
        aL = fLines(oPIn).map(s => s.replace(/<a class="clsHide"[\s\S]*$/, '').trim()),
        aOut = []
      for (let n = aL.indexOf('===') + 1; n > 0 && n < aL.length; n++) {
        if (aL[n].startsWith('===') && aL[n] !== '===') break
        if (aL[n] === '===') { if (aOut[aOut.length - 1] !== '===') aOut.push('==='); continue }
        if (!aL[n].startsWith('*')) continue
        if (/^\*\s*\.\.\./.test(aL[n])) continue // '...entity:generic' chain-marker: NOT listed
        // an-already-baked 'Y:generic!@ref' line (trailing '!') is-kept as-is below; only a-bare
        // 'Y:generic,' still needs resolving. so the-lookahead excludes '!'.
        const aG = aL[n].match(/^\*\s*([^\s,<!*]+):generic(?=[,\s]|$)/)
        if (!aG) { aOut.push(aL[n]); continue }
        const sUrl = await fNameUrl(aG[1] + ':generic')
        if (!sUrl) { aOut.push(aL[n]); continue }
        const
          sFile = sUrl.split('#')[0],
          sStem = sFile.slice(sFile.lastIndexOf('/') + 1).replace(/\.last\.html$/, ''),
          sId = sUrl.includes('#') ? sUrl.split('#')[1].replace(/gntr$/, '') : ''
        // the-concept anchor = the-generic-tree anchor minus 'gntr'; but when that id does NOT
        // exist in the-target page the-concept IS the-whole file => no fragment (link the-page)
        let sHash = '#idOverview' // a-file-concept (no such section) links its page overview
        if (sId) { try { if ((await fDoc(sUrl)).getElementById(sId)) sHash = '#' + sId } catch (oErr) { console.warn(oErr) } }
        aOut.push('* ' + aG[1] + ':generic!@' + sStem + '.last.html' + sHash + aL[n].slice(aG[0].length))
      }
      while (aOut[aOut.length - 1] === '===') aOut.pop()
      return aOut
    }
    // the-first generic line of EVERY '===' group of a-generic-tree (a-concept with several
    //   generics has one group per generic); a-labeled '=== sibling..:' group ends them
    function fGroups(oGntrIn) {
      const aL = fLines(oGntrIn).map(s => s.replace(/<a class="clsHide"[\s\S]*$/, '').trim()), aOut = []
      let bInGroup = false
      for (const sL of aL) {
        if (sL.startsWith('===')) { if (sL !== '===') break; bInGroup = true; continue }
        if (bInGroup && sL.startsWith('*')) { aOut.push(sL); bInGroup = false }
      }
      return aOut
    }
    // 'entity' ALONE ('entity,', 'entity!@..', '...entity:generic', '...entity:genericChain'), NOT 'entity.bodyNo!@..'
    const fIsEnt = sL => /^\*\s*(\.\.\.\s*)?entity(:generic(Chain)?)?(?=[,!\s]|$)/.test(sL)

    /**
     * created: {2026-12-07}
     * DOING: the-lines of '<Fmmn>:genericChain' (01_attribute): as '...entity:genericChain' shows
     *   it (fChainLines), one chain per '===' group of Fmmn's generic-tree, a-'* ===' BETWEEN them:
     *   EVERY generic by its name (Humnlago:generic, the-first too), 'entity:generic (the-most-generic)'. No levels.
     * OUTPUT: promise of array of lines
     */
    async function fGenericChain(sFmmnIn) {
      const
        sUrlName = await fNameUrl(sFmmnIn + ':generic'),
        oStart = sUrlName ? await fGntrOfUrl(sUrlName) : null,
        aOut = []
      if (!oStart) return ['* ?? (no generic-tree for ' + sFmmnIn + ')']
      // a-'* ===' only BETWEEN the-chains of its generics
      for (const sL of fGroups(oStart.oGntr)) {
        if (aOut.length) aOut.push('* ===')
        ;(await fChainLines(sL, oStart.sUrl, new Set([oStart.sUrl]), true)).forEach(s => aOut.push('* ' + s + ','))
      }
      return aOut
    }

    /**
     * created: {2026-11-16}
     * DOING: the-lines of '<Fmmn>'attributeChain': per generic up ALL its generic-chains (every
     *   '===' group of each generic-tree, breadth-first, entity last), the-NUMBERED direct
     *   attributes it ADDS.
     *   - the-own attributes are-not shown (they are on the-page), but they override;
     *   - the-key of an-attribute is its NUMBER (NN_, not the-id-like attNNN_), NOT its name: a-specific
     *     can override the-name but not the-number (system'01_node overrides whole'01_part);
     *   - nearer wins: a-number already given by the-concept or a-nearer generic is-not added
     *     again, but shown as an-override '* G'NN_x!@ref → S'NN_y,' (the-renaming, or a-numbering
     *     that does-not really match, is visible);
     *   - X'y.z (a-specific of an-attribute) and unnumbered attributes are-not listed.
     * {2026-12-07}: ordered as genericChain, the-nearest generic first, entity last; a-concept with
     *   SEVERAL generics (a-join or not) gets a-colored '====== N) generic: G' head per generic and
     *   its own chain under it; a-generic an-earlier chain shows is-named '(see N)', NOT repeated.
     * {2026-12-07}: a-level shows ALL the-numbered attributes of its generic G (own + inherited, as
     *   G'attribute numbers them, fAttrAll), NOT only what G adds; "NN ←" the-number a-join gives.
     */
    async function fAttrChain(sFmmnIn) {
      const
        aoLevel = [],          // { sHead, aoAttr: [{ sInformal, sRef, nNum, oBy }] }
        oMapNum = new Map()    // nNum -> the-attribute of the-concept or a-nearer generic that gives it
      // the-numbered direct attributes of a-name, sorted by number
      async function fAttrOf(sNameIn) {
        const sPrefix = sNameIn + "'"
        return (await fSpecNamidx(sNameIn, "'", 'attribute', true, true))
          .map(function (oA) {
            // the-number NN_; NOT attNNN_ (entity'att001_id): that mirrors the-id, it is-not an-order
            // a-sub-number 09a orders right after 09: 9.01
            const sChild = oA.sInformal.slice(sPrefix.length), aN = sChild.match(/^(\d+)([a-z]?)_/)
            return { sInformal: oA.sInformal, sRef: oA.sRef, sChild: sChild,
              nNum: aN ? Number(aN[1]) + (aN[2] ? (aN[2].charCodeAt(0) - 96) / 100 : 0) : NaN }
          })
          // X'y.z is a-specific of the-attribute X'y, NOT a-direct attribute; only numbered ones inherit
          // X'NN_last is the-marker of the-last number, NOT an-attribute: it neither overrides nor inherits
          .filter(oA => oA.sChild.indexOf('.') < 0 && !isNaN(oA.nNum) && !/^\d+[a-z]?_last(_inherited|_own)?$/.test(oA.sChild))
          .sort((oA, oB) => oA.nNum - oB.nNum || oA.sInformal.localeCompare(oB.sInformal))
      }
      // a-level shows the-numbers it adds, and its attributes a-nearer level overrides (oBy);
      //   the-numbers it adds are then given for the-farther levels
      function fAddLevel(sHeadIn, aoAttrIn) {
        const aoKeep = [], aoAdd = []
        aoAttrIn.forEach(function (oA) {
          const oBy = oMapNum.get(oA.nNum)
          if (!oBy) { aoAdd.push(oA); aoKeep.push(oA); return }
          // the-same concept under another name is-not an-override
          if (oBy.sRef !== oA.sRef) aoKeep.push(Object.assign({}, oA, { oBy: oBy }))
        })
        aoAdd.forEach(oA => { if (!oMapNum.has(oA.nNum)) oMapNum.set(oA.nNum, oA) })
        if (sHeadIn) aoLevel.push({ sHead: sHeadIn, aoAttr: aoKeep })
      }

      // the-own numbers override, NOT shown
      const aoOwn = await fAttrOf(sFmmnIn)
      const
        sUrlName = await fNameUrl(sFmmnIn + ':generic'),
        oStart = sUrlName ? await fGntrOfUrl(sUrlName) : null,
        aTail = [],          // a-'??' line that ends the-list
        oMapShown = new Map(), // sUrl of a-shown generic-tree -> the-number of the-chain that shows it
        aOut = []
      // the-name of a-reached generic-tree: its first line '* McshEngl.X:generic,'
      function fNameOf(oGIn) {
        const aN = (fLines(oGIn.oGntr).find(s => /McshEngl\.\S+:generic/.test(s)) || '').match(/McshEngl\.(\S+):generic/)
        return aN ? aN[1] : ''
      }
      function fLink(oGIn, sNameIn) {
        return '<a class="clsPreview" href="' + oGIn.sUrl + '">' + sNameIn + ':generic</a>'
      }
      // a-JOIN renumbers what it inherits: sRef -> the-number the-join gives it (fSpaceOf), shown as
      //   "* 21 ← G'03_x" (as X'attributeInherited), on EVERY attribute the-join inherits
      const oMapJoinNum = new Map()
      if (sUrlName && await fJoinOf(sFmmnIn)) (await fSpaceOf(sFmmnIn)).forEach(oE => oMapJoinNum.set(oE.sRef, oE.nNum))
      const fNum = n => String(n).padStart(2, '0')
      // a-level shows ALL the-numbered attributes of the-generic (its own + what it inherits, as G'attribute),
      //   its head the-count "(10 = 8 inherited, 2 own)"
      async function fFullLevel(sHeadIn, sNameIn) {
        const oAll = await fAttrAll(sNameIn)
        aoLevel.push({ sHead: sHeadIn + ' (' + oAll.nAll + ' = ' + oAll.nInh + ' inherited, ' + oAll.nOwn + ' own)', aoAll: oAll.aoNum })
      }
      // ONE chain, nearest first, entity last: breadth-first from the-lines aLineIn. a-generic an-earlier
      //   chain shows is-named '(see N)' and its attributes are-not repeated, BUT it and its generics are
      //   still walked HIDDEN, so their numbers still block the-farther generics of this chain
      async function fChain(aLineIn, nChainIn) {
        aoLevel.length = 0
        oMapNum.clear()
        fAddLevel('', aoOwn)
        let
          aoCurrent = aLineIn.map(sL => ({ sLine: sL, sUrlBase: oStart.sUrl, bHide: false })),
          bEntity = false,
          bEntityShow = false
        for (let n = 0; n < 30 && aoCurrent.length; n++) {
          const aoNext = []
          for (const oItem of aoCurrent) {
            if (fIsEnt(oItem.sLine)) { bEntity = true; if (!oItem.bHide) bEntityShow = true; continue }
            const oG = await fGntrOfLine(oItem.sLine, oItem.sUrlBase)
            if (!oG) { aTail.push('* ?? (no generic-tree for ' + oItem.sLine.replace(/^\*\s*/, '').replace(/,\s*$/, '') + ')'); continue }
            if (oSetSeen.has(oG.sUrl)) continue
            oSetSeen.add(oG.sUrl)
            const sName = fNameOf(oG)
            if (!sName) continue
            let bHide = oItem.bHide
            if (oMapShown.has(oG.sUrl)) {
              // shown by an-earlier chain: its numbers count, its lines NOT shown
              if (!bHide) aoLevel.push({ sHead: '=== inherited from ' + fLink(oG, sName) + ' (see ' + oMapShown.get(oG.sUrl) + ')', aoAttr: null })
              fAddLevel('', await fAttrOf(sName))
              bHide = true
            } else {
              oMapShown.set(oG.sUrl, nChainIn)
              await fFullLevel('=== inherited from ' + fLink(oG, sName), sName)
            }
            fGroups(oG.oGntr).forEach(sL => aoNext.push({ sLine: sL, sUrlBase: oG.sUrl, bHide: bHide }))
          }
          aoCurrent = aoNext
        }
        if (bEntity) {
          const sUrlEnt = await fNameUrl('entity:generic')
          const oEnt = sUrlEnt ? await fGntrOfUrl(sUrlEnt) : null
          if (oEnt && !oSetSeen.has(oEnt.sUrl)) {
            oSetSeen.add(oEnt.sUrl)
            if (!oMapShown.has(oEnt.sUrl)) { oMapShown.set(oEnt.sUrl, nChainIn); await fFullLevel('=== inherited from ' + fLink(oEnt, 'entity'), 'entity') }
            else if (bEntityShow) aoLevel.push({ sHead: '=== inherited from ' + fLink(oEnt, 'entity') + ' (see ' + oMapShown.get(oEnt.sUrl) + ')', aoAttr: null })
          }
        }
        // nearest first, as genericChain; each level by number
        aoLevel.forEach(function (oL) {
          aOut.push(oL.sHead)
          if (!oL.aoAll) return
          if (oL.aoAll.length === 0) aOut.push('* (no numbered attribute)')
          oL.aoAll.forEach(function (oA) {
            // "NN ←": the-number the-JOIN X gives it (ALWAYS, as X'attributeInherited), else the-number a-join G
            //   gives it (as G'attribute)
            const nJoin = oMapJoinNum.get(oA.sRef)
            const sNum = nJoin !== undefined ? fNum(nJoin) + ' ← '
              : !oA.bOwn && oA.nNum !== oA.nNumGen ? fNum(oA.nNum) + ' ← ' : ''
            aOut.push('* ' + sNum + oA.sInformal + '!@' + oA.sRef + ',')
          })
        })
      }
      let oSetSeen = new Set()
      if (!oStart) aTail.push('* ?? (no generic-tree for ' + sFmmnIn + ')')
      else {
        const aGroup = fGroups(oStart.oGntr)
        if (aGroup.length < 2) { oSetSeen = new Set([oStart.sUrl]); await fChain(aGroup, 1) }
        else {
          // SEVERAL generics (a-join or not): a-colored numbered head per generic, then its chain
          const aColor = ['clsColorBlue', 'clsColorGreen', 'clsColorRed']
          for (let n = 0; n < aGroup.length; n++) {
            const oG = fIsEnt(aGroup[n]) ? null : await fGntrOfLine(aGroup[n], oStart.sUrl)
            const sName = oG ? fNameOf(oG) : aGroup[n].replace(/^\*\s*(\.\.\.)?/, '').replace(/[,!].*$/, '').replace(/:generic(Chain)?$/, '')
            aOut.push('<span class="' + aColor[n % aColor.length] + '">====== ' + (n + 1) + ') generic: ' +
              (oG ? '<a class="clsPreview" href="' + oG.sUrl + '">' + sName + '</a>' : sName) + '</span>')
            oSetSeen = new Set([oStart.sUrl])
            await fChain([aGroup[n]], n + 1)
          }
        }
      }
      return aOut.concat(aTail, ['==='])
    }

    /**
     * created: {2026-12-01}
     * the-number-space of a-concept as inheritMcsh.mjs computes it (fFindNumSpace), so a-JOIN shows ALL
     *   it inherits, numbered by the-join (Mindcnpt: model'03_archetype as 21):
     *   - an-attribute is ONE target section, its keys ALL its attr-words (X'04_part, X'part: 'part');
     *   - the-generics of a-concept are the-first lines of the-'===' groups of its generic-tree::;
     *     a-generic in the-chain of another is NOT one of a-join; 2+ generics with numbers: a-JOIN;
     *   - a-chain: level by level, a-nearer generic wins; a-farther attribute enters ONLY if its number
     *     and its keys are free; a-join generic gives its own + its space and its generics are NOT walked;
     *   - a-join: the-union of its generics' full spaces (a-key once), numbered: 1. its own number
     *     (the-attribute it writes), 2. the-generic's number if free, 3. the-next after the-last inherited.
     */
    const
      oMapAttrKey = new Map(),   // sName -> [{ nNum, sInformal, sRef, oSetKey }]
      oMapGen = new Map(),       // sName -> [sName generic]
      oMapChain = new Map(),     // sName -> Set of the-names of its chain
      oMapJoin = new Map(),      // sName -> [sName] the-generics of a-join, or null
      oMapSpace = new Map()      // sName -> [{ nNum, nNumGen, sInformal, sRef, oSetKey }]
    const fEscRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    // the-numbered attributes of a-name, one per target section, with all its attr-words as keys
    async function fAttrKeyOf(sNameIn) {
      if (oMapAttrKey.has(sNameIn)) return oMapAttrKey.get(sNameIn)
      const sPrefix = sNameIn + "'", oByRef = new Map()
      let aaNu = []
      try { aaNu = await fSearchName(fEscRe(sPrefix), 'lagEngl') } catch (oErr) { console.warn(oErr) }
      aaNu.forEach(function (aNu) {
        const sName = aNu[0], sUrl = aNu[1]
        if (!sName.startsWith(sPrefix)) return
        let sChild = sName.slice(sPrefix.length)
        const nR = sChild.search(/!(⇒|=|~|⇨)/)
        if (nR >= 0) sChild = sChild.slice(0, nR)
        sChild = sChild.trim()
        // X'y.z is a-specific of an-attribute; X'NN_last is the-marker of the-last number
        if (!sChild || /[.'\/:;@]/.test(sChild) || /^\d+[a-z]?_last(_inherited|_own)?$/.test(sChild)) return
        const
          sHash = sUrl.indexOf('#') >= 0 ? sUrl.slice(sUrl.indexOf('#')) : '',
          sFile = sUrl.split('#')[0],
          sRef = sFile.slice(sFile.lastIndexOf('/') + 1).replace(/\.last\.html$/, '') + '.last.html' + sHash,
          // a-sub-number 09a: aN[2] the-letter
          aN = sChild.match(/^(\d+)([a-z]?)_(.+)$/)
        let oA = oByRef.get(sRef)
        if (!oA) { oA = { nNum: NaN, sInformal: '', sRef: sRef, oSetKey: new Set() }; oByRef.set(sRef, oA) }
        oA.oSetKey.add((aN ? aN[3] : sChild).toLowerCase().replace(/-/g, '_'))
        if (aN && isNaN(oA.nNum)) { oA.nNum = Number(aN[1]) + (aN[2] ? (aN[2].charCodeAt(0) - 96) / 100 : 0); oA.sInformal = sPrefix + sChild }
      })
      const aoOut = [...oByRef.values()].filter(oA => !isNaN(oA.nNum)).sort((oA, oB) => oA.nNum - oB.nNum)
      oMapAttrKey.set(sNameIn, aoOut)
      return aoOut
    }
    // the-direct generics of a-name: the-first line of every '===' group of its generic-tree::
    async function fGenOf(sNameIn) {
      if (oMapGen.has(sNameIn)) return oMapGen.get(sNameIn)
      oMapGen.set(sNameIn, [])
      const sUrl = await fNameUrl(sNameIn + ':generic'), oG = sUrl ? await fGntrOfUrl(sUrl) : null, aOut = []
      // the-head name 'McshEngl.X:generic' of a-gntr-paragraph
      const fHead = oGntrIn => ((fLines(oGntrIn).find(s => /McshEngl\.\S+:generic/.test(s)) || '').match(/McshEngl\.(\S+):generic/) || [])[1]
      if (oG) {
        // a-specific section "W.y" (NOT "x of W") inside its whole W: W is its generic, FIRST (inheritMcsh)
        const oSectC = oG.oGntr.closest('section') && oG.oGntr.closest('section').parentElement
          ? oG.oGntr.closest('section').parentElement.closest('section') : null
        const oH = oSectC ? oSectC.querySelector('h1,h2,h3,h4,h5,h6') : null
        const sTitle = oH ? oH.textContent.replace(/\(\s*link\s*\)/g, '').replace(/\s+\([^\s()]+\)/g, '').replace(/\s+/g, ' ').trim() : ''
        if (sTitle && !/ of \S/.test(sTitle) && sTitle.includes('.')) {
          const oSectW = oSectC.parentElement ? oSectC.parentElement.closest('section') : null
          let sW = ''
          if (oSectW) {
            const oGntrW = [...oSectW.querySelectorAll('p[id$="gntr"]')]
              .find(oPIn => { const oS = oPIn.closest('section'); return oS && oS.parentElement && oS.parentElement.closest('section') === oSectW })
            sW = oGntrW ? fHead(oGntrW) : ''
          } else {
            const oTop = await fGntrOfUrl(oG.sUrl.split('#')[0])
            sW = oTop ? fHead(oTop.oGntr) : ''
          }
          if (sW && sW !== sNameIn) aOut.push(sW)
        }
        const aL = fLines(oG.oGntr).map(s => s.replace(/<a class="clsHide"[\s\S]*$/, '').trim())
        let bInGroup = false
        for (const sL of aL) {
          if (sL.startsWith('===')) { if (sL !== '===') break; bInGroup = true; continue }
          if (!bInGroup || !sL.startsWith('*')) continue
          bInGroup = false
          if (fIsEnt(sL)) { aOut.push('entity'); continue }
          const oGG = await fGntrOfLine(sL, oG.sUrl)
          const aN = oGG ? (fLines(oGG.oGntr).find(s => /McshEngl\.\S+:generic/.test(s)) || '').match(/McshEngl\.(\S+):generic/) : null
          if (aN && aN[1] !== sNameIn && !aOut.includes(aN[1])) aOut.push(aN[1])
        }
      }
      oMapGen.set(sNameIn, aOut)
      return aOut
    }
    async function fChainOf(sNameIn) {
      if (oMapChain.has(sNameIn)) return oMapChain.get(sNameIn)
      const oSet = new Set()
      oMapChain.set(sNameIn, oSet)
      let aLevel = (await fGenOf(sNameIn)).slice()
      for (let n = 0; n < 40 && aLevel.length; n++) {
        const aNext = []
        for (const sG of aLevel) {
          if (oSet.has(sG) || sG === sNameIn) continue
          oSet.add(sG)
          aNext.push(...await fGenOf(sG))
        }
        aLevel = aNext
      }
      return oSet
    }
    async function fJoinOf(sNameIn) {
      if (oMapJoin.has(sNameIn)) return oMapJoin.get(sNameIn)
      oMapJoin.set(sNameIn, null)
      const aNum = []
      for (const sG of await fGenOf(sNameIn)) {
        if ((await fAttrKeyOf(sG)).length) { aNum.push(sG); continue }
        for (const sC of await fChainOf(sG)) if ((await fAttrKeyOf(sC)).length) { aNum.push(sG); break }
      }
      // a-generic in the-chain of another is NOT a-join generic, unless the-nearer one LOST attributes of it
      //   (Mapgmodel'03_archetype keeps out system'03_part: Mapgmodelsyst = Mapgmodel + system), as inheritMcsh {2026-12-17}
      const fFull = async function (sG) {
        const aoFull = (await fAttrKeyOf(sG)).slice(), oSetN = new Set(aoFull.map(oA => oA.nNum)), oSetK = new Set()
        aoFull.forEach(oA => oA.oSetKey.forEach(sK => oSetK.add(sK)))
        for (const oE of await fSpaceOf(sG)) {
          if (oSetN.has(oE.nNum) || [...oE.oSetKey].some(sK => oSetK.has(sK))) continue
          aoFull.push(oE); oSetN.add(oE.nNum); oE.oSetKey.forEach(sK => oSetK.add(sK))
        }
        return aoFull
      }
      const fLost = async function (sG, sH) {
        const oSetKH = new Set()
        ;(await fFull(sH)).forEach(oE => oE.oSetKey.forEach(sK => oSetKH.add(sK)))
        return (await fFull(sG)).some(oE => ![...oE.oSetKey].some(sK => oSetKH.has(sK)))
      }
      const aJoin = []
      for (const sG of aNum) {
        let bIn = false
        for (const sH of aNum) if (sH !== sG && (await fChainOf(sH)).has(sG) && !(await fLost(sG, sH))) { bIn = true; break }
        if (!bIn) aJoin.push(sG)
      }
      const aOut = aJoin.length >= 2 ? aJoin : null
      oMapJoin.set(sNameIn, aOut)
      return aOut
    }
    const fKeyHit = (oSetKeyIn, oSetIn) => [...oSetKeyIn].some(sK => oSetIn.has(sK))
    async function fSpaceOf(sNameIn) {
      if (oMapSpace.has(sNameIn)) return oMapSpace.get(sNameIn)
      oMapSpace.set(sNameIn, [])   // a-cycle: empty
      const aJoin = await fJoinOf(sNameIn), aoSpace = []
      if (!aJoin) {
        // a-chain: level by level, the-nearer wins
        const oSetNum = new Set(), oSetKey = new Set(), oSetSeen = new Set([sNameIn])
        let aLevel = (await fGenOf(sNameIn)).slice()
        for (let n = 0; n < 40 && aLevel.length; n++) {
          const aNext = []
          for (const sG of aLevel) {
            if (oSetSeen.has(sG)) continue
            oSetSeen.add(sG)
            const bJoinGen = !!(await fJoinOf(sG))
            const aoE = (await fAttrKeyOf(sG)).map(oA => Object.assign({}, oA, { nNumGen: oA.nNum }))
            if (bJoinGen) aoE.push(...await fSpaceOf(sG))
            const aoAdd = []
            for (const oE of aoE) {
              if (oSetNum.has(oE.nNum) || fKeyHit(oE.oSetKey, oSetKey)) continue
              if (aoAdd.some(oA => fKeyHit(oA.oSetKey, oE.oSetKey))) continue
              aoAdd.push(oE)
            }
            for (const oE of aoAdd) { oSetNum.add(oE.nNum); oE.oSetKey.forEach(sK => oSetKey.add(sK)); aoSpace.push(oE) }
            if (!bJoinGen) aNext.push(...await fGenOf(sG))
          }
          aLevel = aNext
        }
      } else {
        // a-join: the-union of the-full spaces of its generics, numbered by the-join
        const aoUnion = [], oSetRef = new Set(), oSetKey = new Set()
        for (const sG of aJoin) {
          const aoFull = (await fAttrKeyOf(sG)).map(oA => Object.assign({}, oA, { nNumGen: oA.nNum }))
          const oSetN = new Set(aoFull.map(oA => oA.nNum)), oSetK = new Set()
          aoFull.forEach(oA => oA.oSetKey.forEach(sK => oSetK.add(sK)))
          for (const oE of await fSpaceOf(sG)) {
            if (oSetN.has(oE.nNum) || fKeyHit(oE.oSetKey, oSetK)) continue
            aoFull.push(oE); oSetN.add(oE.nNum); oE.oSetKey.forEach(sK => oSetK.add(sK))
          }
          for (const oE of aoFull) {
            if (oSetRef.has(oE.sRef) || fKeyHit(oE.oSetKey, oSetKey)) continue
            oSetRef.add(oE.sRef); oE.oSetKey.forEach(sK => oSetKey.add(sK)); aoUnion.push(oE)
          }
        }
        const aoOwn = await fAttrKeyOf(sNameIn), oSetUsed = new Set(), oSetMatched = new Set(), aoOut = new Array(aoUnion.length)
        // 1. the-number the-join writes; an-own attribute may BE several entries at its number
        //   (Hmdlmdvw'03_stimulus with the-name Hmdlmdvw'archetype is Mindview'03_stimulus AND
        //   Mapgsystarchomodel'03_archetype), as inheritMcsh.mjs {2026-12-10}
        aoUnion.forEach(function (oE, nI) {
          const fKey = oA => fKeyHit(oA.oSetKey, oE.oSetKey)
          const oOwn = aoOwn.find(oA => !oSetMatched.has(oA) && fKey(oA)) || aoOwn.find(oA => oSetMatched.has(oA) && fKey(oA))
          if (oOwn && (!oSetUsed.has(oOwn.nNum) || oSetMatched.has(oOwn))) { oSetMatched.add(oOwn); oSetUsed.add(oOwn.nNum); aoOut[nI] = Object.assign({}, oE, { nNum: oOwn.nNum }) }
        })
        aoOwn.forEach(oA => { if (!oSetMatched.has(oA)) oSetUsed.add(oA.nNum) })
        // 2. the-generic's number, if free
        aoUnion.forEach(function (oE, nI) {
          if (aoOut[nI] || oSetUsed.has(oE.nNum)) return
          oSetUsed.add(oE.nNum); aoOut[nI] = Object.assign({}, oE)
        })
        // 3. the-next after the-last inherited, skipping the-used
        let nNext = Math.floor(Math.max(0, ...aoOut.filter(Boolean).map(oO => oO.nNum)))
        aoUnion.forEach(function (oE, nI) {
          if (aoOut[nI]) return
          do nNext++; while (oSetUsed.has(nNext))
          aoOut[nI] = Object.assign({}, oE, { nNum: nNext })
        })
        aoSpace.push(...aoOut.sort((oA, oB) => oA.nNum - oB.nNum))
      }
      oMapSpace.set(sNameIn, aoSpace)
      return aoSpace
    }
    // Fmmn'attribute: the-numbered ones 01, 02, .. (own, else inherited by the-number-space; one a-join
    //   renumbers shows "NN ← G'MM_x"), then the-other own attributes, alphabetical.
    //   bInhOnlyIn (Fmmn'NN_last_inherited): ONLY the-inherited ones, as its generics give them
    //   bOwnOnlyIn (Fmmn'attributeOwn): ONLY the-own ones, the-count "--- 19 join = 14 inherited, 5 own"
    // ALL the-numbered attributes of a-name, as Fmmn'attribute numbers them: its own (bOwn), then the-inherited
    //   of its number-space NOT written by an-own one; by number. OUTPUT: { aoNum, nInh, nOwn }
    async function fAttrAll(sNameIn) {
      const sUrl = await fNameUrl(sNameIn + ':generic')
      const aoSpace = sUrl ? await fSpaceOf(sNameIn) : []
      const aoOwn = await fAttrKeyOf(sNameIn), oSetKeyOwn = new Set(), oSetNumOwn = new Set(aoOwn.map(oA => oA.nNum))
      aoOwn.forEach(oA => oA.oSetKey.forEach(sK => oSetKeyOwn.add(sK)))
      const aoNum = aoOwn.map(oA => Object.assign({}, oA, { bOwn: true }))
        .concat(aoSpace.filter(oE => !oSetNumOwn.has(oE.nNum) && !fKeyHit(oE.oSetKey, oSetKeyOwn)))
        .sort((oA, oB) => oA.nNum - oB.nNum)
      // the-count by NUMBER: several inherited entries at one number count once
      const nOwn = aoNum.filter(oA => oA.bOwn).length, nAll = new Set(aoNum.map(oA => oA.nNum)).size
      return { aoNum: aoNum, nInh: nAll - nOwn, nOwn: nOwn, nAll: nAll }
    }
    async function fAttrFlat(sFmmnIn, bInhOnlyIn, bOwnOnlyIn) {
      const sUrl = await fNameUrl(sFmmnIn + ':generic')
      const fNum = n => String(n).padStart(2, '0')
      // a-join numbers its attributes itself: EVERY inherited line shows the-join's number, "04 ← G'03_x";
      //   a-chain shows it only when it differs from the-generic's
      const bJoin = !!(sUrl && await fJoinOf(sFmmnIn))
      const fLineSpace = oA => '* ' + (!oA.bOwn && (bJoin || oA.nNum !== oA.nNumGen) ? fNum(oA.nNum) + ' ← ' : '') + oA.sInformal + '!@' + oA.sRef + ','
      const aoSpace = sUrl ? await fSpaceOf(sFmmnIn) : []
      const aoOwn = await fAttrKeyOf(sFmmnIn), oSetKeyOwn = new Set(), oSetNumOwn = new Set(aoOwn.map(oA => oA.nNum))
      // own = a-numbered own section that is NOT an-inherited one written here (no number or key of the-space)
      const nOwn = aoOwn.filter(oA => !aoSpace.some(oE => oE.nNum === oA.nNum || fKeyHit(oE.oSetKey, oA.oSetKey))).length
      // the-count of X'attributeInherited, X'attributeOwn: "--- 19 join = 14 inherited, 5 own" (a-join), "--- 19 = 14 inherited, 5 own";
      //   inherited = the-NUMBERS of the-number-space (a-join included, own numbers in between do not count;
      //   several generic-attributes at one number count once: Mindcnpt'03 = preconcept'03_stimulus + Brainconcept'03_archetype)
      const nInh = new Set(aoSpace.map(oE => oE.nNum)).size
      const sCount = '--- ' + (nInh + nOwn) + (bJoin ? ' join' : '') + ' = ' + nInh + ' inherited, ' + nOwn + ' own'
      if (bInhOnlyIn) {
        return (sUrl ? [sCount] : [])
          .concat(aoSpace.slice().sort((oA, oB) => oA.nNum - oB.nNum).map(fLineSpace))
          .concat(sUrl ? (aoSpace.length ? [] : ['* (nothing inherited)']) : ['* ?? (no generic-tree for ' + sFmmnIn + ')'])
      }
      aoOwn.forEach(oA => oA.oSetKey.forEach(sK => oSetKeyOwn.add(sK)))
      const aoNum = aoOwn.map(oA => Object.assign({}, oA, { bOwn: true }))
        .concat(aoSpace.filter(oE => !oSetNumOwn.has(oE.nNum) && !fKeyHit(oE.oSetKey, oSetKeyOwn)))
        .sort((oA, oB) => oA.nNum - oB.nNum)
      const oSetRefNum = new Set(aoNum.map(oA => oA.sRef))
      const aoOther = (await fSpecNamidx(sFmmnIn, "'", 'attribute', true))
        .filter(oA => !oSetRefNum.has(oA.sRef) && !/'(attributeChain|attributeInherited|attributeOwn|last|last_inherited|last_own)$/.test(oA.sInformal))
        .sort((oA, oB) => oA.sInformal.localeCompare(oB.sInformal))
      if (bOwnOnlyIn) {
        // Fmmn'attributeOwn: ONLY the-own ones: the-numbered own (not an-inherited one written here), then the-others;
        //   the-count: "--- 19 join = 14 inherited, 5 own" (a-join), "--- 19 = 14 inherited, 5 own" (a-chain)
        const aoOwnOnly = aoOwn.filter(oA => !aoSpace.some(oE => oE.nNum === oA.nNum || fKeyHit(oE.oSetKey, oA.oSetKey)))
          .map(oA => Object.assign({}, oA, { bOwn: true })).sort((oA, oB) => oA.nNum - oB.nNum)
        // a-join: its own numbered lines show their number too, "19 ← X'19_member", as its inherited ones
        const fLineOwn = oA => bJoin ? '* ' + fNum(oA.nNum) + ' ← ' + oA.sInformal + '!@' + oA.sRef + ',' : fLineSpace(oA)
        return [sCount]
          .concat(aoOwnOnly.map(fLineOwn), aoOther.map(oA => '* ' + oA.sInformal + '!@' + oA.sRef + ','))
          .concat(aoOwnOnly.length || aoOther.length ? [] : ['* (no own attribute)'])
      }
      return ['--- ' + nInh + ' inherited, ' + nOwn + ' own'].concat(aoNum.map(fLineSpace))
        .concat(sUrl ? [] : ['* ?? (no generic-tree for ' + sFmmnIn + ')'], aoOther.map(oA => '* ' + oA.sInformal + '!@' + oA.sRef + ','))
    }

    /**
     * created: {2026-12-05}
     * DOING: the-lines of '<Fmmn>/partTree': the-parts of Fmmn (its 'Fmmn/y!⇒P' names), then
     *   the-parts of each P, recursively, indented per level. a-part that repeats an-ancestor
     *   is-marked ↻ (the-recursion: a-section has sections) and NOT walked again; a-part already
     *   expanded elsewhere is-marked ↑; a-part without '!⇒' is a-leaf.
     * OUTPUT: promise of array of lines
     */
    async function fPartTree(sFmmnIn) {
      const
        nDepthMax = 12,
        sIndent = '&nbsp;&nbsp;&nbsp;&nbsp;',
        oMapNPart = new Map(), // Fmmn -> number of its parts, for the-Fmmns already expanded
        aOut = []
      async function fWalk(sWholeIn, aAncestorIn) {
        const aoPart = (await fSpecNamidx(sWholeIn, '/', 'part', false))
          .sort((oA, oB) => oA.sInformal.localeCompare(oB.sInformal))
        oMapNPart.set(sWholeIn, aoPart.length)
        for (const oPart of aoPart) {
          const
            nDepth = aAncestorIn.length,
            sPart = oPart.sTarget,
            bRepeat = !!sPart && (sPart === sWholeIn || aAncestorIn.includes(sPart)),
            bDone = !!sPart && !bRepeat && oMapNPart.has(sPart),
            bAbove = bDone && oMapNPart.get(sPart) > 0, // ↑ only when it HAS parts (a-leaf needs no mark)
            sMarkLine = bRepeat ? '↻ ' : (bAbove ? '↑ ' : '')
          aOut.push(sIndent.repeat(nDepth) + '* ' + sMarkLine + oPart.sInformal + '!@' + oPart.sRef + ',' + (sPart && sPart !== oPart.sInformal ? ' (' + sPart + ')' : ''))
          if (sPart && !bRepeat && !bDone && nDepth + 1 < nDepthMax) await fWalk(sPart, aAncestorIn.concat(sWholeIn))
        }
      }
      await fWalk(sFmmnIn, [])
      return aOut.length ? aOut : ['* ?? (no ' + sFmmnIn + '/part names)']
    }

    if (sWord === 'partTree') aGeneric = await fPartTree(sFmmn)
    if (sWord === 'attributeChain') aGeneric = await fAttrChain(sFmmn)
    // Fmmn'NN_last_own: the-numbered ones (own + inherited, by the-number-space of inheritMcsh) 01, 02, ..,
    //   then the-others; Fmmn'NN_last_inherited: only the-inherited
    if (sWord === 'attribute') aGeneric = await fAttrFlat(sFmmn)
    if (sWord === 'attributeInherited') aGeneric = await fAttrFlat(sFmmn, true)
    if (sWord === 'attributeOwn') aGeneric = await fAttrFlat(sFmmn, false, true)
    if (sWord === 'genericChain') aGeneric = await fGenericChain(sFmmn)
    if (sWord === 'generic' && !bGeneric) aGeneric = await fGenericOwn(oP)
    // the-relation X itself plus its OTHER NUMBERED places (this place dropped): X's numbered
    //   attribute-family only (the-'NN_' argument-places, not doing/trees/aggregates), each a-
    //   preview-link, headed by X. the-same relation renders from ANY of its places.
    if (bPivot) {
      const
        aFam = await fAttrFlat(sFmmn),
        rSelf = sPivotSelfId ? new RegExp('#' + sPivotSelfId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=[,\\s]|$)') : null,
        // keep only a-numbered place "<Fmmn>'NN_..."; drop THIS place (its #id)
        aPlaces = aFam.filter(sL => /'\d+_/.test(sL) && !(rSelf && rSelf.test(sL)))
      // a-preview-link to X itself (its generic-tree anchor minus 'gntr' = its concept)
      let aHub = []
      const sXUrl = await fNameUrl(sFmmn + ':generic')
      if (sXUrl) {
        const
          sXFile = sXUrl.split('#')[0],
          sXStem = sXFile.slice(sXFile.lastIndexOf('/') + 1).replace(/\.last\.html$/, ''),
          sXId = sXUrl.includes('#') ? sXUrl.split('#')[1].replace(/gntr$/, '') : ''
        aHub = ['* ' + sFmmn + '!@' + sXStem + '.last.html' + (sXId ? '#' + sXId : '') + ',']
      }
      aGeneric = ['=== ' + sFmmn + " seen from its '" + sPivotRole + "' place:"]
        .concat(aHub, aPlaces, ['==='])
    }
    const aoSpec = (bPivot || bGeneric || sWord === 'generic' || sWord === 'partTree' || sWord === 'attributeChain' || sWord === 'attribute' || sWord === 'attributeInherited' || sWord === 'attributeOwn' || sWord === 'genericChain') ? [] :
      await fSpecNamidx(sFmmn, sMark, sWord, bHoldOpp)
    aoSpec.sort((oA, oB) => oA.sInformal.localeCompare(oB.sInformal)) // alphabetical
    // build the-findings-list and insert it right under THIS trigger-line, below a-'---'
    const oSpan = document.createElement('span')
    oSpan.className = 'clsSptrList'
    oSpan.style.fontStyle = 'italic'
    oSpan.style.opacity = '0.8'
    oSpan.appendChild(document.createElement('br'))
    // separator under the-trigger; a-first line '--- <count>' (the-attribute lists) IS the-separator
    const bSepOwn = aGeneric.length > 0 && aGeneric[0].startsWith('--- ')
    oSpan.insertAdjacentHTML('beforeend', bSepOwn ? aGeneric.shift() : '---')
    if (aGeneric.length > 0) {
      aGeneric.forEach(function (sLine) {
        oSpan.appendChild(document.createElement('br'))
        oSpan.insertAdjacentHTML('beforeend', sLine)
      })
    } else if (aoSpec.length === 0) {
      oSpan.appendChild(document.createElement('br'))
      oSpan.insertAdjacentHTML('beforeend', '* ?? (no finding)')
    } else {
      aoSpec.forEach(function (oSpc) {
        oSpan.appendChild(document.createElement('br'))
        oSpan.insertAdjacentHTML('beforeend', '* ' + oSpc.sInformal + '!@' + oSpc.sRef + ',')
      })
    }
    oNode.after(oSpan)
    return true
  }

  /**
   * created: {2026-12-03}
   * PROTOTYPE (removable): for EVERY concept-section of the-page (the-overview AND each section-concept),
   *   adds to the-TOC — right under that concept's own TOC-entry — one collapsible node per RELATION X
   *   (a-'Rltn…' concept) the-concept is a-place of (read from its name:: '* McshEngl.X'place!⇒self'). the-node
   *   expands to X itself + X's OTHER numbered places, as links to X's page. a-node is-built only when X is
   *   a-navigable concept (own page) and has ≥1 OTHER place (drops naming-only wholes).
   *   to remove: delete this function and its call after fTocTreeCreate().
   */
  async function fTocRelationsAdd() {
    // wait for the-TOC tree to be in the-DOM (the-containers are inserted after this is kicked off)
    let oTri = null
    for (let n = 0; n < 60 && !oTri; n++) { oTri = document.getElementById('idTocTri'); if (!oTri) await new Promise(r => setTimeout(r, 50)) }
    if (!oTri) return
    const
      sSelfFile = location.pathname.split('/').pop() || '',
      // name-index urls are worldview-root-relative; make them absolute (fNameUrl is already absolute)
      fAbs = s => /^(https?:)?\/\//.test(s) || s.charAt(0) === '/' ? s : sPathSite + sWorldview + '/' + s,
      oCacheX = new Map() // X -> { sXHref, aoPlace:[{nNum,sInformal,sHref}] }, computed once
    function fTocChild(oUlIn, sHrefIn, sTextIn) {
      const oLiC = document.createElement('li'), oI = document.createElement('i'), oA = document.createElement('a')
      oI.className = 'clsFa clsFaCircle'
      oA.className = 'clsPreview'; oA.setAttribute('href', fAbs(sHrefIn)); oA.textContent = sTextIn
      oLiC.appendChild(oI); oLiC.appendChild(oA); oUlIn.appendChild(oLiC); fEvtLink(oA)
    }
    // X's own page-url + its NUMBERED places (one per target-concept), from the-name-index; cached per X
    async function fPlacesX(sX) {
      if (oCacheX.has(sX)) return oCacheX.get(sX)
      const sXUrl = await fNameUrl(sX + ':generic')
      let sXHref = ''
      if (sXUrl) { const sF = sXUrl.split('#')[0], sId = sXUrl.includes('#') ? sXUrl.split('#')[1].replace(/gntr$/, '') : ''; sXHref = sF + (sId ? '#' + sId : '') }
      let aaRow = []
      try { aaRow = await fSearchName(sX + "'", 'lagEngl') } catch (oErr) { console.warn(oErr) }
      const oByRef = new Map()
      aaRow.forEach(function (aR) {
        const sName = aR[0], sUrl = aR[1]
        if (!sName.startsWith(sX + "'")) return
        let sChild = sName.slice(sX.length + 1)
        const nR = sChild.search(/!(⇒|=|~|⇨)/); if (nR >= 0) sChild = sChild.slice(0, nR)
        sChild = sChild.trim()
        const aNum = sChild.match(/^(\d+)_/)
        if (!aNum || sChild.indexOf('.') >= 0 || /^\d+_last/.test(sChild)) return // numbered argument-places only
        if (!oByRef.has(sUrl)) oByRef.set(sUrl, { nNum: Number(aNum[1]), sInformal: sX + "'" + sChild, sHref: sUrl })
      })
      const oOut = { sXHref: sXHref, aoPlace: [...oByRef.values()].sort((oA, oB) => oA.nNum - oB.nNum) }
      oCacheX.set(sX, oOut)
      return oOut
    }
    // one collapsed relation-node LI, or null when X is junk (not navigable, or no OTHER place).
    //   sSelfHash: THIS concept's '#id'; bSelfFile: also drop the-file itself (the-overview is a-file-concept)
    async function fBuildNode(sX, sPlaceThis, sSelfHash, bSelfFile) {
      const oX = await fPlacesX(sX)
      // the-relation's OWN page is THIS page (eg 'doing' on the-doing-page): the-node would only
      //   point back here, so skip it — show a-relation only when it lives on ANOTHER page (eg
      //   RltnMapping, from the-model-page).
      if (oX.sXHref && oX.sXHref.split('#')[0].split('/').pop() === sSelfFile) return null
      const aoOther = oX.aoPlace.filter(oPl => !((sSelfHash && oPl.sHref.includes(sSelfHash)) ||
        (bSelfFile && oPl.sHref.indexOf('#') < 0 && oPl.sHref.split('/').pop() === sSelfFile)))
      if (!oX.sXHref || !aoOther.length) return null
      const oLi = document.createElement('li'), oUl = document.createElement('ul')
      oLi.className = 'clsTocRelation'
      oLi.style.marginTop = '3px'
      oLi.innerHTML = '<a class="clsPreview" href="' + fAbs(oX.sXHref) + '">' + sX + " — '" + sPlaceThis.replace(/^\d+_/, '') + "' place</a>"
      const oAnchorHdr = oLi.querySelector('a')
      // the-green bar AFTER the-circle (on the-label, not the-row) so the-tree's vertical guides stay intact
      oAnchorHdr.style.borderLeft = '3px solid #6aa84f'; oAnchorHdr.style.paddingLeft = '4px'
      fEvtLink(oAnchorHdr)
      oUl.className = 'clsTreeUl'
      fTocChild(oUl, oX.sXHref, sX) // the-relation itself (the-hub)
      aoOther.forEach(oPl => fTocChild(oUl, oPl.sHref, oPl.sInformal))
      oLi.appendChild(oUl)
      const oI = document.createElement('i'); oI.className = 'clsFa clsFaCircleCol'
      oI.addEventListener('click', function () { oTreeUl.fTreeUlToggleLi(oLi) })
      oLi.insertBefore(oI, oLi.firstChild)
      return oLi
    }
    // the-sub-UL under a-concept's TOC-li (where its children live); created when the-li is a-leaf,
    //   turning the-leaf-circle into a-toggle so the-nested relation-node can be opened/closed.
    function fEnsureChildUl(oLiIn) {
      let oUl = oLiIn.querySelector(':scope > ul')
      if (oUl) return oUl
      oUl = document.createElement('ul'); oUl.className = 'clsTreeUl'
      oLiIn.appendChild(oUl)
      const oI = oLiIn.querySelector(':scope > i')
      if (oI) {
        oI.className = 'clsFa clsFaCircleCol'
        oI.addEventListener('click', function () { oTreeUl.fTreeUlToggleLi(oLiIn) })
      }
      oTreeUl.fTreeUlToggleLi(oLiIn) // start collapsed (display none + ▶ icon)
      return oUl
    }
    // EVERY concept-section: the-section and its OWN name:: (the-first name:: whose nearest section is it)
    const aoSect = []
    document.querySelectorAll('section[id]').forEach(function (oSect) {
      const oNamP = [...oSect.querySelectorAll('p')].find(oP => /^\s*name::/.test(oP.textContent) && oP.closest('section') === oSect)
      if (oNamP) aoSect.push({ sId: oSect.id, oNamP: oNamP })
    })
    for (const oItem of aoSect) {
      const sId = oItem.sId, sSelfHash = '#' + sId, bOverview = sId === 'idOverview'
      // memberships '* McshEngl.<X>'<place>!⇒...' in THIS concept's name::, by X (prefer a-numbered place)
      const oByX = new Map(), rAlias = /McshEngl\.([^\s'’!,]+)'([^\s!,]+)!⇒/g
      let aM
      while ((aM = rAlias.exec(oItem.oNamP.textContent))) {
        const sX = aM[1], sPlace = aM[2]
        // relations only: X is a-relation concept — Rltn…, plus the-predicate families
        //   BodyNo, Dong(doing)/Actg(acting)/Fctg(functing), in Fmmn or verb form
        if (!/^(Rltn|BodyNo|bodyNo|Dong|doing|Actg|acting|Fctg|functing)/.test(sX)) continue
        const sPrev = oByX.get(sX)
        if (sPrev === undefined || (/^\d+_/.test(sPlace) && !/^\d+_/.test(sPrev))) oByX.set(sX, sPlace)
      }
      if (!oByX.size) continue
      // the-TOC entry (li) of THIS concept. a-concept with NO visible TOC entry (a-deep
      //   sub-section) is skipped, not dumped at the-top.
      //   - a-FILE-concept (the-overview): the-node sits at the-H1 level (the-title's child-list),
      //     right AFTER the-overview entry, so the-page's own relation shows at the-top.
      //   - a-SECTION-concept: the-node NESTS inside its entry, at its own level.
      const oA = oTri.querySelector('a[href="#' + sId + '"]')
      if (!oA) continue
      const oLiSect = oA.closest('li')
      // build the-surviving node(s) FIRST: fBuildNode drops a-relation that lives on THIS page, so
      //   a-section can end with none. only then touch the-li — else fEnsureChildUl would give
      //   a-leaf a-false expand-icon + an-empty sub-ul (sections without subsections looked open-able).
      const aoNode = []
      for (const [sX, sPlaceThis] of oByX) {
        const oNode = await fBuildNode(sX, sPlaceThis, sSelfHash, bOverview)
        if (oNode) aoNode.push(oNode)
      }
      if (!aoNode.length) continue
      if (bOverview) { // H1-level siblings right after the-overview entry, in order
        let oAfter = oLiSect
        aoNode.forEach(oNode => { oAfter.after(oNode); oAfter = oNode; oTreeUl.fTreeUlToggleLi(oNode) })
      } else { // nested under the-section-concept, before its OWN children, in order
        const oUlSect = fEnsureChildUl(oLiSect), oBefore = oUlSect.firstElementChild
        aoNode.forEach(oNode => { oUlSect.insertBefore(oNode, oBefore); oTreeUl.fTreeUlToggleLi(oNode) })
      }
    }
  }

  // navigate to the-remembered concept-url and hide the-preview. For a-same-file
  // target (only the-#id changes) the-page does NOT reload, so hide explicitly.
  function fPreviewGoto() {
    const sHref = sPreviewRefHref
    oEltCnrPreviewDiv.style.display = 'none'
    sPreviewRefHref = ''
    location.href = sHref
  }
  // go-to for a-preview: Enter navigates to the-referenced page#id,
  // only while such a-preview is-open and the-focus is-not the-search-input.
  addEventListener('keyup', function (oEvtIn) {
    if (oEvtIn.key === 'Enter' && sPreviewRefHref &&
        oEltCnrPreviewDiv.style.display !== 'none' &&
        document.activeElement !== oEltTabSearchIpt) {
      fPreviewGoto()
    }
  })
  // go-to by clicking the-preview-cnr while such a-preview is-open
  oEltCnrPreviewDiv.addEventListener('click', function () {
    if (sPreviewRefHref) fPreviewGoto()
  })

  oEltTabSearchOl.addEventListener('keyup', function (oEvtIn) {
    let aLi, n, oLi
    if (oEvtIn.code === 'ArrowDown') {
      aLi = oEltTabSearchOl.getElementsByTagName('li')
      for (n = 0; n < aLi.length; n++) {
        oLi = aLi[n]
        if (oLi.children[0] && oLi.children[0].className.indexOf('clsClicked') > -1 &&
            n + 1 < aLi.length) {
          oLi.children[0].classList.remove('clsClicked')
          oEltCnrPreviewDiv.style.display = 'none'
          oEltClicked = aLi[n + 1].children[0]
          aLi[n + 1].children[0].classList.add('clsClicked')
          break
        }
      }
    } else if (oEvtIn.code === 'ArrowUp') {
      aLi = oEltTabSearchOl.getElementsByTagName('li')
      for (n = 0; n < aLi.length; n++) {
        oLi = aLi[n]
        if (oLi.children[0] && oLi.children[0].className.indexOf('clsClicked') > -1 &&
            n - 1 >= 0) {
          oLi.children[0].classList.remove('clsClicked')
          oEltCnrPreviewDiv.style.display = 'none'
          oEltClicked = aLi[n - 1].children[0]
          aLi[n - 1].children[0].classList.add('clsClicked')
          break
        }
      }
    }
  })
  oEltTabSearchOl.id = 'idTabCntSrchOl'
  oEltTabSearchOl.innerHTML = sTabSearchOl
  oEltTabSearchDiv.appendChild(oEltTabSearchLbl)
  oEltTabSearchDiv.appendChild(oEltTabSearchSlct)
  oEltTabSearchDiv.appendChild(oEltTabSearchP)
  oEltTabSearchDiv.appendChild(oEltTabSearchLblChk)
  oEltTabSearchDiv.appendChild(oEltTabSearchPPnm)
  oEltTabSearchDiv.appendChild(oEltTabSearchIpt)
  oEltTabSearchDiv.appendChild(oEltTabSearchOl)
  oEltTabContentDiv.appendChild(oEltTabSearchDiv)

  // ===== Ask-tab: an-English question -> the-worldview concepts it is about =====
  oEltTabAskDiv.id = 'idTabCntAskDiv'
  oEltTabAskDiv.setAttribute('class', 'clsTabCnt')
  oEltTabAskDiv.appendChild(document.createElement('p')).innerHTML =
    '<span class="clsColorGreen clsB">Ask (experimental)</span> a-question (English only, hyphenate your names). ' +
    'It finds the-concepts of your question.'
  oEltTabAskIpt.id = 'idTabCntAskIpt'
  oEltTabAskIpt.setAttribute('rows', '3')
  oEltTabAskIpt.setAttribute('placeholder', 'example: how do concepts relate to programming-languages?')
  oEltTabAskIpt.style.width = '98%'
  oEltTabAskBtn.id = 'idTabCntAskBtn'
  oEltTabAskBtn.setAttribute('type', 'button')
  oEltTabAskBtn.setAttribute('value', 'Ask')
  oEltTabAskBtn.setAttribute('class', 'clsBtn')
  oEltTabAskStatusP.id = 'idTabCntAskStatusP'
  oEltTabAskResultsDiv.id = 'idTabCntAskResultsDiv'
  oEltTabAskDiv.appendChild(oEltTabAskIpt)
  oEltTabAskDiv.appendChild(oEltTabAskBtn)
  oEltTabAskDiv.appendChild(oEltTabAskStatusP)
  oEltTabAskDiv.appendChild(oEltTabAskResultsDiv)
  oEltTabContentDiv.appendChild(oEltTabAskDiv)

  // lazy-load mAsk.js on first use: dynamic import runs AFTER this module is
  // fully initialized, so mLagEngl.js reads a-defined sPathSite (no import-cycle).
  function fAskModule () {
    if (!oAskModuleP) oAskModuleP = import('./mAsk.js')
    return oAskModuleP
  }

  async function fAskRun () {
    const sQuestion = oEltTabAskIpt.value.trim()
    oEltTabAskResultsDiv.innerHTML = ''
    if (!sQuestion) { oEltTabAskStatusP.innerHTML = 'type a-question first.'; return }
    oEltTabAskStatusP.innerHTML = 'analysing…'
    let oRes
    try {
      const oMod = await fAskModule()
      oRes = await oMod.fAskAnswer(sQuestion, fSearchName)
    } catch (oErr) {
      console.warn(oErr)
      oEltTabAskStatusP.innerHTML = 'could not analyse the-question.'
      return
    }
    oEltTabAskStatusP.innerHTML = oRes.aoName.length +
      ' concept' + (oRes.aoName.length === 1 ? '' : 's') + ' found.'
    let sHtml
    if (oRes.aoName.length) {
      sHtml = '<p><span class="clsColorGreen clsB">concepts your question is about</span>:</p><ol>' +
        oRes.aoName.map(function (oName) {
          return '<li><a class="clsPreview" href="' +
            sPathSite + sWorldview + '/' + oName.sUrl + '">' + oName.sName + '</a></li>'
        }).join('') + '</ol>'
    } else {
      sHtml = '<p>no worldview names recognised — try naming a-concept ' +
        '(a term shown in <strong>bold</strong> on a page).</p>'
    }
    if (oRes.aWordUnmatched.length) {
      sHtml += '<p class="clsColorGrey">not recognised as names: ' +
        oRes.aWordUnmatched.join(', ') + '</p>'
    }
    oEltTabAskResultsDiv.innerHTML = sHtml
    // wire the-preview on the-result links (reuse the-content link-event)
    Array.prototype.slice.call(oEltTabAskResultsDiv.querySelectorAll('a.clsPreview'))
      .forEach(function (oEltA) { fEvtLink(oEltA) })
  }
  oEltTabAskBtn.addEventListener('click', fAskRun)
  oEltTabAskIpt.addEventListener('keydown', function (oEvtIn) {
    // Enter runs; Shift+Enter keeps a-newline
    if (oEvtIn.key === 'Enter' && !oEvtIn.shiftKey) { oEvtIn.preventDefault(); fAskRun() }
  })

  /**
   * DOING: returns the-text with the-number of names found in search-tab
   */
  function sTabSearchPSetText() {
    let
      nLag,
      sLag = oEltTabSearchSlct.options[oEltTabSearchSlct.selectedIndex].value
    if (sLag === 'lagALL') {
      return aaNamidxfileRoot[0][2].toLocaleString() + ' total NAMES'
    } else {
      for (let n = 1; n < aaNamidxfileRoot.length; n++) {
        if (aaNamidxfileRoot[n][0] === ';'+sLag) {
          nLag = n
          break
        }
      }
      return aaNamidxfileRoot[nLag][2].toLocaleString() + ' ' + aaNamidxfileRoot[nLag][1] +
        ' // ' + aaNamidxfileRoot[0][2].toLocaleString() + ' total NAMES'
    }
  }

  // clicking on content-link first go to its location,
  // this way the backbutton goes where we clicked
  Array.prototype.slice.call(document.querySelectorAll('#idCnrMainContentDiv a')).forEach(function (oEltIn) {
    oEltIn.addEventListener('click', function (oEvtIn) {
      let
        oEltScn = oEltIn,
        sIdScn

      oEvtIn.preventDefault()

      function fGo_where_clicked() {
        // first, go to where you clicked
        while (!oEltScn.tagName.match(/^SECTION/i)) {
          sIdScn = oEltScn.id
          if (sIdScn) {
            break
          } else {
            oEltScn = oEltScn.parentNode
          }
        }
        sIdScn = '#' + sIdScn
        if (location.hash !== sIdScn) {
          location.href = sIdScn
        }
      }

      if (oEltIn.className.indexOf('clsClicked') > -1) {
        oEltIn.classList.remove('clsClicked')
        fGo_where_clicked()
        location.href = oEltIn.href
      } else {
        oEltClicked.classList.remove('clsClicked', 'clsTtpShow', 'clsTriClicked')
        oEltClicked = oEltIn
        oEltIn.classList.add('clsClicked')
        if (oEltIn.className.indexOf('clsPreview') > -1) {
          fEvtContentClick(oEvtIn)
          fEvtPreview(oEvtIn, 'sContent')
        } else {
          location.href = oEltIn.href
        }
      }

    })
  })

  // insert MainPginf-cnr in Main-cnr */
  oEltCnrMainDiv.insertBefore(oEltCnrMainInfoDiv, oEltCnrMainDiv.firstChild)
  // splitter sits at the-info|content boundary
  oEltCnrSplitDiv.id = 'idCnrSplitDiv'
  oEltCnrMainDiv.appendChild(oEltCnrSplitDiv)

  // Sets info|content widths from a-px boundary (shared by radios, resize, drag).
  // Positions the-splitter on the-boundary too.
  function fSetPageinfoPx(nPxIn) {
    let nPx = nPxIn
    if (nPx < 0) nPx = 0
    if (nPx > window.innerWidth) nPx = window.innerWidth
    oEltCnrMainInfoDiv.style.width = nPx + 'px'
    oEltCnrMainContentDiv.style.width = (oEltCnrMainDiv.offsetWidth - nPx) + 'px'
    oEltCnrMainContentDiv.style.left = nPx + 'px'
    oEltCnrSplitDiv.style.left = nPx + 'px'
  }

  // Sets width of MainPginf-cnr from a-percent of the-window-width
  function fWidthPageinfo(nPercentIn) {
    fSetPageinfoPx(parseInt(window.innerWidth * (nPercentIn / 100)))
  }
  fWidthPageinfo(nCfgPageinfoWidth)
  // needed for proper zoom
  window.addEventListener('resize', function () {
    fWidthPageinfo(nCfgPageinfoWidth)
  })

  // DRAG the-splitter: mouse drags immediately, touch needs a-long-press first
  // (so a-plain touch still scrolls). One Pointer-Events path for both.
  function fSplitDragStart() {
    bSplitDrag = true
    oEltCnrSplitDiv.classList.add('clsSplitActive')
    if (navigator.vibrate) navigator.vibrate(30)
  }
  function fSplitDragEnd() {
    if (nSplitPressTimer) { clearTimeout(nSplitPressTimer); nSplitPressTimer = 0 }
    if (bSplitDrag) {
      bSplitDrag = false
      oEltCnrSplitDiv.classList.remove('clsSplitActive')
      // persist like the-radios do (in-memory percent, used on resize/reload)
      nCfgPageinfoWidth = Math.round(parseInt(oEltCnrMainInfoDiv.style.width) /
        window.innerWidth * 100)
    }
  }
  oEltCnrSplitDiv.addEventListener('pointerdown', function (oEvtIn) {
    oEvtIn.preventDefault()
    // capture keeps pointermove on the-handle while the-pointer leaves the-thin strip
    try { oEltCnrSplitDiv.setPointerCapture(oEvtIn.pointerId) } catch (oErr) { /* no active pointer */ }
    nSplitDownX = oEvtIn.clientX
    if (oEvtIn.pointerType === 'mouse') {
      fSplitDragStart()
    } else {
      // touch/pen: engage only after a-long-press
      nSplitPressTimer = setTimeout(function () { nSplitPressTimer = 0; fSplitDragStart() }, 400)
    }
  })
  oEltCnrSplitDiv.addEventListener('pointermove', function (oEvtIn) {
    // a-finger that moves before the-long-press fires = scroll, not resize
    if (nSplitPressTimer && Math.abs(oEvtIn.clientX - nSplitDownX) > 8) {
      clearTimeout(nSplitPressTimer); nSplitPressTimer = 0
    }
    if (bSplitDrag) fSetPageinfoPx(oEvtIn.clientX)
  })
  oEltCnrSplitDiv.addEventListener('pointerup', fSplitDragEnd)
  oEltCnrSplitDiv.addEventListener('pointercancel', fSplitDragEnd)

  // on MainPgcnt-cnr get-id, highlight toc, highlight links, remove popup, remove clicked link
  fEvtContentClick = function (oEvtIn) {
    let sIdScn = '',
      oEltScn = oEvtIn.target

    if (oEvtIn.target.nodeName !== 'A') {
      oEltClicked.classList.remove('clsClicked', 'clsTtpShow')
    }

    oEltCnrPreviewDiv.style.display = 'none' // remove popup
    oEltCnrMenuDiv.style.display = 'none' // remove site-cnr
    oEltCnrWidthDiv.style.display = 'none' // remove width-content
    fCnrTocShow()

    /* find id of enclosing SECTION, this is-stored on toc */
    sIdScn = '#' + oEltScn.id
    while (oEltScn && !oEltScn.tagName.match(/^SECTION/i)) {
      oEltScn = oEltScn.parentNode
      if (!oEltScn.tagName) {
        break
      } else if (oEltScn.tagName.match(/^HEADER/i) ||
              oEltScn.tagName.match(/^FOOTER/i)) {
        break
      }
    }
    if (oEltScn.tagName) {
      if (oEltScn.tagName.match(/^HEADER/i)) {
        sIdScn = '#idHeader'
      } else if (oEltScn.tagName.match(/^FOOTER/i)) {
        sIdScn = '#idFooter'
      } else {
        sIdScn = '#' + oEltScn.id
      }
    }

    /* on toc highlight the-found-id */
    Array.prototype.slice.call(document.querySelectorAll('#idTocTri a')).forEach(function (oEltAIn) {
      if (oEltAIn.getAttribute('href') === sIdScn) {
        oTreeUl.fTreeUlExpandParent(oEltAIn)
        fTocTreeHighlightNode(oEltCnrMainInfoDiv, oEltAIn)
        // center the-highlighted title vertically in the-scrolling toc-panel
        const
          oCnrRect = oEltCnrMainInfoDiv.getBoundingClientRect(),
          oElmRect = oEltAIn.getBoundingClientRect()
        oEltCnrMainInfoDiv.scrollTop += (oElmRect.top - oCnrRect.top)
          - (oEltCnrMainInfoDiv.clientHeight / 2) + (oElmRect.height / 2)
        oEltCnrMainInfoDiv.scrollLeft = 0
      }
    })

    // on found-id on a-elt add clsClickCnt
    sQrslrAClkLast = sQrslrAClk
    let oElt = oEvtIn.target
    sQrslrAClk = '#' + oElt.id + ' a'
    while (sQrslrAClk === '# a') {
      oElt = oElt.parentNode
      sQrslrAClk = '#' + oElt.id + ' a'
    }
    if (sQrslrAClkLast !== sQrslrAClk) {
      Array.prototype.slice.call(document.querySelectorAll(sQrslrAClkLast)).forEach(function (oEltAIn) {
        oEltAIn.classList.remove('clsClickCnt')
      })
      Array.prototype.slice.call(document.querySelectorAll(sQrslrAClk)).forEach(function (oEltAIn) {
        oEltAIn.classList.add('clsClickCnt')
      })
    }
  }

  // on MainPgcnt-cnr get id on mouseover and highlight toc
  fEvtMouseoverContent = function (oEvtIn) {
    let sIdScn = '',
      oEltScn = oEvtIn.target

    // Find id of enclosing SECTION, this is-stored on toc
    sIdScn = '#' + oEltScn.id
    while (oEltScn && !oEltScn.tagName.match(/^SECTION/i)) {
      oEltScn = oEltScn.parentNode
      if (!oEltScn.tagName) {
        break
      } else if (oEltScn.tagName.match(/^HEADER/i) ||
                 oEltScn.tagName.match(/^FOOTER/i)) {
        break
      }
    }
    if (oEltScn.tagName) {
      if (oEltScn.tagName.match(/^HEADER/i)) {
        sIdScn = '#idHeader'
      } else if (oEltScn.tagName.match(/^FOOTER/i)) {
        sIdScn = '#idFooter'
      } else {
        sIdScn = '#' + oEltScn.id
      }
    }

    // on toc highlight the-found-id
    Array.prototype.slice.call(document.querySelectorAll('#idTocTri a')).forEach(function (oEltAIn) {
      if (oEltAIn.getAttribute('href') === sIdScn) {
        oTreeUl.fTreeUlExpandParent(oEltAIn)
        fTocTreeHighlightNode(oEltCnrMainInfoDiv, oEltAIn)
        if (oEltAIn.scrollIntoViewIfNeeded) {
          oEltAIn.scrollIntoViewIfNeeded(true)
        } else {
          oEltAIn.scrollIntoView(false)
        }
        document.getElementById('idCnrMainInfoDiv').scrollLeft = 0
      }
    })
  }
  // events click, mouseover on elements in page-content-container
  Array.prototype.slice.call(document.querySelectorAll('#idCnrMainContentDiv *[id]:not([id^="idSrch"])')).forEach(function (oEltIn) {
    oEltIn.addEventListener('click', fEvtContentClick)
    //oEltIn.addEventListener('mouseover', fEvtMouseoverContent)
  })
  Array.prototype.slice.call(document.querySelectorAll('#idCnrMainInfoDiv *[id]')).forEach(function (oEltIn) {
    oEltIn.addEventListener('click', function () {
      oEltCnrPreviewDiv.style.display = 'none' // remove popup
      oEltCnrMenuDiv.style.display = 'none' // remove site-cnr
      oEltCnrWidthDiv.style.display = 'none' // remove width-content
    })
  })

  // event click on TAB-Headers
  Array.prototype.slice.call(document.querySelectorAll('ul#idPginfTabHeadersUl li')).forEach(function (oEltIn) {
    oEltIn.addEventListener('click', function (oEvtIn) {
      oEvtIn.preventDefault()
      // Remove any 'active' class
      document.querySelector('.clsTabActive').classList.remove('clsTabActive')
      // Add 'active' class to selected tab
      oEltIn.classList.add('clsTabActive')
      // Hide all tab content
      Array.prototype.slice.call(document.getElementsByClassName('clsTabCnt')).forEach(function (oEltIn) {
        oEltIn.style.display = 'none'
      })
      // Show content of active tab
      sIdTabActive = document.querySelector('.clsTabActive a').getAttribute('href').substring(1)
      document.getElementById(sIdTabActive).style.display = 'block'
      if (sIdTabActive === 'idTabCntSrchDiv') {
        // on TabCntSrch focus input-element
        oEltTabSearchIpt.focus()
      }
      // return false
    })
  })
  document.getElementById('idTabCntSrchDiv').style.display = 'none'
  document.getElementById('idTabCntAskDiv').style.display = 'none'

  // insert popup-container
  oEltCnrPreviewDiv.id = 'idCnrPreviewDiv'
  oEltBody.appendChild(oEltCnrPreviewDiv)

  // change font
  document.getElementById('idRdbFontMono').addEventListener('click', function () {
    oEltBody.style.fontFamily = 'fntUbuntuMonoRgr, "Courier New", "Lucida Console"'
  })
  document.getElementById('idRdbFontSerif').addEventListener('click', function () {
    oEltBody.style.fontFamily = '"Times New Roman", Georgia'
  })
  document.getElementById('idRdbFontSSerif').addEventListener('click', function () {
    oEltBody.style.fontFamily = 'Arial, Verdana'
  })

  // change mode
  document.getElementById('idRdbModeDark').addEventListener('click', function () {
    oEltBody.setAttribute('class', 'clsDark')
  })
  document.getElementById('idRdbModeLight').addEventListener('click', function () {
    oEltBody.classList.remove('clsDark')
  })

  // event on clicking a link in toc
  Array.prototype.slice.call(document.querySelectorAll('#idTocTri li > a')).forEach(function (oEltIn) {
    oEltIn.addEventListener('click', function (oEvtIn) {
      oEvtIn.preventDefault()
      oEltClicked.classList.remove('clsTtpShow')
      if (oEltIn.className.indexOf('clsPreview') > -1) {
        if (oEltIn.className.indexOf('clsClicked') > -1) {
          oEltIn.classList.remove('clsClicked')
          oEltCnrPreviewDiv.style.display = 'none'
          location.href = '#' + oEvtIn.target.href.split('#')[1]
          fTocTreeHighlightNode(oEltCnrMainInfoDiv, oEltIn)
        } else {
          oEltClicked.classList.remove('clsClicked')
          oEltClicked = oEltIn
          oEltIn.classList.add('clsClicked')
          fEvtPreview(oEvtIn)
        }
      } else {
        oEltCnrPreviewDiv.style.display = 'none'
        location.href = '#' + oEvtIn.target.href.split('#')[1]
        fTocTreeHighlightNode(oEltCnrMainInfoDiv, oEltIn)
      }
    })
  })

  // insert no keyboard chars
  Array.prototype.slice.call(document.querySelectorAll('.clsSrchpnm')).forEach(function (oEltIn) {
    let sSearch = oEltIn.innerHTML.trim()
    oEltIn.style.cursor = 'pointer'
    oEltIn.addEventListener('click', function (oEvtIn) {
      oEvtIn.preventDefault()
      oEltTabSearchIpt.value = oEltTabSearchIpt.value +sSearch
      fSearchSuggest()
      oEltTabSearchIpt.focus()
    })
  })

  // clicking on PginfPathP-links and TabCntSrchOl-links, first highlight
  Array.prototype.slice.call(document.querySelectorAll('#idPginfPathP a, #idTabCntSrchOl a')).forEach(function (oEltIn) {
    fEvtLink(oEltIn)
  })

  // set audio-players
  //  <span class="clsAudio">
  //    <button class="clsAudioBtn">🗣</button>
  //    <audio src="file.mp3"></audio>
  //  </span>
  const oAudioPlayers = document.querySelectorAll('.clsAudio')
  oAudioPlayers.forEach(oEltAudio => {
    const oAudio = oEltAudio.querySelector('audio')
    const oAudioBtn = oEltAudio.querySelector('.clsAudioBtn')
    const sAudioIcon = oAudioBtn.textContent
    oAudioBtn.addEventListener('click', () => {
      if (oAudio.paused) {
        oAudio.play()
        oAudioBtn.textContent = '⏸' // Pause icon
      } else {
        oAudio.pause()
        oAudioBtn.textContent = sAudioIcon
      }
    })
    oAudio.addEventListener('ended', () => {
       oAudioBtn.textContent = sAudioIcon
    })
    oAudio.addEventListener('pause', () => {
        oAudioBtn.textContent = sAudioIcon
    })
  })

  window.onhashchange = function () {
    location.href = location.hash
  }

  // focus on right-div, Div can get the focus if it has tabindex attribute... on chrome
  document.getElementById('idCnrMainContentDiv').setAttribute('tabindex', -1)
  document.getElementById('idCnrMainContentDiv').focus()

  // expose the two locals the module-scope fSearchSuggest needs
  oSrchCtx = { fEvtLink, sTabSearchPSetText }
}

// senso-concept name-search (extracted from fContainersInsert)
async function fSearchSuggest(sIdxfileIn) {
  const oEltTabSearchIpt = document.getElementById('idTabCntSrchIpt')
  const oEltTabSearchSlct = document.getElementById('idTabCntSrchSlt')
  const oEltTabSearchOl = document.getElementById('idTabCntSrchOl')
  const oEltTabSearchP = document.getElementById('idTabCntSrchP')
  const { fEvtLink, sTabSearchPSetText } = oSrchCtx
  let
    nLag, // number of lag name in lagRoot-index-file,
    sLi,  // text of first suggestion,
    sLag, // lagElln
    sIdxfileFull,
    sSearchInput = oEltTabSearchIpt.value,
    sSearchChar = sSearchInput.charAt(0),
    sSuggestions = ''

  // fChooseInputLanguage(sSearchChar)
  sLag = oEltTabSearchSlct.options[oEltTabSearchSlct.selectedIndex].value, // lagElln
  sIdxfile = ''
  sIdxFrom = ''
  sIdxTo = ''

  if (sIdxfileIn) {
    fSSIdxfilDisplay(sIdxfileIn)
  }

  if (sSearchInput.length > 0) {
    //console.log('>>> start: ' + sSearchInput + ', ' + sLag)
    let bRest = true
    // display rest-chars if main-char will-not-find

    for (let n = 1; n < aaNamidxfileRoot.length; n++) {
      // display quantities, for the-lag
      if (aaNamidxfileRoot[n][0] === ';' + sLag) {
          nLag = n // index of lag in aaNamidxfileRoot [";lagEngl","English",143707],
      } else if (aaNamidxfileRoot[n][0].startsWith(sLag) && aaNamidxfileRoot[n][1] !== '') {
        // only selected language
        if (aaNamidxfileRoot[n][1].indexOf('..') < 0) {
          // root-char "Ά|Α|ά|α"
          if (aaNamidxfileRoot[n][1].indexOf(sSearchChar) >= 0) {
            // found search-char
            sIdxFrom = aaNamidxfileRoot[n][1]
            sIdxTo = ''
            if (aaNamidxfileRoot[n][0].endsWith('_0')) {
              // index-file is a-reference
              fSSIdxfileReferenceManage(aaNamidxfileRoot[n][0])
            } else {
              // index-file is a-referenceNo
              fSSIdxfilDisplay(aaNamidxfileRoot[n][0])
            }
            // found main-char
            bRest = false
            break
          }
        } else {
          // root-char A..C a-sequence of chars
          let a = aaNamidxfileRoot[n][1].split('..')
          sIdxFrom = a[0]
          sIdxTo = a[1]
          // some Chinese are codepoints, then compare numbers
          let
            nIdxFrom = 0,
            nIdxTo = 0,
            nSearchChar = sSearchChar.codePointAt()
          //console.log(sSearchChar+', '+nSearchChar)
          // if srch-char is a-supplement with surrogates (high 55296–56319), find it
          if (nSearchChar >= 55296 && nSearchChar <= 56319) {
            let sSupplement = String.fromCodePoint(sSearchInput.charAt(0).charCodeAt(0),
                                                   sSearchInput.charAt(1).charCodeAt(0))
            nSearchChar = sSupplement.codePointAt()
          }
          if (!Number.isInteger(Number(sIdxFrom))) {
            // it is char
            nIdxFrom = sIdxFrom.codePointAt()
          } else {
            nIdxFrom = Number(sIdxFrom)
          }
          if (!Number.isInteger(Number(sIdxTo))) {
            // it is char
            nIdxTo = sIdxTo.codePointAt()
          } else {
            nIdxTo = Number(sIdxTo)
          }
          //console.log(sIdxFrom+', '+sIdxTo)
          if (nSearchChar >= nIdxFrom && nSearchChar < nIdxTo) {
            if (aaNamidxfileRoot[n][0].endsWith('_0')) {
              // index-file is a-reference
              fSSIdxfileReferenceManage(aaNamidxfileRoot[n][0])
            } else {
              // index-file is a-referenceNo
              fSSIdxfilDisplay(aaNamidxfileRoot[n][0])
            }
            // found main-char
            bRest = false
            break
          }
        }
      }
    }
    if (bRest) {
      sIdxFrom = 'charRest'
      sIdxTo = ''
      if (aaNamidxfileRoot[nLag + 1][0].endsWith('_0')) {
        // index-file is a-reference
        fSSIdxfileReferenceManage(aaNamidxfileRoot[nLag + 1][0])
      } else {
        // index-file is a-referenceNo
        fSSIdxfilDisplay(aaNamidxfileRoot[nLag + 1][0])
      }
    }
  } else {
    // sSearchInput.length < 0
    // no input value, display this:
    oEltTabSearchOl.innerHTML = sTabSearchOl
    oEltTabSearchP.innerHTML = sTabSearchPSetText()
    sIdxfile = 'lagRoot'
  }

  /**
   * DOING: decide what to do with a-reference-index-file
   * INPUT: lagEngl03si_0, lagEngl03si_2_0
   */
  function fSSIdxfileReferenceManage(sIdxfileReferenceIn) {
    //console.log('fRefManage'+sIdxfileReferenceIn)

    if (aaSuggestions.length === 1 || aaSuggestions[0][0] !== ';' + sIdxfileReferenceIn) {
      // read it
      sIdxfile = sIdxfileReferenceIn
      sIdxfileFull = fFindNamidxfileFull(sIdxfileReferenceIn)
      sSuggestions = ''
      fetch(sIdxfileFull)
      .then(response => response.json())
      .then(data => {
        aaSuggestions = data
        if (aaSuggestions[0][1].indexOf('..') > 0) {
          let a = aaSuggestions[0][1].split('..')
          sIdxFrom = a[0]
          sIdxTo = a[1]
        } else {
          sIdxFrom = aaSuggestions[0][1]
          sIdxTo = ''
        }

        if (sIdxFrom.toUpperCase() === sSearchInput.toUpperCase() ||
            (sIdxFrom === 'charRest' && sSearchInput.length === 1)) {
          // sIdxFrom.indexOf(sSearchInput) >= 0
          fSSIdxfileReferenceDisplay(sIdxfileReferenceIn)
        } else {
          fSSFindIdxinreference()
        }
      })
      .catch(error => console.warn(error))
    } else if (aaSuggestions[0][0] === ';' + sIdxfileReferenceIn) {
      if (aaSuggestions[0][1].split('..')[0].toUpperCase() === sSearchInput.toUpperCase()) {
        fSSIdxfileReferenceDisplay(sIdxfileReferenceIn)
      } else {
        fSSFindIdxinreference()
      }
    }

    function fSSFindIdxinreference() {
      // we have the-suggestions, find the-index-file of input-search
      for (let n = 2; n < aaSuggestions.length; n++) {
        // ["lagEngl03si_2_0","char..chas",126924],
        // IF sSearchInput < index, THEN previous is our index-file
        if (sSearchInput < aaSuggestions[n][1].split('..')[0]) {
          sIdxfile = aaSuggestions[n - 1][0]
          if (sIdxfile.endsWith('_0')) {
            fSSIdxfileReferenceManage(sIdxfile)
          } else {
            // found index-file, display it
            fSSIdxfilDisplay(sIdxfile)
          }
          break
        } else if (n + 1 === aaSuggestions.length) {
          sIdxfile = aaSuggestions[n][0]
          if (sIdxfile.endsWith('_0')) {
            fSSIdxfileReferenceManage(sIdxfile)
          } else {
            // found index-file, display it
            fSSIdxfilDisplay(sIdxfile)
          }
          break
        }
      }
    }
  }

  /**
   * DOING: display names of a-reference-index-file,
   *   make them clickable,
   *   highligts first.
   * INPUT: sIdxfileReferenceIn: lagEngl03si_0, ..
   */
  function fSSIdxfileReferenceDisplay(sIdxfileReferenceIn) {
    sIdxfile = sIdxfileReferenceIn
    if (aaSuggestions[0][0] === ';' + sIdxfileReferenceIn) {
      fSSIdxfilRefDisplayRead()
    } else {
      sIdxfileFull = fFindNamidxfileFull(sIdxfileReferenceIn)
      sSuggestions = ''
      fetch(sIdxfileFull)
      .then(response => response.json())
      .then(data => {
        aaSuggestions = data
        if (aaSuggestions[0][1].indexOf('..') > 0) {
          let a = aaSuggestions[0][1].split('..')
          sIdxFrom = a[0]
          sIdxTo = a[1]
        } else {
          sIdxFrom = aaSuggestions[0][1]
          sIdxTo = ''
        }
        sSearchInput = fSSEscapeRs(sSearchInput)
        fSSIdxfilRefDisplayRead()
      })
      .catch(error => console.warn(error))
    }

    function fSSIdxfilRefDisplayRead() {
      for (let i = 1; i < aaSuggestions.length; i++) {
        sSuggestions = sSuggestions +
          '<li>' + aaSuggestions[i][1] + ' : ' + aaSuggestions[i][2] +
          '  (' + aaSuggestions[i][0] + ')'
      }
      if (sIdxTo) {
        oEltTabSearchP.innerHTML = aaSuggestions[0][2].toLocaleString() +
          ' ' + sIdxFrom + '..' + sIdxTo +
          ' // ' + sTabSearchPSetText()
      } else {
        oEltTabSearchP.innerHTML = aaSuggestions[0][2].toLocaleString() +
          ' ' + sIdxFrom + ' // ' + sTabSearchPSetText()
      }
      oEltTabSearchOl.innerHTML = sSuggestions
      Array.prototype.slice.call(document.querySelectorAll('#idTabCntSrchOl li')).forEach(function (oEltIn) {
        oEltIn.style.cursor = 'pointer'
        oEltIn.addEventListener('click', function () {
          let
            sIn = oEltIn.innerHTML,
            // char..chas : 126924 (lagEngl03si_2_0),
            sNif = sIn.substring(sIn.indexOf('(') + 1, sIn.indexOf(')')),
            // lagEngl03si_2_0,
            sIx = sIn.substring(0, sIn.indexOf(' ')),
            // char..chas,
            a = sIx.split('..')
          oEltTabSearchIpt.value = a[0]
          fSSIdxfilDisplay(sNif)
        })
      })
      if (aaSuggestions.length > 0) {
        let oLi = oEltTabSearchOl.getElementsByTagName('li')[0]
        oLi.classList.add('clsClicked')
        oEltClicked = oLi
      }
    }
  }

  /**
   * DOING: displays names of an-index-file
   * INPUT: sIdxfileIn: lagElln01alfa, lagEngl03si_0
   */
  function fSSIdxfilDisplay(sIdxfileIn) {
    sIdxfile = sIdxfileIn

    if (sIdxfileIn.endsWith('_0')) {
      // case: reference-index-file
      fSSIdxfileReferenceDisplay(sIdxfileIn)
    } else {
      //console.log(sIdxfileIn)
      // case: referenceNo-index-file
      // IF sIdxfileIn is different from last-read, get it

      if (!aaSuggestions || (aaSuggestions[0][0] !== ';' + sIdxfileIn)) {
        sIdxfileFull = fFindNamidxfileFull(sIdxfileIn)
        sSuggestions = ''
        fetch(sIdxfileFull)
        .then(response => response.json())
        .then(data => {
          aaSuggestions = data
          //   [";lagEngl02bi",";B..C",2276,"2021-11-03"],
          if (aaSuggestions[0][1].indexOf('..') > 0) {
            let a = aaSuggestions[0][1].split('..')
            sIdxFrom = a[0]
            sIdxTo = a[1]
          } else {
            sIdxFrom = aaSuggestions[0][1]
            sIdxTo = ''
          }
          fSSIdxfilDisplayRead()
        })
        .catch(error => console.warn(error))
      } else if (aaSuggestions[0][0] === ';' + sIdxfileIn) {
        // we have-read the-index-file, display it
        fSSIdxfilDisplayRead()
      }
    } // referenceNo-index-file

    /**
     * DOING: reads from aaSuggestions the-names that match the-search-name,
     *   formats them as preview-links,
     *   adds the-eventlistener 'link-preview' on them and
     *   //highlights the-first.
     */
    function fSSIdxfilDisplayRead() {
      let n, i
      if (aaSuggestions[0][1].indexOf('..') > 0) {
        let a = aaSuggestions[0][1].split('..')
        sIdxFrom = a[0]
        sIdxTo = a[1]
      } else {
        sIdxFrom = aaSuggestions[0][1]
        if (!sIdxFrom) sIdxFrom = 'charREST'
        sIdxTo = ''
      }
      if (sSearchInput.toUpperCase() === sIdxFrom.toUpperCase()) {
        // if sSearchInput === sIdxFrom, display all
        n = 0
        for (i = 1; i < aaSuggestions.length; i++) {
          n = n + 1
          sSuggestions = sSuggestions +
            '<li><a class="clsPreview" href="' + sPathSite + sWorldview + '/' + // nnnFv
            aaSuggestions[i][1] + '">' +
            aaSuggestions[i][0]
          if (!document.getElementById('idTabCntSrchChk').checked) {
            if (n > 998) {
              sSuggestions = sSuggestions + '<li>...'
              break
            }
          }
        }
        if (sIdxTo) {
          oEltTabSearchP.innerHTML =
            aaSuggestions[0][2].toLocaleString() +
            ' ' + sIdxFrom + '..' + sIdxTo +
            ' // ' + sTabSearchPSetText()
        } else {
          oEltTabSearchP.innerHTML =
            aaSuggestions[0][2].toLocaleString() +
            ' ' + sIdxFrom +
            ' // ' + sTabSearchPSetText()

        }
        oEltTabSearchOl.innerHTML = sSuggestions
        fSSEvtPreview()
        if (aaSuggestions.length > 0) {
          sLi = oEltTabSearchOl.getElementsByTagName('li')[0]
          //sLi.children[0].classList.add('clsClicked')
          oEltClicked = sLi.children[0]
        }
      } else if (sSearchInput.endsWith(' ')) {
        // display exactly sSearchInput if ends in space
        const aSepChars = ["'", '.', ':', '/', ';', '!', '-', '@']
          // suggest name
          // name'xxx = attribute of name
          // name.xxx = specific of name
          // name:xxx = generic of name
          // name/xxx = part of name
          // name//xxx = whole of name
          // name;xxx = child of name
          // name;;xxx = parent of name
          // name!... = info on name
          // name@... = part of another worldview
          // name-... = many words name
        n = 0
        for (i = 1; i < aaSuggestions.length; i++) {
          let
            sSgn = aaSuggestions[i][0],
            sInput = sSearchInput.substring(0, sSearchInput.length-1)
          if (sSgn === sInput ||
              (sSgn.startsWith(sInput) &&
               aSepChars.includes(sSgn.charAt(sInput.length)))) {
            n = n + 1
            sSuggestions = sSuggestions +
              '<li><a class="clsPreview" href="' + sPathSite + sWorldview + '/' + // nnnFv
              aaSuggestions[i][1] + '">' +
              aaSuggestions[i][0]
          }
        }
        if (sIdxTo) {
          oEltTabSearchP.innerHTML = n.toLocaleString() +
            ' // ' + aaSuggestions[0][2].toLocaleString() +
            ' ' + sIdxFrom + '..' + sIdxTo +
            ' // ' + sTabSearchPSetText()
        } else {
          oEltTabSearchP.innerHTML = n.toLocaleString() +
            ' // ' + aaSuggestions[0][2].toLocaleString() +
            ' ' + sIdxFrom +
            ' // ' + sTabSearchPSetText()
        }
        oEltTabSearchOl.innerHTML = sSuggestions
        fSSEvtPreview()
        if (sSuggestions.length > 0) {
          sLi = oEltTabSearchOl.getElementsByTagName('li')[0]
          //sLi.children[0].classList.add('clsClicked')
          oEltClicked = sLi.children[0]
        }
      } else {
        // else display part
        n = 0
        //console.log(new RegExp('^u\\+','i').test('U+0011')) // true
        sSearchInput = fSSEscapeRs(sSearchInput)
        for (i = 1; i < aaSuggestions.length; i++) {
          if (new RegExp('^' + sSearchInput, 'i').test(aaSuggestions[i][0])) {
            // IF n > 999 stop ?
            n = n + 1
            sSuggestions = sSuggestions +
              '<li><a class="clsPreview" href="' + sPathSite + sWorldview + '/' + // nnnFv
              aaSuggestions[i][1] + '">' +
              aaSuggestions[i][0]
            if (!document.getElementById('idTabCntSrchChk').checked) {
              if (n > 998) {
                sSuggestions = sSuggestions + '<li>...'
                break
              }
            }
          }
        }
        if (!document.getElementById('idTabCntSrchChk').checked) {
          if (n > 998) {
            if (sIdxTo) {
              oEltTabSearchP.innerHTML = n.toLocaleString() +
                'plus // ' + aaSuggestions[0][2].toLocaleString() +
                ' ' + sIdxFrom + '..' + sIdxTo +
                ' // ' + sTabSearchPSetText()
            } else {
              oEltTabSearchP.innerHTML = n.toLocaleString() +
                'plus // ' + aaSuggestions[0][2].toLocaleString() +
                ' ' + sIdxFrom +
                ' // ' + sTabSearchPSetText()
            }
          } else {
            if (sIdxTo) {
              oEltTabSearchP.innerHTML = n.toLocaleString() +
                ' // ' + aaSuggestions[0][2].toLocaleString() +
                ' ' + sIdxFrom + '..' + sIdxTo +
                ' // ' + sTabSearchPSetText()
            } else {
              oEltTabSearchP.innerHTML = n.toLocaleString() +
                ' // ' + aaSuggestions[0][2].toLocaleString() +
                ' ' + sIdxFrom +
                ' // ' + sTabSearchPSetText()
            }
          }
        } else {
          if (sIdxTo) {
            oEltTabSearchP.innerHTML = n.toLocaleString() +
              ' // ' + aaSuggestions[0][2].toLocaleString() +
              ' ' + sIdxFrom + '..' + sIdxTo +
              ' // ' + sTabSearchPSetText()
          } else {
            oEltTabSearchP.innerHTML = n.toLocaleString() +
              ' // ' + aaSuggestions[0][2].toLocaleString() +
              ' ' + sIdxFrom +
              ' // ' + sTabSearchPSetText()
          }
        }
        oEltTabSearchOl.innerHTML = sSuggestions
        fSSEvtPreview()
        if (sSuggestions.length > 0) {
          sLi = oEltTabSearchOl.getElementsByTagName('li')[0]
          //sLi.children[0].classList.add('clsClicked')
          oEltClicked = sLi.children[0]
        }
      }
    }
  }

  /**
   * DOING: adds preview-event on links in search-suggestions and
   *   adds its text on search-input
   */
  function fSSEvtPreview() {
    // clicking on TabCntSrchOl-links, first highlight
    Array.prototype.slice.call(document.querySelectorAll('#idTabCntSrchOl a')).forEach(function (oEltIn) {
      let sTxt = oEltIn.innerHTML
      if (sTxt.indexOf('!⇒') > 0) {
        // found main-name
        oEltIn.addEventListener('click', function (oEvtIn) {
          // don't link, set main-name as search-name, search for this.
          oEvtIn.preventDefault()
          oEltTabSearchIpt.value = sTxt.substring(sTxt.indexOf('!⇒') + 2)
          oEltTabSearchSlct.options[0].selected = true // main-name is English
          fSearchSuggest()
        })
      } else {
        fEvtLink(oEltIn)
        oEltIn.addEventListener('click', function () {
          oEltTabSearchIpt.value = sTxt
        })
      }
    })
  }

  /**
   * INPUT: a-search-name string
   * OUTPUT: the same string escaped (for '+' '.' '|' '(' '*')
   *   to use it as a-regexp without special chars.
   */
  function fSSEscapeRs(sIn) {
    return sIn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  }
  document.getElementById('idCnrMainInfoDiv').scrollTop = 0 //nnn
}

// on clsPreview-links add this event-listener
// Render a parsed element's contents into the preview WITHOUT re-parsing an
// HTML string in the live document. Clones nodes across from the detached doc.
let fPreviewSetNode = function (oNodeIn) {
  oEltCnrPreviewDiv.replaceChildren() // clear
  if (!oNodeIn) return
  const oSection = document.createElement('section')
  Array.prototype.forEach.call(oNodeIn.childNodes, function (oChild) {
    oSection.append(document.importNode(oChild, true))
  })
  oEltCnrPreviewDiv.append(oSection)
}

let fEvtPreview = function (oEvtIn, sContent) {
  let sLoc, sId1, sId2,
    nPx, nWh, nWw,
    oDoc
  sPreviewRefHref = '' // this is a-link-preview, not a '!@'-reference preview
  oEvtIn.preventDefault()
  oEvtIn.stopPropagation()
  nPx = oEvtIn.pageX
  nWh = window.innerHeight
  nWw = window.innerWidth
  if (oEvtIn.target.nodeName === 'IMG') {
    // links on img-elements
    sId1 = oEvtIn.target.parentNode.href
  } else {
    sId1 = oEvtIn.target.href
  }
  if (sId1.indexOf('#') > 0) {
    sId2 = sId1.substring(sId1.indexOf('#') + 1)
    sId1 = sId1.substring(0, sId1.indexOf('#'))
  }
  sLoc = location.href
  if (sLoc.indexOf('#') > 0) {
    sLoc = sLoc.substring(0, sLoc.indexOf('#'))
  }
  // internal-link
  if (sLoc === sId1) {
    fPreviewSetNode(document.getElementById(sId2))
  } else {
    oEltCnrPreviewDiv.replaceChildren()
    fetch(sId1)
    .then(response => response.text())
    .then(data => {
      oDoc = (new DOMParser()).parseFromString(data, 'text/html')
      if (sId2) {
        // IF #fragment url, display only this element.
        fPreviewSetNode(oDoc.getElementById(sId2))
      } else if (sId1.match(/(png|jpg|gif)$/)) {
        // IF link to a picture, display it, not its code.
        let oImg = new Image()
        let nIW, nIH
        const nPH = nWh * 0.4
        oImg.src = sId1
        oImg.addEventListener('load', function () {
          nIW = oImg.width
          nIH = oImg.height
          if (nIH > nPH) {
            nIW = (nIW * nPH) / nIH
            nIH = nPH
          }
          const oP = document.createElement('p')
          oP.className = 'clsCenter'
          const oImgEl = document.createElement('img')
          oImgEl.src = sId1
          oImgEl.width = nIW
          oImgEl.height = nIH
          oP.append(oImgEl)
          oEltCnrPreviewDiv.replaceChildren(oP)
        })
      } else {
        // whole page: adopt only <body>, dropping <head>/<script>
        fPreviewSetNode(oDoc.body)
      }
    })
    .catch(error => console.warn(error))
  }

  if (sContent) {
    oEltCnrPreviewDiv.style.top = (nWh / 2) - (nWh * 0.44 / 2) + 'px' // the height of popup is 44% of window
    if (nPx < nWw / 2) {
      oEltCnrPreviewDiv.style.left = (nWw / 2) + 9 + 'px'
    } else {
      oEltCnrPreviewDiv.style.left = 26 + 'px'
      oEltCnrPreviewDiv.style.width = (nWw / 2) + 'px'
    }
  } else {
    oEltCnrPreviewDiv.style.top = (nWh / 2) - (nWh * 0.74 / 2) + 'px' // the height of popup is 74% of window
    oEltCnrPreviewDiv.style.left = (nWw / 3) + 'px'
    oEltCnrPreviewDiv.style.width = 'auto'
  }
  oEltCnrPreviewDiv.style.display = 'block'
}

/**
 * created: {2013-07-17}
 * Returns a string html-ul-element that holds
 * the-toc-tree with the-headings of the-page.
 * <ul id="idTocTri" class="clsTreeUl">
 *   <li><a class="clsPreview" href="#idHeader">SynAgonism</a>
 *     <ul>
 *       <li><a href="#heading">heading</a><li>
 *       <li><a href="#heading">heading</a><li>
 *     </ul>
 *   <li>
 * </ul>
 */
let fTocTreeCreate = function () {
  let
    aElm = document.body.getElementsByTagName('*'),
    aHdng = [],
    nLvlThis, nLvlNext, nLvlPrev = 0, nLvlToc = 0, n, nJ,
    rHdng = /h\d/i,
    sUl = '', sHcnt, sHid, sHlvl,
    oElt

  for (n = 0; n < aElm.length; n += 1) {
    oElt = aElm[n]
    if (rHdng.test(oElt.nodeName)) {
      aHdng.push(oElt)
    }
    // and and the 'footer' element
    if (oElt.nodeName.match(/footer/i)) {
      aHdng.push(oElt)
    }
  }
  aElm = []

  // the first heading is the title of doc
  sHcnt = aHdng[0].innerHTML
  sHcnt = sHcnt.replace(/\n {4}<a class="clsHide" href=[^<]+<\/a>/, '')
  sHcnt = sHcnt.replace(/<br\/*>/g, ' ')
  sUl = '<ul id="idTocTri" class="clsTreeUl"><li><a class="clsPreview" href="#idHeader">' + sHcnt + '</a>'

  for (n = 1; n < aHdng.length; n += 1) {
    oElt = aHdng[n]
    // special footer case
    if (oElt.nodeName.match(/footer/i)) {
      nLvlThis = 1
      nLvlToc = 1
      sUl += '<li><a class="clsPreview" href="#idFooter">footer</a></li>'
      nLvlPrev = 1
      continue
    }
    nLvlThis = oElt.nodeName.substr(1, 1)
    if (nLvlThis > nLvlPrev) {
      sUl += '<ul>' // new list
      nLvlToc = 1 + parseInt(nLvlToc, 10)
    }
    sHid = oElt.id
    sHlvl = sHid.charAt(sHid.length - 1)
    sHid = sHid.replace(/(\w*)H\d/, '$1')
    // removes from heading the 'clsHide' content
    sHcnt = oElt.innerHTML
    // jslint regexp: true
    sHcnt = sHcnt.replace(/\n {4}<a class="clsHide" href=[^<]+<\/a>/, '')
    sHcnt = sHcnt.replace(/<[^>]+>/g, '')
    // jslint regexp: false
    sHcnt = sHcnt.replace(/<br\/*>/g, ' ')
    if (sHid === 'idComment') {
      sUl += '<li><a href="#' + sHid + '">' + sHcnt + '</a>'
    } else {
      sUl += '<li><a class="clsPreview" href="#' + sHid + '">' + sHcnt + '</a>'
    }
    if (aHdng[n + 1]) {
      nLvlNext = aHdng[n + 1].nodeName.substr(1, 1)
      if (aHdng[n + 1].nodeName.match(/footer/i)) {
        nLvlNext = 1
      }
      if (nLvlThis > nLvlNext) {
        nLvlToc = nLvlToc - nLvlNext
        for (nJ = 0; nJ < nLvlToc; nJ += 1) {
          sUl += '</li></ul></li>'
        }
        nLvlToc = nLvlNext
      }
      if (nLvlThis === nLvlNext) {
        sUl += '</li>'
      }
    }
    nLvlPrev = nLvlThis
  }
  sUl += '</li></ul></li></ul>'
  return sUl
}

/**
 * Highlights ONE item in toc-list
 */
let fTocTreeHighlightNode = function (oEltCnrMainInfoDiv, oElm) {
  // removes existing highlighting
  let
    aTocTriA = oEltCnrMainInfoDiv.getElementsByTagName('a'),
    n

  for (n = 0; n < aTocTriA.length; n += 1) {
    aTocTriA[n].classList.remove('clsTocTriHighlight')
  }
  oElm.classList.add('clsTocTriHighlight')
}

/**
 * Created: {2016-07-20}
 * Makes collapsible-trees, unordered-lists with clsTreeUl.
 */
let oTreeUl = (function () {
  let oTreeUl = {}

  /**
   * DOING: it creates one-clsTreeUl-list tree.
   * If no input, creates ALL lists of the-doc, trees.
   * PROBLEM: it does-not-work for one tree {2021-11-20}
   */
  oTreeUl.fTreeUlCreate = function (oUlIn) {
    // find all clsTreeUl-lists
    let
      aLi,
      aUl,
      aUlSub,
      n, n2,
      oEltI

    if (oUlIn) {
      aUl = [oUlIn]
    } else {
      aUl = document.querySelectorAll('.clsTreeUl')
    }

    for (n = 0; n < aUl.length; n++) {
      //if (!aUl[n].getElementsByClassName('clsFa')) {
      // add the-clsTreeUl to the-sub-lists
      let aSubul = aUl[n].getElementsByTagName('ul')
      if (aSubul.length >0 && !aSubul[0].className) {
        for (n2 = 0; n2 < aSubul.length; n2++) {
          aSubul[n2].className = 'clsTreeUl'
        }

        // on first li:
        // add node-image
        // add event-listener
        aLi = aUl[n].getElementsByTagName('li')
        for (n2 = 0; n2 < aLi.length; n2++) {
          aUlSub = aLi[n2].getElementsByTagName('ul')

          oEltI = document.createElement('i')
          oEltI.setAttribute('class', 'clsFa clsFaCircleCol')
          if (aUlSub.length === 0) {
            oEltI.setAttribute('class', 'clsFa clsFaCircle')
          } else {
            oEltI.addEventListener('click', fTreeUlListenerClickCreate(aLi[n2]))
          }
          aLi[n2].insertBefore(oEltI, aLi[n2].firstChild)

          // collapse the-lists within this listitem
          oTreeUl.fTreeUlToggleLi(aLi[n2])

          // first-level expand
          if (aLi[n2].parentNode.parentNode.nodeName !== 'LI') {
            oTreeUl.fTreeUlToggleLi(aLi[n2])
          }
        }
      }
    }
  }

  /**
   * Expands or Collapses an-input-listitem.
   *
   * @input {object} oEltLiIn The-listitem to toggle
   */
  oTreeUl.fTreeUlToggleLi = function (oEltLiIn) {
    let
      aUl,
      // determine whether to expand or collaple,
      bCollapsed = oEltLiIn.firstChild.className.indexOf('clsFaCircleExp') > -1,
      n,
      oEltLi

    // find uls of input li
    aUl = oEltLiIn.getElementsByTagName('ul')
    for (n = 0; n < aUl.length; n++) {
      // toggle display of first-level ul
      oEltLi = aUl[n]
      while (oEltLi.nodeName !== 'LI') {
        oEltLi = oEltLi.parentNode
      }
      if (oEltLi === oEltLiIn) {
        aUl[n].style.display = bCollapsed ? 'block' : 'none'
      }
    }

    if (aUl.length > 0) {
      if (bCollapsed) {
        if (oEltLiIn.firstChild.tagName === 'I') {
          oEltLiIn.firstChild.classList.remove('clsFaCircleExp')
          oEltLiIn.firstChild.classList.add('clsFaCircleCol')
        }
      } else {
        if (oEltLiIn.firstChild.tagName === 'I') {
          oEltLiIn.firstChild.classList.remove('clsFaCircleCol')
          oEltLiIn.firstChild.classList.add('clsFaCircleExp')
        }
      }
    }
  }

  /** Makes the display-style: none. */
  oTreeUl.fTreeUlCollapseAll = function (sIdTriIn) {
    let
      aSubnodes,
      aTriLi = document.getElementById(sIdTriIn).getElementsByTagName('li'),
      n

    for (n = 0; n < aTriLi.length; n += 1) {
      aSubnodes = aTriLi[n].getElementsByTagName('ul')
      if (aSubnodes.length > 0 && aSubnodes[0].style.display === 'block') {
        oTreeUl.fTreeUlToggleLi(aTriLi[n])
      }
    }
  }

  /** Makes the display-style: block. */
  oTreeUl.fTreeUlExpandAll = function (sIdTriIn) {
    let
      aSubnodes,
      aTriLi = document.getElementById(sIdTriIn).getElementsByTagName('li'),
      n

    for (n = 0; n < aTriLi.length; n += 1) {
      aSubnodes = aTriLi[n].getElementsByTagName('ul')
      if (aSubnodes.length > 0 && aSubnodes[0].style.display === 'none') {
        oTreeUl.fTreeUlToggleLi(aTriLi[n])
      }
    }
  }

  /** Expands Level-1 of treeUl with given id. */
  oTreeUl.fTreeUlExpandLevel1 = function (sIdTriIn) {
    let oTreeLi, oTreeLiUl

    oTreeLi = document.getElementById(sIdTriIn).getElementsByTagName('li')[0]
    /* expand the first ul-element */
    oTreeLiUl = oTreeLi.getElementsByTagName('ul')[0]
    if (oTreeLiUl.style.display === 'none') oTreeUl.fTreeUlToggleLi(oTreeLi)
  }

  /** Expands to Level-2 of treeUl with given id. */
  oTreeUl.fTreeUlExpandLevel2 = function (sIdTriIn) {
    let
      oTreeLi,
      oTreeLiUl

    // ul-trees have one li with 'title'
    oTreeLi = document.getElementById(sIdTriIn).getElementsByTagName('li')[0]
    // expand the first ul-element
    oTreeLiUl = oTreeLi.getElementsByTagName('ul')[0]
    if (oTreeLiUl && oTreeLiUl.style.display === 'none') oTreeUl.fTreeUlToggleLi(oTreeLi)
    // find sibling-li of ul
    oTreeLi = oTreeLiUl.getElementsByTagName('li')[0]
    while (oTreeLi) {
      oTreeLiUl = oTreeLi.getElementsByTagName('ul')[0]
      if (oTreeLiUl && oTreeLiUl.style.display === 'none') oTreeUl.fTreeUlToggleLi(oTreeLi)
      oTreeLi = oTreeLi.nextElementSibling
    }
  }

  /** Expands to Level-3 of treeUl with given id. */
  oTreeUl.fTreeUlExpandLevel3 = function (sIdTriIn) {
    let
      oTreeLi,
      oTreeLi2,
      oTreeLi3,
      oTreeLiUl,
      oTreeLiUl2,
      aTriLiUl2 = [],
      oTreeLiUl3,
      n

    // ul-trees have one li with 'title'
    oTreeLi = document.getElementById(sIdTriIn).getElementsByTagName('li')[0]
    // expand the first ul-element
    oTreeLiUl = oTreeLi.getElementsByTagName('ul')[0]
    if (oTreeLiUl.style.display === 'none') oTreeUl.fTreeUlToggleLi(oTreeLi)

    // find sibling-li of level-2
    oTreeLi2 = oTreeLiUl.getElementsByTagName('li')[0]
    while (oTreeLi2) {
      oTreeLiUl2 = oTreeLi2.getElementsByTagName('ul')[0]
      aTriLiUl2.push(oTreeLiUl2)
      if (oTreeLiUl2 && oTreeLiUl2.style.display === 'none') {oTreeUl.fTreeUlToggleLi(oTreeLi2)}
      oTreeLi2 = oTreeLi2.nextElementSibling
    }

    for (n = 0; n < aTriLiUl2.length; n += 1) {
      // find sibling-li of level-3
      oTreeLi3 = aTriLiUl2[n].getElementsByTagName('li')[0]
      while (oTreeLi3) {
        oTreeLiUl3 = oTreeLi3.getElementsByTagName('ul')[0]
        if (oTreeLiUl3 && oTreeLiUl3.style.display === 'none') oTreeUl.fTreeUlToggleLi(oTreeLi3)
        oTreeLi3 = oTreeLi3.nextElementSibling
      }
    }
  }

  /**
   * Expands all the parents ONLY, of an element with link to a heading.
   */
  oTreeUl.fTreeUlExpandParent = function (oEltAIn) {
    let oEltI, oEltUl

    oTreeUl.fTreeUlCollapseAll('idTocTri')
    // the parent of a-link-elm is li-elm with parent a ul-elm.
    oEltUl = oEltAIn.parentNode.parentNode
    while (oEltUl.tagName === 'UL') {
      oEltUl.style.display = 'block'
      // the parent is li-elm, its first-child is img
      oEltI = oEltUl.parentNode.firstChild
      if (oEltI.tagName === 'I' && oEltI.className.indexOf('clsFaCircleExp') > -1) {
        oEltI.classList.remove('clsFaCircleExp')
        oEltI.classList.add('clsFaCircleCol')
      }
      oEltUl = oEltUl.parentNode.parentNode
    }
  }

  /**
   * Returns a-click-listener that toggles the input listitem.
   *
   * @input {object} oEltLiIn The-listitem to toggle
   */
  function fTreeUlListenerClickCreate (oEltLiIn) {
    return function (oEvtIn) {
      let
        oEltI = oEvtIn.target,
        oEltLi = (oEvtIn.target.parentNode),
        sIcls = oEltI.className

      if (oEltLi === oEltLiIn) {
        oTreeUl.fTreeUlToggleLi(oEltLiIn)
      }
      if (sIcls.indexOf('clsFaCircleExp') > -1) {
        oEltI.classList.remove('clsFaCircleExp')
        oEltI.classList.add('clsFaCircleCol')
      } else if (sIcls.indexOf('clsFaCircleCol') > -1) {
        oEltI.classList.remove('clsFaCircleCol')
        oEltI.classList.add('clsFaCircleExp')
      }

/*
      // this code FIRST shows what we clicked and then expand|collapse
      if (sIcls.indexOf('clsTriClicked') > -1) {
        oEltClicked.classList.remove('clsTriClicked')
        oEltI.classList.remove('clsTriClicked')
        if (oEltLi === oEltLiIn) {
          oTreeUl.fTreeUlToggleLi(oEltLiIn)
        }
        if (sIcls.indexOf('clsFaCircleExp') > -1) {
          oEltI.classList.remove('clsFaCircleExp')
          oEltI.classList.add('clsFaCircleCol')
        } else if (sIcls.indexOf('clsFaCircleCol') > -1) {
          oEltI.classList.remove('clsFaCircleCol')
          oEltI.classList.add('clsFaCircleExp')
        }
      } else {
        oEltClicked.classList.remove('clsClicked', 'clsTtpShow', 'clsTriClicked')
        oEltClicked = oEltI
        oEltI.classList.add('clsTriClicked')
      }
*/
    }
  }

  return oTreeUl
})()

/**
 * DOING: reads the-config, site-menu, namidx.lagRoot files, if exist,
 * and creates the-containers of the-page.
 */
if (location.hostname !== '') {
  // no server, display only Toc
  sPathSite = location.origin + '/'
}

if (sPathSite) {
  // read configMcs
  await fetch(sPathSite + 'dirMcshmgr/configMcshapp.json') // nnn HitpConfig
  .then(response => response.json())
  .then(oConfig => {
    if (oConfig.nCfgPageinfoWidth) {
      nCfgPageinfoWidth = oConfig.nCfgPageinfoWidth
    }
    sPathSitemenu = sPathSite + 'configSite.html' // nnn
  })
  .catch(() => { sPathSite = 'error' })

  // read site-structure
  async function fFetchSiteMenu() {
    try {
      const oResponse = await fetch(sPathSitemenu)
      // only inject a-successful body: a-missing file is 404 on the-dev-server but 403 (forbidden)
      //   on some hosts; that 403 body must NOT become menu-content (it surfaced in the-TOC)
      if (oResponse.ok) sEltSitemenuUl = await oResponse.text()
    } catch (oErr) {
      sEltSitemenuUl = ''
    }
  }
  await fFetchSiteMenu()   // await so the site-menu is loaded before fContainersInsert renders it

  // read the per-worldview menu
  async function fFetchWorldviewApps() {
    try {
      const oResponse = await fetch(sPathSite + sWorldview + '/configWorldview.html')
      if (oResponse.ok) sEltWorldviewApps = await oResponse.text() // success only (not 403/other)
    } catch (oErr) {
      sEltWorldviewApps = ''
    }
  }
  await fFetchWorldviewApps()

  // read lagRoot
  await fetch(sPathSite + sWorldview + '/dirNamidx/namidx.lagRoot.json') // nnnFv
  .then(response => response.json())
  .then(data => aaNamidxfileRoot=data)
  .catch(error => console.warn(error))
}

fContainersInsert()
oTreeUl.fTreeUlCreate()
// IF on idMetaWebpage_path paragraph we have and the clsTocExpand
// then the toc expands-all
if (document.getElementById('idMetaWebpage_path')) {
  if (document.getElementById('idMetaWebpage_path').getAttribute('class') === 'clsTocExpand') {
    oTreeUl.fTreeUlExpandAll('idTocTri')
  }
}
if (location.hash) {
  location.href = location.hash
}
document.getElementById('idCnrMainContentDiv').focus()

// mcsh-visual extension
// VSCode extension visual-editor: load its edit-bridge only when
// embedded in the editor (URL flag ?mcshv=1). Never runs on the public site.
try {
  if (new URLSearchParams(location.search).has('mcshv') || sessionStorage.getItem('mcshvEdit')) {
    import('./mcsh-visual/src/mMcshVisual.js?v=' + Date.now())
      .then(function (m) { (m.fInitMcshv_bridge || m.default)() })   // module now exports an init; call it
      .catch(function (e) { console.error('mcshv bridge load failed:', e) })
  }
} catch (e) { /* ignore */ }

/**
 * DOING: creates object {file: index} from [[file,idx,quantity]]
 * INPUT: aIn = [['lagEngl01ei','A',1234]]
 * OUTPUT: {laEngl01ei:'A'}
 */
function fCreateOFile_Index(aIn) {
  let
    n,
    oOut = {}
  for (n = 0; n < aIn.length; n++) {
    if (!aIn[n][1].startsWith(';')) {
      // remove non index info
      oOut[aIn[n][0]] = aIn[n][1]
    }
  }
  return oOut
}

/**
 * INPUT: lagEngl01ei, lagElln01alfa
 * OUTPUT: site/dirMcsh/dirNamidx/dirLagEngl/namidx.lagEngl01ei.json
 */
function fFindNamidxfileFull(sIdxfileIn) {
  return sPathSite + sWorldview + '/dirNamidx/dirL' + sIdxfileIn.substring(1, 7) + // nnnFv and dirNamIdx
         '/namidx.' + sIdxfileIn + '.json'
}

/**
 * DOING: it finds the-namidx-json-file to search a-name-link
 * INPUT:
 *  - sNameIn: 'νύφη'
 *  - sLagIn: 'lagElln'
 *  - aaNamidxIdxIn: [["lagEngl01ei","A|a"]]
 * OUTPUT: ["lagElln15omikron_0","Ό|Ο|ο|ό"]
 */
async function fFindNamidxfile(sNameIn, sLagIn, aaNamidxIdxIn) {
  let
    aNamidxfile_IdxOut, // the-output Namidxfile-index info
    oNamidxfile_Idx,
    bRest = true,
    // if first-char of nameIn NOT in an-index in the-lag, then it is a-charREST in this lag
    sCharName,    // the-first char of nameIn
    sIndex,       // the-chars-of-index in the-Namidx-file
    sIdxFrom,
    sIdxTo,
    sNamidx,      // name of Namidx-file on which to store the-word
    sNamidxOut,
    sNamidxRest,  // name of Namidx-file with rest words on input-lag
    nCharName,
    nIdxFrom,
    nIdxTo,
    sNamidxRefFull

  // FIND Namidx-file
  // choose root-char or rest
  sCharName = sNameIn[0].substring(0,1)
  oNamidxfile_Idx = fCreateOFile_Index(aaNamidxIdxIn)
  // {lagEngl01ei:'A|a'}

  for (sNamidx in oNamidxfile_Idx) {
    if (sNamidx.startsWith(sLagIn)) {
      sIndex = oNamidxfile_Idx[sNamidx]

      if (sIndex.indexOf('..') < 0) {
        // index is a-set of chars 'B|b|'
        if (sIndex.indexOf(sCharName) >= 0) {
          // found Namidx-file
          bRest = false
          sNamidxOut = sNamidx
          aNamidxfile_IdxOut = [sNamidxOut, sIndex]
          break
        }
      } else {
        // index is a-sequence of chars 'C..D' or "26000..27000" or "αμ..β"
        // we are on a-reference or Chinese root reference
        let a = sIndex.split('..')
        sIdxFrom = a[0]
        sIdxTo = a[1]
        //IF indexes more than one, compare word, ELSE codepoints and first-word-char
        if (sIdxFrom.length > 1 || sIdxTo.length > 1) {
          if (sNameIn >= sIdxFrom && sNameIn < sIdxTo) {
            // found Namidx-file
            bRest = false
            sNamidxOut = sNamidx
            aNamidxfile_IdxOut = [sNamidxOut, sIndex]
            break
          }
        } else {
          //compare codepoints
          nCharName = sCharName.codePointAt()
          // if srch-char is a-supplement with surrogates (high 55296–56319), find it
          if (nCharName >= 55296 && nCharName <= 56319) {
            let sSupplement = String.fromCodePoint(sNameIn[0].charAt(0).charCodeAt(0),
                                                   sNameIn[0].charAt(1).charCodeAt(0))
            nCharName = sSupplement.codePointAt()
          }
          if (!Number.isInteger(Number(sIdxFrom))) {
            // it is char
            nIdxFrom = sIdxFrom.codePointAt()
          } else {
            // it is number
            nIdxFrom = Number(sIdxFrom)
          }
          if (!Number.isInteger(Number(sIdxTo))) {
            nIdxTo = sIdxTo.codePointAt()
          } else {
            nIdxTo = Number(sIdxTo)
          }
          //console.log(nIdxFrom+', '+nIdxTo)
          if (nCharName >= nIdxFrom && nCharName < nIdxTo) {
            // found Namidx-file
            bRest = false
            sNamidxOut = sNamidx
            aNamidxfile_IdxOut = [sNamidxOut, sIndex]
            break
          }
        }
      }
    }
    // in case where rest-file is reference ('_0')
    if (sNamidx.startsWith(sLagIn + '00'))
      sNamidxRest = sNamidx
  }
  if (bRest) {
    sNamidxOut = sNamidxRest
    aNamidxfile_IdxOut = [sNamidxOut, '']
  }

  // no Namidx-file matched this lag/first-char (eg a-wrong lag-token, or a-char outside every
  //   range and no rest-file): yield "no file" so the-caller gives no results, not a-crash
  if (!sNamidxOut) return ['', '']
  if (!sNamidxOut.endsWith('_0')) {
    aNamidxfile_IdxOut = [sNamidxOut, sIndex]
    //console.log(aNamidxfile_IdxOut)
    return aNamidxfile_IdxOut
  } else {
    sNamidxRefFull = fFindNamidxfileFull(sNamidxOut)
    const response = await fetch(sNamidxRefFull)
    const aJson = await response.json()
    return fFindNamidxfile(sNameIn, sLagIn, aJson)
  }
}

/**
 * DOING: it searches for a-name of a-language
 * INPUT: sNameIn, sLagIn=lagElln, 
 * OUTPUT: promise of array of name-link-array [[name, link]]
 */
async function fSearchName(sNameIn, sLagIn) {
  let
    aFile,
    aaOut = [],
    n

  aFile = await fFindNamidxfile(sNameIn, sLagIn, aaNamidxfileRoot)
  if (!aFile || !aFile[0]) return aaOut // no Namidx-file for this lag/char: no matches
  const oResp = await fetch(fFindNamidxfileFull(aFile[0]))
  const aJson = await oResp.json()
  for (n = 1; n < aJson.length; n++) {
    // it searches for names that begin win nameIn, case insensitive
    if (new RegExp('^' + sNameIn, 'i').test(aJson[n][0])){
      aaOut.push(aJson[n])
    }
  }
  return aaOut
}

// oEltClicked, sIdxfile, sIdxTo,  sIdxFrom, sQrslrAClk, sQrslrAClkLast
export {
  aaNamidxfileRoot, aaSuggestions, aVersion, ooFile_cnpt,
  bEdge, bFirefox,
  nCfgPageinfoWidth,
  fContainersInsert, fEvtPreview, fTocTreeCreate, fTocTreeHighlightNode, fSearchName,
  oEltCnrPreviewDiv, sEltSitemenuUl, oTreeUl,
  sPathSite, sPathSitemenu
}
