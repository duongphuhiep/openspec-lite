<!-- Each C, OQ, F, and D ID is unique in this file only. Give each new item a number higher than each ID of its kind in this file. Gaps and any order are OK. Use the IDs only in this file, in tasks-preview.md, and in a reply to the user. In another file, refer to an item by its title, or a short form of its text, with the change name. -->
<!-- Pseudo-code: this is a JavaScript project. Where pseudo-code explains an item better than prose, write the item with pseudo-code, for example an algorithm, the steps of a process, or data. Use the keywords of JavaScript, mixed with natural language. Tag each block javascript-pseudo-code. The symbol names can differ from the real code. A block can replace a schema drawing, or complement it. If more than one item uses one block, give the block a "#### <title>" heading, and name the heading in each item that uses the block. Put that block in "### How it works" under "## Background" if you can edit "## Background", else in the first item that uses the block. Write no pseudo-code where prose is better. -->

## Goal
<!-- The outcome(s) this change delivers. Prefer one outcome per change. More than one related outcome is OK: one per bullet, one or two sentences each. The first outcome is the main outcome. Keep each outcome that touches the same code as the main outcome. Otherwise, if an outcome can ship alone, ask the user to make it a separate change. -->
- The agents write the pseudo-code of `plan.md` in the language that the user sets in `openspec/config.yaml`, under the key `openspec-lite.pseudo-code-language`. See Propose sets the pseudo-code language.
- Propose sets a good default when the key is missing. See Propose sets the pseudo-code language.

## Background
<!-- Optional. List scope items and link to source documents that set the context. -->
- The pseudo-code explains to the user how a change works. The user reads and edits the pseudo-code in `plan.md`. So the language is the language that the user knows best. The language is not the language of the repo, and a change can touch more than one language, for example a Go backend, a C# service, and a TypeScript frontend.
- The change replaces the current project type rule of propose: the README and docs scan, the guess from the file list, the project type question, the main language question, and the "not sure" branch.

### How it works

#### Propose sets the pseudo-code language

```javascript-pseudo-code
// propose, before it fills plan.md; no question about the language
const setting = readConfig("openspec/config.yaml")["openspec-lite"]?.["pseudo-code-language"]

if (setting === "none") {
  addNoPseudoCodeComment()
} else if (setting) {
  addPseudoCodeComment(setting)      // the comment pins the language of this plan
} else {
  const { language, share } = run("project-language.mjs")   // see Default language detection
  if (!language) {
    addNoPseudoCodeComment()         // write no setting; a later run sets it after code exists
  } else {
    runScript("write the key", language)   // a script writes the key, never the LLM
    tellUserOnce(fixedMessage(language, share, "openspec/config.yaml"))
    addPseudoCodeComment(language)
  }
}
```

#### Default language detection

```javascript-pseudo-code
// project-language.mjs: Node only, no dependency, no network
const files = gitLsFiles()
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
const ranking = rankByBytes(bytesPerLanguage(() => null))   // the most popular language first

// run 2: count an ambiguous extension as the most popular language of run 1 that is one of its candidates,
// for example .h as C when C is the first match; if no language of run 1 matches, do not count the file
const result = topLanguage(bytesPerLanguage(candidates =>
  ranking.find(language => candidates.includes(language)) ?? null))

// take the top language, also when two languages are close in the byte share
return result   // null when the repo has no programming language
```

## Non-Goals
<!-- What this change will not do. One item per line. -->

## Constraints
<!-- Limits on the result that a user or a program sees, or what the change must not add, for example from the user, a ticket, or the platform. One item per line, as "- C<n>: <constraint>". A constraint is not a choice. If the result breaks it, the change is not done. A choice of how to meet the goal is a decision. -->
- C1: Propose asks no question about the language. See Propose sets the pseudo-code language.
- C2: The LLM does not edit `openspec/config.yaml` by hand. A script writes the key, as `install.mjs` writes the archive guidance. See Propose sets the pseudo-code language.
- C3: The new script `project-language.mjs` has no dependency outside Node, and needs no network, like the other scripts of the skill. See Default language detection.

## Open Questions
<!-- Open points, as "- OQ<n>: <question>". An agent that asks the question adds "Recommended: <answer>, because <reason>." after the question. Apply and the tasks preview keep only a point that they cannot decide and cannot find the answer to. Keep a question that the user said to keep open, and end it with "(kept open by the user)". When a question gets an answer, remove it: an answer of the user goes to another section of the plan. An answer that the agent found goes to another section, or only to the summary when the answer is obvious or is a choice that the decision rule does not record. -->

## Facts
<!-- Non-obvious facts found during exploration, grilling, the tasks preview, or apply, as "- F<n>: <fact>", with the source and a source emoji: 👤 the user, 📖 documentation, 🎫 a ticket, 📊 an external report, 🌐 online research or a community, 🔬 a test run or a probe, 🔍 a long analysis of the code. A non-obvious fact needs an answer of the user, a run or a test result, research of remote sources (documentation on the internet, another repo, logs, a remote database), a long analysis of the code, or other work that is worth an agent to find it. A run alone is not enough: if a reader can see the result in the code or in the file list, the fact is obvious. A fact that the user gave (👤) is always non-obvious. Do not record a guess. Do not record an obvious fact or a well-known fact: write such a fact in the "because" part of the 🤖 decision that it justifies. Do not record numbers or statistics that soon go out of date. A number as a reference or an example is OK. -->

