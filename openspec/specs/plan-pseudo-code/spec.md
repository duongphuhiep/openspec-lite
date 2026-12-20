# plan-pseudo-code Specification

## Purpose
How the openspec-lite skills write pseudo-code in `plan.md` of a coding project, and how archive and upgrade keep the pseudo-code blocks.

## Requirements

### Requirement: Pseudo-code in plan.md of a coding project
In a coding project, the agent SHALL write an item of `plan.md` with pseudo-code where pseudo-code explains the item better than prose, for example an algorithm, the steps of a process, or data. In a project that is not a coding project, propose SHALL write no pseudo-code comment, and an agent SHALL write no new pseudo-code block. The agent SHALL write no pseudo-code where prose is better. To find the project type, propose SHALL read the tech stack in `CLAUDE.md`, `README.md`, and the project docs, then guess from the file list. A repo with mainly `.md`, `.html`, and `.json` files is not a coding project. If propose is not sure, propose SHALL ask the project type question in its end question list.

#### Scenario: The README names the tech stack
- **WHEN** `README.md` says that the repo is a TypeScript project, and the request describes a retry algorithm
- **THEN** propose asks no project type question, and `plan.md` writes the retry steps in a pseudo-code block

#### Scenario: A repo with only documents
- **WHEN** the repo holds only `.md`, `.html`, and `.json` files, and the docs name no tech stack
- **THEN** `plan.md` has no pseudo-code comment and no pseudo-code block

#### Scenario: A one-line constraint
- **WHEN** a constraint has no steps, no branch, and no data shape
- **THEN** the constraint stays in prose

### Requirement: Pseudo-code block format
A pseudo-code block SHALL use the keywords of the main language of the project, mixed with natural language. Each block SHALL have the Markdown tag `<tag>-pseudo-code`, where `<tag>` is the lowercase name of the main language, with `#` written as `sharp`, `+` written as `p`, and no space and no other symbol, for example `go`, `typescript`, `csharp` for C#, or `cpp` for C++. The symbol names of a block MAY differ from the real code. A block MAY replace a schema drawing, or complement the drawing. A block that more than one item uses SHALL have a `#### <title>` heading, and each item that uses the block SHALL name the heading. The block SHALL be in a `### How it works` subsection of `## Background`, or in the first item that uses the block when the skill cannot edit `## Background`. A block SHALL state only what the text of its items states. A block of one item SHALL be in that item, after the text of the item. When propose finds one main language, or the user names one, propose SHALL add one pseudo-code guidance comment on the line after the ID comment of `plan.md`, with the main language and the tag, so that the tasks preview and apply follow the same rule. Propose, the tasks preview, and apply SHALL follow the comment when they add or rewrite an item of `plan.md`.

#### Scenario: A C# project
- **WHEN** the main language is C#
- **THEN** each block has the tag `csharp-pseudo-code`, and the comment after the ID comment names C# and the tag

#### Scenario: One block for two items
- **WHEN** a constraint and a decision use one block
- **THEN** the block is in `### How it works` under `## Background`, under a `#### <title>` heading, and the constraint and the decision name the heading

### Requirement: Keep pseudo-code blocks at promotion
Archive and upgrade SHALL copy each pseudo-code block of a promoted `plan.md` item unchanged into the requirement, the ADR, or `design.md`, and SHALL replace only the tokens in the block that refer to a `plan.md` item, because pseudo-code is more expressive than prose, and a user who does not want a block removes it from `plan.md` first. In a requirement, the SHALL sentence SHALL stay in prose, and the block SHALL be after the SHALL sentence and before the first scenario, because OpenSpec 1.14.2 validates this form, and `openspec archive` copies the block unchanged into the main spec. In an ADR, the block SHALL be in `## Context` for a fact, and in `## Decision` for a decision. Archive and upgrade SHALL copy a block with a heading into each requirement, each ADR, and each `design.md` decision of an item that names the heading, and SHALL remove the sentence that names the heading there. In a requirement, the block SHALL have no `#### <title>` heading, because OpenSpec reads a `####` heading under a requirement as a scenario. A `## Context` item of `design.md` SHALL keep the sentence that names the heading, and SHALL get no copy. Upgrade SHALL also copy such a block once into `## Context` of `design.md`, and SHALL copy no block into `proposal.md`.

#### Scenario: Archive of a requirement with a block
- **WHEN** a promoted constraint of `plan.md` holds a `typescript-pseudo-code` block
- **THEN** the requirement holds the same block after its SHALL sentence, and `openspec validate` passes

#### Scenario: Upgrade of a How-it-works block
- **WHEN** `## Background` of `plan.md` has a `### How it works` block, and the change is upgraded
- **THEN** `design.md` holds the block once in `## Context` with its heading, and in each `### Decision` entry of an item that names the heading
