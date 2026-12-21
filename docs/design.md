# Design

The architecture and the invariants of openspec-lite, and a map of where each rule lives.

- The skills, `schema.yaml`, and the template are the source of truth for the exact rules. This file does not copy them.
- `docs/decisions.md` holds the reason of each active decision. `docs/decisions-archive.md` holds the full history up to D358.
- If this file and a skill disagree on a rule, the skill is correct. Fix this file.
- If this file and `decisions.md` disagree, this file is correct. Fix `decisions.md`.

---

## 1. Repo Layout

```
openspec-lite/
├── package/                 # the only folder that APM downloads
│   ├── LICENSE              # MIT
│   ├── apm.yml              # name and version, for APM
│   └── skills/
│       ├── openspec-lite-propose/SKILL.md
│       ├── openspec-lite-tasks-preview/SKILL.md   # holds the preview template inline
│       ├── openspec-lite-apply/SKILL.md
│       ├── openspec-lite-upgrade/SKILL.md
│       ├── openspec-lite-archive/SKILL.md
│       └── openspec-lite-schema/
│           ├── SKILL.md
│           ├── scripts/install.mjs    # backup and copy, not copied to the user repo
│           └── assets/plan-lite/
│               ├── schema.yaml
│               ├── plan-hash.mjs
│               ├── openspec-version.mjs
│               ├── plan-status.mjs
│               ├── project-language.mjs
│               ├── pseudo-code-setting.mjs
│               ├── exit-code.mjs
│               └── templates/
│                   └── plan.md
├── scripts/
│   ├── check-version.mjs
│   ├── run-metrics.mjs
│   ├── scenario-setup.sh  # isolated start state for one scenario run
│   └── break-delta.sh     # scenario 13a helper
├── tests/
│   ├── fixtures/scenarios/  # fixed start states of the scenarios
│   ├── plan-hash.test.mjs
│   ├── check-version.test.mjs
│   ├── exit-code.test.mjs
│   ├── install.test.mjs
│   ├── openspec-version.test.mjs
│   ├── plan-status.test.mjs
│   ├── project-language.test.mjs
│   ├── pseudo-code-setting.test.mjs
│   ├── run-metrics.test.mjs
│   ├── scenario-fixtures.test.mjs
│   ├── schema.test.mjs
│   └── skills.test.mjs
├── openspec/              # this repo uses openspec-lite itself
│   ├── schemas/plan-lite/   # repo copy of the schema, equal to assets/plan-lite/
│   ├── specs/               # main specs of the archived changes
│   ├── adr/                 # ADRs of the archived changes
│   └── changes/archive/
├── .github/workflows/
│   ├── apm-install.yml
│   └── test.yml
├── docs/
│   ├── design.md          # this file
│   ├── decisions.md       # active decisions with their reasons
│   ├── decisions-archive.md  # full history up to D358
│   ├── facts/<tool>.md    # verified facts about external tools
│   └── test-scenarios.md
├── GLOSSARY.md
└── README.md
```

- The repo holds the design docs and the deliverable together (D38).
- Only `package/` is the deliverable. Tests, scripts, and docs stay outside it, so APM does not download them (D83).
- The schema source is in the assets of `openspec-lite-schema`. The only other copy is the repo copy `openspec/schemas/plan-lite/`, which must equal the assets. After each edit of `assets/plan-lite/`, copy the assets to `openspec/schemas/plan-lite/`. `scenario-fixtures.test.mjs` fails if the 2 copies differ (D43, D44, D363).
- The tasks preview template is inline in the `openspec-lite-tasks-preview` SKILL.md (D53, D76).


## 2. Delivery

