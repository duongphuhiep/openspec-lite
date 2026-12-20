# plan-pseudo-code Specification

## Purpose
How the openspec-lite skills write pseudo-code in `plan.md` of a coding project, and how archive and upgrade keep the pseudo-code blocks.

## Requirements

### Requirement: Project type of the repo
To find the project type, propose SHALL read the tech stack in `CLAUDE.md`, `README.md`, and the project docs, then guess from the file list without the tool files. A repo with mainly `.md`, `.html`, and `.json` files is not a coding project. If propose is not sure, propose SHALL ask the project type question in its end question list.

#### Scenario: The README names the tech stack
- **WHEN** `README.md` says that the repo is a TypeScript project
- **THEN** propose asks no project type question

#### Scenario: A repo with only documents
- **WHEN** the repo holds only `.md`, `.html`, and `.json` files, and the docs name no tech stack
- **THEN** `plan.md` has no pseudo-code comment and no pseudo-code block

### Requirement: Pseudo-code comment
When propose finds one main language, or the user names one, propose SHALL add one pseudo-code guidance comment on the line after the ID comment of `plan.md`, with the main language and the tag. In a project that is not a coding project, propose SHALL write no pseudo-code comment. Propose, the tasks preview, and apply SHALL follow the comment when they add or rewrite an item of `plan.md`.

#### Scenario: A C# project
- **WHEN** the main language is C#
- **THEN** the comment after the ID comment names C# and the tag `csharp-pseudo-code`

### Requirement: Pseudo-code in an item
In a plan with the pseudo-code comment, the agent SHALL write an item of `plan.md` with pseudo-code where pseudo-code explains the item better than prose, for example an algorithm, the steps of a process, or data. The agent SHALL write no pseudo-code where prose is better. A block SHALL state only what the text of its items states. With no pseudo-code comment, an agent SHALL write no new pseudo-code block.

#### Scenario: A retry algorithm
- **WHEN** `README.md` says that the repo is a TypeScript project, and the request describes a retry algorithm
- **THEN** `plan.md` writes the retry steps in a pseudo-code block

#### Scenario: A one-line constraint
- **WHEN** a constraint has no steps, no branch, and no data shape
- **THEN** the constraint stays in prose

### Requirement: Pseudo-code block format
A pseudo-code block SHALL use the keywords of the main language, mixed with natural language. Each block SHALL have the Markdown tag `<tag>-pseudo-code`, where `<tag>` is the lowercase name of the main language, with `#` written as `sharp` and `+` written as `p`, for example `csharp` for C# or `cpp` for C++. The symbol names of a block MAY differ from the real code.

#### Scenario: A C++ project
- **WHEN** the main language is C++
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
