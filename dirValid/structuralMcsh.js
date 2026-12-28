/**
 * structural.js
 * Mcsh-concept consistency checks — fast, no AI needed.
 * Runs only on Mcsh-files; generic-Hitp structure (version, links, anchors, ids,
 * tag pairs…) is validated separately by structuralHitp.js (H-codes).
 *
 * Uses the data model from parser.js:
 *   oCnptFile → { sType, sPathFile, sNameFile, oSectOverview, aoCnptSect, aoPara,
 *             oSetId, aLinks, oMapIdLine, oMapLinkLine, nLineTitle }
 *   oSect → { sType, sNameId, sIdWhole_elmt, sNameTitle, nHeadingLevel, nDepth,
 *             aoPara, aoTitlePara, aName, aoName, aLinks }
 *   oPara → { sType, sNameId, sNameTitle, sText, aoName, aName, aLinks }
 *
 * types:
 * 🔴 ERROR
 * 🔶 WARN
 * 🔵 INFO
 * 
 * Checks (Mcsh-specific; Hitp-covered ones removed):
 * 
 *  MvreFile01_overview  CnptFile missing idOverview section
 * 
 *  MvrwSect01_description_miss  description:: is-missing (MvrwSect01..04: not a <section class="clsText"> or inside one)
 *  MvrwSect02_description_empty  description:: is empty (only placeholder "·")
 *  MvrwSect03_name_miss  name:: is-missing
 *  MvrwSect04_name_empty  name:: has zero valid Mcsh* entries
 * 
 *  MvreName01_duplicate_line  Duplicate name-line, in every McsLago (the-whole-line to the-comma) in the-worldview
 *  MvreName02_comma  a-name-line without a-comma or in the-middle: after the-comma all is a-comment
 *
 *  MvreId01_prefix_idX  every id="..." begins with "id" and then a-capital letter (ERROR)
 *  MvrwId01_char id_char: allowed only A-Z a-z 0-9 _ in id="..." or href="...#..."
 *  MvrwId02_suffix_dong "DOING of X" id does-not-end in "dong"
 *  MvrwId04_suffix_eval "evaluation of X" id does-not-end in "eval"
 *  MvrwId05_suffix_evog "evoluting of X" id does-not-end in "evog"
 *  MvrwId06_suffix_irsc "info-resource of X" id does-not-end in "irsc"
 *  MvrwId07_suffix_pntr "parent-tree::" id does-not-end in "pntr"
 *  MvrwId08_suffix_chtr "child-tree::" id does-not-end in "chtr"
 *  MvrwId09_suffix_wltr "whole-tree::" id does-not-end in "wltr"
 *  MvrwId10_suffix_prtr "part-tree::" id does-not-end in "prtr"
 *  MvrwId11_suffix_gntr "generic-tree::" id does-not-end in "gntr"
 *  MvrwId12_suffix_sptr "specific-tree::" id does-not-end in "sptr" (or sptrA, sptr2 of a-list)
 *  MvrwId13_suffix_srtr "structure of X" id does-not-end in "srtr"
 *
 *  MvreFmmn01_char a-formal-main-mind-name has ONLY English letters, digits and undersoce.
 *  MvrwFmmn01_Attrbase Fmmn of attributes begin with Attrbase of concept
 *             (Attrbase "McshEngl.B!Attrbase,"; attributes: its direct parts with a-Fmmn, "Y of X" and "X.Y");
 *             exempt: an-alias that begins with B ("McshEngl.Systsector!⇒sector_vs_system,") keeps its own
 *             Fmmn; SciX | DissX | RltnX need such an-alias; createMcsh fixes the-rest
 *  MvrwFmmn02_evolg the-Fmmn of "evoluting of X" ends in "Xevolg"
 *  MvrwFmmn03_eval the-Fmmn of "evaluation of X" ends in "Xevaln"
 *  MvrwFmmn04_doing the-Fmmn of "DOING of X" ends in "Xdoing"
 *  MvrwFmmn05_infrsc the-Fmmn of "info-resource of X" "Xinfrsc"
 *             infrsc_leaf: has only name X'info_resource
 *  MvrwFmmn06_srtr the-Fmmn of "structure of X" ends in "Xsrtr"
 *  MvrwFmmn07_Attrbase_line the-Attrbase "McshEngl.B!Attrbase!⇒M," is not the-3rd or 4-th
 *             (after "M!=I") or (after "M!@McshXxx" of a-file-concept),
 *             or is badly written
 *  MvrwFmmn08_need a-concept with attribute-sections has no Fmmn
 *             (attribute-sections: its direct parts "Y of X" | "X'Y", not trees, links, clsText;
 *             Fmmn: "descriptive!⇒Fmmn" "Fmmn!=descriptive")
 *  MvrwFmmn09_human the-formal-Fmmn of a-human is not "Humn" + birth-year + name
 *             (Humn1959Sinagu) | "HumnB" + year for BCE (HumnB0384Arst), or is missing
 *  MvrwFmmn10_attribute a-direct part-section of a-concept with Fmmn M is not
 *             "x of M" + name "M'x" or "M.x" + name "M.x" (specific)
 *             or "M//x" "M/x" "M;;x" "M;x" | "x//M" "x/M" "x;;M" "x;M" + the-same name (tree titles)
 *  MvrwFmmn11_line the-Fmmn is on the-FIRST line of name::, "M," alone, or
 *             "D!⇒M," first and "M!=D," second (D the-descriptive-name)
 *
 *  MvreHmmn01_char the-human--main-mind-name line is "McshEngl.I!Hmmn!⇒M," and I has
 *             only words joined with "-" (no ' . : ; / _, no space)
 *  MvrwHmmn02_line a-concept has at most ONE Hmmn line, it points to its own Fmmn M, and it is the-3rd
 *             name-line (after "M!=D" or "M!@McshXxx") or the-1st ("I!Hmmn!⇒M," + "M!=I,")
 *  MvrwHmmn03_unique an-Hmmn I is in ONE concept of the-worldview
 *
 *  MvrwName01_formal a-formal-name (X'Y, X.Y, X:Y, X;Y, X;;Y, X/Y, X//Y) of a-name:: or a-formal title
 *             has no space and no hyphen; fix: (X'a-b → X'a_b); dirUcd is not checked
 *
 *  MvrwGstr01_gnsp_then_spgn generic-G has specific-S (in G's "specific-tree::"),
 *             but S does NOT have G as generic (in its "generic-tree::", by nesting, or through its generic-chain)
 *  MvrwGstr02_spgn_then_gnsp specific-S has generic-G (in S's "generic-tree::"),
 *             but G does NOT list S in its "specific-tree::" and S is NOT a-part-section of G
 *             In "generic-tree::" only plain "===" groups hold generics; the-"=== label:" group
 *             (sibling-of-X:, att-tree-of-X:, inherited-from-att::) are NOT generics.
 *  MvrwGstr03_inherited_attr inherited-attributes are numbered-attributes; own attributes are numbered
 *             AFTER the-last number of the-inherited-attr-chain; a-chain-attribute can change its name
 *             but not its number; the-title "NN_x of M" is the-descriptive-name "M'NN_x" (inheritMcsh.mjs)
 *  MvrwGstr04_vicious_circle a-concept is its own generic through its generic-trees: X generic of Y and
 *             Y generic of X, X → Y → … → X, or X generic of X (a-generic as MvrwGstr01/02 read it)
 *
 *  MvrwMisc01_date  dates not in {YYYY-MM-DD} format
 */

import { fStripTags } from './parserMcsh.js';
import { fFindInheritAttr } from './inheritMcsh.mjs';
import moFs from 'fs';

const
  aVersion = [
    'structuralMcsh.js.0-97-0.2026-12-28: Immn renamed Hmmn (human--main-mind-name "I!Hmmn!⇒M"): MvreHmmn01_char, MvrwHmmn02_line, MvrwHmmn03_unique',
    'structuralMcsh.js.0-96-0.2026-12-27: MvreImmn01_char, MvrwImmn02_line, MvrwImmn03_unique (informal--main-mind-name "I!Immn!⇒M"); MvrwFmmn07_Attrbase_line accepts the-Immn line before it',
    'structuralMcsh.js.0-95-1.2026-12-25: fFindAttrDirect: a-section that contains the-concept is NOT its id-attribute (Mcsmpgrln.decoding_relation idMcsatt010 in idMcsatt010Map)',
    'structuralMcsh.js.0-95-0.2026-12-15: aCodeMcsh has MvreId01_prefix_idX (reportMcsh lists it, validatorMcsh one-file runs it)',
    'structuralMcsh.js.0-94-0.2026-12-15: MvrwFmmn11_line reads D of "M!=D" whole, NOT cut at a-"!" inside it (Mcsnotn.(!=)_translation)',
    'structuralMcsh.js.0-93-0.2026-12-15: MvrwFmmn10_attribute finds a-name with "!" in it (Mcsnotn.!@Id)',
    'structuralMcsh.js.0-92-0.2026-12-11: MvreId01_prefix_idX (ERROR): every id begins with "id" + a-capital',
    'structuralMcsh.js.0-91-1.2026-12-07: comments: the-closer "...entity:genericChain"',
    'structuralMcsh.js.0-91-0.2026-12-07: MvrwFmmn01_Attrbase skips a-specific of the-concept (a-name "M.x", M its Fmmn)',
    'structuralMcsh.js.0-90-0.2026-12-02: rule codes MvreMain01_Fmmn → MvreFmmn01_char, MvrwMainNN → MvrwFmmnNN; tags X_main → X_fmmn (evolg_evoluting_fmmn … human_fmmn)',
    'structuralMcsh.js.0-89-0.2026-12-02: Main → Fmmn in names (sFmmn, oMapFmmn, fCheckFmmnX …) and main-name → Fmmn in messages and comments',
    'structuralMcsh.js.0-88-0.2026-11-29: MvrwGstr04_vicious_circle: a-concept is NOT its own generic through its generic-trees',
    'structuralMcsh.js.0-87-0.2026-11-29: fGstrIndex exported (the-report of generic vicious-circles)',
    'structuralMcsh.js.0-86-0.2026-11-29: Mmn → Fmmn (formal main-mind-name): names, comments, messages (fFindFmmn, sFmmn, Fmmn_char, fmmn_attr)',
    'structuralMcsh.js.0-85-0.2026-11-29: sNameMainFrml → sNameMainMindFrml (parser 0-8-0)',
    'structuralMcsh.js.0-84-0.2026-11-28: an-item link "name!@File.last.html#id" (written form) is-read as "name!@File#id"',
    'structuralMcsh.js.0-83-0.2026-11-22: MvrwMain08_need: a-MISC-ATTRIBUTE section and its direct parts do NOT make the-whole need an-Mmn',
    'structuralMcsh.js.0-82-0.2026-11-22: MvrwMain09_human: a-person also by its generic (a-group of humans: Algonet\'human); HumnLastFirst (HumnNakaSato) without birth-year is right',
    'structuralMcsh.js.0-81-0.2026-11-22: MvrwMain09_human: "X.human" is a-person only when its main-name is Humn + year (NOT Ogsmlago.human!⇒Humnlago)',
    'structuralMcsh.js.0-80-0.2026-11-22: MvrwMain10 a-question title "M.x?" has the-name "M.x" (the-final "?" dropped)',
    'structuralMcsh.js.0-79-0.2026-11-19: MvrwMain10 a-new name is written "x (N)" (dropped like every "(…)"); "|" is "or" | content, NOT a-new name',
    'structuralMcsh.js.0-78-0.2026-11-19: MvrwMain10 title "x|N" (N the-new name): the-whole title is tried, then "x"',
    'structuralMcsh.js.0-77-0.2026-11-19: MvrwMain10 tree titles with M at either end: x//M (x part of whole M), x/M, x;;M, x;M',
    'structuralMcsh.js.0-76-0.2026-11-19: MvrwMain10 accepts tree titles M//x (whole), M/x (part), M;;x (parent), M;x (child) + the-same name; drops a-"|mmn" tail',
    'structuralMcsh.js.0-75-0.2026-11-19: MvrwMain10 drops a-"!={…}" of the-title whole ("millennium.3000!={2001..3000} of Enttevolg")',
    'structuralMcsh.js.0-74-0.2026-11-16: rule codes with their name (MvrwId13_suffix_srtr), aCodeMcsh, fCodeFull',
    'structuralMcsh.js.0-73-0.2026-11-16: MvrwId01 id_char (only A-Z a-z 0-9 _, ids and links), MvrwId03 removed',
    'structuralMcsh.js.0-72-0.2026-11-16: MvrwMain11 line: the-Mmn on the-first name-line (M, or D!⇒M then M!=D)',
    'structuralMcsh.js.0-71-0.2026-11-16: MvrwGstr03 inherited_attr (inheritMcsh.mjs fFindInheritAttr)',
    'structuralMcsh.js.0-61-0.2026-11-16: MvrwMain10 compares the-names like the-title, without (…) and {…}',
    'structuralMcsh.js.0-60-0.2026-11-16: fRefs reads every Mcsh file-stem (word-index pages McshWrdidxElln01alfa_1)',
    'structuralMcsh.js.0-59-0.2026-11-16: MvrwGstr01 names G by its specific-tree head "X.specific" (was "X:generic")',
    'structuralMcsh.js.0-70-0.2026-11-13: MvreMain01 Mmn_char (was Mmn_form): a-dot is not allowed, ONLY English letters, digits, _',
    'structuralMcsh.js.0-69-0.2026-11-13: MvrwMain05 infrsc_info_resource_leaf: a-main-name ONLY in a-section with subsections',
    'structuralMcsh.js.0-68-0.2026-11-12: MvrwName01 skips dirUcd; fFormalMvrwName01 exported for createMcsh',
    'structuralMcsh.js.0-67-0.2026-11-12: MvrwName01 formal: a-formal-name of name:: | a-formal title has no space, no hyphen',
    'structuralMcsh.js.0-66-0.2026-11-12: MvrwMain10 no longer checks a-small first letter of x (an-open issue); lexicon removed',
    'structuralMcsh.js.0-65-0.2026-11-12: MvrwMain10 keep-list: Html, Url keep their capital',
    'structuralMcsh.js.0-64-0.2026-11-12: MvrwMain10 flags a-capital x only when it is an-English word of lexiconEngl.txt (lexiconMcsh.mjs)',
    'structuralMcsh.js.0-63-0.2026-11-12: MvrwMain10 a-short name of up to 4 characters keeps its capital (Dapp)',
    'structuralMcsh.js.0-62-0.2026-11-11: MvrwMain10 skips the-Unicode char sections "char.…"',
    'structuralMcsh.js.0-61-0.2026-11-11: MvrwMain10 checks the-file-concept too (top sections, not idOverview|idMeta|idSupport)',
    'structuralMcsh.js.0-60-0.2026-11-11: MvrwMain10 attribute: "x of M" + M\'x | "M.x" + M.x',
    'structuralMcsh.js.0-59-0.2026-11-11: MvrwMain09 human_main: Humn + birth-year + name, HumnB + year for BCE',
    'structuralMcsh.js.0-58-0.2026-11-09: fFindAttrDirect: a-level-1 section is NOT an-id-attribute of a-level-1 concept (siblings: idRfrtgPrvgDrct, idRfrtgPrvgDrctN)',
    'structuralMcsh.js.0-57-0.2026-11-08: MvreMain01 Mmn_form: ONLY English letters, digits, _ .',
    'structuralMcsh.js.0-56-0.2026-11-08: MvreName02 name_comma; sNameFormal → sNameMainFrml (parser 0-6-1)',
    'structuralMcsh.js.0-55-0.2026-11-07: MvreMain01 Mmn_form: the-Mmn, English letters digits _ . with an-English start, an-other-language tail, no hyphen',
    'structuralMcsh.js.0-54-0.2026-11-07: fFindAttrDirect: the-direct attributes by title ("Y of N" | "N\'Y" | "N.Y", N a-name of the-concept) or id (idBasename), in the-whole file; MvrwMain01, MvrwMain08 use it',
    'structuralMcsh.js.0-53-0.2026-11-07: MvrwMain08 mmn_attr: a-concept with attribute-sections has an-Mmn',
    'structuralMcsh.js.0-52-0.2026-11-07: main-name is the-Mmn (main-mind-name) of the-parser, any McsLago; MvrwMain02-06 skip a-concept without Mmn',
    'structuralMcsh.js.0-51-0.2026-11-07: MvrwMain01 attributes: every direct part with a-main-name, specifics "X.Y" too; an-alias B… exempts',
    'structuralMcsh.js.0-50-0.2026-11-07: MvrwMain01 Attrbase',
    'structuralMcsh.js.0-49-0.2026-11-07: MvrwSect01..04 skip also the-clsText section itself, not only its parts',
    'structuralMcsh.js.0-48-0.2026-11-07: MvrwSect01..04 a-link section is also "X ( link!=Y )"',
    'structuralMcsh.js.0-47-0.2026-11-06: MvrwSect01..04 skip the-sections inside a <section class="clsText"> (a-displayed text)',
    'structuralMcsh.js.0-46-0.2026-11-06: MvrwMain02-06 a-genericSpecific main-name starts small: foodGingerevaln',
    'structuralMcsh.js.0-45-0.2026-11-05: MvrwGstr01 gnsp_then_spgn (G, S), MvrwGstr02 spgn_then_gnsp',
    'structuralMcsh.js.0-44-0.2026-11-04: faster: fFindCnpt once per file, MvrwMisc01 skips a-para without {',
    'structuralMcsh.js.0-43-0.2026-11-04: fRunChecksMcsh aCodeIn: only the-checks of these rules',
    'structuralMcsh.js.0-42-0.2026-11-04: MvrwSect01..04 check also the-sections without valid names',
    'structuralMcsh.js.0-41-0.2026-11-01: code change to Mvrw or Mvre',
    'structuralMcsh.js.0-40-0.2026-10-31: generic-tree names X:generic (was X_Gntr)',
    'structuralMcsh.js.0-39-0.2026-10-29: MvrwMain07 attrbase_line',
    'structuralMcsh.js.0-38-0.2026-10-28: MvrwMain03 evaluation → Xevaln, evaluating → Xevalg',
    'structuralMcsh.js.0-37-0.2026-10-28: rules MvrlMnnm01..06 renamed MvreMain01..06',
    'structuralMcsh.js.0-36-0.2026-10-27: MvrwMain06 srtr_structure_main',
    'structuralMcsh.js.0-35-0.2026-10-26: MvrwMain05 infrsc_info_resource_main',
    'structuralMcsh.js.0-34-0.2026-10-26: MvrwMain04 doing_DOING_main; no apostrophe before the-suffix',
    'structuralMcsh.js.0-33-0.2026-10-26: MvrwMain03 evalg_evaluating_main, fCheckMainNameSuffix shared',
    'structuralMcsh.js.0-32-0.2026-10-26: MvrwMain02 main-name starts with a-capital letter',
    'structuralMcsh.js.0-31-0.2026-10-26: MvrwMain02 evolg_evoluting_main',
    'structuralMcsh.js.0-30-0.2026-10-24: generic-tree:: "=== label:" groups are NOT generics (MvrwGstr01/02)',
    'structuralMcsh.js.0-29-0.2026-10-24: MvrwId13 srtr_structure_suffix',
    'structuralMcsh.js.0-28-0.2026-10-24: MvreMain01 no-hyphen, main-names with underscores',
    'structuralMcsh.js.0-27-0.2026-10-22: MvrwGstr02 generic_has_specific, fGstrIndex shared',
    'structuralMcsh.js.0-26-0.2026-10-20: MvrwGstr01 specific_has_generic',
    'structuralMcsh.js.0-25-0.2026-10-19: MvrwId12 sptr_specific_tree_suffix, fCheckIdParaSuffix rEndIn',
    'structuralMcsh.js.0-24-0.2026-10-19: MvrwId11 gntr_generic_tree_suffix',
    'structuralMcsh.js.0-23-0.2026-10-19: MvrwId10 prtr_part_tree_suffix',
    'structuralMcsh.js.0-22-0.2026-10-19: MvrwId09 wltr_whole_tree_suffix',
    'structuralMcsh.js.0-21-0.2026-10-19: MvrwId08 chtr_child_tree_suffix',
    'structuralMcsh.js.0-20-0.2026-10-19: MvrwId07 pntr_parent_tree_suffix, fCheckIdParaSuffix',
    'structuralMcsh.js.0-19-0.2026-10-19: MvrwId06 irsc_info_resource_suffix',
    'structuralMcsh.js.0-18-0.2026-10-19: MvrwId05 evog_evoluting_suffix',
    'structuralMcsh.js.0-17-0.2026-10-19: MvrwId04 eval_evaluation_suffix, fCheckIdSuffix shared with MvrwId02',
    'structuralMcsh.js.0-16-0.2026-10-19: MvrwId03 space_in_id',
    'structuralMcsh.js.0-15-0.2026-10-19: MvrwId02 dong_DOING_suffix',
    'structuralMcsh.js.0-14-0.2026-10-19: MvrwId01 non-english-letters',
    'structuralMcsh.js.0-13-0.2026-10-09: renaming',
    'structuralMcsh.js.0-12-0.2026-10-04: fRunChecksMcsh bQuietIn, for reportMcsh.mjs',
    'structuralMcsh.js.0-11-0.2026-10-04: MvreFile01 tells missing from unclosed idOverview',
    'structuralMcsh.js.0-10-0.2026-10-03: fFindIdElmt removed, every cnpt has sNameId',
    'structuralMcsh.js.0-9-0.2026-10-03: MvreName01 checks every McsLago, not only Engl',
    'structuralMcsh.js.0-8-0.2026-10-03: MvreName01 keys the-whole-name-line',
    'structuralMcsh.js.0-7-0.2026-10-02: MvreName01 sees CnptFile-names and duplicates',
    'structuralMcsh.js.0-6-0.2026-10-02: parserMcsh-model (ooIdRelaCnpt, aoTitlePara)',
    'structural.js.0-5-0.2026-10-01: MvrwMisc01 per-token, set-notation not a date',
    'structural.js.0-4-0.2026-09-05: Mcsh-only (S→M), Hitp checks removed',
    'structural.js.0-3-0.2026-09-04: naming convention',
    'structural.js.0-2-0.2026-05-02: DATE not TeX',
    'structural.js.0-1-0.2026-04-27: creation'
  ]

