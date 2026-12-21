# plan-pseudo-code Specification

## Purpose
How the openspec-lite skills write pseudo-code in `plan.md` when the repo has a pseudo-code language, and how archive and upgrade keep the pseudo-code blocks.

## Requirements

### Requirement: Pseudo-code comment
When propose finds a pseudo-code language, propose SHALL add one pseudo-code guidance comment on the line after the ID comment of `plan.md`, which starts with "write the pseudo-code in <language>." and names the tag. With no pseudo-code language, propose SHALL write no pseudo-code comment. The comment SHALL pin the language of that plan, so that a later change of the setting does not change an old plan. Propose, the tasks preview, and apply SHALL follow the comment when they add or rewrite an item of `plan.md`.

#### Scenario: A C# project
- **WHEN** the pseudo-code language is C#
- **THEN** the comment after the ID comment says to write the pseudo-code in C#, and names the tag `csharp-pseudo-code`

#### Scenario: A later change of the setting
- **WHEN** the user changes the setting after a plan exists
- **THEN** the old plan keeps the language of its pseudo-code comment

### Requirement: Pseudo-code in an item
In a plan with the pseudo-code comment, the agent SHALL write an item of `plan.md` with pseudo-code where pseudo-code explains the item better than prose, for example an algorithm, the steps of a process, or data. The agent SHALL write no pseudo-code where prose is better. A block SHALL state only what the text of its items states. With no pseudo-code comment, an agent SHALL write no new pseudo-code block.

#### Scenario: A retry algorithm
- **WHEN** the pseudo-code language is TypeScript, and the request describes a retry algorithm
- **THEN** `plan.md` writes the retry steps in a pseudo-code block

#### Scenario: A one-line constraint
- **WHEN** a constraint has no steps, no branch, and no data shape
- **THEN** the constraint stays in prose

### Requirement: Pseudo-code block format
A pseudo-code block SHALL use the keywords of the pseudo-code language, mixed with natural language. Each block SHALL have the Markdown tag `<tag>-pseudo-code`, where `<tag>` is the lowercase name of the pseudo-code language, with `#` written as `sharp` and `+` written as `p`, for example `csharp` for C# or `cpp` for C++. The symbol names of a block MAY differ from the real code.

#### Scenario: A C++ project
- **WHEN** the pseudo-code language is C++
- **THEN** each block has the tag `cpp-pseudo-code`

### Requirement: Shared pseudo-code block
A block that more than one item uses SHALL have a `#### <title>` heading, and each item that uses the block SHALL name the heading. The block SHALL be in a `### How it works` subsection of `## Background`, or in the first item that uses the block when the skill cannot edit `## Background`. A block of one item SHALL be in that item, after the text of the item.

#### Scenario: One block for two items
- **WHEN** a constraint and a decision use one block, and the skill can edit `## Background`
- **THEN** the block is in `### How it works` under `## Background`, under a `#### <title>` heading, and the constraint and the decision name the heading

### Requirement: Keep pseudo-code blocks at promotion
Archive and upgrade SHALL copy each pseudo-code block of a promoted item unchanged into the requirement, the ADR, or `design.md`, and SHALL replace only the tokens in the block that refer to a `plan.md` item, because pseudo-code is more expressive than prose. In an ADR, the block SHALL be in `## Context` for a fact, and in `## Decision` for a decision.

#### Scenario: Archive of a decision with a block
- **WHEN** a promoted decision of `plan.md` holds a `typescript-pseudo-code` block
- **THEN** the ADR holds the same block in `## Decision`

### Requirement: Pseudo-code block in a requirement
In a requirement, the SHALL sentence SHALL stay in prose, and the block SHALL be after the SHALL sentence and before the first scenario, with no `#### <title>` heading. The reason is that OpenSpec 1.14.2 validates this form, and reads a `####` heading under a requirement as a scenario.

#### Scenario: Archive of a requirement with a block
- **WHEN** a promoted constraint of `plan.md` uses a shared pseudo-code block
- **THEN** the requirement holds the same block after its SHALL sentence, with no heading, and `openspec validate` passes