## Decisions
<!-- Keep only the current decisions, not a history. When you add a decision, check the others. Remove each 🤖 decision that a new decision supersedes. If a new instruction of the user supersedes a decision with no 🤖, remove the old decision. Update each 🤖 decision that a new decision makes stale. Change a decision with no 🤖 only on an answer or an instruction of the user, or to move a choice that you added into its own 🤖 decision. Then remove each fact that justifies no current decision or constraint, except a non-obvious fact. -->
<!-- ### Decision D<n>: <title>, then "Chose X because Y." One decision records one choice. Add "Rejected Z because W." when there was an alternative. An agent ends the heading with 🤖, unless the decision records an answer or an instruction of the user. A decision with no 🤖 belongs to the user. Remove the 🤖 to accept a decision. -->

### Decision D1: Store the setting in `openspec/config.yaml`
Chose a namespaced top-level key `openspec-lite:` in `openspec/config.yaml` because the user already knows that file, openspec-lite already writes the archive guidance there, and OpenSpec 1.14.2 ignores an unknown top-level key with no warning (`docs/facts/openspec.md`). See Propose sets the pseudo-code language.

### Decision D2: The default comes from `project-language.mjs`
Chose the top programming language of the repo from `project-language.mjs`: `git ls-files`, skip the vendored, generated, and tool files, honor the `linguist-*` overrides of `.gitattributes` with `git check-attr`, map file extensions to languages, count only programming languages, and sum the bytes per language, as GitHub Linguist does. Reason not checked. Rejected a check for an installed Linguist, enry, tokei, scc, or cloc because few users have one and each needs its own output parser. Rejected `npx linguist-js` because it needs the network and installs code at run time. Rejected the GitHub languages API because it needs a GitHub remote, `gh`, and pushed code. See Default language detection.

### Decision D3: Tell the user once when propose writes the default
Chose a fixed message, only in the run that writes the default: what the setting is for, the value that propose set and the share of the code, the file to edit, a suggestion to set the language that the user knows best, and the value `none` for no pseudo-code. Reason not checked. See Propose sets the pseudo-code language.

### Decision D4: The value `none` turns pseudo-code off
Chose the value `none` to turn pseudo-code off. Reason not checked. See Propose sets the pseudo-code language.

### Decision D5: No setting when the repo has no programming language
Chose that propose writes no setting and adds no pseudo-code when the script finds no programming language, because a later run then sets the default after code exists. See Propose sets the pseudo-code language and Default language detection.

### Decision D6: The pseudo-code comment pins the language of each plan
Chose that the pseudo-code comment of each `plan.md` still pins the language of that plan, and that a later change of the setting does not change old plans. Reason not checked. See Propose sets the pseudo-code language.

### Decision D7: Take the top language when two languages are close
Chose that propose takes the top language when two languages are close in the byte share. Reason not checked. See Default language detection.

### Decision D8: Count an ambiguous extension in a second run
Chose two runs of the count. The first run does not count an ambiguous extension. The second run counts an ambiguous extension from the result of the first run, for example `.h` as C when the top language of the first run is C. Reason not checked. See Default language detection.

### Decision D9: Match an ambiguous extension to the most popular language of the first run
Chose that the second run counts an ambiguous extension as the most popular language of the first run that is one of the languages of the extension. If no language of the first run matches, the second run does not count the file. Reason not checked. See Default language detection.

### Decision D10: Ship `project-language.mjs` with the schema scripts 🤖
Chose to put `project-language.mjs` in `assets/plan-lite/`, next to `plan-hash.mjs` and `plan-status.mjs`, so that propose runs `<schemaDir>/project-language.mjs`, because the skills find each shared script there. The new file bumps the schema version.

### Decision D11: The output of `project-language.mjs` 🤖
Chose one output line: `language: <name> <share>%`, or `language: none` when the repo has no programming language, because propose reads one line, as it reads the `ok:` line of `openspec-version.mjs`. `<share>` is the rounded percent of the bytes of all counted programming languages.

### Decision D12: The files that the count skips 🤖
Chose to skip the tool folders and files that the old project type rule skips (`.git/`, `openspec/`, `node_modules/`, `apm_modules/`, `.apm-local/`, the agent harness folders, `apm.yml`, `apm.lock.yaml`, and each dot file), the folders `vendor/`, `dist/`, and `build/`, minified files such as `*.min.js`, and each file that `.gitattributes` marks `linguist-vendored`, `linguist-generated`, or `linguist-documentation`, because these files are not code that the user writes.

### Decision D13: An extension that is not in the table is not counted 🤖
Chose an extension table of the common programming languages, and to count no file whose extension is not in the table. Reason not checked.

### Decision D14: The text of the default message 🤖
Chose this message: "I set the pseudo-code language of this repo to <language>, the main programming language of the repo (<share>% of the code). The agents write the pseudo-code of `plan.md` in this language to explain how a change works, and you read and edit that pseudo-code. Set the language that you know best in `openspec/config.yaml`, under `openspec-lite.pseudo-code-language`. Set `none` to get no pseudo-code. Old plans keep their language." Reason not checked.

### Decision D15: The pseudo-code comment names the setting, not the project 🤖
Chose to change the start of the pseudo-code comment from "this is a <language> project" to "write the pseudo-code in <language>, the pseudo-code language of `openspec/config.yaml`", because the language of the user can differ from the language of the repo, and the old text then states a false fact.

### Decision D16: A new script appends the setting
Chose a new Node script with no YAML library that writes the key. The script appends the `openspec-lite:` block only when `openspec/config.yaml` has no top-level `openspec-lite:` key, because an append keeps the other keys and comments and needs no YAML parser.
