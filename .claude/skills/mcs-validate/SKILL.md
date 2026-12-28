---
name: mcs-validate
description: Run the dirMcshmgr Mcs validator on the dirMcsh worldview, read its findings (Mvr../Hvr.. codes) and fix them, safely and verifiably. Use this whenever the user mentions validating, checking or reporting on dirMcsh / Mcsh / Hitp files, a validator code like MvrwSect01, MvrwFmmn10, MvreFmmn01, Hvre07, Hvrw08, reportMcsh, createMcsh, dupMcsh, validator-report, heading gaps, unclosed sections, missing description::, duplicate names or broken anchors — even if they don't say "validator".
---

# Mcs validate-and-fix

The worldview lives at `C:/dirNodews/dirMcsh` (621 `*.last.html` files).
The tools live in `dirValid/` of this repo and always take the worldview path
as their first argument. Run them from the repo root.

## The rule codes

Mcsh rules (`structuralMcsh.js`, Mcsh* files only):

The code is `Mvr` + `e` (error) | `w` (warning) + group + number + `_` + a short tag.
**Fmmn** = the formal-main-mind-name, the text after `!⇒` that also has its own
name-line (`descriptive!⇒Fmmn`, `Fmmn!=descriptive`). It is NOT the descriptive
(Dmmn) or other main-names; the `MvreFmmn` / `MvrwFmmn` rules check only the Fmmn.