// ─── helpers ──────────────────────────────────────────────────────────────────

function fIssue(sLevel, sCode, sNameFile, oSectOrNull, sMessage, nLine = null) {
  return {
    sLevel,
    sCode,
    sNameFile,
    sConcept: oSectOrNull?.sNameTitle ?? null,
    sIdConcept: oSectOrNull?.sNameId ?? null,
    nLine,
    sMessage,
  };
}

/**
 * DOING: finds the-concepts of a-file, the-CnptSect and CnptPara of ooIdRelaCnpt.
 * INPUT: one CnptFile-object and the-sType wanted, '' for both.
 * OUTPUT: array of concept-objects, each with its sNameIdRela as sIdCnpt.
 *   Made ONCE per file and type (oMapCnptOfFile), the-checks only read them; frozen,
 *   so no check can change what the-next check sees.
 */
// the-Mcsh rules: code + name. A-short code (MvrwId13) still selects its rule (fCodeFull).
const aCodeMcsh = [
  'MvreFile01_overview',
  'MvreFmmn01_char',
  'MvreHmmn01_char',
  'MvreId01_prefix_idX',
  'MvreName01_duplicate_line',
  'MvreName02_comma',
  'MvrwGstr01_gnsp_then_spgn',
  'MvrwGstr02_spgn_then_gnsp',
  'MvrwGstr03_inherited_attr',
  'MvrwGstr04_vicious_circle',
  'MvrwId01_char',
  'MvrwId02_suffix_dong',
  'MvrwId04_suffix_eval',
  'MvrwId05_suffix_evog',
  'MvrwId06_suffix_irsc',
  'MvrwId07_suffix_pntr',
  'MvrwId08_suffix_chtr',
  'MvrwId09_suffix_wltr',
  'MvrwId10_suffix_prtr',
  'MvrwId11_suffix_gntr',
  'MvrwId12_suffix_sptr',
  'MvrwId13_suffix_srtr',
  'MvrwFmmn01_Attrbase',
  'MvrwFmmn02_evolg',
  'MvrwFmmn03_eval',
  'MvrwFmmn04_doing',
  'MvrwFmmn05_infrsc',
  'MvrwFmmn06_srtr',
  'MvrwFmmn07_Attrbase_line',
  'MvrwFmmn08_need',
  'MvrwFmmn09_human',
  'MvrwFmmn10_attribute',
  'MvrwFmmn11_line',
  'MvrwHmmn02_line',
  'MvrwHmmn03_unique',
  'MvrwMisc01_date',
  'MvrwName01_formal',
  'MvrwSect01_description_miss',
  'MvrwSect02_description_empty',
  'MvrwSect03_name_miss',
  'MvrwSect04_name_empty'
];

/**
 * OUTPUT: the-full code of a-short one: MvrwId13 → MvrwId13_suffix_srtr; a-full code or a-Hitp
 *   code (Hvre01) as it is.
 */
function fCodeFull(sCodeIn) {
  const sCode = String(sCodeIn ?? '').trim();
  return aCodeMcsh.find(sFull => sFull === sCode || sFull.startsWith(sCode + '_')) ?? sCode;
}

const oMapCnptOfFile = new WeakMap();   // oCnptFile → { sTypeIn: aoCnpt }
function fFindCnpt(oCnptFile, sTypeIn = '') {
  let ooByType = oMapCnptOfFile.get(oCnptFile);
  if (!ooByType) { ooByType = {}; oMapCnptOfFile.set(oCnptFile, ooByType); }
  if (ooByType[sTypeIn]) return ooByType[sTypeIn];
  const aoCnpt = [];
  for (const [sIdCnpt, oCnpt] of Object.entries(oCnptFile.ooIdRelaCnpt ?? {})) {
    if (sTypeIn !== '' && oCnpt.sType !== sTypeIn) continue;
    aoCnpt.push(Object.freeze({ ...oCnpt, sIdCnpt }));
  }
  ooByType[sTypeIn] = Object.freeze(aoCnpt);
  return ooByType[sTypeIn];
}

/**
 * DOING: finds the-para of a-concept with the-given title, aoTitlePara is an-ARRAY
 *   of {sNameTitle, sPara}, so a-title can hold more than one para.
 * OUTPUT: array of para-objects [{sNameTitle, sPara}].
 */
function fFindParaAll(oCnptIn, sNameTitleIn) {
  return (oCnptIn.aoTitlePara ?? []).filter(oPara => oPara.sNameTitle === sNameTitleIn);
}

/**
 * OUTPUT: the-plain-text of a-para, the-sPara is raw-HTML.
 */
function fFindParaText(oParaIn) {
  return fStripTags(oParaIn.sPara ?? '');
}

/**
 * OUTPUT: the-count of McsLago-names of a-concept, over all its McsLago.
 *   aoName holds every name-line, so a-name written twice counts twice.
 */
function fCountName(oCnptIn) {
  let nName = 0;
  for (const oLago of Object.values(oCnptIn.ooNameLago ?? {})) {
    nName += (oLago.aoName ?? []).length;
  }
  return nName;
}

/**
 * DOING: the-CnptFile is a-concept too: its names are in the name::-para of
 *   idOverview, NOT in ooIdRelaCnpt, so we build a-concept-object for it.
 * OUTPUT: one concept-like object of the-file itself.
 */
function fFindCnptOfFile(oCnptFile) {
  const oParaName = (oCnptFile.aoTitlePara ?? []).find(oPara => oPara.sNameTitle === 'name');
  return {
    sType: 'CnptFile',
    ooNameLago: oCnptFile.ooNameLago,
    sNameMainMindFrml: oCnptFile.sNameMainMindFrml,
    sNameTitle: oCnptFile.sNameTitle,
    sNameId: oParaName?.sNameId ?? 'idOverview'
  };
}

/** Build a map: sName → [{ sNameFile, sNameId, sTitle }] for duplicate detection */
function fBuildMapName(aoCnptFile) {
  const oMap = new Map();
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    // the-names of the-CnptFile, the-CnptSect and the-CnptPara, in EVERY McsLago.
    // aoName keeps the-duplicates of one name::-para, which the-aNoun|aVerb|...
    // arrays deduplicate away.
    for (const oCnpt of [fFindCnptOfFile(oCnptFile), ...fFindCnpt(oCnptFile)]) {
      for (const oLago of Object.values(oCnpt.ooNameLago ?? {})) {
        for (const oName of oLago.aoName ?? []) {
          // the-key is the-WHOLE name-line to the-comma WITH its McsLago:
          // "McshEngl.young!~adjeEngl:animal", so "young" and
          // "young!~adjeEngl:animal" are NOT duplicates, and the-same text in
          // two McsLago (McshElln. and McshElla.) is NOT a-duplicate either.
          const sKey = 'Mcsh' + oName.sLago + '.' + oName.sNameFull;
          if (!oMap.has(sKey)) oMap.set(sKey, []);
          oMap.get(sKey).push({
            sNameFile: oCnptFile.sNameFile, sNameId: oCnpt.sNameId,
            sTitle: oCnpt.sNameTitle
          });
        }
      }
    }
  }
  return oMap;
}

// ─── individual checks ────────────────────────────────────────────────────────

// 🔴 MvreFile01_overview  CnptFile missing idOverview section
//   two causes, two messages: the-file has NO id="idOverview", or it HAS the-id
//   but the-parser could-not read a-section from IT (an-unclosed <section>).
function fCheckCnptFile(aoCnptFile) {
  const aoIssue = [];
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) {
      // the-file could-not be read: it has no concepts at all, we report it once.
      aoIssue.push(fIssue('ERROR', 'Mvrl00', oCnptFile.sNameFile ?? oCnptFile.sNameIdRela, null,
        `File could not be read: ${oCnptFile.sError}`));
      continue;
    }
    if (!oCnptFile.sOverview) {
      const nLineOverview = oCnptFile.oMapIdLine?.get('idOverview') ?? null;
      if (nLineOverview !== null) {
        // the-id is there, but the-parser could-not read a-section: it is not closed
        aoIssue.push(fIssue('ERROR', 'MvreFile01_overview', oCnptFile.sNameFile, null,
          `id="idOverview" is NOT a-closed <section> — the-parser can-not read IT, see Hitp09`,
          nLineOverview));
      } else {
        aoIssue.push(fIssue('ERROR', 'MvreFile01_overview', oCnptFile.sNameFile, null,
          `File has no <section id="idOverview"> — CnptFile identity section is missing`));
      }
    }
  }
  return aoIssue;
}

// a-link section, a-concept described in another place: its heading ends in "(link)",
//   "( link!=animal )", "( Link )", or ends in the-word link: "X link", "X link,", "X link )"
//   (MvrwSect01..04 skip it)
const rSectLink = /\(\s*link\b[^)]*\)|\blink[\s,)]*$/i;

/**
 * OUTPUT: the-sections the-MvrwSect rules check: the-CnptSect AND the-sections without
 *   valid names (parserMcsh aoSectNoName), else a-section without name:: is never seen.
 *   A-section without names counts only INSIDE a-named whole: its whole is the-file or
 *   a-CnptSect, or a-sibling is a-CnptSect. So the-parts of a-quoted document (law
 *   Articles in an-unnamed Chapter, white-paper sections) are not reported.
 *   A-displayed text (<section class="clsText">: law, white-paper, charter, quoted article)
 *   is not checked, the-clsText section itself AND every section inside it: the-text is
 *   shown as it is.
 */
function fFindSectAll(oCnptFile) {
  const aoCnptSect = fFindCnpt(oCnptFile, 'CnptSect');
  const oSetIdNamed = new Set(aoCnptSect.map(oSect => oSect.sNameId));
  const oSetIdWholeOfNamed = new Set(aoCnptSect.map(oSect => oSect.sIdWhole_elmt ?? null));
  const aoSectNoName = (oCnptFile.aoSectNoName ?? []).filter(oSect => {
    const sIdWhole = oSect.sIdWhole_elmt ?? null;
    return sIdWhole === null || oSetIdNamed.has(sIdWhole) || oSetIdWholeOfNamed.has(sIdWhole);
  });
  const aoSect = [...aoCnptSect, ...aoSectNoName];
  if (!(oCnptFile.aoRaw_sect ?? []).some(oRaw => /^<section\b[^>]*\bclsText\b/.test(oRaw.sRawHtml ?? ''))) return aoSect;
  // id → its whole id, and the-ids of the-clsText sections
  const oMapIdWhole = new Map();
  const oSetIdText = new Set();
  for (const oRaw of oCnptFile.aoRaw_sect) {
    if (!oRaw.sNameId) continue;
    oMapIdWhole.set(oRaw.sNameId, oRaw.sIdWhole_elmt ?? null);
    if (/^<section\b[^>]*\bclass="[^"]*\bclsText\b/.test(oRaw.sRawHtml ?? '')) oSetIdText.add(oRaw.sNameId);
  }
  // the-section itself or one of its wholes is clsText
  const fInText = sIdIn => {
    for (let sId = sIdIn, nGuard = 0; sId && nGuard < 64; sId = oMapIdWhole.get(sId), nGuard++) {
      if (oSetIdText.has(sId)) return true;
    }
    return false;
  };
  return aoSect.filter(oSect => !fInText(oSect.sNameId));
}

// 🔶 [MvrwSect01_description_miss] CnptSect  has no description::-paragraph
// 🔶 [MvrwSect02_description_empty] CnptSect  has an empty/placeholder description:: (only "·" or "×")
function fCheckDescription(aoCnptFile) {
  const aoIssue = [];
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    for (const oSect of fFindSectAll(oCnptFile)) {
      if (rSectLink.test(oSect.sNameTitle ?? '')) continue;   // a-link section: "X (link)", "X ( link!=Y )"
      const aoParaDesc = fFindParaAll(oSect, 'description');
      if (aoParaDesc.length === 0) {
        aoIssue.push(fIssue('WARN', 'MvrwSect01_description_miss', oCnptFile.sNameFile, oSect,
          `CnptSect "${oSect.sNameTitle}" (${oSect.sNameId}) has no description::-paragraph`,
          oCnptFile.oMapIdLine.get(oSect.sNameId) ?? null));
        continue;
      }
      // Check for empty/placeholder description (just "·" or whitespace)
      for (const oPara of aoParaDesc) {
        const sContent = fFindParaText(oPara)
          .replace(/^description::\s*/i, '')
          .replace(/[·\s×]/g, '')
          .trim();
        if (sContent.length === 0) {
          aoIssue.push(fIssue('WARN', 'MvrwSect02_description_empty', oCnptFile.sNameFile, oSect,
            `CnptSect "${oSect.sNameTitle}" (${oSect.sNameId}) has an empty/placeholder description:: (only "·" or "×")`,
            oCnptFile.oMapIdLine.get(oSect.sNameId) ?? null));
        }
      }
    }
  }
  return aoIssue;
}