### Requirement: Shared pseudo-code block at promotion
Archive and upgrade SHALL copy a shared pseudo-code block into each requirement, each ADR, and each `design.md` decision of an item that names the heading, and SHALL remove the sentence that names the heading there. Upgrade SHALL copy the block once into `## Context` of `design.md` with its heading, and SHALL copy no block into `proposal.md`. A `## Context` item of `design.md` SHALL keep the sentence that names the heading.

#### Scenario: Upgrade of a How-it-works block
- **WHEN** `## Background` of `plan.md` has a `### How it works` block, and the change is upgraded
- **THEN** `design.md` holds the block once in `## Context` with its heading, and in each `### Decision` entry of an item that names the heading

### Requirement: Pseudo-code language setting
The agents SHALL write the pseudo-code of `plan.md` in the pseudo-code language that the key `openspec-lite.pseudo-code-language` of `openspec/config.yaml` sets, because the user reads and edits the pseudo-code, and the language that the user knows best can differ from the language of the repo. The value `none` SHALL turn pseudo-code off. Propose SHALL ask no question about the language.

```javascript-pseudo-code
// propose, before it fills plan.md; no question about the language
// a failed script, or another output line: go on, and show the command and the error text in the summary
const setting = run("pseudo-code-setting.mjs")   // the key openspec-lite.pseudo-code-language

if (failed(setting)) {
  addNoPseudoCodeComment()
} else if (setting === "none") {
  addNoPseudoCodeComment()
} else if (setting) {
  addPseudoCodeComment(setting)      // the comment pins the language of this plan
} else {
  const { language, share } = run("project-language.mjs")   // see Requirement: Output of project-language.mjs
  if (failed(language)) {
    addNoPseudoCodeComment()         // only the error in the summary
  } else if (!language) {
    addNoPseudoCodeComment()         // write no setting; a later run sets it after code exists
    tellUser(noLanguageNote())       // how to set the key to get pseudo-code
  } else {
    const write = run("pseudo-code-setting.mjs", language)   // a script writes the key, never the LLM
    if (write === "written") {
      tellUserOnce(fixedMessage(language, share, "openspec/config.yaml"))
    } else if (write === "skipped") {  // an openspec-lite: key with no readable value, or a YAML document end line
      tellUser(skippedNote(language))  // no write; the note gives the reason and the block form of the key
    }                                  // a failed write: only the error in the summary
    addPseudoCodeComment(language)     // in each case of the write
  }
}
```

#### Scenario: The user sets a language
- **WHEN** `openspec/config.yaml` has `pseudo-code-language: "C#"` under `openspec-lite:`, and the repo code is TypeScript
- **THEN** propose asks no question about the language, `plan.md` gets the pseudo-code comment for C#, and `openspec/config.yaml` does not change

#### Scenario: The user turns pseudo-code off
- **WHEN** the setting is `none`
- **THEN** `plan.md` has no pseudo-code comment and no pseudo-code block

### Requirement: Default pseudo-code language
If the setting is missing, propose SHALL take the top programming language of `project-language.mjs`, and a script SHALL write the key, never the LLM. Propose SHALL tell the user once, only in the run that writes the default: the language and its share of the code, what the pseudo-code is for, the key to edit, a suggestion to set the language that the user knows best, the value `none`, and that old plans keep their language. If the repo has no programming language, propose SHALL write no setting and no pseudo-code comment, so that a later run sets the default after the repo has code. Propose SHALL then tell the user that this plan has no pseudo-code, and how to set the key to get pseudo-code.

