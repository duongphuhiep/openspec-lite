<!-- Each C, OQ, F, and D ID is unique in this file only. Give each new item a number higher than each ID of its kind in this file. Gaps and any order are OK. Use the IDs only in this file, in tasks-preview.md, and in a reply to the user. In another file, refer to an item by its title, or a short form of its text, with the change name. -->

## Goal
<!-- The outcome(s) this change delivers. Prefer one outcome per change. More than one related outcome is OK: one per bullet, one or two sentences each. The first outcome is the main outcome. Keep each outcome that touches the same code as the main outcome. Otherwise, if an outcome can ship alone, ask the user to make it a separate change. -->
- In a coding project, the openspec-lite agents express the constraints, decisions, open questions, and background of `plan.md` with pseudo-code whenever possible.
- At archive and upgrade, the specs, the ADRs, and `design.md` keep the pseudo-code blocks of `plan.md`, because pseudo-code is more expressive than prose, and a user who does not want a block removes it from `plan.md` first.

## Background
<!-- Optional. List scope items and link to source documents that set the context. -->

## Non-Goals
<!-- What this change will not do. One item per line. -->

## Constraints
<!-- Limits on the result that a user or a program sees, or what the change must not add, for example from the user, a ticket, or the platform. One item per line, as "- C<n>: <constraint>". A constraint is not a choice. If the result breaks it, the change is not done. A choice of how to meet the goal is a decision. -->
- C1: The pseudo-code practice applies only to coding projects. In a project that is not a coding project, `plan.md` holds no pseudo-code.
- C2: The pseudo-code imitates the main programming language of the project. The pseudo-code can use the keywords of that language, mixed with natural language. Examples: C# or TypeScript pseudo-code can have `try { .. } catch Error { throw; }`. Go pseudo-code can have `recover`, `panic`, and `defer`.
- C3: Each pseudo-code block in Markdown has the tag `<language>-pseudo-code`, for example ` ```csharp-pseudo-code `.
- C4: The agent writes pseudo-code only where the pseudo-code fits the item. The agent writes no pseudo-code that does not explain the item better than prose.

## Open Questions
<!-- Open points, as "- OQ<n>: <question>". Apply and the tasks preview keep only a point that they cannot decide and cannot find the answer to. Keep a question that the user said to keep open, and end it with "(kept open by the user)". When a question gets an answer, remove it: an answer of the user goes to another section of the plan. An answer that the agent found goes to another section, or only to the summary when the answer is obvious or is a choice that the decision rule does not record. -->


## Facts
<!-- Non-obvious facts found during exploration, grilling, the tasks preview, or apply, as "- F<n>: <fact>", with the source and a source emoji: 👤 the user, 📖 documentation, 🎫 a ticket, 📊 an external report, 🌐 online research or a community, 🔬 a test run or a probe, 🔍 a long analysis of the code. A non-obvious fact needs an answer of the user, a run or a test result, research of remote sources (documentation on the internet, another repo, logs, a remote database), a long analysis of the code, or other work that is worth an agent to find it. A run alone is not enough: if a reader can see the result in the code or in the file list, the fact is obvious. A fact that the user gave (👤) is always non-obvious. Do not record a guess. Do not record an obvious fact or a well-known fact: write such a fact in the "because" part of the 🤖 decision that it justifies. Do not record numbers or statistics that soon go out of date. A number as a reference or an example is OK. -->
- F1: 🔬 OpenSpec 1.14.2 accepts a fenced ```go-pseudo-code block in a requirement, after the SHALL sentence and before the first `#### Scenario:`. `openspec validate` passes, and `openspec archive --yes` copies the block unchanged into `openspec/specs/<capability>/spec.md`. Source: a probe in a temp repo with `openspec new change`, `openspec validate demo`, and `openspec archive demo --yes`.

## Decisions
<!-- Keep only the current decisions, not a history. When you add a decision, check the others. Remove each 🤖 decision that a new decision supersedes. If a new instruction of the user supersedes a decision with no 🤖, remove the old decision. Update each 🤖 decision that a new decision makes stale. Change a decision with no 🤖 only on an answer or an instruction of the user, or to move a choice that you added into its own 🤖 decision. Then remove each fact that justifies no current decision or constraint, except a non-obvious fact. -->
<!-- ### Decision D<n>: <title>, then "Chose X because Y." One decision records one choice. Add "Rejected Z because W." when there was an alternative. An agent ends the heading with 🤖, unless the decision records an answer or an instruction of the user. A decision with no 🤖 belongs to the user. Remove the 🤖 to accept a decision. -->