// 🔶 [MvrwSect03_name_miss] CnptSect  has no name::-paragraph
// 🔶 [MvrwSect04_name_empty] CnptSect  name::-paragraph has no valid Mcsh* entries
function fCheckName(aoCnptFile) {
  const aoIssue = [];
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    for (const oSect of fFindSectAll(oCnptFile)) {
      if (rSectLink.test(oSect.sNameTitle ?? '')) continue;   // a-link section: "X (link)", "X ( link!=Y )"
      if (fFindParaAll(oSect, 'name').length === 0) {
        // a-section without name:: (aoSectNoName): a-CnptSect always has names
        aoIssue.push(fIssue('WARN', 'MvrwSect03_name_miss', oCnptFile.sNameFile, oSect,
          `CnptSect "${oSect.sNameTitle}" (${oSect.sNameId}) has no name::-paragraph`,
          oCnptFile.oMapIdLine.get(oSect.sNameId) ?? null));
      } else if (fCountName(oSect) === 0) {
        aoIssue.push(fIssue('WARN', 'MvrwSect04_name_empty', oCnptFile.sNameFile, oSect,
          `CnptSect "${oSect.sNameTitle}" (${oSect.sNameId}) name::-paragraph has no valid Mcsh* entries`,
          oCnptFile.oMapIdLine.get(oSect.sNameId) ?? null));
      }
    }
  }
  return aoIssue;
}

// 🔴 [MvreName01_duplicate_line] Duplicated names:
function fCheckDuplicateName(aoCnptFile) {
  const aoIssue = [];
  const oMapName = fBuildMapName(aoCnptFile);
  const oMapFileByName = new Map(aoCnptFile.map(oCnptFile => [oCnptFile.sNameFile, oCnptFile]));
  for (const [sNameFull, aoOccur] of oMapName) {
    if (aoOccur.length > 1) {
      const aLoc = aoOccur.map(oOccur => `${oOccur.sNameFile}#${oOccur.sNameId}`);
      const oSetLoc = new Set(aLoc);
      // all occurrences in ONE place: the-name-line is written more than once in one para
      const sLoc = oSetLoc.size === 1
        ? `appears ${aoOccur.length} times in ${aLoc[0]}`
        : `appears in: ${aLoc.join(', ')}`;
      // Report once per duplicate group, at the second occurrence's line
      const oOcc = aoOccur[1];
      const nLine = oMapFileByName.get(oOcc.sNameFile)?.oMapIdLine.get(oOcc.sNameId) ?? null;
      aoIssue.push(fIssue('ERROR', 'MvreName01_duplicate_line', oOcc.sNameFile, null,
        `Duplicate name-line "${sNameFull}" ${sLoc}`, nLine));
    }
  }
  return aoIssue;
}

// 🔴 [MvreName02_comma] name_comma: a-name-line "<br>* McshLago.name!notations," ENDS its name with a-comma;
//   a-name has no comma in it; after the-comma, everything in the-line is a-comment.
//   ERROR: a-name-line without a-comma: createMcsh --namecomma adds it at the-end.
//   WARN:  a-comma in the-middle: after the-first comma comes a-notation, a-letter, a-digit, a-"-"
//   or another comma ("food.060_rice,!⇒foodRice"): the-rest is read as a-comment, by hand.
const rNameLineStart = /^\s*<br>\*\s*Mcsh[A-Z][a-z]{3}\./;
const rNameCommaMid = /^\s*<br>\*\s*Mcsh[A-Z][a-z]{3}\.[^,]*,(?=[!,\-\p{L}\p{N}])/u;
function fCheckNameComma(aoCnptFile) {
  const aoIssue = [];
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError || !oCnptFile.sNameIdAbso) continue;
    let sRaw;
    try { sRaw = moFs.readFileSync(oCnptFile.sNameIdAbso, 'utf8'); } catch { continue; }
    sRaw.split('\n').forEach((sLine, nL) => {
      if (!rNameLineStart.test(sLine)) return;
      if (!sLine.includes(',')) {
        aoIssue.push(fIssue('ERROR', 'MvreName02_comma', oCnptFile.sNameFile, null,
          `name_comma: name-line "${sLine.trim().replace(/^<br>\*\s*/, '')}" has no comma at its end`, nL + 1));
      } else if (rNameCommaMid.test(sLine)) {
        aoIssue.push(fIssue('WARN', 'MvreName02_comma', oCnptFile.sNameFile, null,
          `name_comma: name-line "${sLine.trim().replace(/^<br>\*\s*/, '')}" has a-comma in the-middle: after it all is a-comment`, nL + 1));
      }
    });
  }
  return aoIssue;
}

/** true when a brace token is *meant* to be a date: hyphen-joined numeric groups whose
 *  first group is a year — 4 digits, or 3+ digits when more groups follow, so the typo
 *  {202-03-28} is still caught.  Set notation and plain numbers — {1, 2}, {2}, {32},
 *  {525}, {-1} — are not dates and are not judged. */
function fIsDateCandidate(sTok) {
  const sIn = sTok.slice(1, -1);              // drop the braces
  if (!/^\d[\d-]*$/.test(sIn)) return false;  // digits+hyphens only, never leading '-'
  const aGroup = sIn.split('-');
  const nDigitYear = aGroup[0].length;
  return nDigitYear === 4 || (nDigitYear >= 3 && aGroup.length > 1);
}

// 🔶 [MvrwMisc01_date] DATE "{2022-4-27}" has NO {YYYY-MM-DD} format, judged per {token}, not per line
function fCheckDate(aoCnptFile) {
  const aoIssue = [];
  const rDateGood = /^\{\d{4}(?:-\d{2}(?:-\d{2})?)?\}$/;
  const rTex      = /\\\([\s\S]*?\\\)/g;   // inline-TeX spans hold math, never dates
  const rBrace    = /\{[^{}]*\}/g;
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    for (const oSect of fFindCnpt(oCnptFile, 'CnptSect')) {
      for (const oPara of oSect.aoTitlePara ?? []) {
        // a-date is "{..}": a-para without "{" has none, no need to strip its tags
        if ((oPara.sPara ?? '').indexOf('{') === -1) continue;
        for (const sLine of fFindParaText(oPara).split('\n')) {
          const oSetTokBad = new Set();       // one issue per distinct token on the line
          for (const [sTok] of sLine.replace(rTex, ' ').matchAll(rBrace)) {
            if (fIsDateCandidate(sTok) && !rDateGood.test(sTok)) oSetTokBad.add(sTok);
          }
          for (const sTok of oSetTokBad) {
            aoIssue.push(fIssue('WARN', 'MvrwMisc01_date', oCnptFile.sNameFile, oSect,
              `DATE "${sTok}" has NO {YYYY-MM-DD} format in line: "${sLine.trim()}" in file: "${oCnptFile.sNameFile}"`,
              oCnptFile.oMapIdLine.get(oSect.sNameId) ?? null));
          }
        }
      }
    }
  }
  return aoIssue;
}

// 🔴 [MvreId01_prefix_idX] prefix_idX: every id="..." begins with "id" and then a-capital
//   letter (idOverview, idLHmnm…, idTch…): NOT "cptBdy…", "iidChar…", "IdLCmpr…", "idatt004".
function fCheckIdPrefix(aoCnptFile) {
  const aoIssue = [];
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    for (const [sId, nLine] of oCnptFile.oMapIdLine ?? []) {
      if (/^id[A-Z]/.test(sId)) continue;
      aoIssue.push(fIssue('ERROR', 'MvreId01_prefix_idX', oCnptFile.sNameFile, null,
        `prefix_idX: id="${sId}" does NOT begin with "id" + a-capital letter`, nLine));
    }
  }
  return aoIssue;
}

// 🔶 [MvrwId01_char] id_char: an-id="..." or the-#id of a-link href="...#..." (NOT http) has
//   a-character outside A-Z a-z 0-9 _ (a-dash, a-space, Greek Η, é, ', . ...).
//   a-Greek Η looks like a-Latin H, but it is another id, so links to IT break silently.
function fCheckIdChar(aoCnptFile) {
  const aoIssue = [];
  const rCharNo = /[^A-Za-z0-9_]/g;
  const fShow = aChar => [...new Set(aChar)].map(sC => /\s/.test(sC) ? 'SPACE' : sC).join('');
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    for (const [sId, nLine] of oCnptFile.oMapIdLine ?? []) {
      const aChar = sId.match(rCharNo);
      if (aChar) aoIssue.push(fIssue('WARN', 'MvrwId01_char', oCnptFile.sNameFile, null,
        `id_char: [${fShow(aChar)}] in id="${sId}", only A-Z a-z 0-9 _`, nLine));
    }
    for (const [sId, nLine] of oCnptFile.oMapLinkLine ?? []) {
      const aChar = sId.match(rCharNo);
      if (aChar) aoIssue.push(fIssue('WARN', 'MvrwId01_char', oCnptFile.sNameFile, null,
        `id_char: [${fShow(aChar)}] in href="#${sId}", only A-Z a-z 0-9 _`, nLine));
    }
  }
  return aoIssue;
}

/**
 * DOING: the-id of an-attribute-CnptSect titled "<sTitle> of X" (with or without
 *   "NN_") or "X'<sTitle>" must end in sSuffix.
 *   "<sTitle>.X" (a-specific) and "GENERIC-SPECIFIC-TREE of X'<sTitle>" are NOT judged.
 * OUTPUT: array of WARN-issues with code sCode.
 */
function fCheckIdSuffix(aoCnptFile, sCode, sNameRule, sTitle, sSuffix) {
  const aoIssue = [];
  const rTitle = new RegExp(`^(\\d+_)?${sTitle} of |^[^\\s.']+'${sTitle}$`, 'i');
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    for (const oSect of fFindCnpt(oCnptFile, 'CnptSect')) {
      if (!rTitle.test((oSect.sNameTitle ?? '').trim())) continue;
      if (oSect.sNameId.endsWith(sSuffix)) continue;
      aoIssue.push(fIssue('WARN', sCode, oCnptFile.sNameFile, oSect,
        `${sNameRule}: id="${oSect.sNameId}" of "${oSect.sNameTitle}" does not end in "${sSuffix}"`,
        oCnptFile.oMapIdLine.get(oSect.sNameId) ?? null));
    }
  }
  return aoIssue;
}

// 🔶 [MvrwId02_suffix_dong] dong_DOING_suffix: the-id of a-DOING-concept ends in "dong",
//   NOT dng | dngF | dngFT | doing.
function fCheckIdDong(aoCnptFile) {
  return fCheckIdSuffix(aoCnptFile, 'MvrwId02_suffix_dong', 'dong_DOING_suffix', 'DOING', 'dong');
}

// 🔶 [MvrwId04_suffix_eval] eval_evaluation_suffix: the-id of an-evaluation-concept ends in "eval",
//   NOT eln | evln | evaln | evaluation | evalF | evalFT | attNNN.
function fCheckIdEval(aoCnptFile) {
  return fCheckIdSuffix(aoCnptFile, 'MvrwId04_suffix_eval', 'eval_evaluation_suffix', 'evaluation', 'eval');
}

// 🔶 [MvrwId05_suffix_evog] evog_evoluting_suffix: the-id of an-evoluting-concept ends in "evog",
//   NOT evg | Evg | evlg | evltg | evoluting | evgF | evgFT | attNNN.
function fCheckIdEvog(aoCnptFile) {
  return fCheckIdSuffix(aoCnptFile, 'MvrwId05_suffix_evog', 'evog_evoluting_suffix', 'evoluting', 'evog');
}

// 🔶 [MvrwId06_suffix_irsc] irsc_info_resource_suffix: the-id of an-info-resource-concept ends in "irsc",
//   NOT rsc | infrsc | resource | ircs.
function fCheckIdIrsc(aoCnptFile) {
  return fCheckIdSuffix(aoCnptFile, 'MvrwId06_suffix_irsc', 'irsc_info_resource_suffix', 'info-resource', 'irsc');
}

/**
 * DOING: the-id of a-para-concept "<sTitlePara>::" (of the-CnptFile or of any concept)
 *   must end in sSuffix (or match rEndIn, when given).
 * OUTPUT: array of WARN-issues with code sCode.
 */
function fCheckIdParaSuffix(aoCnptFile, sCode, sNameRule, sTitlePara, sSuffix, rEndIn) {
  const aoIssue = [];
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    for (const oCnpt of [fFindCnptOfFile(oCnptFile), ...fFindCnpt(oCnptFile)]) {
      const aoPara = oCnpt.sType === 'CnptFile' ? oCnptFile.aoTitlePara : oCnpt.aoTitlePara;
      for (const oPara of aoPara ?? []) {
        if (oPara.sNameTitle !== sTitlePara || !oPara.sNameId) continue;
        if (rEndIn ? rEndIn.test(oPara.sNameId) : oPara.sNameId.endsWith(sSuffix)) continue;
        aoIssue.push(fIssue('WARN', sCode, oCnptFile.sNameFile, oCnpt.sType === 'CnptFile' ? null : oCnpt,
          `${sNameRule}: id="${oPara.sNameId}" of "${sTitlePara}::" does not end in "${sSuffix}"`,
          oCnptFile.oMapIdLine.get(oPara.sNameId) ?? null));
      }
    }
  }
  return aoIssue;
}

// 🔶 [MvrwId07_suffix_pntr] pntr_parent_tree_suffix: the-id of a "parent-tree::" para ends in "pntr", NOT rtr.
function fCheckIdPntr(aoCnptFile) {
  return fCheckIdParaSuffix(aoCnptFile, 'MvrwId07_suffix_pntr', 'pntr_parent_tree_suffix', 'parent-tree', 'pntr');
}

// 🔶 [MvrwId08_suffix_chtr] chtr_child_tree_suffix: the-id of a "child-tree::" para ends in "chtr", NOT ctr.
function fCheckIdChtr(aoCnptFile) {
  return fCheckIdParaSuffix(aoCnptFile, 'MvrwId08_suffix_chtr', 'chtr_child_tree_suffix', 'child-tree', 'chtr');
}

// 🔶 [MvrwId09_suffix_wltr] wltr_whole_tree_suffix: the-id of a "whole-tree::" para ends in "wltr",
//   NOT wtr | whlchn | whl | P1.
function fCheckIdWltr(aoCnptFile) {
  return fCheckIdParaSuffix(aoCnptFile, 'MvrwId09_suffix_wltr', 'wltr_whole_tree_suffix', 'whole-tree', 'wltr');
}

// 🔶 [MvrwId10_suffix_prtr] prtr_part_tree_suffix: the-id of a "part-tree::" para ends in "prtr", NOT ptr | rtr | prt.
function fCheckIdPrtr(aoCnptFile) {
  return fCheckIdParaSuffix(aoCnptFile, 'MvrwId10_suffix_prtr', 'prtr_part_tree_suffix', 'part-tree', 'prtr');
}

// 🔶 [MvrwId11_suffix_gntr] gntr_generic_tree_suffix: the-id of a "generic-tree::" para ends in "gntr", NOT gtr.
function fCheckIdGntr(aoCnptFile) {
  return fCheckIdParaSuffix(aoCnptFile, 'MvrwId11_suffix_gntr', 'gntr_generic_tree_suffix', 'generic-tree', 'gntr');
}

// 🔶 [MvrwId12_suffix_sptr] sptr_specific_tree_suffix: the-id of a "specific-tree::" para ends in "sptr", NOT str;
//   a-list of specific-trees may add ONE letter or digit: idLHmnm0011sptrA, idLHmnm0011sptr2.
function fCheckIdSptr(aoCnptFile) {
  return fCheckIdParaSuffix(aoCnptFile, 'MvrwId12_suffix_sptr', 'sptr_specific_tree_suffix', 'specific-tree', 'sptr',
    /sptr[A-Z0-9]?$/);
}

// 🔶 [MvrwId13_suffix_srtr] srtr_structure_suffix: the-id of a-structure-concept ends in "srtr",
//   ("structure of X", "NN_structure of X", "X'structure").
function fCheckIdSrtr(aoCnptFile) {
  return fCheckIdSuffix(aoCnptFile, 'MvrwId13_suffix_srtr', 'srtr_structure_suffix', 'structure', 'srtr');
}

// 🔴 [MvreFmmn01_char] Fmmn_char: a-Fmmn (formal-main-mind-name) has ONLY English letters, digits and _
//   (no . - space, no other-language letters): rltnAttributeThenEntity.
//   ONE issue per concept, on the-line of its Fmmn.
const rFmmnForm = /^[A-Za-z0-9_]+$/;
/** OUTPUT: '' when sFmmnIn is a-valid Fmmn, else the-reason. */
function fFindFmmnFormError(sFmmnIn) {
  if (rFmmnForm.test(sFmmnIn)) return '';
  const aBad = [...new Set(sFmmnIn.replace(/[A-Za-z0-9_]/g, ''))].map(sC => sC === ' ' ? 'space' : sC);
  return `has ${aBad.map(sC => '"' + sC + '"').join(' ')}: only English letters, digits, _`;
}
function fCheckFmmnHyphen(aoCnptFile) {
  const aoIssue = [];
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    const aoCnpt = [
      { ...fFindCnptOfFile(oCnptFile), aoTitlePara: oCnptFile.aoTitlePara },
      ...fFindCnpt(oCnptFile)
    ];
    for (const oCnpt of aoCnpt) {
      const sFmmn = oCnpt.sNameMainMindFrml ?? '';
      if (!sFmmn) continue;
      const sError = fFindFmmnFormError(sFmmn);
      if (!sError) continue;
      const sLago = Object.values(oCnpt.ooNameLago ?? {}).find(oLago => oLago.sNameMainMindFrml === sFmmn)?.aoName?.[0]?.sLago ?? 'Engl';
      // the-name::-para of a-CnptSect or CnptFile; a-CnptPara IS its name-para
      const oParaName = fFindParaAll(oCnpt, 'name')[0];
      const sIdPara = oCnpt.sType === 'CnptPara' ? oCnpt.sNameId : (oParaName?.sNameId ?? oCnpt.sNameId);
      const aLinePara = String(oCnpt.sType === 'CnptPara' ? oCnpt.sPara : oParaName?.sPara ?? '').split('\n');
      const nLinePara = oCnptFile.oMapIdLine.get(sIdPara) ?? null;
      // the-line of the-Fmmn "McshLago.Fmmn," | "McshLago.Fmmn!=…"
      const nOffset = aLinePara.findIndex(sLine => new RegExp(`Mcsh${sLago}\\.${sFmmn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[,!]`).test(sLine));
      const nLine = nLinePara != null && nOffset !== -1 ? nLinePara + nOffset : nLinePara;
      aoIssue.push(fIssue('ERROR', 'MvreFmmn01_char', oCnptFile.sNameFile, oCnpt,
        `Fmmn_char: Fmmn "Mcsh${sLago}.${sFmmn}" ${sError}`, nLine));
    }
  }
  return aoIssue;
}