- Ship through Microsoft APM only. The git repo is the package (D70).
- The repo is `github.com/duongphuhiep/openspec-lite` (D100).
- README tells users to install the `package/` subfolder with a semver range and a target: `apm install duongphuhiep/openspec-lite/package#^1.0.0 --target claude`. The user replaces `claude` with their harness. With no target and no harness folder, APM deploys nothing (D81, D83, D103).
- README lists the requirements: `npm install -g @fission-ai/openspec@1` (inside the `openspec-version` range), the APM CLI, and `openspec init --tools <harness>`, which installs the stock OpenSpec skills and `/opsx:*` commands. `--tools none` installs none (D103, D106, D118).
- README has a table of harness names for `openspec init --tools` and `apm install --target`. They are the same, except GitHub Copilot: `github-copilot` and `copilot` (D118).
- The repo has no `package.json`. `package/apm.yml` holds only `name: openspec-lite` and `version`. APM rejects a folder with only `skills/` and no `apm.yml` (D94).
- A release is a git tag named `vMAJOR.MINOR.PATCH`, for example `v1.0.0`. APM range matching recognizes this form. The tag selects the schema version (D43, D70, D93).
- Each change to a file under `assets/plan-lite/` bumps the schema `version` by 1. Any tag can ship the bump. Only a breaking schema change needs a new major tag (D109).
- CI fails if a file under `assets/plan-lite/` changed since the latest `v*` tag but `version` did not. The check runs on each pull request, on a push to `main`, and on a tag push, so a missing bump stops before the release (D109, D110).
- Ship skills only. Do not ship slash-command files or per-harness plugin manifests (D35, D42).
- `schema.yaml` is the only declaration of compatible OpenSpec versions (D48).
- The license is MIT. The one `LICENSE` file is `package/LICENSE`, with the line "Copyright (c) 2026 DUONG Phu-Hiep". The root README links to it (D89, D100).
- README has a compatibility table: each openspec-lite major tag with its `openspec-version` range (D67, D81).
- CI (`.github/workflows/test.yml`) runs on a push to `main`, on a `v*` tag push, and on each pull request (D85, D88, D107):
  - It runs a Node matrix: 20.19 (the OpenSpec minimum) and 24 (D107).
  - It runs a matrix of two `@fission-ai/openspec` versions: the lower bound of `openspec-version` in `schema.yaml`, read by a CI step, and `latest`.
  - It runs `node scripts/check-version.mjs`. Contract: `node scripts/check-version.mjs [root]`, default `.`. It checks the five workflow skills by name under `<root>/package/skills/`. It prints `ok <skill> <n>` or `FAIL <skill>: <reason>` per skill, and exits with code 1 on any failure (D99). If `schema.yaml` has no readable version, it prints only `FAIL schema.yaml: missing file or version line`. The script reads each line `Shipped schema version: <n>` in each workflow skill. The line can be indented. It normalizes CRLF to LF first. It compares numbers. It fails if a workflow skill has no marker line, or if any number differs from `version` in `assets/plan-lite/schema.yaml` (D66, D87, D93, D106).
  - It runs `node --test` from the repo root. Node finds `tests/*.test.mjs`. `node --test tests/` fails on Node 24 (D84, D99).
  - On a tag push, it fails if the tag is not `v` + `version` from `package/apm.yml`. It reads the line `^version:` with no YAML library (D94).
- The `apm-install` workflow (`.github/workflows/apm-install.yml`) does the real APM install from the tag. It runs only by hand, from the Actions tab (`workflow_dispatch`) (D130):
  - It installs the latest APM with `microsoft/apm-action@v1` in `setup-only` mode, with `apm-version: latest`.
  - It reads the latest `v*` tag. In an empty `git init` folder, it runs `apm install duongphuhiep/openspec-lite/package#^<major>.0.0 --target claude`.
  - It checks that `.claude/skills/` has the six `openspec-lite-*` skills, with `scripts/install.mjs` and `assets/plan-lite/` in `openspec-lite-schema/`. It checks that `apm_modules/duongphuhiep/openspec-lite/` holds only `package/`, and that `apm.lock.yaml` has `resolved_ref: <tag>`.
- Before each release tag, run the scenarios of `docs/test-scenarios.md` by hand or headless (D69, D99). Each report has the metrics table of "Metrics" in `docs/test-scenarios.md`, made with `node scripts/run-metrics.mjs` (D146). Run the `apm-install` workflow after the tag push when the release adds, moves, or deletes a file in `package/`, or changes `package/apm.yml` (D83, D130).

## 2a. Tests (D84)