### Decision D1: Pseudo-code and schema drawings

Chose pseudo-code as a replacement for a schema drawing, or as a complement to it. Reason not checked.

### Decision D2: Topics of pseudo-code

Chose to consider pseudo-code to explain an algorithm, the steps of a process, and data. Reason not checked.

### Decision D3: Place of a pseudo-code block for more than one item

Chose to put a pseudo-code block that illustrates more than one decision, constraint, or other item at the same time in an optional subsection `### How it works` of `## Background`. Rejected a new top-level section in place of `## Background`. Reason not checked.

### Decision D4: Symbol names in pseudo-code

Chose to let the pseudo-code use symbol names (variable names, function names) that differ from the real code, because the pseudo-code expresses the idea. The pseudo-code can also use the real names.

### Decision D5: Detect a coding project and its main language

Chose to scan the repo for the tech stack of the project in `CLAUDE.md`, `README.md`, and the project docs. If the scan finds nothing, the agent makes its best guess from the files: a repo that holds mainly `.md`, `.html`, and `.json` files is probably not a coding project. If the agent is not sure, the agent asks the user. Reason not checked.

### Decision D6: The propose skill carries the pseudo-code rule

Chose the propose skill to carry the pseudo-code rule, because the propose skill writes `plan.md`.

### Decision D7: Add the pseudo-code rule to plan.md of a coding project

Chose to add the pseudo-code rule to the guidance comments of `plan.md` when propose confirms that the repo is a coding project. Reason not checked.

### Decision D8: One pseudo-code comment after the ID comment 🤖

Chose to add one guidance comment right after the ID comment of `plan.md`, with the main language and the block tag, for example `<!-- Pseudo-code: this is a Go project. ... Tag each block go-pseudo-code. -->`, because the tasks preview and apply then read the language from `plan.md`, and do not detect the language again. Rejected an edit of each section comment, because one comment is easier to find and to delete. The plan hash ignores HTML comments, so the comment does not make a preview stale.

### Decision D9: Ask about the project type in the end question list 🤖

Chose that propose asks "Is this a coding project, and which language is the main language?" in the numbered list of section 4, when the scan of D5 is not sure, because a separate turn before `plan.md` delays the plan for a rare case. On the answer, propose adds the comment of D8, and rewrites the items where pseudo-code fits. Rejected a question before `plan.md`, because the other questions of propose also come in section 4.

### Decision D10: Place of a pseudo-code block in a requirement 🤖

Chose to put a pseudo-code block of a requirement after the SHALL sentence and before the first `#### Scenario:`, because F1 shows that OpenSpec validates and archives this form. An ADR keeps a block in the section where the item goes: `## Context` for a fact, `## Decision` for a decision.

### Decision D11: The block tag uses the lowercase language name 🤖

Chose `<tag>` as the lowercase name of the main language, with no space and no symbol, for example `go`, `typescript`, and `csharp` for C#, because the example of C3 writes `csharp-pseudo-code`, and a Markdown fence tag with `#` or a space is not one word.

### Decision D12: A block of one item stays in that item 🤖

Chose to put a block that only one item uses in that item, after the text of the item, because D3 moves only a block of more than one item to `### How it works`.

### Decision D13: A How-it-works block at promotion 🤖

Chose that archive copies a block of `### How it works` into each requirement and each ADR of an item that the block illustrates, and that upgrade copies the block once into `## Context` of `design.md`, because `## Background` is not a promoted item, and the second outcome of the Goal keeps the blocks. Rejected one copy in a single requirement, because a reader of another requirement then loses the block.

### Decision D14: The project type answer is a step answer 🤖

Chose to treat the answer to the project type question as an answer to a step question, so that `plan.md` records only the pseudo-code comment, and no fact or decision for the answer, because the comment already holds the result. Rejected a 👤 fact, because the comment and a fact would repeat the same thing.