/**
 * DOING: the-Fmmn of a-CnptSect whose title matches rTitle ends in sSuffix, without an-apostrophe
 *   before it, and starts with a-capital letter (a-multiword attribute): Humanevolg, NOT humanevolg | Human'evolg;
 *   a-genericSpecific name starts with its small-letter word: foodGingerevaln (word "food" + "Ginger").
 * OUTPUT: array of WARN-issues with code sCode.
 */
function fCheckFmmnSuffix(aoCnptFile, sCode, sNameRule, rTitle, sSuffix, bLeafNoFmmn = false) {
  const aoIssue = [];
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    // bLeafNoFmmn: the-ids of the-sections with subsections
    const oSetIdWhole = bLeafNoFmmn
      ? new Set(fFindSectAll(oCnptFile).map(oSectOne => oSectOne.sIdWhole_elmt ?? null)) : null;
    for (const oSect of fFindCnpt(oCnptFile, 'CnptSect')) {
      if (!rTitle.test((oSect.sNameTitle ?? '').trim())) continue;
      const sFmmn = oSect.sNameMainMindFrml ?? '';
      // no Fmmn (main-mind-name): nothing to judge; an-Fmmn is needed only by a-concept with attributes
      if (!sFmmn) continue;
      // bLeafNoFmmn: a-section without subsections has NO Fmmn, only its formal-name X'info_resource
      if (bLeafNoFmmn && !oSetIdWhole.has(oSect.sNameId)) {
        const oParaLeaf = fFindParaAll(oSect, 'name')[0];
        const nLineLeaf = oParaLeaf ? oCnptFile.oMapIdLine.get(oParaLeaf.sNameId) ?? null : null;
        const nOffsetLeaf = String(oParaLeaf?.sPara ?? '').split('\n')
          .findIndex(sLine => sLine.includes(`McshEngl.${sFmmn}`) || sLine.includes(`!⇒${sFmmn}`));
        aoIssue.push(fIssue('WARN', sCode, oCnptFile.sNameFile, oSect,
          `${sNameRule.replace(/_fmmn$/, '_leaf')}: Fmmn "McshEngl.${sFmmn}" of "${oSect.sNameTitle}" ` +
          'is not needed: the-section has no subsections',
          nLineLeaf != null && nOffsetLeaf !== -1 ? nLineLeaf + nOffsetLeaf
            : nLineLeaf ?? oCnptFile.oMapIdLine.get(oSect.sNameId) ?? null));
        continue;
      }
      // capital first, unless it starts with a-word of a-genericSpecific name: foodGingerevaln
      const bSuffix = sFmmn.endsWith(sSuffix) && !sFmmn.endsWith("'" + sSuffix),
        bCapital = /^[A-Z]/.test(sFmmn) || /^[a-z]+[A-Z]/.test(sFmmn);
      if (bSuffix && bCapital) continue;
      // the-line of the-Fmmn inside the-name::-para, when the-para is known
      const oParaName = fFindParaAll(oSect, 'name')[0];
      const nLinePara = oParaName ? oCnptFile.oMapIdLine.get(oParaName.sNameId) ?? null : null;
      const aLinePara = String(oParaName?.sPara ?? '').split('\n');
      const nOffset = aLinePara.findIndex(sLine => sLine.includes(`McshEngl.${sFmmn}`) || sLine.includes(`!⇒${sFmmn}`));
      const nLine = nLinePara != null && nOffset !== -1 ? nLinePara + nOffset
        : nLinePara ?? oCnptFile.oMapIdLine.get(oSect.sNameId) ?? null;
      aoIssue.push(fIssue('WARN', sCode, oCnptFile.sNameFile, oSect,
        `${sNameRule}: Fmmn "McshEngl.${sFmmn}" of "${oSect.sNameTitle}" ` +
        (bSuffix ? 'does not start with a-capital letter'
          : sFmmn.endsWith("'" + sSuffix) ? `has an-apostrophe before "${sSuffix}": use X${sSuffix}`
          : `does not end in "${sSuffix}"`),
        nLine));
    }
  }
  return aoIssue;
}