- Tests live in `tests/` and run with `node --test` from the repo root. They have no dependencies.
- `plan-hash.test.mjs`: CRLF, a UTF-8 BOM, section order, Open Questions, Facts, Decisions, and HTML comments do not change the hash. A stray `<!--` does not hide a heading. A comment inside a fence changes the hash. An absent and an empty `## Background` give the same hash. A changed Constraint or Background changes it. The shipped template hashes with no error. Text before the first `##` heading does not change the hash (D141). The pseudo-code comment of propose on the line after the ID comment of the template does not change the hash, and an edit in a block under `### How it works` changes the hash (D361). A heading with the wrong letter case exits with code 1. A plan with no comments keeps its v1 hash value. A missing required heading or a missing file exits with code 1.
- `check-version.test.mjs`: runs the script on fixture folders. A match passes. A mismatch fails. A missing marker line fails. A missing skill fails. A skill with CRLF line endings passes. An indented marker passes. A second marker with a wrong number fails. `01` equals `1`. A root with no `package/` prints one `schema.yaml` failure (D106).
- `install.test.mjs`: a first install copies. A lower repo version moves to a timestamped backup, then copies. An equal version prints `status: current`. A higher version exits with code 2. Missing shipped assets exit with code 3. A second backup with the same timestamp gets a `-2` suffix. A quoted higher version with a comment exits with code 2. A file system error exits with code 1, with an `install:` message and no stack trace (D96, D98, D102, D106).
- `plan-status.test.mjs`: in a temp git repo, a committed `plan.md` prints nothing. A changed or an untracked `plan.md` prints the note. With no git repo, it prints nothing and exits with code 0 (D193).
- `project-language.test.mjs`: in temp git repos, the script prints the top programming language and its byte share, or `language: none` for a repo with no programming language and for a folder with no git. An ambiguous `.h` file counts as the most popular candidate of the first count. An ambiguous extension with no candidate in the first count counts as its first candidate, for example `.pl` as Perl. A `linguist-language` override wins, also with a common alias such as `cpp`. Vendored, generated, documentation, undetectable, tool, and minified files, the vendored and documentation folders of Linguist, untracked files, and symlinks are not counted. An exact tie goes to the first name in alphabetic order (D373).
- `pseudo-code-setting.test.mjs`: the script reads the setting, without quotes and comments, or prints `setting: missing`. The read accepts a BOM, CRLF line ends, a comment line in the block, and a flow form on one line. The read takes only a direct child key, uses only the lines before a `...` line, gives `missing` for a block scalar or a tag, gives `none` for each letter case of `none`, `false`, `off`, and `no`, and gives `missing` for an empty value, a comment, `null`, or `~`. The write appends the block at the end, keeps the other bytes and the CRLF line ends, and an empty language is a usage error. A missing file gets only the block. A file with an `openspec-lite:` key, also with a BOM or a quoted key, or with a YAML document end line, does not change. Both scripts import only `node:` modules (D373, D374).
- `exit-code.test.mjs`: the script prints the output of the command, then `exit: <code>` as the last line, and exits with code 0. A command that cannot start and no command print `exit: not run (...)` (D197). The Windows check refuses each shell operator, and accepts a path and an argument with a space (D287).
- `openspec-version.test.mjs`: with a fake `openspec` on `PATH`, 1.14.2 is in `>=1.9.0 <2.0.0`. A version outside the range and output with no version exit with code 2. A failed command and a `schema.yaml` with no range exit with code 1. The shipped `schema.yaml` has a readable range. It skips on Windows (D175).
- `run-metrics.test.mjs`: the script sums the tokens, turns, denials, and time of all turns. It takes the cost and the thinking tokens from the last turn of each session, because a `--resume` turn holds the totals of the session (D170). It counts a tool call that is twice in the log once. A turn in a new session is not a user turn. It lists the `.md` files under `openspec/`, except `openspec/schemas/` and `openspec/schemas-backup/` (D162). A missing session log exits with code 1 (D146).
- `schema.test.mjs`: in a temp repo, runs `openspec new change`, `instructions plan`, `validate`, and `archive --yes` on the shipped schema. It also tests the upgrade path (`instructions <artifact> --schema spec-driven` on a plan-lite change), an archive that merges a delta, and a `validate` failure with no delta and no `skip_specs` (D108). It also tests the CLI behavior that the skills rely on: `state: blocked` with no `plan.md`, `root.path` from a subfolder and `root: null` above it, `skipped: true` on `instructions specs` with `skip_specs`, and the failure on a duplicate key in `.openspec.yaml` (D112). The CLI test skips itself if `openspec` is not installed. When the `CI` environment variable is set, it fails instead, so a broken CI install cannot pass (D99). The `plan-hash.mjs` test in this file does not need `openspec` and never skips.
- `docs/test-scenarios.md` holds the agent scenarios, which we run by hand or headless before each release (D69). Each expected result is the best result for the end user, not a copy of the current skill behavior. A scenario can fail on the current skills. Then the gap goes to the `defects.md` of the run, or a new decision fixes the skill (D173, D251). The code of a fixture has no known security defect, for example an unbounded map or a shared bucket for a missing key, so that a security review of a scenario repo flags nothing (D284). The headless allowlist has `npm`, so that a scenario can run the tests of its `package.json` (D283). Each scenario run is isolated: a new temp folder from `scripts/scenario-setup.sh`, a new session, and no output of another scenario or of an earlier run. A scenario that needs an earlier state starts from a fixture in `tests/fixtures/scenarios/` (D199).
- `exit-code.test.mjs` skips the missing-command case on Windows, where the shell reports it (D202).
- `scripts/break-delta.sh` is the 13a helper: it removes the `#### Scenario:` blocks of the first delta that the agent writes (D203).
- `skills.test.mjs`: the shared blocks `### OpenSpec root`, `### Change selection`, `### Schema check`, `### Leftover plan.md questions`, `### Failure rule`, `### Reply order rule`, `### Quoted text rule`, `### Pseudo-code rule`, `### Contradiction rule`, and `### Pseudo-code block rule` are the same text in each skill that has them. The failure rule, the reply order rule, the quoted text rule, the pseudo-code rule, and the contradiction rule of `apply.instruction` are the same text as the blocks of the skills (D300, D361, D366, D368). The ask rule of `openspec-lite-tasks-preview/SKILL.md` is the same text as the ask rule of `apply.instruction` (D371). When you edit one copy, edit each other copy (D237, D281). Inside one file, a rule that appears more than once is written once, as a named rule, and the other places refer to it by its name. A reference never crosses files, because an agent loads one skill at a time (D340).
- `scenario-fixtures.test.mjs`: the `tasks-preview.md` of the `after-preview` fixture has the `plan-sha256` of its `plan.md` (D199). Line 2 of the `plan.md` of the `finished-upload-retry` fixture is the pseudo-code comment of propose for TypeScript (D361). The repo copy `openspec/schemas/plan-lite/` equals the assets (D363).