| Code   | Meaning |
|--------|---------|
| MvreFile01_overview | (error) concept-file missing idOverview section |
| MvrwSect01_description_miss | (warning) concept-section missing description:: (not in or a `<section class="clsText">`, like Sect02..04) |
| MvrwSect02_description_empty | (warning) description:: empty (only "·") |
| MvrwSect03_name_miss | (warning) concept-section missing name:: |
| MvrwSect04_name_empty | (warning) name:: has zero valid Mcsh* entries |
| MvreName01_duplicate_line | (error) duplicate name-line (the whole line to the comma) in a McsLago, across the worldview |
| MvreName02_comma | (error) a name-line without a comma, or with one in the middle: after the comma all is a comment |
| MvrwId01_char | (warning) an id (`id="…"`, `href="…#…"`) has only `A-Z a-z 0-9 _` |
| MvrwId02_suffix_dong … MvrwId13_suffix_srtr | (warning) the id of a "DOING of X" ends in `dong`, "evaluation of X" `eval`, "evoluting of X" `evog`, "info-resource of X" `irsc`, parent-tree:: `pntr`, child-tree:: `chtr`, whole-tree:: `wltr`, part-tree:: `prtr`, generic-tree:: `gntr`, specific-tree:: `sptr` (or `sptrA`, `sptr2` of a list), "structure of X" `srtr` (Id02, 04..13; no Id03) |
| MvreFmmn01_char | (error) an Fmmn has ONLY English letters, digits and `_` (no hyphen, no dot); `--mainname` fixes a hyphen |
| MvrwFmmn01_Attrbase | (warning) the Fmmn of the attributes of a concept (its direct parts with an Fmmn, "Y of X" and "X.Y") begins with its Attrbase B (`McshEngl.B!Attrbase,`); an alias that begins with B (`McshEngl.Systsector!⇒sector_vs_system,`) keeps its own Fmmn; SciX / DissX / RltnX need such an alias |
| MvrwFmmn02_evolg | (warning) the Fmmn of "evoluting of X" ends in `Xevolg` |
| MvrwFmmn03_eval | (warning) the Fmmn of "evaluation of X" ends in `Xevaln` (of "evaluating of X" in `Xevalg`) |
| MvrwFmmn04_doing | (warning) the Fmmn of "DOING of X" ends in `Xdoing` |
| MvrwFmmn05_infrsc | (warning) the Fmmn of "info-resource of X" ends in `Xinfrsc`; only a section with subsections has an Fmmn, a leaf has only `X'info_resource` (tag `infrsc_info_resource_leaf`) |
| MvrwFmmn06_srtr | (warning) the Fmmn of "structure of X" ends in `Xsrtr` |
| MvrwFmmn07_Attrbase_line | (warning) the Attrbase line `B!Attrbase,` / `B!Attrbase!⇒M,` comes right after `M!=I` (3rd name line), or after `M!@McshXxx` (4th) in a file-concept, and is well written |
| MvrwFmmn08_need | (warning) a concept with attribute-sections (its direct parts "Y of X" / "X'Y", not trees, links, clsText) has an Fmmn: write `descriptive!⇒Fmmn` + `Fmmn!=descriptive` |
| MvrwFmmn09_human | (warning) the Fmmn of a human (`human.Surname.Given[.YYYY]`, `Surname.Given.human`) is `Humn` + birth-year + name (`Humn1959Sinagu`), `HumnB` + year for BCE (`HumnB0384Arst`) |
| MvrwFmmn10_attribute | (warning) a direct part-section of a concept with Fmmn M: attribute title `x of M` + name `M'x`, or specific title `M.x` + name `M.x`, or tree title with M at either end: `M//x` / `x//M` (x part of whole M), `M/x` / `x/M`, `M;;x` / `x;;M` (x child of parent M), `M;x` / `x;M` + the same name (a new name N is written `x (N)` in a title — `whole//the_most_whole (sympan)`, `20_output (algo) of Prgmlago` — and the check drops it like every `(…)`; a `|` is "or" or content) |
| MvrwFmmn11_line | (warning) the Fmmn is on the FIRST line of name::: `M,` alone, or `D!⇒M,` first and `M!=D,` second (D the descriptive name) |
| MvrwName01_formal | (warning) a formal name (`X'Y`, `X.Y`, `X:Y`, `X;Y`, `X;;Y`, `X/Y`, `X//Y`) in a name:: or a formal title has no space and no hyphen: use `_` (`X'a-b` → `X'a_b`); dirUcd is not checked |
| MvrwGstr01_gnsp_then_spgn | (warning) generic G lists specific S in its specific-tree::, but S does not have G as generic (generic-tree::, nesting, or its generic-chain) |
| MvrwGstr02_spgn_then_gnsp | (warning) specific S lists generic G in its generic-tree::, but G does not list S in its specific-tree:: and S is not a part-section of G (only plain `===` groups hold generics) |
| MvrwGstr03_inherited_attr | (warning) inherited attributes are numbered; own attributes are numbered AFTER the last number of the inherited chain; a chain attribute keeps its number (inheritMcsh.mjs) |
| MvrwGstr04_vicious_circle | (warning) a concept is its own generic through its generic-trees (X → Y → … → X); NOFIX, a choice by hand |
| MvrwMisc01_date | (warning) date not in {YYYY-MM-DD} format |

Hitp rules (`structuralHitp.js`, every .last.html file):