```javascript-pseudo-code
// propose, before it fills plan.md; no question about the language
// a failed script, or another output line: go on, and show the command and the error text in the summary
const setting = run("pseudo-code-setting.mjs")   // the key openspec-lite.pseudo-code-language

if (failed(setting)) {
  addNoPseudoCodeComment()
} else if (setting === "none") {
  addNoPseudoCodeComment()
} else if (setting) {
  addPseudoCodeComment(setting)      // the comment pins the language of this plan
} else {
  const { language, share } = run("project-language.mjs")   // see Requirement: Output of project-language.mjs
  if (failed(language)) {
    addNoPseudoCodeComment()         // only the error in the summary
  } else if (!language) {
    addNoPseudoCodeComment()         // write no setting; a later run sets it after code exists
    tellUser(noLanguageNote())       // how to set the key to get pseudo-code
  } else {
    const write = run("pseudo-code-setting.mjs", language)   // a script writes the key, never the LLM
    if (write === "written") {
      tellUserOnce(fixedMessage(language, share, "openspec/config.yaml"))
    } else if (write === "skipped") {  // an openspec-lite: key with no readable value, or a YAML document end line
      tellUser(skippedNote(language))  // no write; the note gives the reason and the block form of the key
    }                                  // a failed write: only the error in the summary
    addPseudoCodeComment(language)     // in each case of the write
  }
}
```

#### Scenario: A TypeScript repo with no setting
- **WHEN** the setting is missing, and the repo code is TypeScript
- **THEN** `openspec/config.yaml` ends with the `openspec-lite:` block with `pseudo-code-language: "TypeScript"`, and the summary gives the default message once

#### Scenario: A second propose run
- **WHEN** an earlier propose run wrote the setting
- **THEN** propose reads the setting, `openspec/config.yaml` does not change, and the summary gives no default message

#### Scenario: A repo with only documents
- **WHEN** the repo holds only `.md`, `.html`, and `.json` files
- **THEN** propose writes no setting, `plan.md` has no pseudo-code comment, and the summary gives the no-language note

### Requirement: Skipped or failed setting
If `openspec/config.yaml` has a top-level `openspec-lite:` key with no readable `pseudo-code-language` value, for example a nested key or a block scalar, or has a YAML document end line `...`, propose SHALL write no setting, SHALL use the detected language for the plan, and SHALL tell the user the reason, and where to write the key: under the existing `openspec-lite:` key, or above the `...` line. An append SHALL never make a duplicate `openspec-lite:` key or a second YAML document, because OpenSpec 1.14.2 then ignores the whole `config.yaml`. If a script fails, or prints another line, propose SHALL go on and show the command and the error text, because pseudo-code is a help and not a part of the plan. A failed read or detection gives no pseudo-code comment. A failed write still gives the comment for the detected language.

#### Scenario: An openspec-lite key with another setting
- **WHEN** `openspec/config.yaml` has `openspec-lite:` with only the key `other: 1`
- **THEN** `openspec/config.yaml` does not change, `plan.md` gets the pseudo-code comment for the detected language, and the summary gives the skipped note

#### Scenario: A YAML document end line
- **WHEN** `openspec/config.yaml` has a `...` line and no `openspec-lite:` key
- **THEN** `openspec/config.yaml` does not change, and the skipped note tells the user to write the key above the `...` line

#### Scenario: No git repo
- **WHEN** the OpenSpec root is not in a git repo, and the setting is missing
- **THEN** propose goes on, `plan.md` has no pseudo-code comment, and the summary gives the no-language note

### Requirement: Output of project-language.mjs
`project-language.mjs` SHALL print one line, `language: <name> <share>%` or `language: none`, and SHALL exit with code 0. `<share>` SHALL be the rounded percent of the bytes of all counted programming languages. The script SHALL count only the git files under the folder where it runs, by bytes per language, as GitHub Linguist does, and SHALL take the top language, also when two languages are close. It SHALL print `language: none` when no programming language is counted, or when git fails.