## 3. Architecture

### Lifecycle

```
openspec-lite-propose ──> plan.md
        │
        ▼ (optional)
openspec-lite-tasks-preview ──> tasks-preview.md (a reference, with the plan hash)
        │
        ▼
openspec-lite-apply or stock /opsx:apply ──> code, and updates of plan.md
        │
        ▼
openspec-lite-archive ──> specs (requirements) + openspec/adr/ (ADRs) + openspec archive

openspec-lite-upgrade, at any time ──> proposal.md, specs/, design.md, tasks.md (schema spec-driven)
```

### Invariants

- The OpenSpec CLI owns the state of a change. The skills read the state from `openspec list --json`, `openspec instructions`, and `.openspec.yaml`, and write through the CLI where the CLI can (D61, D99).
- `plan.md` is the only contract of a plan-lite change. `tasks-preview.md` is a reference. The plan hash shows when the preview is stale (D19, D72).
- The plan-lite apply rules exist in one place: `apply.instruction` of `schema.yaml`. So stock `/opsx:apply` and `openspec-lite-apply` follow the same rules (D27, D29).
- `apply.instruction` ships in the repo copy or the user copy of the schema. So `apply.instruction` must not refer to a file of this repo (D352).
- The schema source exists in one place: `package/skills/openspec-lite-schema/assets/plan-lite/` (D43, D44).
- The run uses the repo copy of the schema (`openspec/schemas/plan-lite/`) if it exists. Else the run uses the user copy in the OpenSpec user folder, and shows the user schema warning (D352).
- An agent loads one skill at a time. So a rule that two skills need is a shared block, with the same text in each skill. `tests/skills.test.mjs` enforces this (D237, D300).
- An item that an agent writes and the user did not confirm has the 🤖 mark. An agent changes an item of the user only on an answer or an instruction of the user. An agent item, an agent decision or a fact with no 👤, the agent updates with no question (D181, D182, D366).
- The `plan.md` IDs (C, OQ, F, D) are local to `plan.md`, `tasks-preview.md`, and the reply. No spec, ADR, or upgrade artifact holds such an ID (D142).
- At archive, only the non-obvious items, the surprising items, and the contracts of `plan.md` go to specs and ADRs. The rest stays in the archived change (D119).
- The only reason to upgrade is a team convention (D316). See section 5.

### Authoring rules for `package/`

- Each skill and `apply.instruction` follow the section "Write Instructions as Programming Codes" of `CLAUDE.md` (D248, D249, D250).
- An example in `package/` gives its own setup. An example does not depend on a test fixture or a test scenario of this repo, because only `package/` reaches the user (D259).
- Do not add an example to `package/` only to steer the agent to the result of a test scenario. If a rule already covers a case and the agent misses the case, the cause is `llm`, and the skill does not change (D269, D271).
- Fix a skill only when its flow misses a case, is illogical, or is inconsistent (D269).

### Rule map