| Code   | Meaning |
|--------|---------|
| Hvre01 | duplicate id within a file |
| Hvre02 | heading without id |
| Hvre03 | paragraph without id (not a `<p>…</p>` on one line, not a `<p>` inside a `<div id>`) |
| Hvre04 | section without id |
| Hvre05 | broken file link (.last.html missing) |
| Hvre06 | broken internal anchor (#id or file#id) |
| Hvre07 | missing tag pair: unclosed open or stray close |
| Hvrw01 | <title> missing |
| Hvrw02 | version string malformed |
| Hvrw03 | clsHide self-anchor missing |
| Hvrw04 | clsHide self-anchor not matching own id |
| Hvrw05 | element name not lowercase |
| Hvrw06 | attribute value not double-quoted |
| Hvrw07 | heading gap (h1 → h3); law articles exempt |
| Hvrw08 | section nesting error (a missing </section>) |

`e` = error, `w` = warning. If a code is not in these tables, read the header
comment of `dirValid/structuralMcsh.js` / `structuralHitp.js`: they are the
source of truth and new codes appear there first.

## Workflow

### 1. Report

```bash
node dirValid/reportMcsh.mjs C:/dirNodews/dirMcsh --code Hvre07,Hvrw08 [--file McshTchInf000012] [--line]
```

- It takes ~45 s for the whole worldview; run it in the background if the
  user may want to keep talking.
- Output goes to `dirValid/reportMcsh.txt` (overwritten each run). Each line
  is `FileShortName:line;line;...` — lines **biggest first**, files with most
  issues first. Read the header: it gives files / files-with-issues / issues.
- `--line` adds the detail per issue; use it when you are about to fix a file.
- For a full multi-rule HTML report use
  `node dirValid/validatorMcsh.js C:/dirNodews/dirMcsh [dirCor/X.last.html]`
  → `dirValid/validator-report.html`.
  - `--list dirManager/validate.txt`: the files and dirs of a list; `--code X,Y`: only these rules.
  - `--id idX` (with a file) = validate-concept: the issues of its section, plus the concepts its
    link-headings point to, 2 levels: attributes (`23_manager of Mcswv (link)`) and parts
    (`earth//sympan (link)`), not `(LAST_INHERITED)`, specifics (`X.y`) or whole files. The log lists
    them as `+ part: File#id (lines a-b)` (`fFindConceptPart` in `conceptRange.js`).
  - With one file, a list or `--id`, MvrwGstr01..04 still read every Mcsh file (a generic chain
    crosses files), so a run takes ~9 s; without these rules it takes under 1 s.
  Do not pass `--ai` unless the user asks:
  it calls the DeepSeek API and costs money.

Summarize to the user by code and by worst files before touching anything —
the counts are often thousands, and the user decides the scope.

### 2. Prefer the existing fixers

Several findings have a tested, scripted fixer. They are **dry-run by default**:
run without `--fix`, show the user what would change, then rerun with `--fix`
only after they agree. createMcsh writes its report to `dirValid/createMcsh.txt`
(also on a dry run). **createMcsh and dupMcsh `--fix` make no backup** — they change
the files in place, so check `git -C C:/dirNodews/dirMcsh status` is clean first (then git is
the backup) or copy the affected files before running it.

| Finding | Fixer |
|---------|-------|
| MvrwSect01_description_miss (no description::) | `node dirValid/createMcsh.mjs <dir> --missing` |
| Hvrw07 (obvious heading gaps) | `node dirValid/createMcsh.mjs <dir> --headgap` |
| Hvrw08 (obvious nesting errors) | `node dirValid/createMcsh.mjs <dir> --nest` |
| MvreFmmn01_char (an Fmmn with "-") | `node dirValid/createMcsh.mjs <dir> --mainname` (keeps the old form as synonym `X!⇒X_`) |
| idOverview description without creation date | `--overview` |
| any description without creation date | `--undated` |
| idOverview name:: para without id idName | `--nameid` |
| MvreName01_duplicate_line kind-A duplicates (same name-line twice) | `node dirValid/dupMcsh.mjs <dir> --fix` (inspect first with `--summary` / `--line`) |
| MvreName01_duplicate_line kind A, with no extra text after the comma | `node dirValid/createMcsh.mjs <dir> --dupname` |
| MvrwId13_suffix_srtr (structure id not ending in srtr) | `node dirValid/createMcsh.mjs <dir> --srtr` (re-points links in every `.last.html`) |
| MvrwFmmn10_attribute (attribute `x of M` / specific `M.x` title + formal name), the clear cases | `node dirValid/createMcsh.mjs <dir> --attribute --file McshDir000000` (or `--code MvrwFmmn10_attribute`); a title "of" another concept, or `M'x` vs `M.x` names, is a SKIP for you |
| MvrwName01_formal (formal name or formal title with a space or hyphen) | `node dirValid/createMcsh.mjs <dir> --code MvrwName01_formal --file McshDir000000` (or `--dir dirCor`, `--all`); a name that is an Fmmn (a `!⇒` target) is a SKIP: use `--mainname` |
| MvrwGstr01_gnsp_then_spgn (S gets G in its generic-tree::) | `node dirValid/createMcsh.mjs <dir> --code MvrwGstr01 --file McshDir000000`; not in `--auto`: removing S from G's specific-tree:: is the other choice |
| MvrwGstr02_spgn_then_gnsp (G gets S in its specific-tree::, in any file) | `node dirValid/createMcsh.mjs <dir> --code MvrwGstr02 --file McshDir000000` |
| ALL of the above that apply, for ONE file | `node dirValid/createMcsh.mjs <dir> --auto --file McshDir000000` (`--namecomma`, `--dupname`, `--nest`, `--headgap`, `--missing`, `--mainname`, `--srtr`, `--attribute`, then the `--code` fixes of MvrwId01..12, Hvre05/06, MvrwFmmn01..07, MvrwName01, MvrwSect04, MvrwMisc01, MvrwGstr02, MvrwGstr03, MvrwFmmn11, in order; = the visual's validate-file → fix) |

Every createMcsh mode takes `--file McshDir000000`: its fixes start in that file only
(`--mainname`, `--srtr` still re-point the other files). With `--id idX` too (= validate-concept → fix)
it writes only inside that concept, not in its followed parts, except: `--dupname` deletes repeated name-lines in the followed parts too; MvrwGstr01/02 write in the
other concept's tree, in any file; MvrwGstr03 (inheritMcsh) fixes the whole `--file`, not only the concept.

The fixers SKIP what is not obvious and say why (e.g. "the-file has an-unclosed
or stray <section> (Hvre07)", "a-duplicated id", "is <h1>, not <h2>"). Those
SKIP lines are your hand-fix list, and their order matters: an Hvre07 in a file
blocks --headgap and --nest there, so fix Hvre07 first, then rerun the fixer.

After a `--fix` run, write its summary next to the others in `dirValid/`
following the existing naming (`<topic>-dry.txt`, `<topic>-applied.txt`) only
if the user wants a record — the repo already keeps these for past runs.

### 3. Fix by hand what remains

- Work **bottom-up inside a file** (biggest line number first, as the report
  lists them), so each edit leaves the other reported line numbers valid.
- Keep the Mcs house style when you write text: ids as `id<Something>`, the
  hyphenated-article English (`the-file`, `a-section`), dates `{YYYY-MM-DD}`,
  every `<p>` / heading with an id and its own `<a class="clsHide" href="#id"></a>`.
  Imitate the neighbouring sections of the same file rather than inventing.
- Many issues are content decisions (MvreName01_duplicate_line kind B/C: two concepts share a
  name; Hvre06: which target was meant). Ask the user instead of guessing —
  a wrong guess is silent damage in a hand-written worldview.
- dirMcsh is its own repository. Don't commit there unless asked.
- Never modify the generated JSON index files (`dirNamidx/**/*.json`, `dirManager/dirNamurl/*.json`): fixes and link re-pointing touch `*.last.html` only.

### 4. Verify

Rerun step 1 with the same codes (and `--file` for touched files). Report the
before → after counts. If a fix created new issues (e.g. moving a </section>
surfaces an Hvrw07), say so.

## Changing the validator itself

When the user wants a new rule or a fixer change, edit `dirValid/*.js|mjs`:
- New rule codes go in the header table of the `structural*.js` file and in
  `fRunChecksMcsh` / `fRunChecksHitp`, so `reportMcsh.mjs` picks them up.
- Add a line to the file's `aVersion` array (`'<file>.0-x-0.<date>: <what>'`).
- Follow CLAUDE.md's type-prefix naming (`sName`, `aoIssue`, `fCheckX`,
  `rPattern`, `nLine`, `bFound`); the PostToolUse hook flags violations.
- Keep `reportMcsh.txt`, `createMcsh.txt` and `validator-report.html` out of
  commits unless the user wants the new report recorded (they are tracked, so a
  test run dirties them — `git checkout -- dirValid/reportMcsh.txt` restores it).