// 🔶 [MvrwFmmn02_evolg] evolg_evoluting_fmmn: the-Fmmn of an-evoluting-concept
//   ("evoluting of X", "NN_evoluting of X", "X'evoluting") is Xevolg, capital first,
//   NOT evoluting-of-X | X'evoluting | Xevlg | Xevg | Xevog | humanevolg.
function fCheckFmmnEvolg(aoCnptFile) {
  return fCheckFmmnSuffix(aoCnptFile, 'MvrwFmmn02_evolg', 'evolg_evoluting_fmmn',
    /^(\d+_)?evoluting of |^[^\s.']+'evoluting$/i, 'evolg');
}

// 🔶 [MvrwFmmn03_eval] evaln_evaluation_fmmn: the-Fmmn of an-evaluation-concept
//   ("evaluation of X", "NN_evaluation of X", "X'evaluation") is Xevaln, capital first,
//   NOT X'evaluation | Xeval | Xevalg (evalg until 2026-10-28);
//   the-Fmmn of an-evaluating-concept, the-process ("evaluating of X", "X'evaluating") is Xevalg,
//   like evoluting → Xevolg.
function fCheckFmmnEvalg(aoCnptFile) {
  return [
    ...fCheckFmmnSuffix(aoCnptFile, 'MvrwFmmn03_eval', 'evaln_evaluation_fmmn',
      /^(\d+_)?evaluation of |^[^\s.']+'evaluation$/i, 'evaln'),
    ...fCheckFmmnSuffix(aoCnptFile, 'MvrwFmmn03_eval', 'evalg_evaluating_fmmn',
      /^(\d+_)?evaluating of |^[^\s.']+'evaluating$/i, 'evalg')
  ];
}

// 🔶 [MvrwFmmn04_doing] doing_DOING_fmmn: the-Fmmn of a-DOING-concept
//   ("DOING of X", "NN_DOING of X", "X'DOING") is Xdoing, capital first,
//   NOT X'doing | entity'doing | Xdong | DongX.
function fCheckFmmnDoing(aoCnptFile) {
  return fCheckFmmnSuffix(aoCnptFile, 'MvrwFmmn04_doing', 'doing_DOING_fmmn',
    /^(\d+_)?DOING of |^[^\s.']+'DOING$/i, 'doing');
}

// 🔶 [MvrwFmmn05_infrsc] infrsc_info_resource_fmmn: the-Fmmn of an-info-resource-concept
//   ("info-resource of X", "NN_info-resource of X", "X'info-resource") is Xinfrsc, capital first,
//   NOT X'info_resource | X'info-resource | info-resource-of-X | Xirsc | Xrsc.
//   ONLY a-section with subsections has a-Fmmn: a-section without subsections
//   has only "McshEngl.X'info_resource," (infrsc_info_resource_leaf).
function fCheckFmmnInfrsc(aoCnptFile) {
  return fCheckFmmnSuffix(aoCnptFile, 'MvrwFmmn05_infrsc', 'infrsc_info_resource_fmmn',
    /^(\d+_)?info-resource of |^[^\s.']+'info-resource$/i, 'infrsc', true);
}

// 🔶 [MvrwFmmn06_srtr] srtr_structure_fmmn: the-Fmmn of a-structure-concept
//   ("structure of X", "NN_structure of X", "X'structure") is Xsrtr, capital first,
//   NOT X'structure | X'attStructure | structure-of-X.
function fCheckFmmnSrtr(aoCnptFile) {
  return fCheckFmmnSuffix(aoCnptFile, 'MvrwFmmn06_srtr', 'srtr_structure_fmmn',
    /^(\d+_)?structure of |^[^\s.']+'structure$/i, 'srtr');
}

/**
 * DOING: the-direct attributes of a-concept. Usually they are its direct parts, but an-important
 *   attribute of a-deeper level can-be a-top section, so they are-searched in the-whole file:
 *   a) title: "Y of N" | "N'Y" (= "Y of N") | "N.Y" (a-specific), N a-name of the-concept (its Fmmn too);
 *   b) id: the-id of the-concept + a-name, "idBasename" | "idBaseName" (idBdyHmn295 → idBdyHmn295dong),
 *      the-shortest one: idBdyHmn295dongX is an-attribute of idBdyHmn295dong, not of idBdyHmn295.
 *   NOT tree-views (…TREE…), NOT link sections, NOT clsText sections (fFindSectAll), NOT idOverview.
 * fBuildAttrIndex: once per file. fFindAttrDirect: per concept.
 */
const rTitleTree = /TREE\b/;
const fNormName = sIn => String(sIn ?? '').toLowerCase().replace(/[-_\s]+/g, '-').trim();
function fBuildAttrIndex(aoSectIn) {
  const aoSect = aoSectIn.filter(oSect => oSect.sNameId !== 'idOverview')
    .filter(oSect => { const sTitle = (oSect.sNameTitle ?? '').trim(); return sTitle && !rTitleTree.test(sTitle) && !rSectLink.test(sTitle); });
  const oMapKey = new Map();   // normalized N → [oSect]
  const fAdd = (sKey, oSect) => { const sNorm = fNormName(sKey); if (!sNorm) return; if (!oMapKey.has(sNorm)) oMapKey.set(sNorm, []); oMapKey.get(sNorm).push(oSect); };
  for (const oSect of aoSect) {
    const sTitle = oSect.sNameTitle.trim();
    const aOf = sTitle.match(/^\S.*? of (\S+)/);
    if (aOf) { fAdd(aOf[1].split('!')[0], oSect); continue; }
    // "N'Y" | "N.Y": every prefix of the-first word before a ' or a .
    const sWord = sTitle.split(/\s/)[0];
    for (let nI = 1; nI < sWord.length; nI++) if (sWord[nI] === "'" || sWord[nI] === '.') fAdd(sWord.slice(0, nI), oSect);
  }
  const aoSectById = [...aoSect].sort((oA, oB) => oA.sNameId < oB.sNameId ? -1 : oA.sNameId > oB.sNameId ? 1 : 0);
  // id → the-id of its whole section, null at level 1
  const oMapIdWhole = new Map(aoSectIn.map(oSect => [oSect.sNameId, oSect.sIdWhole_elmt ?? null]));
  return { oMapKey, aoSectById, oMapIdWhole };
}
// a-section sIdIn is inside the-section sIdWholeIn, at any depth
function fIsInside(oMapIdWholeIn, sIdIn, sIdWholeIn) {
  for (let sId = oMapIdWholeIn.get(sIdIn), nGuard = 0; sId && nGuard < 100; sId = oMapIdWholeIn.get(sId), nGuard++)
    if (sId === sIdWholeIn) return true;
  return false;
}
function fFindAttrDirect(oIndexIn, oCnptIn) {
  const oSetAttr = new Set();
  // a) title
  const oSetName = new Set(Object.values(oCnptIn.ooNameLago ?? {}).flatMap(oLago => (oLago.aoName ?? []).map(o => fNormName(o.sName))));
  if (oCnptIn.sNameMainMindFrml) oSetName.add(fNormName(oCnptIn.sNameMainMindFrml));
  // NOT the-complement "N.NO" | "NNo" of the-concept N: it is a-sibling specific, not an-attribute
  //   (Agntasset.TRADABLE, Agntasset.TRADABLE.NO; Agntskhd.authority, Agntskhd.authorityNo)
  const fIsComplement = (oSect, sName) => {
    if (oSect.sType !== 'CnptSect' || oCnptIn.sType === 'CnptFile' || fIsInside(oIndexIn.oMapIdWhole, oSect.sNameId, oCnptIn.sNameId)) return false;
    const sWord = fNormName((oSect.sNameTitle ?? '').trim().split(/\s/)[0]);
    return sWord === fNormName(sName + '.NO') || sWord === fNormName(sName + 'No');
  };
  for (const sName of oSetName) for (const oSect of oIndexIn.oMapKey.get(sName) ?? []) if (!fIsComplement(oSect, sName)) oSetAttr.add(oSect);
  // b) id: idBase + a-letter, the-shortest ones
  const sIdBase = oCnptIn.sType === 'CnptFile' ? '' : (oCnptIn.sNameId ?? '');
  if (sIdBase) {
    const aoSect = oIndexIn.aoSectById;
    let nLow = 0, nHigh = aoSect.length;
    while (nLow < nHigh) { const nMid = (nLow + nHigh) >> 1; if (aoSect[nMid].sNameId < sIdBase) nLow = nMid + 1; else nHigh = nMid; }
    const aIdFound = [];
    for (let nI = nLow; nI < aoSect.length && aoSect[nI].sNameId.startsWith(sIdBase); nI++) {
      const sId = aoSect[nI].sNameId;
      if (!/[A-Za-z]/.test(sId[sIdBase.length] ?? '')) continue;
      // sorted: a-shorter attribute id comes before the-ids that extend it
      if (aIdFound.some(sIdShort => sId.startsWith(sIdShort))) continue;
      // a-whole of the-concept is NOT its attribute (idMcsatt010Map contains idMcsatt010)
      if (fIsInside(oIndexIn.oMapIdWhole, sIdBase, sId)) continue;
      // inside the-concept, or a-level-1 section of a-deeper concept: a-sibling can-have an-id that extends it
      // (src-number.SIGNED idSrcnmbSgn, src-number.UNSIGNED idSrcnmbSgnNo;
      //  level-1 DongProving.direct idRfrtgPrvgDrct, DongProving.directNo idRfrtgPrvgDrctN)
      if (!fIsInside(oIndexIn.oMapIdWhole, sId, sIdBase)) {
        const sIdWholeSect = aoSect[nI].sIdWhole_elmt ?? null;
        if (sIdWholeSect !== null || (oIndexIn.oMapIdWhole.get(sIdBase) ?? null) === null) continue;
      }
      aIdFound.push(sId); oSetAttr.add(aoSect[nI]);
    }
  }
  oSetAttr.delete(oCnptIn);
  for (const oSect of oSetAttr) if (oSect.sNameId === oCnptIn.sNameId) oSetAttr.delete(oSect);
  return [...oSetAttr];
}

// 🔶 [MvrwFmmn01_Attrbase] Attrbase: IF a-concept has Attrbase B ("McshEngl.B!Attrbase[!⇒M],"),
//   THEN the-Fmmn of its attributes begin with B: system (B Syst) → Systnode, Systsrtr,
//   NOT Systemdoing | sector_vs_system.
//   Its attributes: fFindAttrDirect, with an-Fmmn (main-mind-name).
//   EXEMPT: a-section with an-alias that begins with B keeps its own Fmmn:
//   "McshEngl.Systsector!⇒sector_vs_system,". SciX | DissX | RltnX… always need such an-alias
//   (a-prefix from the-concept's own Fmmn is not "own": SciLago'organization → Lagosci…).
const rFmmnPrefixOwn = /^(Sci|Diss|Rltn)[A-Z]/;
function fCheckFmmnAttrbaseBegin(aoCnptFile) {
  const aoIssue = [];
  // the-Attrbase B of a-concept, from its English names: "B!Attrbase" | "B!Attrbase!⇒M"
  const fFindBase = oCnptIn => {
    const oName = (oCnptIn.ooNameLago?.oLagoEngl?.aoName ?? []).find(o => /!Attrbase\b/.test(o.sNameFull ?? ''));
    return oName ? oName.sNameFull.split('!')[0].trim() : '';
  };
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    const aoSect = fFindSectAll(oCnptFile).filter(oSect => oSect.sType === 'CnptSect');
    const aoCnptBase = [fFindCnptOfFile(oCnptFile), ...fFindCnpt(oCnptFile, 'CnptSect')]
      .map(oCnpt => ({ oCnpt, sBase: fFindBase(oCnpt) })).filter(o => o.sBase);
    const oIndex = aoCnptBase.length ? fBuildAttrIndex(aoSect) : null;
    for (const { oCnpt, sBase } of aoCnptBase) {
      // the-Fmmn of the-concept: SciLago'organization takes "Sci" from it, it is NOT its own prefix
      const sFmmnCnpt = oCnpt.sNameMainMindFrml ?? '';
      for (const oSect of fFindAttrDirect(oIndex, oCnpt)) {
        // only a-section WITH an-Fmmn (main-mind-name): a-tree-view has names but no Fmmn
        const sFmmn = oSect.sNameMainMindFrml ?? '';
        if (!sFmmn || sFmmn.startsWith(sBase)) continue;
        // an-alias that begins with B ("Systsector!⇒sector_vs_system"): it keeps its own Fmmn
        if ((oSect.ooNameLago?.oLagoEngl?.aoName ?? []).some(o => (o.sName ?? '').startsWith(sBase))) continue;
        // a-specific of the-concept ("McshEngl.Hnmdlago.syllabic!⇒Sylblago"): not an-attribute, it keeps its own Fmmn
        if (sFmmnCnpt && (oSect.ooNameLago?.oLagoEngl?.aoName ?? []).some(o => (o.sName ?? '').startsWith(sFmmnCnpt + '.'))) continue;
        const bOwn = rFmmnPrefixOwn.test(sFmmn) && !(sFmmnCnpt && sFmmn.startsWith(sFmmnCnpt));
        // the-line of the-Fmmn inside the-name::-para
        const oParaName = fFindParaAll(oSect, 'name')[0];
        const nLinePara = oParaName ? oCnptFile.oMapIdLine.get(oParaName.sNameId) ?? null : null;
        const nOffset = String(oParaName?.sPara ?? '').split('\n').findIndex(sLine => sLine.includes(`!⇒${sFmmn},`));
        const nLine = nLinePara != null && nOffset !== -1 ? nLinePara + nOffset
          : nLinePara ?? oCnptFile.oMapIdLine.get(oSect.sNameId) ?? null;
        aoIssue.push(fIssue('WARN', 'MvrwFmmn01_Attrbase', oCnptFile.sNameFile, oSect,
          `Attrbase: Fmmn "${sFmmn}" of "${oSect.sNameId}" ` +
          (bOwn ? `has no alias beginning with the-Attrbase "${sBase}"`
            : `does not begin with the-Attrbase "${sBase}"`) + ` of concept "${sFmmnCnpt}"`,
          nLine));
      }
    }
  }
  return aoIssue;
}

// 🔶 [MvrwFmmn08_need] fmmn_attr: a-concept WITH attribute-sections has an-Fmmn (main-mind-name),
//   the-base of the-Fmmn of its attributes. An-Fmmn is-written:
//   "descriptive!⇒Fmmn" "Fmmn!=descriptive".
//   Many concepts have no Fmmn: only one with attributes needs it.
//   Its attribute-sections: fFindAttrDirect (title "Y of N" | "N'Y" | "N.Y", id "idBasename").
//   A-tree-view | grouping (MISC-ATTRIBUTE of X) concept is not checked.
//   A-MISC-ATTRIBUTE section holds the-NOT inherited attributes of its whole, titled "x of whole":
//   it and its direct parts need no Fmmn, so they do NOT make the-whole need an-Fmmn (a-concept
//   deeper inside, with attributes of its own, is checked as any concept).
// a-grouping title: MISC-ATTRIBUTE of X (upper-case before ATTRIBUTE)
const rTitleGroupAttr = /^[^a-z]*ATTRIBUTE\b/;
function fCheckFmmnAttr(aoCnptFile) {
  const aoIssue = [];
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    const aoSect = fFindSectAll(oCnptFile).filter(oSect => oSect.sType === 'CnptSect');
    const oIndex = fBuildAttrIndex(aoSect);
    const aoCnpt = [fFindCnptOfFile(oCnptFile), ...aoSect.filter(oSect => oSect.sNameId !== 'idOverview')];
    // the-MISC-ATTRIBUTE sections of the-file: their attributes are NOT inherited, they need no Fmmn
    const aIdGroup = aoSect.filter(oSect => rTitleGroupAttr.test((oSect.sNameTitle ?? '').trim())).map(oSect => oSect.sNameId);
    for (const oCnpt of aoCnpt) {
      if (oCnpt.sNameMainMindFrml) continue;
      const bFile = oCnpt.sType === 'CnptFile';
      // a-tree-view | a-grouping (MISC-ATTRIBUTE of X): it holds the-attributes of another concept
      if (!bFile && (rTitleTree.test((oCnpt.sNameTitle ?? '').trim()) || rTitleGroupAttr.test((oCnpt.sNameTitle ?? '').trim()))) continue;
      const aTitleAttr = fFindAttrDirect(oIndex, oCnpt)
        .filter(oSect => !rTitleGroupAttr.test((oSect.sNameTitle ?? '').trim()) &&
          !aIdGroup.includes(oIndex.oMapIdWhole.get(oSect.sNameId)))   // a-DIRECT part of MISC-ATTRIBUTE
        .map(oSect => oSect.sNameTitle.trim());
      if (!aTitleAttr.length) continue;
      const oParaName = bFile ? null : fFindParaAll(oCnpt, 'name')[0];
      const nLine = bFile
        ? oCnptFile.oMapIdLine.get(oCnpt.sNameId) ?? null
        : (oParaName ? oCnptFile.oMapIdLine.get(oParaName.sNameId) ?? null : null) ?? oCnptFile.oMapIdLine.get(oCnpt.sNameId) ?? null;
      const sTitle = bFile ? (oCnptFile.sNameTitle ?? oCnptFile.sNameFile) : (oCnpt.sNameTitle ?? oCnpt.sNameId);
      aoIssue.push(fIssue('WARN', 'MvrwFmmn08_need', oCnptFile.sNameFile, oCnpt,
        `fmmn_attr: concept "${String(sTitle).trim()}" has ${aTitleAttr.length} attribute-section(s) ` +
        `("${aTitleAttr.slice(0, 3).join('", "')}"${aTitleAttr.length > 3 ? ', …' : ''}) but no Fmmn: ` +
        `write "descriptive!⇒Fmmn" "Fmmn!=descriptive"`,
        nLine));
    }
  }
  return aoIssue;
}

// 🔶 [MvrwFmmn09_human] human_fmmn: the-formal-Fmmn of a-human (an-individual person) is
//   "Humn" + birth-year (4 digits) + name, capital first: Humn1959Sinagu;
//   for a-human born BCE "HumnB" + year: HumnB0384Arst;
//   without a-known birth-year "Humn" + Last + First: HumnNakaSato, HumnLarimerDaniel.
//   A-human (an-individual) is a-concept
//   a) with an-English name "human.Surname.Given[.YYYY]" | "human.YYYY.Surname…" | "Surname.Given.human" |
//      "human.Name" when its Fmmn already is a-human one (human.Aristotle!⇒hmnB0384Arst), OR
//   b) whose generic-tree:: has a-generic that is a-group of humans, written X'human | X--human
//      (Algonet'human, Steem-net--human), and which has NO specific-tree:: items of its own (a-group has);
//      a-GENERIC-SPECIFIC-TREE section is skipped (its generic-tree:: is its whole's).
//   NOT human.DEVELOPER | human.Reddit (groups), NOT Ogsmlago.human!⇒Humnlago (a-language of humans:
//   "Humn" + a-small letter is no person). A-human without Fmmn is-reported too.
const rFmmnHuman = /^HumnB?\d{4}[A-Z][A-Za-z0-9]*$|^Humn[A-Z][a-z]+[A-Z][A-Za-z0-9]*$/;
// a-generic that is a-group of humans: Algonet'human, Steem-net--human; NOT human, X-of-human, X.human
const rGenericHuman = /.(?:'|--)human$/;
const rYear = /^\{?B?\d{4}\}?$/, rWordCap = /^[A-Z][a-z]+$/;
/** OUTPUT: true when an-English name sNameIn denotes an-individual human; sFmmnIn its concept's Fmmn. */
function fIsNameHuman(sNameIn, sFmmnIn) {
  const aPart = sNameIn.split('.');
  let aWord;
  if (aPart[0] === 'human') aWord = aPart.slice(1);
  else if (aPart[aPart.length - 1] === 'human') aWord = aPart.slice(0, -1);
  else return false;
  if (!aWord.length || !aWord.every(sW => rWordCap.test(sW) || rYear.test(sW))) return false;
  const nCap = aWord.filter(sW => rWordCap.test(sW)).length, bYear = aWord.some(sW => rYear.test(sW));
  if (!nCap) return false;
  return nCap >= 2 || bYear || /^(Humn|hmn)(B?\d{4}|[A-Z])/.test(sFmmnIn);
}
/**
 * OUTPUT: the-generic of a-concept that is a-group of humans (Algonet'human), from its
 *   generic-tree:: (its items after "===", NOT its X:generic head | ...entity:genericChain), or ''.
 */
function fFindGenericHuman(oCnptIn, oCnptFileIn) {
  if (/GENERIC-SPECIFIC-TREE/i.test(oCnptIn.sNameTitle ?? '')) return '';
  const aoPara = oCnptIn.sType === 'CnptFile' ? oCnptFileIn.aoTitlePara : oCnptIn.aoTitlePara;
  // a-concept with specifics of its own is a-group, NOT a-person
  const bSpecific = (aoPara ?? []).some(oP => oP.sNameTitle === 'specific-tree' &&
    String(oP.sPara ?? '').split('\n').some(sL => /<br>\*/.test(sL) && !/McshEngl\./.test(sL)));
  if (bSpecific) return '';
  for (const oPara of (aoPara ?? []).filter(oP => oP.sNameTitle === 'generic-tree')) {
    for (const sLine of String(oPara.sPara ?? '').split('\n')) {
      if (!/<br>\*/.test(sLine) || /:generic\b|McshEngl\./.test(sLine)) continue;
      const sName = fStripTags(sLine).replace(/^\s*\*\s*/, '').split('!@')[0].replace(/,\s*$/, '').trim();
      if (rGenericHuman.test(sName)) return sName;
    }
  }
  return '';
}
function fCheckFmmnHuman(aoCnptFile) {
  const aoIssue = [];
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    for (const oCnpt of [fFindCnptOfFile(oCnptFile), ...fFindCnpt(oCnptFile)]) {
      const sFmmn = oCnpt.sNameMainMindFrml ?? '';
      const aName = (oCnpt.ooNameLago?.oLagoEngl?.aoName ?? []).map(oName => String(oName.sName ?? '').trim());
      if (rFmmnHuman.test(sFmmn)) continue;
      // a-person by its name, else by its generic (a-group of humans)
      const sGenericHuman = oCnpt.sType === 'CnptPara' ? '' : fFindGenericHuman(oCnpt, oCnptFile);
      const sNameByName = aName.find(sName => fIsNameHuman(sName, sFmmn));
      const sWho = sNameByName ? `"${sNameByName}"`
        : sGenericHuman ? `"${aName[0] ?? oCnpt.sNameTitle}" (a-${sGenericHuman})` : '';
      if (!sWho) continue;
      const bFile = oCnpt.sType === 'CnptFile';
      const oParaName = bFile ? null : fFindParaAll(oCnpt, 'name')[0];
      const sIdPara = bFile ? oCnpt.sNameId : (oCnpt.sType === 'CnptPara' ? oCnpt.sNameId : oParaName?.sNameId ?? oCnpt.sNameId);
      const nLinePara = oCnptFile.oMapIdLine.get(sIdPara) ?? null;
      const aLinePara = String(bFile ? '' : oCnpt.sType === 'CnptPara' ? oCnpt.sPara : oParaName?.sPara ?? '').split('\n');
      const nOffset = sFmmn ? aLinePara.findIndex(sLine => sLine.includes(`McshEngl.${sFmmn},`) || sLine.includes(`McshEngl.${sFmmn}!=`) || sLine.includes(`!⇒${sFmmn},`)) : -1;
      const nLine = nLinePara != null && nOffset !== -1 ? nLinePara + nOffset : nLinePara;
      aoIssue.push(fIssue('WARN', 'MvrwFmmn09_human', oCnptFile.sNameFile, oCnpt,
        `human_fmmn: human ${sWho} ` + (sFmmn ? `has Fmmn "McshEngl.${sFmmn}"` : 'has no Fmmn') +
        ': use Humn + birth-year + name (Humn1959Sinagu), HumnB + year for BCE (HumnB0384Arst), ' +
        'Humn + Last + First without birth-year (HumnNakaSato)',
        nLine));
    }
  }
  return aoIssue;
}

// 🔶 [MvrwFmmn10_attribute] attribute: a-direct part-section of a-concept with Fmmn M is
//   a) an-attribute: title "x of M" (NN_x of M), name "McshEngl.M'x," (- → _), both formal-names;
//      (whether x starts with a-small letter is NOT checked: an-open issue, {2026-11-12});
//   b) an-attribute-specific: title "M.x", name "McshEngl.M.x,";
//   c) a-tree title with M at either end: "M//x" | "x//M" (x part of whole M), "M/x" | "x/M",
//      "M;;x" | "x;;M" (x child of parent M), "M;x" | "x;M"; the-name is the-title (McshEngl.x//M,);
//      a-"|mmn" tail of the-title is dropped ("whole//the_most_whole|sympan").
//   Title and name are compared without "NN_", "(…)" and "{…}". NOT trees (…TREE…), links, clsText,
//   UPPERCASE grouping titles (MISC-ATTRIBUTE of M). Example: "protocol of AgntRppl" + AgntRppl'protocol.
//   The-file-concept is checked too: its direct parts are the-top sections, not idOverview, idMeta, idSupport;
//   its issues say "of file-concept".
// "millennium.3000!={2001..3000}": the-"!={…}" (an-equality note) goes whole, NOT only its {…}
// a-question title "EnglvmIndi.197_dare_(he)_write?": its final "?" is NOT in the-name
const fNormMvrwFmmn10 = sIn => String(sIn ?? '').replace(/!=\{[^}]*\}/g, '').replace(/\{[^}]*\}|\([^)]*\)/g, '').replace(/\s+/g, ' ').trim().replace(/\?$/, '');
// a-tree title after M: "//x" whole, "/x" part, ";;x" parent, ";x" child
const rTreeTitleMvrwFmmn10 = /^(\/\/|\/|;;|;)[^\s\/;]/;
// a-tree title before M: "x//" (x part of whole M), "x/", "x;;" (x child of parent M), "x;"
const rTreeTitleEndMvrwFmmn10 = /[^\s\/;](\/\/|\/|;;|;)$/;
const fFormalMvrwFmmn10 = sIn => sIn.replace(/-+/g, '_').replace(/\s+/g, '_');
function fCheckAttribute(aoCnptFile) {
  const aoIssue = [];
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    const aoSect = fFindSectAll(oCnptFile);
    // the-file-concept: its direct parts are the-top sections (NOT idOverview, idMeta, idSupport)
    const sIdFile = '\u0000file';
    const oMapChild = new Map();
    for (const oSect of aoSect) {
      let sW = oSect.sIdWhole_elmt ?? null;
      if (!sW) { if (['idOverview', 'idMeta', 'idSupport'].includes(oSect.sNameId)) continue; sW = sIdFile; }
      if (!oMapChild.has(sW)) oMapChild.set(sW, []); oMapChild.get(sW).push(oSect);
    }
    const aoWhole = aoSect.filter(oSect => oSect.sType === 'CnptSect' && oSect.sNameMainMindFrml && oSect.sNameId !== 'idOverview');
    if (oCnptFile.sNameMainMindFrml) aoWhole.push({ sNameId: sIdFile, sNameMainMindFrml: oCnptFile.sNameMainMindFrml, bFile: true });
    for (const oCnpt of aoWhole) {
      const sM = oCnpt.sNameMainMindFrml;
      for (const oChild of oMapChild.get(oCnpt.sNameId) ?? []) {
        const sTitleAll = fNormMvrwFmmn10(oChild.sNameTitle);
        if (!sTitleAll || rTitleTree.test(sTitleAll) || rSectLink.test(oChild.sNameTitle ?? '') || /^[^a-z]*ATTRIBUTE\b/.test(sTitleAll)) continue;
        if (/^char\./.test(sTitleAll)) continue;   // a-Unicode char section "char.&#xA48C; 42124 U+A48C …" (dirUcd)
        // the-names are compared like the-title: without "(…)" and "{…}"
        // a-name as parsed (cut at its first "!"), and the-line to the-comma cut at each "!": a-name with
        //   "!" in it (Mcsnotn.!@Id, Mcsnotn.(!=)_translation!⇒McsnotnTranslation) is found too
        const aName = (oChild.ooNameLago?.oLagoEngl?.aoName ?? []).flatMap(oName => {
          const sFull = String(oName.sNameFull ?? oName.sName ?? '');
          const aCut = [String(oName.sName ?? ''), sFull];
          for (let nI = sFull.indexOf('!'); nI > 0; nI = sFull.indexOf('!', nI + 1)) aCut.push(sFull.slice(0, nI));
          return [...new Set(aCut)].map(fNormMvrwFmmn10);
        });
        // a-new name N is written "x (N)" ("whole//the_most_whole (sympan)", "20_output (algo) of Prgmlago"):
        // fNormMvrwFmmn10 drops every "(…)", so the-title is "x"; a-"|" is "or" | content
        const fProblem = sTitle => {
        const aProblem = [];
        let mT;
        if ((mT = /^(?:\d+_)?(.+?) of (\S+)$/.exec(sTitle))) {
          const [, sX, sOf] = mT, sForm = fFormalMvrwFmmn10(sX);
          if (sOf !== sM) aProblem.push(`title ends "of ${sOf}", not "of ${sM}"`);
          const rName = new RegExp(`^${sM.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'(\\d+_)?${sForm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
          if (!aName.some(sN => rName.test(sN))) aProblem.push(`no name "McshEngl.${sM}'${sForm}"`);
        } else if (sTitle.startsWith(sM + '.')) {
          const sForm = fFormalMvrwFmmn10(sTitle);
          if (!aName.some(sN => sN === sForm || sN.replace(/\.\d+_/g, '.') === sForm.replace(/\.\d+_/g, '.'))) aProblem.push(`no name "McshEngl.${sForm}"`);
        } else if ((sTitle.startsWith(sM) && rTreeTitleMvrwFmmn10.test(sTitle.slice(sM.length)))
            || (sTitle.endsWith(sM) && rTreeTitleEndMvrwFmmn10.test(sTitle.slice(0, -sM.length)))) {
          // a-tree title with M at either end: "M//x" | "x//M" (x part of whole M), "M/x" | "x/M",
          // "M;;x" | "x;;M" (x child of parent M), "M;x" | "x;M"
          const sForm = fFormalMvrwFmmn10(sTitle);
          if (!aName.includes(sForm)) aProblem.push(`no name "McshEngl.${sForm}"`);
        } else {
          aProblem.push(`title is not "x of ${sM}" (attribute), "${sM}.x" (specific), or "${sM}//x" "${sM}/x" "${sM};;x" "${sM};x" (whole, part, parent, child)`);
        }
        return aProblem;
        };
        const sTitle = sTitleAll, aProblem = fProblem(sTitle);
        if (!aProblem.length) continue;
        aoIssue.push(fIssue('WARN', 'MvrwFmmn10_attribute', oCnptFile.sNameFile, oChild,
          `attribute: "${sTitle}" (${oChild.sNameId}) of ${oCnpt.bFile ? 'file-concept ' : ''}"${sM}": ${aProblem.join('; ')}`,
          oCnptFile.oMapIdLine.get(oChild.sNameId) ?? null));
      }
    }
  }
  return aoIssue;
}

// 🔶 [MvrwName01_formal] formal: a-formal-name has NO space and NO hyphen; fix: "_" in their place
//   (X'a-b → X'a_b, "--" → "__"). A-formal-name has a-separator:
//   a) X'Y (attribute), b) X.Y (specific) | X:Y (generic), c) X;Y (child) | X;;Y (parent),
//   d) X/Y (part) | X//Y (whole).
//   Location: the-names of the-name::-paras (CnptFile, CnptSect) and the-titles that are formal
//   (one word, after "(…)" "{…}" are removed). A-separator inside "(…)" | "{…}" does not count
//   (attribute(')--Mcs-name-notation, {human'Bce0551..Bce0479}-Confucius); "'s" "'t" are English
//   (entity's-attribute, don't); "&#32;" is a-space, the-";" of an-entity "&#44;" is not a-separator;
//   a-link title "X ( link )" is not checked.
//   NOT: the-files of dirUcd; Unicode char | block names "char.…" "Ucbk.…" (they keep their spaces),
//   file names (…​.html …), urls.
/** OUTPUT: the-fixed formal-name: space, "&#32;", hyphen → "_", outside "(…)" and "{…}" (createMcsh uses it). */
const fFormalMvrwName01 = sIn => String(sIn ?? '').trim().split(/(\{[^}]*\}|\([^)]*\))/)
  .map((sPart, nI) => nI % 2 ? sPart : sPart.replace(/&#32;|\s+/g, '_').replace(/-/g, '_')).join('');
const fNormMvrwName01 = sIn => String(sIn ?? '').replace(/&#32;/g, ' ').replace(/&#?\w+;/g, 'x')
  .replace(/\{[^}]*\}|\([^)]*\)/g, '').replace(/[A-Za-z]'[st](?=[-_\s]|$)/g, 'x').trim();
const rSepMvrwName01 = /['.:;\/]/;
const fSkipMvrwName01 = sIn => /^(char|Ucbk)\./.test(sIn) || /\.(html|txt|json|js|mjs|md|css)$/.test(sIn) || /^(https?:|www\.)/.test(sIn);
/** OUTPUT: '' when sIn is not a-formal-name or has no space | hyphen, else the-reason. */
function fFindFormalError(sIn) {
  if (fSkipMvrwName01(sIn)) return '';
  const sNorm = fNormMvrwName01(sIn);
  if (!rSepMvrwName01.test(sNorm)) return '';
  const aBad = [/\s/.test(sNorm) && 'space', /-/.test(sNorm) && 'hyphen'].filter(Boolean);
  return aBad.length ? `has ${aBad.join(' and ')}: use "_" (${fFormalMvrwName01(sIn)})` : '';
}
function fCheckFormal(aoCnptFile) {
  const aoIssue = [];
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    // NOT dirUcd: the-Unicode names keep their spaces and hyphens
    if (/(^|\/)dirUcd\//.test(String(oCnptFile.sNameIdRela ?? '').replace(/\\/g, '/'))) continue;
    // a) the-names of the-name::-paras
    const aoParaName = [
      { oCnpt: null, oPara: (oCnptFile.aoTitlePara ?? []).find(oPara => oPara.sNameTitle === 'name') },
      ...fFindCnpt(oCnptFile, 'CnptSect').map(oCnpt => ({ oCnpt, oPara: fFindParaAll(oCnpt, 'name')[0] }))
    ];
    for (const { oCnpt, oPara } of aoParaName) {
      if (!oPara?.sPara) continue;
      const nLinePara = oCnptFile.oMapIdLine.get(oPara.sNameId) ?? null;
      String(oPara.sPara).split('\n').forEach((sLine, nOffset) => {
        const aM = /<br>\*\s*(Mcsh[A-Z][a-z]{3})\.([^!,]*)/.exec(sLine);
        if (!aM) return;
        const sName = aM[2].trim(), sError = sName && fFindFormalError(sName);
        if (!sError) return;
        aoIssue.push(fIssue('WARN', 'MvrwName01_formal', oCnptFile.sNameFile, oCnpt,
          `formal: name "${aM[1]}.${sName}" ${sError}`, nLinePara != null ? nLinePara + nOffset : null));
      });
    }
    // b) the-titles that are formal
    for (const oSect of fFindSectAll(oCnptFile)) {
      const sTitle = String(oSect.sNameTitle ?? '').trim();
      if (!sTitle || rSectLink.test(sTitle) || /\s/.test(fNormMvrwName01(sTitle))) continue;
      const sError = fFindFormalError(sTitle);
      if (!sError) continue;
      aoIssue.push(fIssue('WARN', 'MvrwName01_formal', oCnptFile.sNameFile, oSect,
        `formal: title "${sTitle}" ${sError}`, oCnptFile.oMapIdLine.get(oSect.sNameId) ?? null));
    }
  }
  return aoIssue;
}

// 🔶 [MvrwFmmn07_Attrbase_line] attrbase_line: the-Fmmn of the-attributes of a-concept are-created of
//   a-base plus text, the-Attrbase. It is-denoted in the-name::-para of the-concept with
//   "McshEngl.B!Attrbase," (B = the-Fmmn) or "McshEngl.B!Attrbase!⇒M," (B another name),
//   on the-3rd name-line, after "M!=I", or on the-4th, after "M!@McshXxx" of a-file-concept.
//   Warns on a-misplaced or badly-written Attrbase line (e.g. "Cmpl!Attrbase⇒Cmpr_lago").
function fCheckFmmnAttrbase(aoCnptFile) {
  const aoIssue = [];
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    for (const oCnpt of [fFindCnptOfFile(oCnptFile), ...fFindCnpt(oCnptFile)]) {
      const oParaName = oCnpt.sType === 'CnptFile'
        ? (oCnptFile.aoTitlePara ?? []).find(oPara => oPara.sNameTitle === 'name')
        : fFindParaAll(oCnpt, 'name')[0];
      if (!oParaName || !String(oParaName.sPara ?? '').includes('!Attrbase')) continue;
      const nLinePara = oCnptFile.oMapIdLine.get(oParaName.sNameId) ?? null;
      const aLinePara = String(oParaName.sPara).split('\n');
      // the-name-lines "<br>* McshXxxx.…", with their offset in the-para
      const aoLineName = aLinePara.map((sLine, nOffset) => ({ sLine: sLine.trim(), nOffset }))
        .filter(o => /^<br>\*\s*Mcsh[A-Z][a-z]+\./.test(o.sLine));
      const bFile = aoLineName.some(o => /^<br>\*\s*McshEngl\.[^!,]+!@Mcsh/.test(o.sLine));
      // the-line before it: "M!@McshXxx" of a-file-concept, else "M!=I"
      const rBefore = bFile ? /^<br>\*\s*McshEngl\.[^!,]+!@Mcsh/ : /^<br>\*\s*McshEngl\.[^!,]+![=][^!,]+,/;
      aoLineName.forEach((o, nIndex) => {
        if (!o.sLine.includes('!Attrbase')) return;
        const nLine = nLinePara != null ? nLinePara + o.nOffset : null;
        const aMsg = [];
        if (!/^<br>\*\s*McshEngl\.[^!,\s]+!Attrbase(!⇒[^!,\s]+)?,/.test(o.sLine))
          aMsg.push('is not "McshEngl.B!Attrbase," or "McshEngl.B!Attrbase!⇒M,"');
        // an-Hmmn line "I!Hmmn!⇒M" between them moves the-Attrbase one line down
        const nBefore = nIndex > 0 && /!Hmmn!⇒/.test(aoLineName[nIndex - 1].sLine) ? nIndex - 1 : nIndex;
        if (nBefore === 0 || !rBefore.test(aoLineName[nBefore - 1].sLine))
          aMsg.push(`is not right after "M!${bFile ? '@McshXxx' : '=I'}" (3rd name-line, or 4th of a-file-concept)`);
        if (aMsg.length) aoIssue.push(fIssue('WARN', 'MvrwFmmn07_Attrbase_line', oCnptFile.sNameFile, oCnpt,
          `attrbase_line: "${fStripTags(o.sLine).replace(/^\*\s*/, '')}" ${aMsg.join('; ')}`, nLine));
      });
    }
  }
  return aoIssue;
}

// 🔶 [MvrwGstr01_gnsp_then_spgn] gnsp_then_spgn: IF generic G has specific S (a-linked item of G's "specific-tree::")
//   THEN S has G as generic: G is in S's "generic-tree::" (as G:generic or a-link to G),
//   or S is a-part-section of G (without own generic-tree), or S reaches G through its generic-chain.
//   A-concept is a-key "McshDir000000#id" ("McshDir000000#" the-file-concept);
//   a-GS-TREE means its whole, a-para means its section.
// the-GS index of the-worldview, shared by MvrwGstr01_gnsp_then_spgn and MvrwGstr02_spgn_then_gnsp, built once per aoCnptFile.
const oWeakGstrIndex = new WeakMap();
function fGstrIndex(aoCnptFile) {
  if (oWeakGstrIndex.has(aoCnptFile)) return oWeakGstrIndex.get(aoCnptFile);
  const rGs = /^GENERIC-SPECIFIC-TREE of /;   // NOT "Name'GENERIC-SPECIFIC-TREE" of another concept
  const fHead = sPara => (/<br>\*\s*McshEngl\.(\S+?:generic)\b/.exec(sPara ?? '') ?? [])[1] ?? null;
  // index per file: the-CnptSect by id, the-para by id (with its section), the-top GS-TREE
  const ooFile = {};
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    const oF = { oCnptFile, ooSect: {}, ooPara: {}, sIdTopGs: null };
    for (const oCnpt of fFindCnpt(oCnptFile, 'CnptSect')) {
      oF.ooSect[oCnpt.sNameId] = oCnpt;
      for (const oPara of oCnpt.aoTitlePara ?? [])
        if (oPara.sNameId) oF.ooPara[oPara.sNameId] = { ...oPara, sIdSect: oCnpt.sNameId };
      if (!oCnpt.sIdWhole_elmt && rGs.test(oCnpt.sNameTitle ?? '')) oF.sIdTopGs = oCnpt.sNameId;
    }
    for (const oPara of oCnptFile.aoTitlePara ?? [])
      if (oPara.sNameId) oF.ooPara[oPara.sNameId] = { ...oPara, sIdSect: null };
    // a-<div id> para-concept the-overview misses (e.g. a-specific-tree with an-<ol> list): from the-raw sections,
    //   the-innermost section wins (aoRaw_sect has the-whole before its parts)
    const ooDiv = {};
    for (const oRaw of oCnptFile.aoRaw_sect ?? [])
      for (const aD of (oRaw.sRawHtml ?? '').matchAll(/<div id="([^"]+)">\s*<p>([^:<\n]+)::/g))
        if (!oF.ooPara[aD[1]]) {
          const nEnd = oRaw.sRawHtml.indexOf('</div>', aD.index);
          ooDiv[aD[1]] = { sNameId: aD[1], sNameTitle: aD[2].trim(), sPara: oRaw.sRawHtml.slice(aD.index, nEnd < 0 ? undefined : nEnd), sIdSect: oRaw.sNameId };
        }
    Object.assign(oF.ooPara, ooDiv);
    ooFile[oCnptFile.sNameFile.replace(/\.last\.html$/, '')] = oF;
  }
  // the-concept-key a-target (file, id) means
  const fKey = (sFile, sId) => {
    const oF = ooFile[sFile];
    if (!oF) return null;
    if (!sId || sId === 'idOverview') return sFile + '#';
    const sIdSect = oF.ooSect[sId] ? sId : (sId in oF.ooPara ? oF.ooPara[sId].sIdSect : undefined);
    if (sIdSect === undefined) return null;
    if (sIdSect === null) return sFile + '#';
    const oSect = oF.ooSect[sIdSect];
    if (rGs.test(oSect.sNameTitle ?? '')) return sFile + '#' + (oSect.sIdWhole_elmt ?? '');
    return sFile + '#' + sIdSect;
  };
  // the-generic-tree:: of a-concept: {id}gntr; of the-file-concept: the-top GS-TREE's {B}gntr
  const fGntr = sKey => {
    const [sFile, sId] = sKey.split('#');
    const oF = ooFile[sFile];
    const sB = sId || (oF.sIdTopGs ? oF.sIdTopGs.replace(/gstr$/, '') : null);
    const oP = sB ? oF.ooPara[sB + 'gntr'] : null;
    return oP && oP.sNameTitle === 'generic-tree' ? { sFile, oP } : null;
  };
  // the-links of an-item-line: <a href>, name!@McshDir000000.last.html#id (or the-short name!@McshDir000000#id)
  //   a-file-stem is any "Mcsh…" name, also a-word-index page: McshWrdidxElln01alfa_1, McshWrdidxElln24oméya
  const fRefs = (sFile, sLine) => {
    const aoRef = [];
    for (const aA of sLine.matchAll(/<a\b([^>]*)>([^<]*)<\/a>/g)) {
      if (/clsHide/.test(aA[1])) continue;
      const sHref = (/href="([^"]*)"/.exec(aA[1]) ?? [])[1] ?? '';
      if (sHref.startsWith('#')) { aoRef.push({ sFile, sId: sHref.slice(1), sText: aA[2] }); continue; }
      const aF = /(?:^|\/)(Mcsh[^\/#."\s]+)\.last\.html(?:#(.*))?$/.exec(sHref);
      if (aF) aoRef.push({ sFile: aF[1], sId: aF[2] ?? null, sText: aA[2] });
    }
    for (const aR of sLine.matchAll(/([^\s*,]+?)!@(Mcsh[^\s,#<"':!.]+)?(?:\.last\.html)?(?:#([^\s,<"':]+))?(?=[,\s]|$)/g))
      aoRef.push({ sFile: aR[2] ?? sFile, sId: aR[3] ?? null, sText: aR[1] });
    return aoRef;
  };
  const fItems = sPara => (sPara ?? '').split('\n').map(s => s.trim()).filter(s => /^<br>\*/.test(s));
  // the-item-lines of a-generic-tree:: that are generics: NOT in a-"=== label:" group
  const fGntrItems = sPara => {
    const aOut = [];
    let bLabel = false;
    for (const sLine of (sPara ?? '').split('\n').map(s => s.trim())) {
      if (/^<br>===/.test(sLine)) { bLabel = !/^<br>===\s*$/.test(sLine); continue; }
      if (!bLabel && /^<br>\*/.test(sLine)) aOut.push(sLine);
    }
    return aOut;
  };
  // X:generic name → concept-key
  const oNameGntr = {};
  for (const [sFile, oF] of Object.entries(ooFile)) {
    for (const [sId, oP] of Object.entries(oF.ooPara)) {
      if (oP.sNameTitle !== 'generic-tree') continue;
      const sHead = fHead(oP.sPara);
      const sB = sId.replace(/gntr$/, '');
      const sKey = oF.ooSect[sB] ? fKey(sFile, sB) : fKey(sFile, sId);
      if (sHead && sKey) oNameGntr[sHead] = sKey;
    }
  }
  // the-generics of a-concept, from its generic-tree:: (null: no generic-tree)
  const ooGeneric = {};
  const fGenerics = sKey => {
    if (sKey in ooGeneric) return ooGeneric[sKey];
    const oG = fGntr(sKey);
    if (!oG) return (ooGeneric[sKey] = null);
    const oSetKey = new Set();
    for (const sLine of fGntrItems(oG.oP.sPara)) {
      if (/^<br>\*\s*(McshEngl\.|\.\.\.)/.test(sLine)) continue;
      for (const aN of sLine.matchAll(/([^\s*,]+:generic)(?=[,\s]|$)/g)) if (oNameGntr[aN[1]]) oSetKey.add(oNameGntr[aN[1]]);
      for (const oR of fRefs(oG.sFile, sLine)) { const sK = fKey(oR.sFile, oR.sId); if (sK) oSetKey.add(sK); }
    }
    return (ooGeneric[sKey] = { oSetKey, oG });
  };
  // S reaches G through its generic-chain
  const fReaches = (sKeyS, sKeyG) => {
    const oSeen = new Set([sKeyS]);
    let aQueue = [sKeyS];
    for (let n = 0; n < 12 && aQueue.length; n++) {
      const aNext = [];
      for (const sK of aQueue) for (const sG of fGenerics(sK)?.oSetKey ?? []) {
        if (sG === sKeyG) return true;
        if (!oSeen.has(sG)) { oSeen.add(sG); aNext.push(sG); }
      }
      aQueue = aNext;
    }
    return false;
  };
  // S is a-part-section of G
  const fInside = (sKeyS, sKeyG) => {
    const [sFileS, sIdS] = sKeyS.split('#'), [sFileG, sIdG] = sKeyG.split('#');
    if (sFileS !== sFileG || !sIdS) return false;
    if (!sIdG) return true;
    let oS = ooFile[sFileS].ooSect[sIdS];
    while (oS && oS.sIdWhole_elmt) {
      if (oS.sIdWhole_elmt === sIdG) return true;
      oS = ooFile[sFileS].ooSect[oS.sIdWhole_elmt];
    }
    return false;
  };
  // the-specific-tree:: of a-concept: {id}sptr; of the-file-concept: the-top GS-TREE's {B}sptr
  const fSptr = sKey => {
    const [sFile, sId] = sKey.split('#');
    const oF = ooFile[sFile];
    const sB = sId || (oF.sIdTopGs ? oF.sIdTopGs.replace(/gstr$/, '') : null);
    const oP = sB ? oF.ooPara[sB + 'sptr'] : null;
    return oP && oP.sNameTitle === 'specific-tree' ? { sFile, oP } : null;
  };
  // the-item-lines of a-tree:: after its first "===", without an-addressWpg part
  const fTreeItems = sPara => {
    const aOut = [];
    let bAfter = false, bWeb = false;
    for (const sLine of (sPara ?? '').split('\n').map(s => s.trim())) {
      if (/^<br>===/.test(sLine)) { bAfter = true; bWeb = /address/i.test(sLine); continue; }
      // an-item "<br>* …", or a-list item "<li>…" of a-<div> specific-tree (e.g. the-blocks of Ucbk)
      if (bAfter && !bWeb && /^(<br>\*|<li>)/.test(sLine)) aOut.push(sLine);
    }
    return aOut;
  };
  // the-English names of a-concept (lower case): McshEngl names, !⇒ Fmmn, X of X:generic
  const fNames = sKey => {
    const [sFile, sId] = sKey.split('#');
    const oF = ooFile[sFile];
    const aoPara = sId ? (oF.ooSect[sId]?.aoTitlePara ?? []) : (oF.oCnptFile.aoTitlePara ?? []);
    const oSet = new Set();
    for (const oP of aoPara.filter(o => o.sNameTitle === 'name'))
      for (const aN of (oP.sPara ?? '').matchAll(/<br>\*\s*McshEngl\.([^\s,<]+)/g)) {
        oSet.add(aN[1].split('!')[0].toLowerCase());
        const aM = /!⇒\s*([^,\s]+)/.exec(aN[1]);
        if (aM) oSet.add(aM[1].toLowerCase());
      }
    const oG = fGntr(sKey), sHead = oG && fHead(oG.oP.sPara);
    if (sHead) oSet.add(sHead.replace(/:generic$/, '').toLowerCase());
    return oSet;
  };
  const oIndex = { rGs, ooFile, fHead, fKey, fGntr, fSptr, fRefs, fItems, fTreeItems, fNames, oNameGntr, fGenerics, fReaches, fInside };
  oWeakGstrIndex.set(aoCnptFile, oIndex);
  return oIndex;
}

// 🔶 [MvrwGstr01_gnsp_then_spgn] gnsp_then_spgn (see above fGstrIndex)
function fCheckGstrSpecificGeneric(aoCnptFile) {
  const aoIssue = [];
  const { ooFile, fHead, fKey, fGntr, fRefs, fGenerics, fReaches, fInside } = fGstrIndex(aoCnptFile);
  for (const [sFile, oF] of Object.entries(ooFile)) {
    for (const [sIdPara, oP] of Object.entries(oF.ooPara)) {
      if (oP.sNameTitle !== 'specific-tree') continue;
      const sB = sIdPara.replace(/sptr[A-Z0-9]?$/, '');
      const sKeyG = oF.ooSect[sB] ? fKey(sFile, sB) : fKey(sFile, sIdPara);
      if (!sKeyG) continue;
      // G by the-head of this specific-tree:: "McshEngl.X.specific", else of its generic-tree:: "X:generic"
      const oGntrG = fGntr(sKeyG);
      const sNameG = (/<br>\*\s*McshEngl\.(\S+?\.specific)(?=[,\s<]|$)/.exec(oP.sPara ?? '') ?? [])[1]
        || (oGntrG && fHead(oGntrG.oP.sPara)) || sKeyG;
      const oSectG = oF.ooSect[sKeyG.split('#')[1]] ?? null;
      let bAfter = false, bWeb = false;
      for (const sLine of (oP.sPara ?? '').split('\n').map(s => s.trim())) {
        if (/^<br>===/.test(sLine)) { bAfter = true; bWeb = /address/i.test(sLine); continue; }
        if (!bAfter || bWeb || !/^<br>\*/.test(sLine)) continue;
        for (const oR of fRefs(sFile, sLine)) {
          const sKeyS = fKey(oR.sFile, oR.sId);
          if (!sKeyS || sKeyS === sKeyG) continue;
          const oGen = fGenerics(sKeyS);
          if (oGen && oGen.oSetKey.has(sKeyG)) continue;
          if (!oGen && fInside(sKeyS, sKeyG)) continue;
          if (oGen && fReaches(sKeyS, sKeyG)) continue;
          const sWhere = oGen ? `${oGen.oG.sFile}:${ooFile[oGen.oG.sFile].oCnptFile.oMapIdLine?.get(oGen.oG.oP.sNameId) ?? '?'}` : '';
          aoIssue.push(fIssue('WARN', 'MvrwGstr01_gnsp_then_spgn', oF.oCnptFile.sNameFile, oSectG,
            oGen
              ? `gnsp_then_spgn: "${oR.sText}" is a specific of ${sNameG}, but its generic-tree:: (${sWhere}) does not list it`
              : `gnsp_then_spgn: "${oR.sText}" (${sKeyS}) is a specific of ${sNameG}, but has no generic-tree::`,
            oF.oCnptFile.oMapIdLine?.get(sIdPara) ?? null));
        }
      }
    }
  }
  return aoIssue;
}

// 🔶 [MvrwGstr02_spgn_then_gnsp] spgn_then_gnsp: IF specific S has generic G (the-FIRST item of a-"===" group of S's
//   "generic-tree::"; the-next items of the-group are its chain) THEN G has S in its "specific-tree::"
//   (a-link to S, or a-text item = a-name of S), or S is a-part-section of G.
//   Skipped: McshEngl head, "...entity:genericChain", a-"=== label:" group (addressWpg, sibling-of-X: ...), entity itself,
//   a-first item that is NOT a-concept.
function fCheckGstrGenericSpecific(aoCnptFile) {
  const aoIssue = [];
  const { ooFile, fHead, fKey, fGntr, fSptr, fRefs, fTreeItems, fNames, oNameGntr, fInside } = fGstrIndex(aoCnptFile);
  const fStripItem = sLine => fStripTags(sLine.replace(/^<br>\*\s*/, '')).replace(/!@\S+/g, '').replace(/,\s*$/, '').trim().toLowerCase();
  for (const [sFile, oF] of Object.entries(ooFile)) {
    for (const [sIdPara, oP] of Object.entries(oF.ooPara)) {
      if (oP.sNameTitle !== 'generic-tree') continue;
      const sB = sIdPara.replace(/gntr$/, '');
      const sKeyS = oF.ooSect[sB] ? fKey(sFile, sB) : fKey(sFile, sIdPara);
      if (!sKeyS) continue;
      const sNameS = fHead(oP.sPara) || sKeyS;
      const oSectS = oF.ooSect[sKeyS.split('#')[1]] ?? null;
      // the-first item of every "===" group
      const aFirst = [];
      let bNew = false, bWeb = false;
      for (const sLine of (oP.sPara ?? '').split('\n').map(s => s.trim())) {
        // a-"=== label:" group (addressWpg, sibling-of-X:, att-tree-of-X: ...) holds NO generics
        if (/^<br>===/.test(sLine)) { bNew = true; bWeb = !/^<br>===\s*$/.test(sLine); continue; }
        if (!bNew || bWeb || !/^<br>\*/.test(sLine) || /^<br>\*\s*(McshEngl\.|\.\.\.)/.test(sLine)) continue;
        aFirst.push(sLine); bNew = false;
      }
      let oNamesS = null;
      for (const sLine of aFirst) {
        const aN = /^<br>\*\s*([^\s*,]+:generic)(?=[,\s]|$)/.exec(sLine);
        const oR = aN ? null : fRefs(sFile, sLine)[0];
        const sKeyG = aN ? oNameGntr[aN[1]] : (oR ? fKey(oR.sFile, oR.sId) : null);
        if (!sKeyG || sKeyG === sKeyS || sKeyG === 'McshCor000003#') continue;   // not a-concept, itself, entity
        if (fInside(sKeyS, sKeyG)) continue;
        const sNameG = aN ? aN[1] : (fGntr(sKeyG) && fHead(fGntr(sKeyG).oP.sPara)) || sKeyG;
        const oSp = fSptr(sKeyG);
        if (!oSp) {
          aoIssue.push(fIssue('WARN', 'MvrwGstr02_spgn_then_gnsp', oF.oCnptFile.sNameFile, oSectS,
            `spgn_then_gnsp: "${sNameS}" has generic ${sNameG}, but ${sNameG} has no specific-tree::`,
            oF.oCnptFile.oMapIdLine?.get(sIdPara) ?? null));
          continue;
        }
        const aItem = fTreeItems(oSp.oP.sPara);
        if (aItem.some(s => fRefs(oSp.sFile, s).some(o => fKey(o.sFile, o.sId) === sKeyS))) continue;
        oNamesS ??= fNames(sKeyS);
        if (aItem.some(s => { const sT = fStripItem(s); return oNamesS.has(sT) || oNamesS.has(sT.replace(/:generic$/, '')); })) continue;
        const sWhere = `${oSp.sFile}:${ooFile[oSp.sFile].oCnptFile.oMapIdLine?.get(oSp.oP.sNameId) ?? '?'}`;
        aoIssue.push(fIssue('WARN', 'MvrwGstr02_spgn_then_gnsp', oF.oCnptFile.sNameFile, oSectS,
          `spgn_then_gnsp: "${sNameS}" has generic ${sNameG}, but its specific-tree:: (${sWhere}) does not list it`,
          oF.oCnptFile.oMapIdLine?.get(sIdPara) ?? null));
      }
    }
  }
  return aoIssue;
}

// 🔶 [MvrwFmmn11_line] line: the-Fmmn (main-mind-name) is on the-FIRST line of name::
//   a) "M," : the-Fmmn only (no descriptive-name), first;
//   b) "D!⇒M," first and "M!=D," second (D the-descriptive-name).
//   A-concept without Fmmn is skipped.
function fCheckFmmnLine(aoCnptFile) {
  const aoIssue = [];
  const fEsc = sIn => sIn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    for (const oCnpt of [fFindCnptOfFile(oCnptFile), ...fFindCnpt(oCnptFile)]) {
      const sFmmn = oCnpt?.sNameMainMindFrml;
      if (!sFmmn) continue;
      const oParaName = oCnpt.sType === 'CnptFile'
        ? (oCnptFile.aoTitlePara ?? []).find(oPara => oPara.sNameTitle === 'name')
        : fFindParaAll(oCnpt, 'name')[0];
      if (!oParaName) continue;
      const nLinePara = oCnptFile.oMapIdLine.get(oParaName.sNameId) ?? null;
      // the-name-lines "<br>* McshXxxx.body,", body without the-final comma
      const aoLineName = String(oParaName.sPara ?? '').split('\n')
        .map((sLine, nOffset) => ({ aM: /^<br>\*\s*Mcsh[A-Z][a-z]+\.([^,]*),/.exec(sLine.trim()), nOffset }))
        .filter(o => o.aM).map(o => ({ sBody: o.aM[1].trim(), nOffset: o.nOffset }));
      if (!aoLineName.length) continue;
      const fBase = sBody => sBody.split('!')[0].trim();
      const oLineFmmn = aoLineName.find(o => fBase(o.sBody) === sFmmn && !/!⇒/.test(o.sBody));
      if (!oLineFmmn) continue;
      // D: all after the-FIRST "!=" (a-"!" inside D stays: Mcsnotn.(!=)_translation), without a-trailing "!⇒X"
      const sDesc = (/!=(.+)$/.exec(oLineFmmn.sBody) ?? [])[1]?.replace(/!⇒[^!]*$/, '').trim() ?? '';
      const [oL1, oL2] = aoLineName;
      let sWant = '';
      if (!sDesc) {
        if (oL1 !== oLineFmmn) sWant = `the-first name-line is "${sFmmn}"`;
      } else {
        const bL1 = new RegExp(`^${fEsc(sDesc)}!⇒${fEsc(sFmmn)}$`).test(oL1.sBody);
        if (!bL1 || oL2 !== oLineFmmn) sWant = `the-first name-line is "${sDesc}!⇒${sFmmn}", the-second "${sFmmn}!=${sDesc}"`;
      }
      if (!sWant) continue;
      aoIssue.push(fIssue('WARN', 'MvrwFmmn11_line', oCnptFile.sNameFile, oCnpt,
        `line: the-Fmmn "${sFmmn}" is NOT on the-first name-line (now: "${oL1.sBody}"): ${sWant}`,
        nLinePara != null ? nLinePara + oL1.nOffset : null));
    }
  }
  return aoIssue;
}

/**
 * OUTPUT: the-name:: lines of a-concept "<br>* McshXxxx.body," as [{sLine, sBody, nLine}],
 *   sBody without the-final comma, nLine the-file-line (null when unknown); [] without name::.
 */
function fNameLinesHmmn(oCnptFile, oCnpt) {
  const oParaName = oCnpt.sType === 'CnptFile'
    ? (oCnptFile.aoTitlePara ?? []).find(oPara => oPara.sNameTitle === 'name')
    : fFindParaAll(oCnpt, 'name')[0];
  if (!oParaName) return [];
  const nLinePara = oCnptFile.oMapIdLine.get(oParaName.sNameId) ?? null;
  return String(oParaName.sPara ?? '').split('\n')
    .map((sLine, nOffset) => ({ sLine: sLine.trim(), nOffset }))
    .filter(o => /^<br>\*\s*Mcsh[A-Z][a-z]+\./.test(o.sLine))
    .map(o => ({ sLine: o.sLine,
      sBody: (/^<br>\*\s*Mcsh[A-Z][a-z]+\.([^,]*),/.exec(o.sLine) ?? [])[1]?.trim() ?? '',
      nLine: nLinePara != null ? nLinePara + o.nOffset : null }));
}
// the-Hmmn line: "McshEngl.I!Hmmn!⇒M," → [I, M]; null when not well-written
const rHmmnLine = /^<br>\*\s*McshEngl\.([^!,\s]+)!Hmmn!⇒([^!,\s]+),/;
// the-Hmmn I: words (letters, digits) joined with "-", NO formal separators ' . : ; / _ and NO space
const rHmmnChar = /^[\p{L}\p{N}]+(-+[\p{L}\p{N}]+)*$/u;

// 🔴 [MvreHmmn01_char] Hmmn_char: the-human--main-mind-name line is "McshEngl.I!Hmmn!⇒M,"
//   and I has ONLY words joined with "-": no ' . : ; / _ and no space.
function fCheckHmmnChar(aoCnptFile) {
  const aoIssue = [];
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    for (const oCnpt of [fFindCnptOfFile(oCnptFile), ...fFindCnpt(oCnptFile)]) {
      if (!oCnpt) continue;
      for (const o of fNameLinesHmmn(oCnptFile, oCnpt)) {
        if (!o.sLine.includes('!Hmmn')) continue;
        const aM = rHmmnLine.exec(o.sLine);
        let sMsg = '';
        if (!aM) sMsg = 'is not "McshEngl.I!Hmmn!⇒M,"';
        else if (!rHmmnChar.test(aM[1])) sMsg = `"${aM[1]}" has a-formal separator (' . : ; / _) or a-space; join its words with "-"`;
        if (sMsg) aoIssue.push(fIssue('ERROR', 'MvreHmmn01_char', oCnptFile.sNameFile, oCnpt,
          `Hmmn_char: "${fStripTags(o.sLine).replace(/^\*\s*/, '')}" ${sMsg}`, o.nLine));
      }
    }
  }
  return aoIssue;
}

// 🔶 [MvrwHmmn02_line] Hmmn_line: a-concept with Fmmn M has at most ONE "McshEngl.I!Hmmn!⇒M," line,
//   it points to the-concept's own Fmmn M, and it is
//   a) the-3rd name-line, right after "M!=D" (or after "M!@McshXxx" of a-file-concept), or
//   b) the-1st name-line, when the-descriptive-name D is the-Hmmn: "I!Hmmn!⇒M," + "M!=I,".
function fCheckHmmnLine(aoCnptFile) {
  const aoIssue = [];
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    for (const oCnpt of [fFindCnptOfFile(oCnptFile), ...fFindCnpt(oCnptFile)]) {
      if (!oCnpt) continue;
      const aoLine = fNameLinesHmmn(oCnptFile, oCnpt);
      const anHmmn = aoLine.map((o, n) => rHmmnLine.test(o.sLine) ? n : -1).filter(n => n >= 0);
      if (!anHmmn.length) continue;
      const sFmmn = oCnpt.sNameMainMindFrml ?? '';
      const fWarn = (o, sMsg) => aoIssue.push(fIssue('WARN', 'MvrwHmmn02_line', oCnptFile.sNameFile, oCnpt,
        `Hmmn_line: "${fStripTags(o.sLine).replace(/^\*\s*/, '')}" ${sMsg}`, o.nLine));
      anHmmn.slice(1).forEach(n => fWarn(aoLine[n], 'is a-second Hmmn line; a-concept has ONE'));
      const nHmmn = anHmmn[0], oHmmn = aoLine[nHmmn];
      const [, sHmmn, sTarget] = rHmmnLine.exec(oHmmn.sLine);
      if (!sFmmn) { fWarn(oHmmn, 'is in a-concept without Fmmn'); continue; }
      if (sTarget !== sFmmn) { fWarn(oHmmn, `points to "${sTarget}", not to the-Fmmn "${sFmmn}" of the-concept`); continue; }
      const bFirst = nHmmn === 0 && aoLine[1]?.sBody === `${sFmmn}!=${sHmmn}`;
      const sPrev = aoLine[nHmmn - 1]?.sBody ?? '';
      const bAfter = nHmmn > 0 && (sPrev.startsWith(`${sFmmn}!=`) || sPrev.startsWith(`${sFmmn}!@Mcsh`));
      if (!bFirst && !bAfter) fWarn(oHmmn,
        `is not right after "${sFmmn}!=D" (3rd name-line), nor the-1st line followed by "${sFmmn}!=${sHmmn}"`);
    }
  }
  return aoIssue;
}

// 🔶 [MvrwHmmn03_unique] Hmmn_unique: an-human--main-mind-name I is unique in the-worldview,
//   ONE concept has "McshEngl.I!Hmmn!⇒M,"; it reads all aoCnptFile.
function fCheckHmmnUnique(aoCnptFile) {
  const aoIssue = [];
  const oMapHmmn = new Map();   // I → [{oCnptFile, oCnpt, nLine, sTarget}]
  for (const oCnptFile of aoCnptFile) {
    if (oCnptFile.sError) continue;
    for (const oCnpt of [fFindCnptOfFile(oCnptFile), ...fFindCnpt(oCnptFile)]) {
      if (!oCnpt) continue;
      for (const o of fNameLinesHmmn(oCnptFile, oCnpt)) {
        const aM = rHmmnLine.exec(o.sLine);
        if (!aM) continue;
        if (!oMapHmmn.has(aM[1])) oMapHmmn.set(aM[1], []);
        oMapHmmn.get(aM[1]).push({ oCnptFile, oCnpt, nLine: o.nLine, sTarget: aM[2] });
      }
    }
  }
  for (const [sHmmn, ao] of oMapHmmn) {
    if (ao.length < 2) continue;
    const sWhere = ao.map(o => `${o.oCnptFile.sNameFile.replace(/\.last\.html$/, '')}:${o.nLine ?? '?'} (${o.sTarget})`).join(', ');
    for (const o of ao) aoIssue.push(fIssue('WARN', 'MvrwHmmn03_unique', o.oCnptFile.sNameFile, o.oCnpt,
      `Hmmn_unique: the-Hmmn "${sHmmn}" is in ${ao.length} concepts: ${sWhere}`, o.nLine));
  }
  return aoIssue;
}

// 🔶 [MvrwGstr03_inherited_attr] inherited_attr: the-inheritance of numbered attributes (inheritMcsh.mjs):
//   - an-inherited attribute is numbered: it takes the-NN_ of the-chain-attribute it refines;
//   - an-own attribute is numbered AFTER the-last number of the-inherited-attr-chain;
//   - a-chain-attribute can change its name, NOT its number;
//   - the-title "02_valence of relation" is the-descriptive-name "relation'02_valence" of the-attribute.
//   It reads the-whole worldview (a-generic may be in another file), reports on aoCnptFile only.
function fCheckInheritAttr(aoCnptFile, sPathDir) {
  if (!sPathDir) return [];
  const oSetFile = new Set(aoCnptFile.filter(o => !o.sError).map(o => o.sNameFile));
  return fFindInheritAttr(sPathDir)
    .filter(oI => oSetFile.has(oI.sNameShort + '.last.html'))
    .map(oI => fIssue('WARN', 'MvrwGstr03_inherited_attr', oI.sNameShort + '.last.html', null, oI.sMessage, oI.nLine));
}

// 🔶 [MvrwGstr04_vicious_circle] vicious_circle: the-generics of a-concept (its generic-tree::, as
//   MvrwGstr01/02 read it: a-link, a-name!@file#id, an-X:generic name) never lead back to it:
//   NOT X generic of Y and Y generic of X, NOT X → Y → … → X, NOT X generic of X.
//   Every concept of a-circle is-reported, on the-line of its generic-tree::, with the-circle from it.
//   It sees the-circles inside the-files it checks (a-whole worldview run sees them all).
function fCheckGstrCircle(aoCnptFile) {
  const aoIssue = [];
  const { ooFile, fKey, fGntr, fGenerics } = fGstrIndex(aoCnptFile);
  // the-concepts with a-generic-tree:: and their generics
  const oMapGeneric = new Map();
  for (const [sFile, oF] of Object.entries(ooFile)) {
    for (const [sId, oP] of Object.entries(oF.ooPara)) {
      if (oP.sNameTitle !== 'generic-tree') continue;
      const sB = sId.replace(/gntr$/, '');
      const sKey = oF.ooSect[sB] ? fKey(sFile, sB) : fKey(sFile, sId);
      if (sKey && !oMapGeneric.has(sKey)) oMapGeneric.set(sKey, [...(fGenerics(sKey)?.oSetKey ?? [])]);
    }
  }
  // the-circles: the-strongly-connected components (Tarjan, without recursion) of 2+ concepts, or X generic of X
  const oMapIndex = new Map(), oMapLow = new Map(), oSetOnStack = new Set(), aStack = [], aaComp = [];
  let nIndex = 0;
  for (const sStart of oMapGeneric.keys()) {
    if (oMapIndex.has(sStart)) continue;
    const aoWork = [{ sV: sStart, nNext: 0 }];
    oMapIndex.set(sStart, nIndex); oMapLow.set(sStart, nIndex++); aStack.push(sStart); oSetOnStack.add(sStart);
    while (aoWork.length) {
      const oTop = aoWork[aoWork.length - 1];
      const aG = oMapGeneric.get(oTop.sV) ?? [];
      if (oTop.nNext < aG.length) {
        const sW = aG[oTop.nNext++];
        if (!oMapIndex.has(sW)) {
          oMapIndex.set(sW, nIndex); oMapLow.set(sW, nIndex++); aStack.push(sW); oSetOnStack.add(sW);
          aoWork.push({ sV: sW, nNext: 0 });
        } else if (oSetOnStack.has(sW)) oMapLow.set(oTop.sV, Math.min(oMapLow.get(oTop.sV), oMapIndex.get(sW)));
        continue;
      }
      aoWork.pop();
      if (aoWork.length) {
        const sParent = aoWork[aoWork.length - 1].sV;
        oMapLow.set(sParent, Math.min(oMapLow.get(sParent), oMapLow.get(oTop.sV)));
      }
      if (oMapLow.get(oTop.sV) !== oMapIndex.get(oTop.sV)) continue;
      const aComp = [];
      let sW;
      do { sW = aStack.pop(); oSetOnStack.delete(sW); aComp.push(sW); } while (sW !== oTop.sV);
      if (aComp.length > 1 || aG.includes(oTop.sV)) aaComp.push(aComp);
    }
  }
  // a-concept's title
  const fTitle = sKey => {
    const [sFile, sId] = sKey.split('#');
    const oF = ooFile[sFile];
    const sTitle = sId ? (oF?.ooSect[sId]?.sNameTitle ?? sId) : (oF?.oCnptFile.sNameTitle ?? sFile);
    return fStripTags(String(sTitle)).replace(/\s+/g, ' ').trim();
  };
  for (const aComp of aaComp) {
    const oSetComp = new Set(aComp);
    for (const sKey of aComp) {
      // the-shortest way back to sKey through its generics inside the-circle
      const oMapFrom = new Map([[sKey, null]]);
      let aLevel = [sKey], sLast = null;
      while (aLevel.length && !sLast) {
        const aNext = [];
        for (const sV of aLevel) for (const sG of oMapGeneric.get(sV) ?? []) {
          if (!oSetComp.has(sG)) continue;
          if (sG === sKey) { sLast = sV; break; }
          if (!oMapFrom.has(sG)) { oMapFrom.set(sG, sV); aNext.push(sG); }
        }
        aLevel = aNext;
      }
      const aWay = [];
      for (let sV = sLast; sV !== null && sV !== undefined; sV = oMapFrom.get(sV)) aWay.unshift(sV);
      const [sFile, sId] = sKey.split('#');
      const oF = ooFile[sFile];
      const oG = fGntr(sKey);
      const nLine = oG ? oF.oCnptFile.oMapIdLine.get(oG.oP.sNameId) ?? null : null;
      const sWay = [...aWay, sKey].map(sK => `"${fTitle(sK)}"`).join(' → ');
      aoIssue.push(fIssue('WARN', 'MvrwGstr04_vicious_circle', oF.oCnptFile.sNameFile, sId ? oF.ooSect[sId] ?? null : null,
        `vicious_circle: "${fTitle(sKey)}" is a-generic of itself through its generic-trees: ${sWay} ` +
        `(the-arrow: "has generic")`, nLine));
    }
  }
  return aoIssue;
}

function fRunChecksMcsh(aoCnptFile, sPathDir, bQuietIn = false, aCodeIn = []) {
  const aoAll = [];
  // bQuietIn: no progress-lines, for reportMcsh.mjs which prints its own report
  const fWrite = sIn => { if (!bQuietIn) process.stdout.write(sIn); };
  const fLog   = sIn => { if (!bQuietIn) console.log(sIn); };
  // aCodeIn: run ONLY the-checks of these rules (validatorMcsh --code); empty: all
  const aoCheck = [
    { aCode: ['MvreFile01_overview'], sLabel: '   MvreFile01_overview    File-Mcsh (idOverview)... ', fCheck: () => fCheckCnptFile(aoCnptFile) },
    { aCode: ['MvreName01_duplicate_line'], sLabel: '   MvreName01_duplicate_line    Duplicate names (every McsLago)... ', fCheck: () => fCheckDuplicateName(aoCnptFile) },
    { aCode: ['MvreName02_comma'], sLabel: '   MvreName02_comma    Name-line comma... ', fCheck: () => fCheckNameComma(aoCnptFile) },
    { aCode: ['MvreFmmn01_char'], sLabel: '   MvreFmmn01_char Fmmn Fmmn_char... ', fCheck: () => fCheckFmmnHyphen(aoCnptFile) },
    { aCode: ['MvreHmmn01_char'], sLabel: '   MvreHmmn01_char Hmmn Hmmn_char... ', fCheck: () => fCheckHmmnChar(aoCnptFile) },
    { aCode: ['MvrwSect01_description_miss', 'MvrwSect02_description_empty'], sLabel: '   MvrwSect01_description_miss/MvrwSect02_description_empty Section descriptions... ', fCheck: () => fCheckDescription(aoCnptFile) },
    { aCode: ['MvrwSect03_name_miss', 'MvrwSect04_name_empty'], sLabel: '   MvrwSect03_name_miss/MvrwSect04_name_empty Section names... ', fCheck: () => fCheckName(aoCnptFile) },
    { aCode: ['MvrwMisc01_date'], sLabel: '   MvrwMisc01_date    Dates... ', fCheck: () => fCheckDate(aoCnptFile) },
    { aCode: ['MvreId01_prefix_idX'], sLabel: '   MvreId01_prefix_idX  Ids prefix_idX... ', fCheck: () => fCheckIdPrefix(aoCnptFile) },
    { aCode: ['MvrwId01_char'], sLabel: '   MvrwId01_char  Ids id_char... ', fCheck: () => fCheckIdChar(aoCnptFile) },
    { aCode: ['MvrwId02_suffix_dong'], sLabel: '   MvrwId02_suffix_dong  Ids dong_DOING_suffix... ', fCheck: () => fCheckIdDong(aoCnptFile) },
    { aCode: ['MvrwId04_suffix_eval'], sLabel: '   MvrwId04_suffix_eval  Ids eval_evaluation_suffix... ', fCheck: () => fCheckIdEval(aoCnptFile) },
    { aCode: ['MvrwId05_suffix_evog'], sLabel: '   MvrwId05_suffix_evog  Ids evog_evoluting_suffix... ', fCheck: () => fCheckIdEvog(aoCnptFile) },
    { aCode: ['MvrwId06_suffix_irsc'], sLabel: '   MvrwId06_suffix_irsc  Ids irsc_info_resource_suffix... ', fCheck: () => fCheckIdIrsc(aoCnptFile) },
    { aCode: ['MvrwId07_suffix_pntr'], sLabel: '   MvrwId07_suffix_pntr  Ids pntr_parent_tree_suffix... ', fCheck: () => fCheckIdPntr(aoCnptFile) },
    { aCode: ['MvrwId08_suffix_chtr'], sLabel: '   MvrwId08_suffix_chtr  Ids chtr_child_tree_suffix... ', fCheck: () => fCheckIdChtr(aoCnptFile) },
    { aCode: ['MvrwId09_suffix_wltr'], sLabel: '   MvrwId09_suffix_wltr  Ids wltr_whole_tree_suffix... ', fCheck: () => fCheckIdWltr(aoCnptFile) },
    { aCode: ['MvrwId10_suffix_prtr'], sLabel: '   MvrwId10_suffix_prtr  Ids prtr_part_tree_suffix... ', fCheck: () => fCheckIdPrtr(aoCnptFile) },
    { aCode: ['MvrwId11_suffix_gntr'], sLabel: '   MvrwId11_suffix_gntr  Ids gntr_generic_tree_suffix... ', fCheck: () => fCheckIdGntr(aoCnptFile) },
    { aCode: ['MvrwId12_suffix_sptr'], sLabel: '   MvrwId12_suffix_sptr  Ids sptr_specific_tree_suffix... ', fCheck: () => fCheckIdSptr(aoCnptFile) },
    { aCode: ['MvrwId13_suffix_srtr'], sLabel: '   MvrwId13_suffix_srtr  Ids srtr_structure_suffix... ', fCheck: () => fCheckIdSrtr(aoCnptFile) },
    { aCode: ['MvrwGstr01_gnsp_then_spgn'], sLabel: '   MvrwGstr01_gnsp_then_spgn gnsp_then_spgn... ', fCheck: () => fCheckGstrSpecificGeneric(aoCnptFile) },
    { aCode: ['MvrwGstr02_spgn_then_gnsp'], sLabel: '   MvrwGstr02_spgn_then_gnsp spgn_then_gnsp... ', fCheck: () => fCheckGstrGenericSpecific(aoCnptFile) },
    { aCode: ['MvrwGstr03_inherited_attr'], sLabel: '   MvrwGstr03_inherited_attr inherited_attr... ', fCheck: () => fCheckInheritAttr(aoCnptFile, sPathDir) },
    { aCode: ['MvrwGstr04_vicious_circle'], sLabel: '   MvrwGstr04_vicious_circle vicious_circle... ', fCheck: () => fCheckGstrCircle(aoCnptFile) },
    { aCode: ['MvrwFmmn01_Attrbase'], sLabel: '   MvrwFmmn01_Attrbase Fmmn Attrbase... ', fCheck: () => fCheckFmmnAttrbaseBegin(aoCnptFile) },
    { aCode: ['MvrwFmmn02_evolg'], sLabel: '   MvrwFmmn02_evolg Fmmn evolg_evoluting... ', fCheck: () => fCheckFmmnEvolg(aoCnptFile) },
    { aCode: ['MvrwFmmn03_eval'], sLabel: '   MvrwFmmn03_eval Fmmn evaln_evaluation, evalg_evaluating... ', fCheck: () => fCheckFmmnEvalg(aoCnptFile) },
    { aCode: ['MvrwFmmn04_doing'], sLabel: '   MvrwFmmn04_doing Fmmn doing_DOING... ', fCheck: () => fCheckFmmnDoing(aoCnptFile) },
    { aCode: ['MvrwFmmn05_infrsc'], sLabel: '   MvrwFmmn05_infrsc Fmmn infrsc_info_resource... ', fCheck: () => fCheckFmmnInfrsc(aoCnptFile) },
    { aCode: ['MvrwFmmn06_srtr'], sLabel: '   MvrwFmmn06_srtr Fmmn srtr_structure... ', fCheck: () => fCheckFmmnSrtr(aoCnptFile) },
    { aCode: ['MvrwFmmn07_Attrbase_line'], sLabel: '   MvrwFmmn07_Attrbase_line Fmmn attrbase_line... ', fCheck: () => fCheckFmmnAttrbase(aoCnptFile) },
    { aCode: ['MvrwFmmn08_need'], sLabel: '   MvrwFmmn08_need Fmmn fmmn_attr... ', fCheck: () => fCheckFmmnAttr(aoCnptFile) },
    { aCode: ['MvrwFmmn09_human'], sLabel: '   MvrwFmmn09_human Fmmn human_fmmn... ', fCheck: () => fCheckFmmnHuman(aoCnptFile) },
    { aCode: ['MvrwFmmn10_attribute'], sLabel: '   MvrwFmmn10_attribute Fmmn attribute... ', fCheck: () => fCheckAttribute(aoCnptFile) },
    { aCode: ['MvrwFmmn11_line'], sLabel: '   MvrwFmmn11_line Fmmn line... ', fCheck: () => fCheckFmmnLine(aoCnptFile) },
    { aCode: ['MvrwHmmn02_line'], sLabel: '   MvrwHmmn02_line Hmmn Hmmn_line... ', fCheck: () => fCheckHmmnLine(aoCnptFile) },
    { aCode: ['MvrwHmmn03_unique'], sLabel: '   MvrwHmmn03_unique Hmmn Hmmn_unique... ', fCheck: () => fCheckHmmnUnique(aoCnptFile) },
    { aCode: ['MvrwName01_formal'], sLabel: '   MvrwName01_formal Names formal... ', fCheck: () => fCheckFormal(aoCnptFile) },
  ];
  for (const oCheck of aoCheck) {
    if (aCodeIn.length && !oCheck.aCode.some(sCode => aCodeIn.includes(sCode))) continue;
    fWrite(oCheck.sLabel);
    const aoIssue = oCheck.fCheck();
    aoAll.push(...aoIssue);
    fLog(`${aoIssue.length} issues`);
  }
  return aoAll;
}

export {
  fRunChecksMcsh,
  fCodeFull,      // validatorMcsh, reportMcsh, createMcsh: --code MvrwId13 = MvrwId13_suffix_srtr
  aCodeMcsh,      // reportMcsh.mjs lists them
  fFormalMvrwName01,   // createMcsh.mjs fixes MvrwName01_formal with it
  fBuildMapName,  // dupMcsh.mjs reports the-duplicate-names from this map
  fGstrIndex      // the-generic-tree index of the-worldview (MvrwGstr01/02), for reports: vicious circles
}