| Rule | Where it lives |
| --- | --- |
| Skill names and trigger descriptions (D42, D104, D116, D316) | The `description` of each `package/skills/*/SKILL.md` |
| Shared blocks: OpenSpec root, change selection, schema check, leftover `plan.md` questions, failure rule, reply order rule, quoted text rule, pseudo-code rule, contradiction rule, pseudo-code block rule, ask rule (D371) | Each skill, and `apply.instruction`, that has the block. `tests/skills.test.mjs` lists the blocks. |
| Schema install, target choice, `install.mjs` contract, archive guidance in `openspec/config.yaml` | `openspec-lite-schema/SKILL.md`, `openspec-lite-schema/scripts/install.mjs` |
| Split question, Level 1 fix, change name, first `plan.md` | `openspec-lite-propose/SKILL.md` |
| Preview template, plan hash, records during the preview | `openspec-lite-tasks-preview/SKILL.md` |
| Apply steps, question rule, answer rule, decision rule, fact rule, mark rule, ID rule, test rule, done check | `apply.instruction` in `assets/plan-lite/schema.yaml` |
| Commit of `plan.md` before apply | `openspec-lite-apply/SKILL.md` |
| Requirement sources, 🤖 marks of inferred items, prune of `plan.md` | `openspec-lite-upgrade/SKILL.md` |
| Promotion filters, delta and ADR drafts, `Supersedes:`, summary | `openspec-lite-archive/SKILL.md` |
| Sections and guidance comments of `plan.md` | `assets/plan-lite/templates/plan.md` |
| Pseudo-code language rule, pseudo-code comment, skipped and no-language notes (D360, D361, D373, D374) | `openspec-lite-propose/SKILL.md` |
| Default language detection: skipped files, extension table, ambiguous extensions, tie order (D373) | `assets/plan-lite/project-language.mjs` |
| Read of the pseudo-code language setting, and the format of the appended block (D373) | `assets/plan-lite/pseudo-code-setting.mjs` |
| Pseudo-code rule for each item of `plan.md`, for a process across items, and for another language of one plan (D360, D361, D367, D375) | Shared block of `openspec-lite-propose/SKILL.md`, `openspec-lite-tasks-preview/SKILL.md`, and `apply.instruction` in `assets/plan-lite/schema.yaml` |
| Contradiction rule: an open question for a new item that contradicts another item of `plan.md` (D366) | Shared block of `openspec-lite-propose/SKILL.md`, `openspec-lite-tasks-preview/SKILL.md`, and `apply.instruction` in `assets/plan-lite/schema.yaml` |
| Pseudo-code edits of apply in `## Background` and in the items of the user (D364) | General rules of `apply.instruction` in `assets/plan-lite/schema.yaml` |
| Pseudo-code block rule at promotion (D362) | Shared block of `openspec-lite-archive/SKILL.md` and `openspec-lite-upgrade/SKILL.md` |
| Sections that the plan hash covers | `assets/plan-lite/plan-hash.mjs` |
| Compatible OpenSpec versions | `openspec-version` in `schema.yaml`, read by `openspec-version.mjs` (D48) |
| Terms | `GLOSSARY.md` |
| External tool behavior | `docs/facts/<tool>.md` |

## 4. plan-lite Schema

`assets/plan-lite/schema.yaml` has one artifact, `plan` (`plan.md`), and an `apply` block with `apply.instruction` (D12, D25, D40, D53).

- Do not add `tasks-preview` as an artifact. Stock `/opsx:continue` and `/opsx:ff` would generate it (D53).
- Keep the `apply` block. Do not set `apply.tracks`, because plan-lite has no tracked tasks file (`docs/facts/openspec.md`, Trap 2).
- OpenSpec ignores the `openspec-version` key. Only the skills read it (D48).
- `version` is an integer. A change to it is a schema update (D45). Each workflow skill holds the line `Shipped schema version: <n>`, with the same number (D66, D87).
- `## Decisions` of `plan.md` holds only the current decisions, not a history (D136).

## 5. When to Upgrade (D316)

plan-lite fits medium and large changes, also a large change with many related outcomes. A team can share `plan.md`, as it shares a stock change.

- The only reason to upgrade is a team convention: the team does not accept plan-lite and requires stock spec-driven changes.
- The size of the change is not a reason to upgrade.
- Work with other persons or agents is not a reason to upgrade.
- No skill recommends an upgrade. Only the end reply of the tasks preview names `openspec-lite-upgrade`, as a tip (D317). The user runs `openspec-lite-upgrade` when the team convention requires it.

## 6. Out of Scope

- A schema index with many versions. Add it when a second schema version exists (D40).
- Slash commands and raw harness manifests (D35, D42).
- Upstream contribution of the schema to OpenSpec, until real use proves it (D14).
- Automated skill evals. Add them when a regression happens (D69).
- npm and skillpm delivery. skillpm installs one skill per package. Add per-skill npm packages when a user asks for npm (D70).
