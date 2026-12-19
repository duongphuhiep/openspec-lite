<!-- Generated. Edit plan.md, not this file. -->
<!-- plan-sha256: 58a9005e85b25791f74789e836c86f34f0a5e3c79d72bf106d7a76fab3a0fc74 -->

## 1. Propose writes pseudo-code in a coding project

- 1.1 Add a named "Pseudo-code rule" to `package/skills/openspec-lite-propose/SKILL.md`, and call it from the general rules.
  - The rule holds C1 to C4 and D1 to D4: coding projects only, the keywords of the main language mixed with natural language, the `<language>-pseudo-code` tag, pseudo-code only where it explains the item better than prose, a replacement or a complement of a schema drawing, topics (algorithm, process steps, data), free symbol names.
  - A block that illustrates more than one item goes in the optional subsection `### How it works` of `## Background` (D3).
  - Verify: the rule has one job per bullet, and each "If..." branch says what to do in the other case.
  - Files: `package/skills/openspec-lite-propose/SKILL.md`
- 1.2 Add the project type check to section 3, step 5 of propose (D5, D9).
  - Pseudo-diff:
    ```text
    5. Fill plan.md:
    +  - Before you fill plan.md, find the project type with the project type rule:
    +    scan CLAUDE.md, README.md, and the project docs for the tech stack;
    +    else guess from the files (mainly .md, .html, .json → not a coding project);
    +    if you are not sure, ask the project type question in section 4.
    +  - If the project is a coding project, add the pseudo-code comment (D8) after the ID comment.
    ```
  - Section 4, step 2 asks the project type question in the numbered list, before the tasks-preview question. On the answer, propose adds the comment of D8, and rewrites the items where pseudo-code fits.
  - The project type question is a step question for the answer rule.
  - Verify: in a non-coding project, `plan.md` gets no pseudo-code comment and no block. In a coding project, the comment names the language and the tag.
  - Files: `package/skills/openspec-lite-propose/SKILL.md`

## 2. Archive and upgrade keep the pseudo-code blocks (depends on 1)

- 2.1 Add a shared block `### Pseudo-code block rule` to `openspec-lite-archive/SKILL.md` and `openspec-lite-upgrade/SKILL.md`, with the same text.
  - Copy each pseudo-code block of a promoted item unchanged, except the `plan.md` IDs, which the existing ID rule replaces.
  - In a requirement, put the block after the SHALL sentence and before the first `#### Scenario:` (D10, F1).
  - In an ADR, put the block in `## Context` for a fact, and in `## Decision` for a decision (D10).
  - In upgrade, a block of `### How it works` goes to `design.md` → `## Context`. A copied block is not an inferred item.
  - Archive step 5 and upgrade step 2 call the rule.
  - Verify: the 2 copies are equal.
  - Files: `package/skills/openspec-lite-archive/SKILL.md`, `package/skills/openspec-lite-upgrade/SKILL.md`
- 2.2 Add `"Pseudo-code block rule": ["archive", "upgrade"]` to `shared` in `tests/skills.test.mjs`.
  - Verify: `node --test` passes. The test fails if one copy changes.
  - Files: `tests/skills.test.mjs`

## 3. Scenario and docs (depends on 1 and 2)

- 3.1 Add a scenario to `docs/test-scenarios.md`: a small Go or TypeScript repo, a request with a retry algorithm, then archive.
  - Expected: `plan.md` has the pseudo-code comment, a constraint or a decision with a tagged block, and no block where prose is better. The archived spec or ADR keeps the block.
  - Add a second variant: a repo with only `.md` files gives no pseudo-code.
  - Verify: the expected results are the best result for the user, not a copy of the skill text.
  - Files: `docs/test-scenarios.md`
- 3.2 Record the change in the docs.
  - `docs/decisions.md`: bullets from D360 for the pseudo-code rule, the comment of D8, and the block placement, each with its reason.
  - `docs/facts/openspec.md`: F1, with its source.
  - `docs/design.md`: add the pseudo-code rule and the pseudo-code block rule to the rule map.
  - `GLOSSARY.md`: add the term "pseudo-code block".
  - `README.md`: one sentence on pseudo-code in a coding project.
  - Verify: `node --test` passes, and `node scripts/check-version.mjs` passes. No file under `assets/plan-lite/` changes, so the schema version stays 9.
  - Files: `docs/decisions.md`, `docs/facts/openspec.md`, `docs/design.md`, `GLOSSARY.md`, `README.md`