```javascript-pseudo-code
// project-language.mjs: Node only, no dependency, no network
const files = gitLsFiles()   // a failed git command: return null
  .filter(f => !isVendored(f) && !isGenerated(f) && !isToolFile(f))   // honors linguist-* of .gitattributes (git check-attr)

function bytesPerLanguage(countAmbiguous) {
  const total = {}
  for (const file of files) {
    const candidates = languagesOf(file)            // linguist-language override, else the extension map
    const language = candidates.length === 1 ? candidates[0] : countAmbiguous(candidates)
    if (!language || !isProgrammingLanguage(language)) continue
    total[language] = (total[language] ?? 0) + sizeInBytes(file)
  }
  return total
}

// run 1: do not count an ambiguous extension, for example .h or .m
const ranking = rankByBytes(bytesPerLanguage(() => null))   // the most popular language first; an exact tie in alphabetic order

// run 2: count an ambiguous extension as the most popular language of run 1 that is one of its candidates,
// for example .h as C when C is the first match; if no language of run 1 matches, count the first candidate
const result = topLanguage(bytesPerLanguage(candidates =>
  ranking.find(language => candidates.includes(language)) ?? candidates[0]))

// take the top language, also when two languages are close in the byte share
return result   // null when the repo has no programming language, or when git fails
```

#### Scenario: A JavaScript repo
- **WHEN** the git files are `.js`, `.mjs`, and `.md` files
- **THEN** the script prints `language: JavaScript 100%`

#### Scenario: An ambiguous extension
- **WHEN** the repo has `a.c` of 10 bytes, `b.py` of 50 bytes, and `c.h` of 100 bytes
- **THEN** the first count ranks Python then C, the `.h` file counts as C, and the script prints `language: C 69%`

#### Scenario: An ambiguous extension with no candidate in the first count
- **WHEN** the repo has only `.pl` Perl scripts and a smaller `.sh` file
- **THEN** the `.pl` files count as Perl, the first candidate of `.pl`, and the script prints `language: Perl <share>%`

#### Scenario: An exact tie
- **WHEN** Go and Rust have the same byte count
- **THEN** the script prints Go, the first name in alphabetic order, so that each run gives the same output

### Requirement: Files that project-language.mjs counts
`project-language.mjs` SHALL skip each path with a folder or file name that starts with a dot, each path with a folder named `openspec`, `node_modules`, `apm_modules`, `vendor`, `dist`, or `build`, minified files such as `*.min.js`, untracked files, and each file that `.gitattributes` marks `linguist-vendored`, `linguist-generated`, or `linguist-documentation`, because these files are not code that the user writes. A file with `linguist-vendored=false` SHALL be counted. A `linguist-language` override SHALL win over the extension. A file whose language is not in the table of common programming languages SHALL not be counted.

#### Scenario: Vendored and generated files
- **WHEN** a repo has `a.py`, and large `.js` files in `vendor/`, in `dist/`, in `.claude/`, and with `linguist-generated`
- **THEN** the script prints `language: Python 100%`

#### Scenario: A linguist-language override
- **WHEN** `.gitattributes` has `*.txt linguist-language=Rust`
- **THEN** the `.txt` files count as Rust

### Requirement: Output of pseudo-code-setting.mjs
With no language argument, `pseudo-code-setting.mjs <config.yaml>` SHALL print `setting: <value>` or `setting: missing`, with no quotes and no trailing comment in the value, so that the LLM does not parse YAML. With a language, the script SHALL append the `openspec-lite:` block only when the file has no top-level `openspec-lite:` key, and print `written: <language>`, else print `skipped: <file> already has an openspec-lite: key`. If the file has a YAML document end line `...`, the script SHALL print `skipped: <file> has a YAML document end line`, and SHALL write nothing. The read SHALL use only the lines before a `...` line. The append SHALL keep each other byte, because an append keeps the keys and comments and needs no YAML parser. Exit codes SHALL be 0 on each output, 1 on a file system error, and 2 on a usage error.

#### Scenario: Append to a config.yaml with comments
- **WHEN** `openspec/config.yaml` has other keys and comments, and no `openspec-lite:` key
- **THEN** the old bytes stay, and the file ends with one empty line, one comment line, `openspec-lite:`, and `  pseudo-code-language: "<language>"`

#### Scenario: A missing config.yaml
- **WHEN** `openspec/config.yaml` does not exist
- **THEN** the script creates the file with only the block
