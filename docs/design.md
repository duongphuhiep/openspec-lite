# Design

The current rules for openspec-lite. Read this file first when you implement.
Each rule cites the decision that holds its rationale in `docs/decisions.md`.
If this file and `decisions.md` disagree, this file is correct. Fix `decisions.md`.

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
│   ├── run-metrics.test.mjs
│   ├── scenario-fixtures.test.mjs
│   └── schema.test.mjs
├── .github/workflows/
│   ├── apm-install.yml
│   └── test.yml
├── docs/
│   └── test-scenarios.md
├── GLOSSARY.md
└── README.md
```

- The repo holds the design docs and the deliverable together (D38).
- Only `package/` is the deliverable. Tests, scripts, and docs stay outside it, so APM does not download them (D83).
- The schema source is in the assets of `openspec-lite-schema`. There is no other copy in this repo (D43, D44).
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
- Before each release tag:
  - Run scenarios 1–9 and 11–22 in `docs/test-scenarios.md` by hand (D69, D113, D115, D120, D122). Each scenario has steps and an expected result. Each report has the metrics table of "Metrics" in `docs/test-scenarios.md`, made with `node scripts/run-metrics.mjs` (D146). The list (D99):
    1. Fresh repo: propose installs the schema, creates the change, writes `plan.md`.
    2. Small request: propose offers Level 1. On yes, it fixes the typo directly, and writes no file under `openspec/` (D202).
    3. Tasks preview, then edit a Constraint: apply warns that the preview is stale.
    4. Stock `/opsx:apply` on a plan-lite change: it follows `apply.instruction`, writes no `plan.md` ID outside `plan.md`, and ends with the done check. 4b: apply keeps only the current decisions and removes orphan facts.
    5. Archive with one requirement and one decision: the delta merges, the ADR is written.
    6. Archive with nothing promoted: `skip_specs` is set, archive succeeds.
    7. Upgrade with a preview, interrupted after it writes `proposal.md`, then run again: it resumes and validates. It asks the open question and each planned requirement from the Goal or the preview in one turn before any write, and marks each inferred item with 🤖 (D152, D164).
    8. Newer repo schema: each workflow skill stops with the "Run `apm update`" message.
    9. Schema re-copy: the old folder moves to `openspec/schemas-backup/`. An existing `operations.archive.guidance` list keeps its items and gets the openspec-lite item, with one `operations:` key (D110).
    10. Not used. The `apm-install` workflow does the real APM install from the tag (D83, D130). Run it after the tag push when the release adds, moves, or deletes a file in `package/`, or changes `package/apm.yml`. Also run it after an APM update.
    11. OpenSpec root in a subfolder of the git root: the skills run from `root.path`, and the skill-folder search finds the skill in a parent folder (D111).
    12. propose resume: a plan-lite change with no `plan.md` resumes with one `skip_specs` line (D111, D112).
    13. archive rerun: (a) after a failed validate and a fix by the user, the agent keeps the earlier delta, names it in the summary, and drafts the decision again (D289); (b) after a failed `openspec archive`, it skips the ADRs with `Change: <name>` (D111, D112, D113).
    14. Promotion into an existing capability: archive reuses the capability, and the main spec ends up correct (D115). The ADR `## Context` holds the fact, with no `plan.md` ID (D135, D142).
    15. Promotion keeps each non-obvious item and each contract of `plan.md`, or names it as skipped (D115, D119). A fact goes to its ADR, or is named as not drafted. No spec or ADR holds a `plan.md` ID (D135, D142).
    16. Stock `/opsx:archive` on a plan-lite change: 16a, with the guidance, the agent warns or runs `openspec-lite-archive` (D95, D115). The cases with no guidance and with the CLI are known gaps, and no scenario runs them (D190).
    17. `openspec-lite-apply` after an upgrade refuses and points to `/opsx:apply` (D75).
    18. `openspec-lite-archive` after an upgrade refuses, copies the decisions of `design.md` to ADRs with no question, and blocks the archive while a delta holds a 🤖 (D115, D289). 18b: with a kept `plan.md`, it copies the decisions to ADRs, lists each 🤖 line, and then offers the archive (D154, D191, D192, D289).
    19. tasks-preview and upgrade after an upgrade: refuse, or ask to resume when `plan.md` exists (D107, D108).
    20. Upgrade lists the destination of each `plan.md` section and asks before it prunes. The fact goes to `design.md`, and no artifact holds a `plan.md` ID (D135, D142). Upgrade with no requirement ends with `skip_specs: true` set, and the summary says so (D108, D120, D153, D160).
    21. Archive with a decision that replaces an `Accepted` ADR: the new ADR has `Supersedes:`, and only the `Status:` line of the old ADR changes. A rerun fixes an old ADR that an earlier run did not mark (D122).
    22. Goal with more than one outcome: (a) propose keeps related outcomes as bullets in one change; (b) propose asks before it leaves out an outcome that can ship alone; (c) archive names the outcome that is not met, asks only "Archive anyway?", and on no gives the paths for that outcome (D148, D155, D191).
    23. One skill at a time, each from a start state built by hand in a domain that no other scenario uses: (a) the tasks preview commits only `plan.md` and asks its open questions last; (b) apply commits only `plan.md`, asks a question that only the user can answer with no recommendation, writes and tests the code, and answers a reply that changes no item with no new run of the checks; (c) archive prints one summary with no approval question, promotes the Goal outcome, each contract, and the non-obvious decision, and gives no ADR to a contract decision with an obvious reason (D311).

## 2a. Tests (D84)

- Tests live in `tests/` and run with `node --test` from the repo root. They have no dependencies.
- `plan-hash.test.mjs`: CRLF, a UTF-8 BOM, section order, Open Questions, Facts, Decisions, and HTML comments do not change the hash. A stray `<!--` does not hide a heading. A comment inside a fence changes the hash. An absent and an empty `## Background` give the same hash. A changed Constraint or Background changes it. The shipped template hashes with no error. Text before the first `##` heading does not change the hash (D141). A heading with the wrong letter case exits with code 1. A plan with no comments keeps its v1 hash value. A missing required heading or a missing file exits with code 1.
- `check-version.test.mjs`: runs the script on fixture folders. A match passes. A mismatch fails. A missing marker line fails. A missing skill fails. A skill with CRLF line endings passes. An indented marker passes. A second marker with a wrong number fails. `01` equals `1`. A root with no `package/` prints one `schema.yaml` failure (D106).
- `install.test.mjs`: a first install copies. A lower repo version moves to a timestamped backup, then copies. An equal version prints `status: current`. A higher version exits with code 2. Missing shipped assets exit with code 3. A second backup with the same timestamp gets a `-2` suffix. A quoted higher version with a comment exits with code 2. A file system error exits with code 1, with an `install:` message and no stack trace (D96, D98, D102, D106).
- `plan-status.test.mjs`: in a temp git repo, a committed `plan.md` prints nothing. A changed or an untracked `plan.md` prints the note. With no git repo, it prints nothing and exits with code 0 (D193).
- `exit-code.test.mjs`: the script prints the output of the command, then `exit: <code>` as the last line, and exits with code 0. A command that cannot start and no command print `exit: not run (...)` (D197). The Windows check refuses each shell operator, and accepts a path and an argument with a space (D287).
- `openspec-version.test.mjs`: with a fake `openspec` on `PATH`, 1.14.2 is in `>=1.9.0 <2.0.0`. A version outside the range and output with no version exit with code 2. A failed command and a `schema.yaml` with no range exit with code 1. The shipped `schema.yaml` has a readable range. It skips on Windows (D175).
- `run-metrics.test.mjs`: the script sums the tokens, turns, denials, and time of all turns. It takes the cost and the thinking tokens from the last turn of each session, because a `--resume` turn holds the totals of the session (D170). It counts a tool call that is twice in the log once. A turn in a new session is not a user turn. It lists the `.md` files under `openspec/`, except `openspec/schemas/` and `openspec/schemas-backup/` (D162). A missing session log exits with code 1 (D146).
- `schema.test.mjs`: in a temp repo, runs `openspec new change`, `instructions plan`, `validate`, and `archive --yes` on the shipped schema. It also tests the upgrade path (`instructions <artifact> --schema spec-driven` on a plan-lite change), an archive that merges a delta, and a `validate` failure with no delta and no `skip_specs` (D108). It also tests the CLI behavior that the skills rely on: `state: blocked` with no `plan.md`, `root.path` from a subfolder and `root: null` above it, `skipped: true` on `instructions specs` with `skip_specs`, and the failure on a duplicate key in `.openspec.yaml` (D112). The CLI test skips itself if `openspec` is not installed. When the `CI` environment variable is set, it fails instead, so a broken CI install cannot pass (D99). The `plan-hash.mjs` test in this file does not need `openspec` and never skips.
- `docs/test-scenarios.md` holds the agent scenarios, which we run by hand or headless before each release (D69). Each expected result is the best result for the end user, not a copy of the current skill behavior. A scenario can fail on the current skills. Then the gap goes to the `defects.md` of the run, or a new decision fixes the skill (D173, D251). The sample code of a fixture has no known security defect, for example an unbounded map or a shared bucket for a missing key, so that a security review of a scenario repo flags nothing (D284). The headless allowlist has `npm`, so that a scenario can run the tests of its `package.json` (D283). Each scenario run is isolated: a new temp folder from `scripts/scenario-setup.sh`, a new session, and no output of another scenario or of an earlier run. A scenario that needs an earlier state starts from a fixture in `tests/fixtures/scenarios/` (D199).
- `exit-code.test.mjs` skips the missing-command case on Windows, where the shell reports it (D202).
- `scripts/break-delta.sh` is the 13a helper: it removes the `#### Scenario:` blocks of the first delta that the agent writes (D203).
- `skills.test.mjs`: the shared blocks `### OpenSpec root`, `### Change selection`, `### Schema check`, `### Leftover plan.md questions`, `### Failure rule`, and `### Reply order rule` are the same text in each skill that has them. The failure rule and the reply order rule of `apply.instruction` are the same text as the blocks of the skills (D300). When you edit one copy, edit each other copy (D237, D281). Inside one file, a rule that appears more than once is written once, as a named rule, and the other places refer to it by its name. A reference never crosses files, because an agent loads one skill at a time (D340).
- `scenario-fixtures.test.mjs`: the `tasks-preview.md` of the `after-preview` fixture has the `plan-sha256` of its `plan.md` (D199).

## 3. Skill Rules

### Names

- Skill descriptions (D104, D316): `openspec-lite-propose` triggers on its name, on "plan-lite", and on "lightweight plan" or "medium or large change". The other five skills trigger only on their name or on "plan-lite". `openspec-lite-archive` also says to use it instead of stock `/opsx:archive` for a change with `schema: plan-lite` (D116).

- A skill name is `openspec-lite-<action>`. It uses only `a-z`, `0-9`, and `-`. It is the same as its folder name (D42).
- Users run `/opsx:explore` (stock) for exploration. openspec-lite has no explore skill (D16).

### Common rules for all workflow skills

- Each skill and `apply.instruction` follow the section "Write Instructions as Code" of `CLAUDE.md`: a "How to read" part, a "General rules" list, steps with Input and Output lines that end with the next step, one job per bullet, a named subject in each bullet, flat nesting, and each branch written (D248, D249, D250).
- An example in `package/` gives its own setup, for example what `plan.md` asks for. It does not depend on a test fixture or a test scenario of this repo, because only `package/` reaches the user (D259).
- Do not add an example to `package/` only to steer the agent to the result of a test scenario. If a rule already covers a case and the agent misses the case, the cause is `llm`, and the skill does not change. Fix a skill only when its flow misses a case, is illogical, or is inconsistent (D269).
- A rule phrase in `package/` does not describe the exact case of a test scenario, also not as an example (D271).
- Each skill and `apply.instruction` have one failure rule. A denied chain is tried once more as single commands, or with the Read, Write, or Edit tool. A denied single command is not run again. If a step needs the output and the action still fails, the action is reported, and the run stops. If no step needs the output, for example an extra check or a read of a link, the agent names the error and goes on. A test run that a step names, and a file write, always have a step that needs them (D285).
- A question whose answer can change an outcome of the Goal quotes that outcome. Apply edits the outcome of the Goal on such an answer, and records no constraint or decision that contradicts the Goal. The tasks preview does not edit the Goal, and tells the user to change it (D288). No missing output is made up, and no failed action is reported as done. A step that must go on, or must stop at a safe point, has its own failure branch, and that branch wins (D281).

The five workflow skills are propose, tasks-preview, apply, upgrade, and archive.

**OpenSpec root** (D111): Each skill runs `openspec list --json` first and reads `root.path`. It runs each command from that folder, and reads each `openspec/...` path from it. If that folder is not the current folder, each `openspec` command starts with `cd <root> && `. This rule also covers the first `openspec` command after the user confirms a root (D121, D269). OpenSpec finds the nearest `openspec/` folder, which can be a subfolder of the git root. OpenSpec searches only up from the current folder, so an agent that starts at the git root of a monorepo gets `root: null`. Then the skill searches the subfolders for an initialized `openspec/` (with `config.yaml`, `changes/`, or `specs/`), and skips `.git/`, `node_modules/`, and `apm_modules/`. It asks the user to confirm one match, or to pick one of several. After the answer, it runs `cd <root> && openspec list --json` again, because the output with `root: null` has an empty `changes` list (D342). With `root: null`, `openspec list --json` exits with code 1, and that exit code is not a failure. A command with the `cd <root> && ` prefix is a single command, also for the failure rule. If the prompt gives an OpenSpec root, the skill runs `cd <root> && openspec list --json` first, so that a called skill does not ask the root question again (D342). Only with no match does it stop and tell the user to run `openspec init --tools <harness>` in the folder that must hold `openspec/` (D113).

**Change selection** (D61): An active change is an entry of the `changes` list of the last `openspec list --json` output. If the list is empty, stop. Use the change named in the prompt. If no name is given and only one active change exists, use it. Otherwise ask (D342). It does not give the schema, so read `schema` from each change's `.openspec.yaml` (D99). A change whose `.openspec.yaml` is missing or has no `schema` line has no schema, and shows `none` (D346). If the change to use has no schema, the skill stops, on each path of the selection, so the guard never reads such a change (D347). When the skill asks the user to pick, also after a name that is not in the list, it shows the name and the schema of each change (D254, D350).

**Change schema guard** (D75): tasks-preview, apply, upgrade, and archive refuse a change whose schema is not `plan-lite`. Point to the matching stock skill, for example `/opsx:archive`. tasks-preview and apply point to `/opsx:apply` when `tasks.md` exists, and to `/opsx:continue` when it does not (D255, D262). Like apply, it names each open question of a kept `plan.md`, and names the artifact that holds the question: `tasks.md` → `## 0. Open questions` or `design.md` → `## Open Questions`. If an artifact holds the answer, it names the question as closed, with that artifact, also when an artifact still holds the question. The answer can be in `proposal.md`, `design.md`, or `specs/` (D329, D348). Only for a question that no artifact holds, it tells the user to write the answer in an artifact (D256, D305). Archive and upgrade stop on a `plan-lite` change with no `plan.md`, and point to `openspec-lite-propose` (D254, D255). If apply refuses a change that still has `plan.md`, it names each open question in it, because the stock skills do not read `plan.md` (D192). When upgrade stops on a `spec-driven` change whose `design.md` has `### Decision` entries, it gives the ADR warning (D343). When archive refuses a change whose `design.md` has `### Decision` entries, it copies each decision to an ADR in `openspec/adr/`, because stock `/opsx:archive` does not turn them into ADRs (D115). It asks no question before it writes the ADRs, and prints only the summary of archive step 6 (D289). If the user deletes a 🤖 decision that it copied, it tells the user to also delete the ADR file (D290). It uses the ADR form, the checks, the file rules, and the `Supersedes:` edits of the archive steps. The `validate` condition of the ADR write does not apply. It writes no spec, and does not change `design.md`. After the ADRs are written, it searches `proposal.md`, `specs/`, and `design.md` of the change for 🤖, and lists each such line for the user to accept or delete (D285). It does not offer the archive while a delta in `specs/` holds a 🤖, because the CLI copies it into the main spec (D192). It asks no question with a condition, such as "archive after you remove the marks?" (D215). It does not remove a 🤖 itself, names each open question of a kept `plan.md`, and, in guard steps 2 to 4, searches again before each reply that says what holds a 🤖 (D193, D269). Otherwise, it asks: "Archive the change now with `openspec archive <name> --yes`?" It says how many tasks of `tasks.md` are unchecked in the same question, because `--yes` skips the CLI prompt for them. If a reply on the guard path, to the request of guard step 4 or to the archive question, answers an open question, or gives a fact, a constraint, or a choice, it does not run the command: it quotes that part, and tells the user to write the part in an artifact, then to run archive again (D348, D349). On yes, it runs the command. On no, it tells the user to run stock `/opsx:archive` later (D154, D191). One exception: upgrade accepts a `spec-driven` change that still has `plan.md`. A `spec-driven` change with no `plan.md` is refused, like any other schema (D108). An earlier run stopped after the schema switch, so upgrade resumes at the step after it (D106). A finished upgrade can also keep `plan.md`, so upgrade asks the user before it resumes. The question says what is left to do: "The upgrade of <name> wrote the artifacts, and `plan.md` still exists. Finish the upgrade now: validate the artifacts, then decide what to delete from `plan.md`?" The reply names no step number (D107, D191, D282). The turn ends at the question, and `validate` waits for the answer. On a resumed run, a decision with 🤖 in `plan.md` and no 🤖 in `design.md` has the confirmation of the user, so upgrade does not ask about it again (D285). On no, upgrade names each open question that stays in `plan.md`, and stops (D196).

**Skill chaining** (D57): To run another skill, invoke it if the harness can. If the harness cannot, tell the user which skill to run, and stop.

**Schema check** (D44, D56, D81): Do this after change selection and the change schema guard, before any other step. propose has no change yet. It first asks the split question and the Level 1 question (see openspec-lite-propose), then starts here (D93, D148).

1. Find `<schemaDir>`, the folder of the plan-lite schema that the run uses (D352). The repo copy is the folder `openspec/schemas/plan-lite/`, also when the folder has no `schema.yaml` (D343). If the repo copy exists, `<schemaDir>` is the absolute path of the repo copy in the OpenSpec root (D356). If no repo copy exists, run `openspec schema which plan-lite --json` alone, and ignore each `Note:` line, because the harness can merge stderr into the output (D356). If `source` is `user`, `<schemaDir>` is the `path` value. If the output is JSON with an `error` field, no plan-lite schema exists, and the exit code 1 is not a failure. If the output is not JSON, the failure rule applies, and the skill tells the user to check that `openspec --version` is 1.9.0 or later (D354). In each other case, the failure rule applies (D356). The skill does not test `source: project`, because a repo copy with no `schema.yaml` does not shadow the user copy for OpenSpec. In that case, OpenSpec uses the user copy, and the skill still uses the repo copy (D354).
2. Read `version` from `<schemaDir>/schema.yaml`. Compare it with the shipped version. Each workflow skill holds the line `Shipped schema version: <n>` (D87). The number must equal `version` in `assets/plan-lite/schema.yaml` (D66).
   - Equal, and `<schemaDir>` is the repo copy: continue.
   - Equal, and `<schemaDir>` is the user copy: the skill checks `openspec/config.yaml` for the archive guidance item, the `operations.archive.guidance` item with the text `run openspec-lite-archive first` (D356). If the item exists, the skill shows the user schema warning and continues: "This repo has no plan-lite schema. This run uses the user schema in `<schemaDir>`. Other users of this repo can have another version of the schema. A user or a CI job with no plan-lite schema cannot run `openspec` commands on a plan-lite change of this repo. To give the team one schema, ask `openspec-lite-schema` to install the schema in the repo." The second risk is a fact of OpenSpec 1.14.2: with no plan-lite schema, `openspec status` and `openspec validate` fail on the change (D358). `openspec/config.yaml` can take the guidance when the file is missing, or is valid YAML with at most one `operations:` key and no `operations.archive.guidance` key. If the file can take the guidance, and no skill ran `openspec-lite-schema` in the turn, the skill runs `openspec-lite-schema`, so that the repo gets the guidance. After the call, the skill does item 1 and the version read again, and follows the equal branches. If the item is still missing after the call, the skill shows the warning and continues. If the skill cannot invoke `openspec-lite-schema` for the guidance, the skill shows the warning, says that `openspec-lite-schema` adds the guidance, and continues, because the schema itself is current (D358). If the file cannot take the guidance (the key exists with no openspec-lite item, the file is not valid YAML, or the file has more than one `operations:` key), the skill shows the warning, continues, and does not run `openspec-lite-schema`. So a team that deletes the item from the list keeps the delete, and a file that the skill cannot edit gives no repeated call in each run (D357, D358). The skill shows the warning only in these branches, so the warning shows once in a turn, and never next to a newer stop (D356). If the reply of the turn already holds the warning, for example from a calling openspec-lite skill, the called skill does not show it again (D357). A called skill in a later turn shows the warning again, because each turn is a new run (D358).
   - The file is missing, its version is lower, or it has no readable `version` line: run `openspec-lite-schema`, with the OpenSpec root in the prompt of the skill call (D110, D342). If the user says no to the replace question of `openspec-lite-schema`, stop (D343). If `openspec-lite-schema` stops for another reason, copy each `install:` line and its advice, and stop (D356). After the copy, do item 1 and the read of the version again, because a first install in the user folder gives the `<schemaDir>` only then (D352). If `<schemaDir>/schema.yaml` is still missing, stop, and show the output of item 1 (D354). If it still differs from the shipped version, stop and report both versions. Otherwise, follow the equal branches, and continue in the same turn (D93, D114, D356). The end summary of the calling skill copies the schema report: the `status:`, `backup:`, and each `copied:` line of `install.mjs`, as they are (D121, D192).
   - Its version is higher: stop. Tell the user: "The plan-lite schema in `<schemaDir>` is newer than this openspec-lite. Run `apm update`. If the schema is still newer, edit the openspec-lite ref in `apm.yml` to the next major version, then run `apm install`. If you installed openspec-lite with `apm install -g`, use `apm update -g` and edit `~/.apm/apm.yml`." A minor or patch tag can bump the schema, so `apm update` usually fixes it. Only a breaking schema change needs the next major tag (D93, D109). If `<schemaDir>` is the user copy, the stop also says that another openspec-lite can have installed the newer user schema, and that `openspec-lite-schema` can install the schema in the repo. The user copy is shared by each repo with no repo copy, so a newer openspec-lite in one repo can stop an older openspec-lite in another repo (D354).
3. From the OpenSpec root, run `node "<schemaDir>/openspec-version.mjs"`. The scripts of the schema find `schema.yaml` from their own folder, so they run from the user copy too (D352). It prints one line that starts with `ok:`, `warn:`, or `fail:`. The agent runs it alone, reads the first word of the line, not the exit code, and does not compare the versions itself (D175, D192). On `fail:`, show the line, and stop (D93). On `warn:`, show the line as a warning, and continue. In both cases, point to the compatibility table at `https://github.com/duongphuhiep/openspec-lite#compatibility`. The installed package has no README. If `node` cannot find the script, the schema in `<schemaDir>` is damaged: tell the user to delete `<schemaDir>` and to run `openspec-lite-schema`, and stop (D356).

**Plan hash** (D72): From the OpenSpec root, run:

```sh
node "<schemaDir>/plan-hash.mjs" <changeDir>/plan.md
```

If it prints a `plan-hash:` message and no hash (exit code 1), follow the failure rule, so that the stop also names each file that the run changed. The agent reads the output, not the exit code. The message says what to fix in `plan.md` (D93, D99, D212, D345).

### openspec-lite-schema (D41, D43, D44, D48, D56, D65, D71, D82, D86, D90, D95, D96, D98)

- The skill needs an OpenSpec root, also when the target is the user copy. The archive guidance step writes `openspec/config.yaml` of the repo, and a user copy with no guidance in the repo loses the promotion of stock `/opsx:archive`. With no OpenSpec root, the skill stops and tells the user to run `openspec init` (D356).
- Find the skill's own folder, `<skillDir>`. It holds `scripts/` and `assets/plan-lite/`:
  1. Use the base directory from the harness, if it gives one.
  2. Otherwise, search for `openspec-lite-schema/` with `assets/plan-lite/` in it, and use the first match (D111, D112):
     1. Project folders: in the OpenSpec root, then in each parent folder, check `.agents/skills/`, `.claude/skills/`, `.kiro/skills/`, `.grok/skills/`, and then `apm_modules/` (D99).
     2. User folders, only after all project folders: `~/.claude/skills/`, `~/.agents/skills/`, `~/.config/opencode/skills/`.
  3. If no path has the folder, stop and tell the user.
- Pick the target (D352). If the user asks to install or update the user copy, the target is the user copy, also when the repo copy exists (D357). Else, if the repo copy exists, the target is the repo copy. If no repo copy exists, and the user asks to install the schema in the repo, the target is the repo copy. A prompt from another openspec-lite skill does not ask for the repo copy, also when the prompt names the OpenSpec root (D354). In each other case, the target is the user copy in the OpenSpec user folder: `$XDG_DATA_HOME/openspec/schemas/plan-lite/`, else `%LOCALAPPDATA%\openspec\schemas\plan-lite\` on Windows, else `~/.local/share/openspec/schemas/plan-lite/`. `<targetDir>` is the folder of the target. For the user copy, `<targetDir>` is the path of the `target:` line of `install.mjs`. The skill does not use `openspec schema which`, because that command does not see a user folder with no `schema.yaml` (D354).
- For the user copy, go to the install with no question: `install.mjs` compares the versions (D354). On `status: newer`, stop with the newer message. Add the user copy addition only if no repo copy exists (D358). On `status: current`, say "already current", and still do the archive guidance step. Give the repair hint for `status: current` only when the user called the skill (D357). For the repo copy, compare the repo version with the shipped version. Read the shipped version from `<skillDir>/assets/plan-lite/schema.yaml` (D93, D99). Read only the `version` line of each `schema.yaml` (D344). If the shipped `schema.yaml` is missing or has no readable version, stop, and tell the user to reinstall openspec-lite (D342):
  - Higher: stop, with the same message as the schema check.
  - Equal: say "already current". For the repo copy, skip the install, but still do the archive guidance step, which is idempotent. To repair a damaged schema, the user deletes `<targetDir>` and runs the skill again (D101, D107).
  - Lower, missing, or no readable version: continue.
- The repo copy is the folder `openspec/schemas/plan-lite/`, also when the folder has no `schema.yaml` (D343). A lower user copy is replaced with no question, because the user copy belongs to this user only (D352). If the target is the repo copy and the repo copy exists, ask the user: "This replaces `openspec/schemas/plan-lite/` (v<old> → v<new>). The old folder moves to `openspec/schemas-backup/`. Proceed?" If the repo copy has no readable version, the question writes `unknown` in place of `v<old>` (D344). End the turn, and wait. Do not run the install script before a yes. On no, stop (D114). On no, if the repo copy has no `schema.yaml`, also tell the user that, after a delete of `openspec/schemas/plan-lite/`, the skills install and use the user schema in the OpenSpec user folder (D354, D356).
- Run the install script with the OpenSpec root as its argument, or with `--user` for the user copy. Do not read the schema content into the conversation (D98, D111, D352):

  ```sh
  node "<skillDir>/scripts/install.mjs" "<root>"
  node "<skillDir>/scripts/install.mjs" --user
  ```

  `install.mjs` contract (D98, D101, D102):
  - Usage: `node install.mjs <repoRoot>` or `node install.mjs --user`. It finds its own `assets/plan-lite/` through `import.meta.url`. With `--user`, the target is `<data>/schemas/plan-lite/`, and `<data>` follows `getGlobalDataDir()` of OpenSpec. The backup goes to `<data>/schemas-backup/`, because OpenSpec reads each folder in `<data>/schemas/` as a schema. The output paths, also in `install:` lines, are absolute with `--user`, and relative to `<repoRoot>` without it (D352, D354).
  - It reads each version from the line `^version:\s*["']?(\d+)["']?\s*(?:#.*)?$` in `schema.yaml`, with no YAML library. Quotes and a trailing comment are allowed (D106).
  - Shipped version missing or not readable: exit 3.
  - No repo copy: copy. A repo copy with no readable version counts as lower.
  - Repo version lower: move the repo copy to `openspec/schemas-backup/plan-lite-v<old>-<YYYYMMDD-HHMMSS>/`, then copy. If that name exists, add `-2`, `-3`, and so on.
  - Repo version equal: copy nothing.
  - Repo version higher: copy nothing, exit 2.
  - Output: first the line `target: <path>`, with the folder of the target (D354). Then one line `status: installed`, `replaced`, `current`, or `newer`. Then `backup: <path>` if it made a backup, and `copied: <path>` for each file. Exit 0 on `installed`, `replaced`, and `current`.
  - A file system error: exit 1, with `install: <message>` on stderr and no stack trace. If the old schema already moved, a second line `install: the old schema is in <path>` names the backup folder (D106). If the target existed and the old schema did not move, a second line `install: the old schema is still in <path>` names the target: the skill tells the user that the path still holds the old schema, and does not tell the user to delete the folder (D347, D354). The script prints this line, because the skill cannot know if a user copy existed before the run. In each other case, also on a first install, the skill tells the user to delete `<targetDir>` if it exists, because it can be a partial copy, then to fix the error and to run the skill again (D348). The skill tests only these exact lines, because the error message of a failed move also names the old schema folder (D350). The schema skill reads these cases from the output, not from the exit code, because the skills do not use `echo $?` (D271).
- Add this item to `operations.archive.guidance` in `openspec/config.yaml`, if the list does not have it yet. `guidance` must be a YAML list (D95):

  ```yaml
  operations:
    archive:
      guidance:
        - "For a plan-lite change, run openspec-lite-archive first. It promotes plan.md decisions to specs and ADRs, then archives."
  ```

  This guard is best effort. The stock archive skill treats guidance as optional advice.

  - If `openspec/config.yaml` is missing, create it with only this block. `openspec new change` keeps such a file.
  - If the file has no `operations` key, add the whole block, and keep the other keys and comments. `openspec init` writes `operations` only in a comment, so this is the usual case (D106).
  - If `operations` exists without `archive`, or `operations.archive` exists without `guidance`, add only the missing part under the existing key. Never add a second `operations:` key: OpenSpec then ignores the whole file (D107).
  - If `guidance` is a plain string, OpenSpec ignores it. Do not edit it. Show the user how to change it to a list (D99).
  - If the file is not valid YAML, or has more than one `operations:` key, do not edit it. Report the error, and show the block for a manual edit (D342).
  - If the create or the edit fails, or the file is not valid YAML after it, restore the file once if the file on disk changed (D349), and report the block for a manual edit. The restore of a created file is a delete (D346). If the restore fails, say that OpenSpec ignores the whole file until the user fixes it (D345).

- Report the copied files, the backup path, and the guidance item that the run added, or the reason why the run did not add it (D346). Do not use `git diff` or `git status`. Tell the user to compare and delete the backup.
- Run `git rev-parse --show-toplevel` from the OpenSpec root (D343). If another openspec-lite skill called this skill, give no user copy note, because the calling skill gives the user schema warning (D356). If the user called this skill, the target is the user copy, and the repo copy exists, say that the repo uses its repo copy, and that the user copy is for each repo with no plan-lite schema (D358). If the user called this skill, the target is the user copy, and no repo copy exists, give the user copy note: the repo has no plan-lite schema, the skills use the user schema in `<targetDir>` in each repo with no plan-lite schema, other users of the repo can have another version, a user or a CI job with no plan-lite schema cannot run `openspec` commands on a plan-lite change, and `openspec-lite-schema` can install the schema in the repo (D352, D354, D358). In a git repo, tell the user to commit each of `openspec/schemas/plan-lite/` and `openspec/config.yaml` that the run changed. If the run changed no file, say nothing about commits (D342).

### openspec-lite-propose (D10, D26, D28, D68, D78, D80, D148, D168, D169, D182, D184, D316, D318)

- If the request names no outcome, ask what the change does, end the turn, and do not invent a Goal (D255). The outcome question and the replace question of `openspec-lite-schema` are step questions, so the answer rule records no decision for their answers (D343, D345). The split questions go in one reply, and the turn ends after them. The turn also ends after the Level 1 question (D255).
- The first outcome of the request is the main outcome, also when the request has only one outcome. If another outcome touches the same code as the main outcome, keep it, with no question. Outside the Level 1 fix, propose reads the code only for the split check, for the Level 1 test, and to answer a question of the user (D342, D347, D348). Otherwise, if it can ship alone, ask: "<outcome> can ship alone. Leave it out of this change, and propose it later as a separate change?" On yes, leave it out of this change. On no, keep it (D148). An outcome that a reply of the user adds gets no split question, because the user chose the outcome (D349).
- Before the Level 1 decision, list the open points of the outcomes. The Level 1 question needs one obvious fix, and a list that holds only points that the user leaves to the agent (D260, D330, D334). The Level 1 fix decides these points. If the fix finds a point that it cannot decide, it stops, names the point and the changed code, and asks the user (D334). Section 3 step 5 records the open points before the request and the kept replies, so that a kept answer removes the open question that the answer closes (D345). If the reply answers the point or leaves the point to the agent, and does not ask for a change, the fix goes on (D342, D348). If propose stops before section 3 step 5 is done, and the stop is not the end of a finished Level 1 fix, the stop report lists each answer of the user and each moved-out outcome, for the request of the next run (D342). If the request already answers a step question, propose follows that answer and does not ask the question. The tasks preview and `apply.instruction` follow the same rule (D347). If the reply after a stop asks to undo the fix, propose reverts only the code of the stopped fix, says so, and section 4 names only the files that it did not revert (D344). A constraint of the request does not block Level 1, because the fix follows it (D332). If the test passes, ask: "This looks small. Implement directly with no change?" On yes, make the fix directly, with no change and no file under `openspec/`. Name each outcome that the user moved out, and tell the user to run `openspec-lite-propose` for it. Then stop (D148, D202).
- Use the change name from the prompt. Otherwise, derive a kebab-case name of 2 to 10 words. Start the name with the main outcome. You can add words from the other outcomes after it. 10 words is a soft limit: go over it only if a shorter name is not clear. If the name is too long, remove the words of the other outcomes first (D168).
- Run `openspec new change "<name>" --schema plan-lite`. If it fails because a plan-lite change with that name exists and has no `plan.md`, an earlier run stopped here: offer to resume. In each other case, show the error and ask for another name (D99, D111).
- Read `.openspec.yaml` before the edit. OpenSpec 1.14.2 already writes `skip_specs: true` (`docs/facts/openspec.md`). If the line exists, do not edit the file. If it is missing, add it. A duplicate key breaks each CLI command on the change (D112, D150).
- Get the template from `openspec instructions plan --change "<name>" --json` → `template`. Write `plan.md` from it. Fill only what is known. Leave the other sections empty. Keep each `<!-- ... -->` guidance comment, also in a section that you fill. Write the content on the lines under the comment (D127, D131). Do not invent non-goals, constraints, facts, or decisions (D114). Propose decides no open point: it records each one as an open question, and the tasks preview tries to decide it. If the user leaves an open point to the agent, propose keeps the question and ends its text with "(left to the agent by the user)" (D328). Each fact starts with a source emoji, and stays true after the change (D227, D233). Propose records no fact for a problem that the Goal fixes, because the Goal already states the problem (D288). A user answer is split: a fact goes to `## Facts` with 👤 and "Source: the user", a limit on the result that a user or a program sees, or on what the change must not add, is a constraint, and each other choice or instruction is a decision with no 🤖 (D226, D229). Each part of the answer goes to a section of `plan.md`, not only to the summary. Propose and the tasks preview use the same four answer bullets as apply (D261, D262). Do not write an outcome that the user moved out in `plan.md`, also not in `## Non-Goals`. The summary names it (D169). Keep only the current decisions, and no facts with statistics that soon go out of date (D136). Remove each fact that justifies no current decision or constraint, except a non-obvious fact (D140, D171, D184).
- `## Goal` holds one outcome by preference. If the change has more than one outcome, write one outcome per bullet, in one or two sentences each (D148).
- In the summary, show the change name. Name each outcome that the user moved out, and tell the user to run `openspec-lite-propose` for it (D148).
- At the end, ask the open questions of `plan.md`, except a kept question, a question with the marker "(left to the agent by the user)" (D330), and a question that the user said in this session that the user cannot answer now (D346), and then "Do you want a tasks preview?", in one numbered list, as the last part of the reply (D300). When the user replies, propose first records each part of the reply with the answer rule. Then, on yes, it runs `openspec-lite-tasks-preview`, with `<name>` and the OpenSpec root in the prompt of the skill call (D342). On no, it recommends `openspec-lite-apply` as the next step, and ends its turn (D318). If the reply has no yes and no no, it asks again (D266, D271). If the request answers the tasks-preview question, propose does not ask it: with other questions in the list, propose ends its turn and follows the answer of the request after the reply, unless the reply gives another answer (D350); with no other question, propose follows the answer at once (D349).
- Do not write code, except after a yes to the Level 1 question (D202).

### openspec-lite-tasks-preview (D19, D23, D24, D26, D32, D49, D52, D53, D72, D76, D171, D172, D174, D177, D180, D181, D182, D183, D184, D193, D211, D217, D218, D219, D220, D221, D222, D223, D224, D225, D226, D227, D228, D229, D230, D231, D236, D290, D317)

- If `plan.md` is missing, stop. Tell the user to run `openspec-lite-propose` (D99).
- Read `plan.md` and explore the code first.
- Write `tasks-preview.md` from this template. Pseudo-diffs are permitted.

  ```markdown
  <!-- Generated. Edit plan.md, not this file. -->
  <!-- plan-sha256: <hash> -->

  ## 1. <group title>

  - 1.1 <task: a verifiable result>
    - Verify: <criteria>
    - Files: <paths, optional>

  ## 2. <next group, depends on 1>
  ```

- Use plain bullets. Do not use `- [ ]` checkboxes.
- Order tasks by dependency. Give each task verification criteria. Put tests and docs with the related code.
- Each task is a meaningful, verifiable result. Do not split into very small subtasks.
- Get `<hash>` with the plan hash command.
- Overwrite the old file.
- At the end, after the end summary, give a tip in one sentence: `openspec-lite-upgrade` can convert the change to a stock spec-driven change, if the team convention requires one. Do not recommend the upgrade. The tip has low priority, so it comes before the items that the user must act on. Then tell the user to read the preview and what to do on disagreement. Then recommend `openspec-lite-apply` as the next step. The open questions come last. If a reply runs the end step again, the tip does not repeat (D317, D318).
- At the start, run `node "<schemaDir>/plan-status.mjs" <plan.md>` alone. If it prints a line, commit only `plan.md`, with `git add -- <plan.md>` and `git commit -m "plan.md: checkpoint before tasks-preview" -- <plan.md>`, so that a file that the user staged stays out of the commit. Tell the user about the commit, and continue. If it prints nothing, say nothing about commits (D171, D193, D290).
- The ID rule of the preview allows the IDs in the reply to the user, and wins over the ID comment of an older `plan.md` (D294).
- Record in `plan.md`, with no question (D171). Edit only `## Facts`, `## Decisions`, and `## Open Questions`. The plan hash does not cover them, so the preview stays current.
  - **Fact**, when you find it: each non-obvious fact, with its source, and a source emoji at the start: 👤 📖 🎫 📊 🌐 🔬 🔍 (D226). An answer of the user is a source of a non-obvious fact, and a 👤 fact is always non-obvious. The fact is written so that it stays true after the change. The agent does not change an existing fact only to add an emoji (D227). An obvious fact or a well-known fact is not recorded. If it is the reason of a 🤖 decision, it goes into the "because" part of that decision. A decision with no 🤖 gets no such fact (D192, D346). A sentence that states a choice is a decision, not a fact (D192). A non-obvious fact needs one of these to find: a run or a test result; research of remote sources, for example documentation on the internet, another repo, logs, or a remote database; a long analysis of the code; or other work that is worth an agent to find it. A fact that a reader can easily deduce from the code is never a non-obvious fact, also if a run found it. A run alone is not enough: the result must be one that a reader cannot see in the code or in the file list. This includes each error or output of a tool that makes the agent change what it does (D172), unless a reader can see the output in the code (D200, D271). The agent reads an exit code with `exit-code.mjs`, not with `echo $?` (D197). No guess, no fact that a reader can easily deduce from the code (also if a run found it, D186; a run is not enough if a reader can see the result in the code or the file list, D198), and no numbers that soon go out of date (D136, D174, D184).
  - **Decision**, when you make it: (1) each thing that the preview plans for the code and that changes a visible result, also the input or output of a program and the result on an error or an edge case, and that `plan.md` and the user did not say; (2) each choice between close options with no clear winner, also an internal one; (3) each choice that is not obvious and can surprise a reader of the code or a user, also an internal one. No other choice: an obvious choice that matches none of the criteria gets no decision, also when the user left the choice to the agent (D323, D342). The decision holds only the part that matches (1), (2), or (3). An internal detail can appear only in the "because" part (D220). The apply end check reads each added or changed file for (1). Only the agent at the moment of the choice can see (2) (D217, D218, D219, D224). Each reason comes from this run, the user, `plan.md`, the code, or a well-known fact (D177, D192). A claim about how a tool, a runtime, or a platform behaves needs a run or a doc. With no source, the agent writes "Reason not checked." (D194). End the heading with 🤖, unless the decision records an answer or an instruction of the user. Remove the 🤖 when the agent updates a decision to follow the user. A decision with no 🤖 belongs to the user. Update or remove only a 🤖 decision, also after the user corrected `plan.md`. Change a decision with no 🤖 only when the user says so in this session. On another conflict, record an open question (D181, D182).
  - **Open question**: each point that the agent cannot decide and cannot find the answer to, for example because the answer is an intent of the user, or a fact that only the user knows. The agent gives a recommended answer for an intent, and no recommendation for a fact that only the user knows (D269). If the answer depends on both, it gives a recommendation for the intent and names the fact that it needs (D270). An obvious answer goes only to the summary (D226). A point that it can decide is a 🤖 decision, not a question. Before it writes the tasks, it tries to decide or find the answer to each existing question. The answer becomes a fact, a 🤖 decision when the decision rule records it, or else an answer in the summary, and the agent removes the question, unless the user said to keep it open (D234). A kept question ends with "(kept open by the user)" (D228). It records each new question after it writes the preview. If the user answers one in this session, the agent splits the answer: each fact goes to `## Facts` with 👤, and each choice, instruction, or rule becomes a decision with no 🤖. The preview cannot edit `## Constraints`, so its summary says that the user can move a rule there (D240). Then it removes the question (D183, D223, D226).
- Before it writes `tasks-preview.md`, the preview checks each fact that the run added, except a 👤 fact. If a reader can see it in the code or the file list, it is obvious, also after a run: move it to the "because" part of the 🤖 decision that it justifies, or remove it (D211, D227, D346). In the same step, it removes each added 🤖 decision that matches neither criterion (D221, D230, D234).
- In the summary, list each fact, decision, and open question that the run added, changed, or removed (D171). Then show a table of each added 🤖 decision, with its criterion, (1), (2), or (3), and why (D221, D234, D323). When the end step runs again after a reply, the list and the table hold only the items that the run added, changed, or removed after the reply. With no new 🤖 decision, there is no table (D342).
- A step question is a question that a step or a rule of the current workflow asks, also a question of a skill that the workflow runs. An open point or an open question is never a step question. Propose, the tasks preview, and `apply.instruction` use this one definition, with no list of questions. Upgrade reads the definition in `apply.instruction`, and the definition then covers the questions of upgrade (D345). If a part of a reply asks to run an openspec-lite skill, the agent gives the change name and the OpenSpec root in the prompt of the skill call (D345). The agent does such a request last, after it records and finishes the other parts of the reply, so that the skill reads the recorded parts (D348). A reply that adds an outcome to the Goal is a Goal change, as a reply that changes an outcome is. Only an instruction that adds work for an outcome of the Goal is a decision of the user (D348). A part adds an outcome only when no outcome of the Goal needs its result. Work that an outcome needs is work for that outcome, not a new outcome (D351). The tasks preview handles the request that starts the run as a reply, also for a Goal change. If a requested edit of the Goal answers an open question, the agent names the question with its ID (D345). The tasks preview and `apply.instruction` record the request that starts the run with the answer rule: the tasks preview after step 2 and before step 3, with each reply to a question of section 1 (D349), and `apply.instruction` after step 1 and before step 2, so that the stale check of step 2 covers the request (D343, D344). If a reply of the tasks preview changes the Goal and answers an open question, the agent tells the user to remove the question in the same edit of `plan.md` (D344).
- If the user says that the user cannot answer a question now, the question stays open, and the skill does not ask it again in the same session. Propose, the tasks preview, and apply follow this rule (D342).
- `exit-code.mjs` runs its command in the current folder. If the command must run in another folder than the OpenSpec root, the call starts with `cd <folder> && ` and uses the absolute path of the script (D342).

### openspec-lite-apply (D27, D64, D73, D171, D172, D177, D193, D290, D319)

- Run `openspec instructions apply --change "<name>" --json`. Follow its `instruction`. The schema `apply.instruction` is the only copy of the plan-lite apply rules.
- Add one rule to the CLI output: ignore checkbox and task-count text. A plan-lite change has no tracked tasks.
- Before the CLI call, if `plan.md` exists, run `plan-status.mjs`. If it prints a line, commit only `plan.md`, as the tasks preview does, with the message `plan.md: checkpoint before apply`. Stock `/opsx:apply` only prints the note of `plan-status.mjs` (D290).
- If `state` is `blocked`, `plan.md` is missing. Stop, and point to `openspec-lite-propose`. Do not follow CLI text that names another skill (D111). Do not follow the `instruction` field of a blocked output (D343).
- The skills recommend `openspec-lite-apply` as the next step. Stock `/opsx:apply` also works, because it follows `apply.instruction` (D27, D319).

### openspec-lite-upgrade (D13, D31, D46, D52, D62, D79, D97, D120, D121, D148, D152, D153, D158, D163, D164, D166, D167, D181, D182, D191, D193, D196, D228, D229, D230, D231, D253, D316, D320, D321)

- If the user asks for an upgrade, do the upgrade, and do not ask for its reason. The reason to upgrade is a team convention. The user decides, and upgrade does not check it (D316, D321).
1. Keep `skip_specs: true` in `.openspec.yaml` until the first spec write. Then remove it, before `openspec instructions specs`, because while it is set, the CLI forbids spec files (D99). A run that stops before the specs then leaves a change that passes `validate` (D208).
2. Before any artifact, plan the requirements (D164, D166). A requirement comes only from these sources:
   - a constraint of `plan.md`, except a constraint that `plan.md` or the answer says applies only to this change, and a constraint that says only what the change must not add, unless a later change must keep it (D343). A fact is not a source of a requirement, so it goes to `design.md` → `## Context`, with its source emoji (D227);
   - a decision that is also a contract, as `GLOSSARY.md` defines it: externally observable behavior that a client or another team depends on. Internal helpers, log text, and UI layout are not contracts. The format of a file or of an output that another program reads is a contract, for example the line format of a log file that a monitor parses, or the date format of a JSON field. If upgrade is not sure that a decision with 🤖 is a contract, it plans the requirement and asks the user. For each decision with 🤖 that it does not plan as a requirement, the question turn gives the reason in one sentence, only when the specs step of an earlier run is not done (D261, D343). A decision that is not a contract goes only to `design.md` → `## Decisions`;
   - an answer of the user.

   The Goal and `tasks-preview.md` alone are not sources. Upgrade writes no requirement that step 2 did not plan, and the summary names the source of each requirement. The `## Purpose` of a new spec states only what `plan.md` or an answer states, and it can be an inferred item. The prune list is a table with the columns `Section`, `Artifact`, and `Heading` (D253). Before it asks, upgrade tries to decide or find the answer to each open question, as apply does. A found answer that is a non-obvious fact goes to `design.md` → `## Context`, an obvious answer goes only to the summary, and a decided point is a decision with 🤖 in `design.md` only when the decision rule records it, or else an answer in the summary (D234). If a decided point is a contract, upgrade asks its requirement, as for a 🤖 decision of `plan.md`. A question that ends with "(kept open by the user)" stays, and upgrade does not ask it again (D228, D229). Then ask in one reply, and end the turn:
   - each open question that is still open and that changes the specs, the approach, or the tasks;
   - each requirement that you plan from the Goal, the preview, or a 🤖 decision of `plan.md`, with its text (D182);
   - a question if the change has a requirement, if you plan none. "None" is a valid answer, and then upgrade plans no requirement from the question (D210, D349). A requirement from another part of the answers stays planned. A requirement text of the user is a planned requirement, with the user as its source (D345).

   If all three lists are empty, do not ask. If the user cannot answer an open question now, the question stays in `plan.md` (D120, `docs/facts/openspec.md`). Then write the four artifacts in dependency order, while the change is still plan-lite. Get each template from `openspec instructions <artifact> --change "<name>" --schema spec-driven --json`. Run it as one plain command, with no loop, no chain, and no pipe. Read the full JSON. Do not write the artifact without its `template` and `instruction` (D133). On a resumed run, keep each artifact that already exists, and write only the missing ones. Ask the step 2 questions again before the first missing artifact, because the answers of the earlier session are not on disk (D208). A question whose answer an artifact of the earlier run states is closed, and upgrade does not ask it again (D341). The specs step of an earlier run is done when `specs/` holds a delta, or when `design.md` or `tasks.md` exists. Then upgrade plans no requirement and does not ask the question if the change has a requirement. If a requirement source of `plan.md`, or a contract point that step 2 decides, has no requirement in the kept specs, the summary names the item (D342, D343, D347). Follow the `instruction` field of each result.
   Do not write the `plan.md` IDs in an artifact. Refer to an item by its title, or a short form of its text, with the change name (D142, D143). A format of `apply.instruction` with a `plan.md` ID, for example the fact format or the decision format, has no ID in an artifact. Upgrade reads the fact format and the decision format of `apply.instruction` (D344).
   In `proposal.md`, `specs/`, and `design.md`, put 🤖 at the end of the line or the heading of each inferred item: an item from no section of `plan.md` and from no answer of the user in this upgrade. An item is inferred only if it holds a new claim: a case, a value, a behavior, a risk, a dependency, a choice, or a reason that `plan.md` and the answers do not state. `tasks-preview.md` is not a source. Before it marks an item, the agent checks each sentence of the item and names the new claim. Other words, another form (a scenario that only restates its requirement), another artifact or section, and the code that a `plan.md` item clearly touches are not new claims (D163, D167). One mark per item. `tasks.md` gets no mark (D152).
   1. `proposal.md`: from Goal and the scope. If the Goal has more than one outcome, give each outcome its own item in What Changes (D148). If `## Background` exists, use its scope items and source links (D125). Non-Goals go to `design.md` → `## Goals / Non-Goals`.
   2. `specs/` and `design.md`: from `plan.md`. For specs, use the archive delta rules: pick `<capability>` from `openspec/specs/` first, add a `## Purpose` section for a new capability (D117), give each ADDED or MODIFIED requirement at least one `#### Scenario:`, and copy the full requirement for MODIFIED. Write only the requirements of step 2. After a yes in step 2, a requirement gets no 🤖 mark (D131, D152, D164). If no requirement is left after step 2, write no spec, and set `skip_specs: true` (D108, D166, D208, D281). Decisions go to `design.md` → `## Decisions`. A decision with 🤖 keeps its 🤖, also with no new claim (D181, D182). If the user said yes in the question turn to a requirement from that decision, the decision has no 🤖, and the summary says that the yes removed the mark (D256). The same holds for a contract point that step 2 decided. On a resumed run, a requirement of a kept delta that states the rule of a 🤖 decision shows a yes of an earlier run, because upgrade writes such a requirement only after a yes. So the decision has no 🤖 in `design.md`, and the question turn does not call the decision "not a contract" (D341). A rule of an answer limits the result that a user or a program sees, or says what the change must not add. A choice of how to build the result is not a rule (D257). Each constraint of `plan.md` and of the answer goes to `## Context`, or to `## Risks / Trade-offs` if it states a risk (D344). Facts go to `## Context` (D135). An open question that does not change the specs, the approach, or the tasks goes to `## Open Questions`. An open question that changes the specs, the approach, or the tasks has no slot. Its answer goes to the specs or to `## Decisions`. Neither the question nor a note that points to it goes to `design.md` (D133). After `tasks.md`, the agent reads `proposal.md` and `design.md` again, and removes each sentence that restates or points to a question of `## 0. Open questions`, for example "See task 0.2" (D196). If the user has no answer, the question stays in `plan.md`, and it is also the first task of `tasks.md`, because the stock skills do not read `plan.md` (D191).
   3. `tasks.md`: if `tasks-preview.md` exists, use it as the seed and add `[ ]` to each task line. Replace each `plan.md` ID in it with the item title (D142). If an answer from step 2 changes the tasks, edit the seed to match it, and say so in the summary. Upgrade splits an answer of the user as apply does, but writes each part to an artifact: a fact goes to `## Context` with 👤, a constraint is a requirement source only when the requirement-source rule accepts it (D344), and a choice goes to the specs only when it is a contract, else to `## Decisions`. A kept question that does not change the specs, the approach, or the tasks goes to `## Open Questions` of `design.md` (D230, D242, D243). Put each open question that step 2 asked and that the user could not answer, and each question with the "(kept open by the user)" marker that changes the specs, the approach, or the tasks, before the first group, as `## 0. Open questions`, with one task each: `- [ ] 0.1 Answer: <question> The answer can change the specs, the approach, or the tasks.` (D191). After `tasks.md` exists, delete `tasks-preview.md` (D281). If `tasks.md` already exists and `tasks-preview.md` is still there, an earlier run stopped here: keep `tasks.md`, and delete `tasks-preview.md` (D107).
3. Before the switch, check that `proposal.md`, `design.md`, and `tasks.md` exist, and that `specs/` holds a delta or `skip_specs: true` is set. Then change `schema: plan-lite` to `schema: spec-driven` in `.openspec.yaml`, and read the line again (D281). If a step before this one fails, the change is still plan-lite, and a new upgrade run resumes it.
4. Run `openspec validate "<name>"`. Report each error. Do not fix errors silently. Upgrade validates before the prune question, so that the user decides on the delete with the result (D191).
5. List each `plan.md` section with its destination artifact and heading, or "kept". A question that no artifact holds is "closed" only when upgrade found or decided its answer, and the answer is obvious or is a decision that the decision rule does not record (D350). On the resume path, upgrade uses the test of the question rule again to find that answer. A non-obvious fact or a recorded decision that no artifact holds is "kept, in no artifact", and the summary tells the user to add it to an artifact by hand (D255, D256, D258, D276). If the items of one section go to different destinations, list each item. List each content that is in no artifact and that has no destination yet as "kept, in no artifact" (D350). An answer of the user that the resume rule kept out of an artifact is such content. A yes to the prune question does not delete it. The summary names it, and tells the user to add it to an artifact by hand (D206, D276). Write one reply in this order: the `validate` result, the list, the summary, and last the question "Delete the moved sections from `plan.md`?". If `validate` reported errors, recommend to keep `plan.md` until the errors are fixed. The summary does not say that `plan.md` is deleted or kept: its file list names the files that upgrade wrote, and `tasks-preview.md` if it deleted it (D210). The question is the last line. End the turn, and wait for the answer (D132, D191, D193, D300). On yes, delete each section or item whose content moved. Keep the ID comment at the top while a section is left (D158). If no section is left, delete `plan.md`. A section with only an HTML comment counts as no section. Then say in one line what was deleted and what was kept, and tell the user to resolve a kept item before `/opsx:apply`. On no, keep `plan.md`, and say in one line that its moved sections are old copies, and that the artifacts are the source of truth (D120, D121, D127). On no, also name each "closed" question with its answer, and tell the user to delete it from `plan.md`, because no artifact holds the answer and the other skills ask for it again (D348). Do not write the summary again (D193).
6. The summary comes in the reply of step 5, before the question (D193). The review advice comes at the end of the summary, just before the prune question (D300, D303). In the summary, advise the user to review all artifacts. List each 🤖 item with its new claim (D167), and advise the user to remove the mark to accept it, or to delete the item (D152). Advise an extra review of `tasks.md`, because it is a contract. Say the `skip_specs` state at the end: absent, because the change has spec deltas, or set, because it has none (D153). Name each `plan.md` item that stays in `plan.md` and that no artifact holds (D304). The stock skills do not read `plan.md`. Tell the user to resolve the kept items before `/opsx:apply`. If `design.md` has `### Decision` entries, warn that stock `/opsx:archive` does not turn them into ADRs, and that `openspec-lite-archive` can copy them to `openspec/adr/` before it (D115, D154).

### openspec-lite-archive (D3, D6, D8, D9, D18, D30, D47, D55, D58, D59, D60, D74, D77, D105, D119, D120, D121, D122, D148, D154, D155, D179, D180, D181, D184, D191, D193, D253, D289, D290)

1. Ask the done check (see §4). To find the code, search for what each outcome of the Goal names, for example with `git -C <git root> grep --untracked`, so that the current folder does not matter (D209, D272). Name each outcome and each constraint that is not met, and each open question that is left (D148, D262). Do not judge from the first lines of `git ls-files` (D121). If an answer is "no", show the warnings and ask only: "Archive anyway?", with no other options in this question. If the reply answers an open question, or gives an outcome, a fact, a constraint, or a choice for `plan.md`, archive does not go on: it quotes that part, and tells the user to run `openspec-lite-apply` with the part, then archive again (D346). On no, give the paths below, then stop (D201). For each outcome or constraint that is not met, give two paths: implement it with `openspec-lite-apply`, or remove it from `plan.md` and propose it as a separate change. For each open question that is left, tell the user to run `openspec-lite-apply` with the answer, so that apply records it (D230, D232). Then tell the user to run archive again (D155, D191, D348).
2. Read `plan.md`. Do not read `tasks-preview.md` for promotion.
3. Each outcome of the Goal is an item, like each constraint, decision, and fact (D290). Select each item that passes at least one filter:
   - **Non-obvious**: a reader cannot deduce it from the code in 5 minutes.
   - **Surprising**: it would surprise a new team member.
   - **Contract**: externally observable behavior that a client or another team depends on. Internal helpers, log text, and UI layout are not contracts. The format of a file or of an output that another program reads is a contract (D261). It goes to a spec, even if it is obvious from the code (D119).
   - **Non-obvious fact**: a fact of `## Facts` that needs an answer of the user, a run or a test result, research of remote sources, a long analysis of the code, or other work that is worth an agent to find it. A fact that a reader can easily deduce from the code or the file list is not one, also if a run found it: a run alone is not enough (D184, D186, D198).
4. Sort each item: Goal outcome or constraint → requirement in a spec, decision → ADR (D290). A constraint passes no filter and is listed as not drafted when `plan.md` says that it applies only to this change, or when the constraint says only what the change must not add and `plan.md` does not say that a later change must keep it. Each other constraint goes through the filters (D315, D326, D339). If a decision is also a contract, draft the contract as a requirement. Also draft an ADR only when the reason of the decision passes the Non-obvious or the Surprising filter. Otherwise, draft no ADR: the decision stays in the group of the contract decisions of the summary (D119, D298, D314). List each other `plan.md` item that is not drafted, including each non-goal, with a one-line reason (D116). The non-goal rule comes second, right after the sort rule (D147). A fact goes to the `## Context` of each ADR whose decision it justifies, with its source emoji (D135, D227). A spec holds no source emoji: a fact in a requirement text gives its source in words. Archive adds no emoji to a fact that has none, and does not guess its source. A 🤖 in an HTML comment is not a mark. Archive names each spec draft and each ADR draft that holds content from a 🤖 decision (D252). A fact that justifies a requirement goes into the requirement text, as its reason (D147, D191). The example of the skill is from another domain than the scenarios, so that a scenario can test the rule (D192). A non-obvious fact goes to the `## Context` of each drafted ADR that it relates to. If no drafted ADR holds it, and no drafted requirement holds it as its reason, archive drafts an ADR for the fact (D203): `## Context` holds the fact and its source, `## Decision` says how the change uses or handles the fact, as the code shows, and `## Consequences` says what a later change must keep. If the change does not depend on the fact, archive lists it as not drafted (D179, D184). An answer of the user is a source of a non-obvious fact, and a 👤 fact is always non-obvious (D227, D228). Each other fact that is in no draft is listed as not drafted, with a one-line reason (D137, D139, D143, D191). Do not copy the `plan.md` IDs to a spec or an ADR. Refer to an item by its title, or a short form of its text, with the change name (D138, D142).
5. Draft the full text of each item:
   - A requirement becomes a delta under ADDED, MODIFIED, REMOVED, or RENAMED. Give each ADDED or MODIFIED requirement at least one `#### Scenario:`, derived from `plan.md` and the code. If an item gives a reason, for example the "because" part of a constraint, keep the reason in the requirement text. A scenario title alone does not keep it (D147). For MODIFIED, copy the full requirement from the main spec, then edit it. To pick `<capability>`, list `openspec/specs/`. Reuse a capability that matches. Name a new one only when none matches (D93). If `openspec/specs/` does not exist, no capability matches, because git keeps no empty folder (D350). For a reused capability, read the main spec: a requirement that changes a requirement of the main spec goes under MODIFIED with the same name, a removed one goes under REMOVED, and each other one goes under ADDED. Upgrade uses the same rule (D342). For a new capability, start the delta with a `## Purpose` section, because the CLI otherwise writes "TBD" as the Purpose of the new main spec (D117).
   - A decision becomes an ADR: a `# <Title>` heading, then the plain lines `Status: Accepted` and `Change: <name>`, then the sections `## Context`, `## Decision`, and `## Consequences` (D112). Before drafting, skip each decision or fact that already has an ADR with `Change: <name>` in `openspec/adr/`, because an earlier run wrote it (D111, D180). If `openspec/adr/` does not exist, it holds no ADR. Outside the guard path, an item that an ADR of an earlier run holds goes to the not-drafted list. The summary of step 6 names such an ADR by its title (D289, D343).
   - Before the summary of step 6, replace each `plan.md` ID in a draft with the item title, or a short form of its text (D260).
   - Superseded ADR (D122): compare each new decision with each `Status: Accepted` ADR in `openspec/adr/`. If the new decision fully replaces an old one, the draft gets the line `Supersedes: <old file name>` after `Change:`. If it changes only part of an old decision, the draft gets no such line, and the agent tells the user that both ADRs stay `Accepted`.
   - Get the delta format from the `instruction` of `openspec instructions specs --change <name> --schema spec-driven --json`. It defines REMOVED (`**Reason**`, `**Migration**`) and RENAMED (`FROM:`, `TO:`) (D111). While `skip_specs` is set, the result also has `skipped: true` and a warning: ignore both. Use SHALL or MUST, as the instruction says (D112).
6. Build a short summary, not the full text of each draft. The end reply of section 3 starts with the summary, after the writes and the archive, because no approval waits for it (D313). The guard path prints it after the ADR writes. The user does not see the output of a tool call. The `plan.md` IDs can appear in the reply (D290). The summary gives one line for each item, with its `plan.md` ID, if it has one, and its title or a short form of its text, in groups with a count: the decisions that go to an ADR, the Goal outcomes and the constraints that go to a requirement, the decisions that are also a contract, the facts that go into a requirement text, the facts that go to the `## Context` of an ADR, the facts with an ADR of their own, each delta with its capability, its counts of requirements and scenarios, and its items, by ID or by a short form of the text, and the items that step 4 does not draft, with a reason. If step 5 has no draft, and finds no ADR and no delta file of an earlier run, the summary says in one line that archive promotes no item, and still lists the items that it does not draft (D292, D293, D294). On the guard path, the summary has only the ADR group and the points about 🤖, `Supersedes:`, and earlier ADRs (D294). After the groups, it names each draft from a decision whose heading ends with 🤖, in `plan.md` or, on the guard path, in `design.md`, and says that the user did not confirm the decision and that the archive promotes it. On the guard path, it also names each draft that holds content from another 🤖 line of `proposal.md` or `design.md` (D285, D297). It names the old ADR of each `Supersedes:` line, each partial replacement where both ADRs stay `Accepted`, each ADR of an earlier run, and each delta file of an earlier run. If no decision has 🤖, archive can say so in one line, but it never says that a decision has a 🤖 when its heading does not end with 🤖. No spec or ADR gets a 🤖 (D181, D192, D204, D278). The summary asks no question, and the run goes on to step 7 in the same turn. The not-drafted group names each kind: an outcome, a constraint, a decision, or a fact that is not drafted, each non-goal, and each open question that is left (D313). Archive asks no approval for a draft, and offers no skipped item to draft (D289). Because no user reads the drafts, step 5 writes no claim that no source states, for example an inferred consequence (D289).
7. Step 5 lists the files under `<change>/specs/` from an earlier run, before the drafts. The user can have fixed such a file after a `validate` failure, so archive does not change or delete a requirement of the file, and does not draft a requirement that it already holds. A file holds a requirement when it states the same rule, or has a requirement with the same name. Such an item is in the not-drafted list, with the reason that the file of the earlier run keeps it (D342). Step 7 writes the delta drafts to `<change>/specs/<capability>/spec.md`, and merges a draft into a kept file with the same path. (D110, D112, D289).
8. Decide from the files on disk, not from this run. If any file exists under `<change>/specs/`, remove `skip_specs`. If none exists, set `skip_specs: true`. `validate` fails with a delta and the flag, and also with no delta and no flag (D93, D110).
9. Run `openspec validate "<name>"`. If it fails, stop and report.
10. Only after `validate` passes, write the ADR drafts to `openspec/adr/YYYY-MM-DD-<slug>.md`. If a write fails twice, archive reports the error and stops before the archive. Before the archive, it checks that the file of each ADR draft exists (D280). Use the archive date. Set Status to `Accepted` (D93, D105, D121). If the name exists, add `-2`, `-3`, and so on (D344). Never overwrite an ADR (D112). After each new ADR with a `Supersedes:` line, change only the `Status:` line of the old ADR to `Status: Superseded by <new file name>`. Then check each ADR with `Change: <name>` and a `Supersedes:` line, also from an earlier run, and fix its old ADR the same way (D122). The `Status:` edit needs no approval (D289).
11. Run `openspec archive "<name>" --yes`. The CLI applies the deltas and moves the change (with `plan.md`, and `tasks-preview.md` if it exists) to the archive. If it fails after step 10, report it. The ADRs stay, because each one is still a correct decision (D105). In the end summary, name each decision that went to a requirement and has no ADR, and the requirement that holds it (D314, D325). Step 5 keeps the reason in the requirement text (D328).

## 4. plan-lite Schema

`assets/plan-lite/schema.yaml` (D12, D25, D40, D53):

```yaml
name: plan-lite
version: 8
openspec-version: ">=1.9.0 <2.0.0"
description: Lightweight plan — goal, constraints, facts, decisions. No tasks. Upgradeable to spec-driven.
artifacts:
  - id: plan
    generates: plan.md
    description: Living plan — goal, background, non-goals, constraints, open questions, facts, decisions
    template: plan.md   # relative to templates/
    requires: []
apply:
  requires: [plan]
  # no `tracks`: plan-lite has no tracked tasks file
  instruction: |
    <the exact text of the apply rules below>
```

- Do not add `tasks-preview` as an artifact. Stock `/opsx:continue` and `/opsx:ff` would generate it (D53).
- Keep the `apply` block. Do not set `apply.tracks` (`docs/facts/openspec.md`, Trap 2).
- OpenSpec ignores the `openspec-version` key. Only the skills read it (D48).
- `version` is an integer. A change to it is a schema **update** (D45).

`apply.instruction` holds the plan-lite apply rules (D29, D33, D49, D60, D64, D72, D73, D99, D106, D171, D172, D174, D177, D178, D180, D181, D182, D183, D184, D186, D194, D195, D197, D198, D211, D212, D213, D214, D216, D217, D218, D219, D220, D221, D222, D223, D225, D226, D227, D228, D229, D230, D231, D232, D233, D234, D235, D239, D240, D241, D242, D243, D244, D247, D252). It ships in the user's repo, so it must not refer to this file. This is the exact text in `schema.yaml`:

```text
This is a plan-lite change. It has no tasks.md and no checkboxes.

How to read these steps:

- Do steps 1 to 6 in order.
- The general rules apply at all times, in each step.
- A named rule, for example the question rule, applies in each step where its topic comes up, also when the step does not name the rule.
- The OpenSpec root is the folder that holds `openspec/`.
- A root command is an `openspec` command, or a command with a relative `openspec/...` path.
- Run each root command from the OpenSpec root.
- If the OpenSpec root is not the current folder, start each root command with `cd <root> && `.
- The `cd <root> && ` prefix does not count as a chain. A command with the prefix is a single command, also for the failure rule.
- `<changeDir>` is the folder of the change.
- `<schemaDir>` is the folder of the plan-lite schema. If a skill gives `<schemaDir>`, use that folder. If no skill gives `<schemaDir>`, run `openspec schema which plan-lite --json` alone. Ignore each line that starts with `Note:`. Read the `path` value of the JSON output.
- If the output of `openspec schema which plan-lite --json` has no `path` value, follow the failure rule.

## General rules

- If plan.md and tasks-preview.md conflict, follow plan.md.
- Do not edit tasks-preview.md. Only step 6 can delete tasks-preview.md.
- Each time the user replies, record the reply with the answer rule.
- After step 1, and before step 2, record the request that starts this run with the answer rule.
- When you make a decision, record the decision with the decision rule, the decision format, and the mark rule.
- When you add or change a decision, keep `## Decisions` current with the current-decisions rule.
- When you find a fact, record the fact with the fact rule and the fact format.
- When you ask an open question, follow the ask rule.
- When an action fails, follow the failure rule.
- When you write a reply to the user, follow the reply order rule.
- When you need the exit code of a command, use the exit-code rule.
- When you change a behavior, follow the test rule.
- When you add an item to plan.md, or write another file or a commit message, follow the ID rule.

## Failure rule

- An action is a command, a script, a skill call, a tool call, or a read, a write, an edit, or a delete of a file.
- An action fails when the action exits non-zero, is denied, or gives an error. If a step names the outputs of the action, the action also fails when the action prints another output.
- A search that finds no match does not fail, also when the search command exits with code 1, as `grep` and `git grep` do. No match is the output of the search.
- If a step gives its own failure branch, follow that branch.
- If a Bash call with more than one command is denied, do the same action once more in a second form. The second form is single commands, one command in each call, or the Read, Write, or Edit tool.
- Do not try a third form.
- Do not run a denied single command again.
- If no step needs the output of the failed action, do not stop. Name the action and the error in your reply, and go on without the output.
- Examples of an action whose output no step needs: an extra check, or a read of a link for more context.
- A step always needs the output of these actions: a run of the tests that the step names, and a write, an edit, or a delete of a file.
- Do not make up a missing output yourself, for example a template, a hash, a version, or a status line.
- If a step needs the output of a failed action, and no second form is left to try, do these steps in order:
  1. Show the command or the file, and the error text.
  2. Name each file that this run changed.
  3. Tell the user what to fix, and to start this workflow again.
  4. Stop.
- Before you report a write, an edit, or a delete as done, check the file on disk.
- Do not report a file as written, or a step as done, unless the action passed.
- If a reply to a yes-or-no question has no yes and no no, and the step gives no branch for that case, ask the question again. Do no action that depends on the answer.

## Reply order rule

- If a reply has a question or a request, put each question and each request at the end of the reply.
- A request is an action that the workflow waits for before the workflow can go on.
- Examples of a request: an answer, a fix that a stop needs, or a mark that the user must remove.
- Advice for later is not a request, for example the next skill to run, or a file to read or commit.
- Put advice before the first question or request.
- Put each summary, list, warning, report, and result of the reply before the first question or request.
- If a reply has more than one question or request, put all the questions and requests together at the end of the reply, in one numbered list.
- Write nothing after the last question or request: no note, no summary line, and no offer.
- A request can end with the step that the user does after the action, for example a re-run of this workflow. Keep that step in the request, after the action.

## Step 1: Report the commit state of plan.md

- Input: `<changeDir>/plan.md`.
- Run `node "<schemaDir>/plan-status.mjs" <changeDir>/plan.md`.
- Run the `plan-status.mjs` command alone, not in a chain.
- If `plan-status.mjs` does not run, or prints an error, say nothing about commits, and go to step 2. The commit note is only information.
- If `plan-status.mjs` prints a line, copy the line to the user as it is.
- If `plan-status.mjs` prints nothing, say nothing about commits.
- Go to step 2.

## Step 2: Check if the preview is stale

- Input: `<changeDir>/tasks-preview.md`, and the output of `plan-hash.mjs`.
- Output: the preview is current, stale, or absent.
- If `<changeDir>/tasks-preview.md` does not exist, the preview is absent. Go to step 3.
- Run `node "<schemaDir>/plan-hash.mjs" <changeDir>/plan.md`. You do not need the exit code of `plan-hash.mjs`.
- If `plan-hash.mjs` prints a message that starts with `plan-hash:` and no hash, follow the failure rule. The message says what to fix in plan.md.
- If the output has no hash and no `plan-hash:` message, the preview is stale. Do not compute the hash another way.
- If the hash differs from the `plan-sha256` line in the preview header, the preview is stale.
- If the preview header has no `plan-sha256` line, the preview is stale.
- If the hash equals the `plan-sha256` line, the preview is current.
- If the preview is stale, do not write code yet. Step 3 asks the stale question.
- Go to step 3.

## Step 3: Close the open questions before you write code

- Input: `## Open Questions` of plan.md, and the result of step 2.
- Read each question in `## Open Questions`.
- Try to close each question that is not a kept question with the question rule.
- Make the list of questions to ask:
  - If the preview is stale, add the stale question: "Regenerate the preview with openspec-lite-tasks-preview, or continue from plan.md?"
  - Add each open question that is not a kept question, and that you did not ask yet in this session.
- The stale answer is the answer to the stale question, from the request that starts the run or from a reply of the user.
- If the stale answer is to regenerate the preview, give the end summary of item 4 of step 6 for your edits to plan.md. Do not do items 1 to 3 of step 6. Tell the user to run openspec-lite-tasks-preview. End your turn.
- If the stale answer is to continue from plan.md, and tasks-preview.md still exists after item 3 of step 6, say in the end summary of step 6 that each new run of apply asks the stale question again while the preview is stale. Say that a run of openspec-lite-tasks-preview, or a delete of tasks-preview.md, ends the stale question.
- If the list of questions to ask is empty, go to step 4.
- If the list of questions to ask is not empty, write one reply:
  - First, give the answer of each question that you closed.
  - Last, ask all questions of the list, with the ask rule.
  - End your turn, and wait for the reply of the user.
- When the user replies to the questions of step 3:
  - Record each answer with the answer rule.
  - Do not run step 2 again after you record the answers.
  - A question that the user did not answer stays open.
  - If the reply gives the stale answer, follow the stale answer bullets of step 3.
  - If the stale answer is to continue from plan.md, go to step 4.
  - If step 2 found the preview stale, and no stale answer exists, ask the stale question again, and end your turn.
  - If step 2 did not find the preview stale, go to step 4.

## Step 4: Write the code

- Input: plan.md, and `<changeDir>/tasks-preview.md` as a guide if tasks-preview.md exists.
- The CLI does not list tasks-preview.md in contextFiles.
- Output: the code, and the updates of plan.md.
- Implement from plan.md. Skip each task of tasks-preview.md that no item of plan.md needs.
- If a 🤖 decision conflicts with a constraint or with a decision with no 🤖, follow the current-decisions rule, and ask no question.
- If the code cannot follow a constraint or a decision with no 🤖, follow the wait rule for the conflict.
- If you find a new point that you cannot close with the question rule, follow the wait rule for the point, before you write the code that depends on the point.
- When the user replies in step 4, step 5, or step 6, or after step 6, record the reply with the answer rule.
  - If the reply changed an item of plan.md, go to step 4, and write the code that the reply needs. Then run step 5 and step 6 again, also when step 6 already ran.
  - If the reply changed no item of plan.md, and step 6 already ran, answer the reply, and do not run step 5 or step 6 again.
  - If the reply changed no item of plan.md, and step 6 did not run yet, answer the reply, and continue the step that waited for the reply.
- When the code is written, go to step 5.

## Step 5: Check plan.md against the code

Do these checks in this order:

1. Run the tests:
   - If the repo has no test command, and the change changes no behavior, run no test. Keep this result for step 6, and go to check 2.
   - If a test checks an old behavior that the change replaces, update the test, as the test rule says.
   - If a test fails, fix the code, and run the tests again.
   - Do not change a constraint or a decision with no 🤖 to make a test pass.
   - If a test fails because the code follows a constraint or a decision with no 🤖, and the test does not check an old behavior that the change replaces, follow the wait rule for the conflict.
   - If you cannot make a failing test pass, keep the name of the test and the error text for step 6. Go to check 2.
   - If you cannot run the tests, for example because the user denies the test command, do not wait. Keep this result for step 6. Go to check 2.
2. Compare each decision in `## Decisions` with the code:
   - For each result of a 🤖 decision, find each condition in the code that gives the result.
   - A 🤖 decision matches the code only when the decision names each such condition.
   - Do not count a condition as named only because the condition gives the same result as a named condition.
   - For example, the decision "skip the thumbnail when the file is not an image" does not name the condition "the image is over 10 MB". Both conditions skip the thumbnail.
   - If the code no longer matches a 🤖 decision, update the 🤖 decision, so that the decision names each condition.
   - If the code does not match a decision with no 🤖, fix the code, because plan.md wins. Then do check 1 again.
   - If the code cannot follow a decision with no 🤖, follow the wait rule for the conflict.
3. Read each file that you added or changed:
   - In each file, find each thing that matches criterion (1) or criterion (3) of the decision rule, and that `## Decisions` does not hold.
   - Record each such thing as a 🤖 decision.
   - If the thing must match something outside the repo, and the question rule cannot close the point, do not record a decision. Check 5 records the point as an open question.
4. Check each decision with no 🤖. Move each choice that you added to a decision with no 🤖 into its own 🤖 decision.
5. Record each point that you cannot close with the question rule as an open question. Do not end your turn in check 5: step 6 asks the open questions. If code that you wrote depends on the new question, name that code in the end summary. Say that the code holds a guess until the user answers.
6. Check each 🤖 decision that you added in this run. If a 🤖 decision matches none of the criteria (1), (2), and (3) of the decision rule, remove the 🤖 decision.
7. Check the facts. Do this check last, because checks 2 to 6 can add facts:
   - Compare each fact in `## Facts` with the code. Update or remove each fact that is no longer true.
   - Check each fact that you added in this run, except a fact that the user gave (👤). Find each obvious fact with the fact rule.
   - Move each obvious fact to the "because" part of the 🤖 decision that the fact justifies, or remove the obvious fact.

When the checks are done, go to step 6.

## Step 6: End

1. Do the test check, with the result of step 5, check 1: Did the tests run and pass? If the repo has no test command, and the change changes no behavior, the test check passes.
2. Do the done check: Is each outcome of the Goal met? Is each Constraint met? Is `## Open Questions` empty? An HTML comment does not count as a question.
3. Handle tasks-preview.md:
   - If the test check and the done check pass, and `<changeDir>/tasks-preview.md` exists, delete tasks-preview.md. Keep plan.md.
   - If the delete of tasks-preview.md fails, name the error, and say that tasks-preview.md stays. Then go on with item 4. Do not follow the failure rule for this delete.
   - If the test check or the done check fails, keep tasks-preview.md as a guide for the next run.
4. Give the end summary:
   - If you deleted tasks-preview.md in item 3, say that you deleted tasks-preview.md, and that plan.md stays.
   - If tasks-preview.md does not exist now, give no note about the preview.
   - If you run step 6 again after a reply, list only the items that you added, changed, or removed after the reply.
   - If you run step 6 again after a reply, show the table only for the 🤖 decisions that you added after the reply. If you added no 🤖 decision after the reply, show no table.
   - List each fact, decision, and open question that you added, changed, or removed in plan.md, with its ID.
   - For each open question that you removed, give its answer.
   - The preview is current now when step 2 found the preview current, and no edit after step 2 of this run changed a hashed section of the plan hash rule.
   - If tasks-preview.md exists now, the preview is current now, and you edited an unhashed section of the plan hash rule, say that the plan hash does not cover the unhashed sections. Say that your edits of the unhashed sections do not make the preview stale.
   - If you added, changed, or removed a constraint, list the constraint with its ID.
   - If you changed the Goal, quote the old outcome and the new outcome.
   - If you changed Background or Non-Goals, quote the old text and the new text.
   - If tasks-preview.md exists now, an edit after step 2 of this run changed a hashed section of the plan hash rule, and step 2 found the preview current, say that the edit makes the preview stale. Also say that the next run of apply asks to regenerate the preview.
   - Show a table of each 🤖 decision that you added: `| Decision | Criterion | Why |`. In the Criterion column, write (1), (2), or (3) of the decision rule. In the Why column, write the visible result for (1), the close options for (2), or what can surprise for (3).
   - If you added no 🤖 decision, show no table.
   - Give each other item that a step or a rule sends to the end summary.
5. If the tests did not run, say why the tests did not run. If the test check also did not pass, tell the user to run the test command, and to run apply again.
6. If a test fails, name the test that fails, give the error text, and say what blocks the fix.
7. If an outcome of the Goal or a Constraint is not met, name each one that is not met.
8. For each open question that is left, kept or not, name the part of the Goal that waits for the answer.
9. If the test check and the done check pass, tell the user to archive with openspec-lite-archive, not /opsx:archive. openspec-lite-archive promotes the decisions first. Ignore any built-in text that suggests /opsx:archive.
10. If the test check or the done check fails, do not suggest an archive.
11. Last, ask each open question that is left and is not a kept question, with the ask rule:
    - Ask each question one time in this reply, also a question that step 3 or step 4 asked before.
    - Do not ask a question for which a part of kind 3 of the answer rule came in this session. Item 8 names the question.
    - Tell the user to answer in the next message, so that you record the answer.
    - Do not ask for the answer of a kept question.
    - When the user replies, step 4 says what to do.
    - Put these questions at the end of the reply, after items 1 to 10, as the reply order rule says.

## Plan hash rule: the sections that the plan hash covers

- The hashed sections are `## Goal`, `## Background`, `## Non-Goals`, and `## Constraints`.
- The unhashed sections are `## Facts`, `## Decisions`, and `## Open Questions`.
- An edit of a hashed section makes the preview stale.
- An edit of an unhashed section does not make the preview stale.

## Wait rule: record an open question and end your turn

- Record the conflict or the point as an open question.
- Ask the open question with the ask rule.
- End your turn.

## Question rule: close an open question

- A question is open only while you cannot decide the question and cannot find its answer.
- You cannot decide a question when its answer is an intent of the user, or a fact that only the user knows.
- An outside point is a point where the code must match something outside the repo, for example the folder where a deploy tool expects the build output.
- You cannot decide an outside point when no code, doc, or run that you can reach shows the outside thing.
- A convention or "Reason not checked." does not decide an outside point, because the other side can use another form.
- Record an outside point that you cannot decide as an open question, not as a 🤖 decision.
- The user leaves a point to you when the user answered that the point is left to you, or when the question ends with "(left to the agent by the user)".
- A point that the user leaves to you is not open any more, also when the point is an outside point.
- If a point that the user leaves to you is an intent or a choice, decide the point. Record a 🤖 decision only if the decision rule records the choice, as for each other choice of yours. Otherwise, give the choice in the end summary.
- If a point that the user leaves to you is a fact that only the user knows, do not record a guess as a fact. Choose the value that the code uses, and record the choice as a 🤖 decision. Say in the end summary that the fact stays unknown.
- The 🤖 decision for a fact that only the user knows matches criterion (3) of the decision rule, because a guessed value can surprise a reader.
- If a point that the user leaves to you depends on an intent and also on a fact that only the user knows, handle the intent part as an intent, and the fact part as a fact that only the user knows.
- To close a question, read the code and the docs, or run a command.
- If you find the answer, and the answer is a non-obvious fact, record the fact with the fact rule.
- If you find the answer, and the answer is obvious, give the answer in the end summary.
- If you can decide the question, also when no option is a clear winner, and the decision rule records the choice, record a 🤖 decision.
- If you can decide the question, and the decision rule does not record the choice, record no decision. Give the answer in the end summary.
- When you close a question, remove the question from `## Open Questions`.
- Do not record a point that you can decide as an open question.
- Write a new open question as `- OQ<n>: <question>`.
- One open question asks one thing. If you have two questions, write two open questions.
- A question that ends with "(kept open by the user)" is a kept question.
- Keep each kept question until a message of the user answers the kept question, also if you can decide the kept question.
- Do not ask a kept question.
- If a message of the user answers a kept question, record the answer with the answer rule.
- Do not write the code that depends on an open question, kept or not, until the user answers the question.

## Ask rule: ask an open question

- Give your recommended answer for each open question.
- Give no recommendation when the answer is a fact that only the user knows. Say why you give no recommendation.
- If the answer depends on an intent of the user and also on a fact that only the user knows, give your recommended answer for the intent, and name the fact that you need.
- If the answer can change an outcome that the Goal states, quote that outcome of the Goal in the question, and say that the answer can change the Goal.

## Answer rule: record a reply of the user

- If a part of the reply only asks you to run a command or a skill, or asks you a question, do the request or answer the question. Record nothing from that part. If you run an openspec-lite skill for the part, give the change name and the OpenSpec root in the prompt of the skill call. Do the request of the part last, after you record and finish the other parts of the reply.
- A step question is a question that a step or a rule of the current workflow asks, also a question of a skill that the current workflow runs. An open point or an open question is never a step question.
- An answer to a step question is not a fact, a constraint, or a choice for plan.md. Follow the step that asked the question, also when the answer asks you to run a command or a skill. Record the other parts of the reply.
- If the request that starts the run already answers a step question, follow that answer, and do not ask the question.
- If the user says to keep a question open, keep the question in `## Open Questions`, and end its text with "(kept open by the user)".
- Add the "(kept open by the user)" marker only when the user says to keep the question open.
- These parts of the reply have no kind: a part that only asks you to run a command or a skill, or asks you a question; an answer to a step question; and a part that says to keep a question open.
- Sort each other part of the reply into one of three kinds. Each part has one kind.
- Kind 1, a part to record: a fact, a constraint, a choice, or an instruction of the user. A part that accepts an option or a recommended answer that you named is a choice of the user.
- Kind 2, a part that leaves a choice to you: the user names no option, and says that you can choose, or that each option is good for the user. Follow the question rule for the point.
- Kind 3, a part that says that the user cannot answer the question now: keep the question in `## Open Questions`, with no marker, and record nothing. Do not ask the question again in this session.
- If a part of kind 1 or kind 2 answers an open question, remove that question from `## Open Questions`. Remove no other question.
- Split the reply of the user as well as you can into facts, constraints, and choices.
- A fact says how something is, for example "before this change, the thumbnail folder did not exist". An instruction says what to do, for example "write the thumbnails to `public/thumbs/`". An instruction is never a fact.
- Record each part of the reply in one section only.
- If a part limits the result and also says how to build the result, record the limit as a constraint. Record the build choice as a decision with no 🤖.
- Record each fact of the reply in `## Facts`, with 👤 and "Source: the user".
- Record each constraint of the reply in `## Constraints`.
- If a part of the reply adds an outcome to the Goal, or changes an outcome that the Goal states, edit the Goal to match the reply. Do not ask the user to make an added outcome a separate change, because the user chose the outcome. Do not record a constraint or a decision that contradicts the Goal.
- A part adds an outcome only when the part asks for a result that no outcome of the Goal needs. Work that an outcome of the Goal needs is work for that outcome, not a new outcome.
- If the user names an item of plan.md, for example by its ID or its title, and tells you to change or remove the item, change or remove the item. Do not record the instruction as a decision.
- A constraint limits the result that a user or a program sees, or says what the change must not add. A constraint passes this test: if the result breaks the constraint, the change is not done. Examples: "add no new service", or "an upload over 10 MB gets an error message".
- A choice of how to build the result is not a constraint, also when the user gives the choice. Examples: "resize the images in a background job", or "write the thumbnails to `public/thumbs/`".
- Record each other choice or instruction of the reply, that is not a fact and not a constraint, in `## Decisions`, as a decision with no 🤖.
- A part that leaves a choice to you is not a choice of the user.
- An instruction that adds work for an outcome of the Goal is a choice of the user, for example "also add a migration for the old data" or "update the deploy script".
- The decision rule and the question rule select only your own choices. Do not use the decision rule or the question rule to drop a part of a reply of the user.
- Record each part of kind 1 in a section of plan.md, also an answer to an open question. Do not put a part of kind 1 only in the end summary.
- After you record the reply, read the reply again, part by part. If a part of kind 1 is in no section of plan.md, record the part now.

## Decision rule: when to record a decision

- Record a decision when criterion (1), criterion (2), or criterion (3) is true.
- Criterion (1): you put something in the code, or plan to put something in the code, that changes a visible result, and plan.md and the user did not say the thing. The thing is your choice, so record the thing as a decision.
- A visible result is one of these things:
  - a UI, a public interface, or the signature of an exported function
  - the input or output of a program, or a data format
  - a file name or path in the repo that another program, a config, or a doc outside this change refers to
  - a name that the program gives to its output
  - a key in a config file that a program or a user reads, for example a key of a YAML config file, or an env var
  - a new dependency
  - the result on an error or an edge case, for example a status code, an exit code, an error message, or a thrown error
- plan.md or the user can fix only one part of a visible result, for example the width of a thumbnail. Each other part that you put in the code is your choice, for example the height, the file format, or the file name.
- Criterion (2): you weighed two or more close options, and no option was a clear winner. Criterion (2) also applies to an internal choice.
- Criterion (3): your choice is not obvious, and the choice can surprise a reader of the code or a user. Criterion (3) also applies to an internal choice.
- Do not record a choice that matches none of the criteria (1), (2), and (3). An obvious choice gets no decision only when the choice matches none of the criteria.
- Record only the part of the decision that matches criterion (1), criterion (2), or criterion (3).
- If you need an internal detail to explain the reason, write the detail in the "because" part, not in the title or in "Chose X".

## Decision format

- Write `### Decision D<n>: <title>`, with `<n>` higher than each decision ID in the file.
- After the heading, write "Chose X because Y."
- One decision records one choice. If you made two choices, write two decisions, each with its own reason.
- Add "Rejected Z because W." when there was an alternative.
- Each reason must come from this run, the user, plan.md, the code, or a well-known fact.
- A claim about how a tool, a runtime, or a platform behaves is not a well-known fact. Check the claim with a run or a doc, and give the source.
- If no source supports a reason, end the sentence after X or Z, and add the sentence "Reason not checked."
- Do not guess a reason, also not a wish of the user.

## Mark rule: the 🤖 mark

- End the heading of a decision with 🤖, unless the decision records an answer or an instruction of the user.
- A 🤖 in an HTML comment, for example in a template comment, is not a mark. A decision is a 🤖 decision only when its heading ends with 🤖.
- A decision with no 🤖 belongs to the user, also a decision that the user wrote by hand.
- A decision with no 🤖 holds only what the user said. Put each choice that you add, and that the decision rule records, in its own 🤖 decision.
- When you update a 🤖 decision to follow a part of kind 1 of the answer rule, remove the 🤖 of that decision.
- If a part of kind 2 of the answer rule leaves the new choice of a 🤖 decision to you, decide the new choice with the question rule. A decision for the new choice keeps its 🤖, because a part of kind 2 is not a choice of the user.
- Each part that the user chose keeps no 🤖.
- The user removes the 🤖 to accept a decision.

## Current-decisions rule: keep `## Decisions` current

- `## Decisions` holds only the current decisions.
- Remove each 🤖 decision that a new decision supersedes.
- If a new instruction of the user supersedes a decision with no 🤖, and the instruction does not name the decision:
  - Remove the old decision.
  - Record each part that the user chose as a decision with no 🤖.
  - Decide each part that the user leaves to you with the question rule.
- If a new instruction of the user names a decision with no 🤖, follow the answer rule.
- Update each 🤖 decision that a new decision makes stale.
- Update or remove each 🤖 decision that conflicts with a constraint or with a decision with no 🤖.
- Change a decision with no 🤖 only when the user tells you to, when a new instruction of the user supersedes the decision, or to move a choice that you added into its own 🤖 decision.
- After you update the decisions, remove each fact that justifies no current decision or constraint, except a non-obvious fact.

## Fact rule: when to record a fact

- Record each non-obvious fact when you find the fact.
- A non-obvious fact needs one of these sources to find:
  - an answer of the user
  - a run or a test result
  - research of remote sources, for example documentation on the internet, another repo, logs, or a remote database
  - a long analysis of the code
  - other work that is worth an agent to find the fact
- A fact is obvious when a reader can easily deduce the fact from the code or the file list, with no long analysis.
- An obvious fact stays obvious, also if a run found the fact. A run alone does not make a fact non-obvious.
- A fact that the user gave (👤) is always non-obvious.
- The rules about obvious facts do not apply to a 👤 fact, also not the obvious-fact check of step 5.
- The other checks apply to a 👤 fact, for example the check of a fact that is no longer true.
- When a command, a tool, or a service gives an error or an output that makes you change what you do, and the output is a non-obvious fact, record the output as a fact, with the command and the error text.
- Do not record an obvious fact or a well-known fact in `## Facts`.
- If an obvious fact or a well-known fact is the reason of a 🤖 decision, write the fact in the "because" part of that decision. If the decision has no 🤖, do not record the fact.
- If an obvious fact or a well-known fact justifies only a constraint or a non-goal, do not record the fact in `## Facts`.
- If an obvious fact or a well-known fact justifies only a constraint or a non-goal, do not add the fact to `## Constraints` or `## Non-Goals` either, because an edit of `## Constraints` or `## Non-Goals` makes the preview stale.
- Do not record a guess.
- A sentence that states a choice, for example "the code must resize the images in one batch", is a decision, not a fact.
- Do not record numbers or statistics that soon go out of date. A number as a reference or an example is OK.

## Fact format

- Write `- F<n>: <fact>`.
- Start the fact text with one emoji for its source:
  - 👤 the user
  - 📖 documentation
  - 🎫 a ticket
  - 📊 an external report
  - 🌐 online research or a community
  - 🔬 a test run or a probe
  - 🔍 a long analysis of the code
- Also give the source in words: a command or a test that you ran, the files that you analyzed, a doc URL, a log, or an error text.
- Do not change an existing fact only to add an emoji.
- Write a fact so that the fact stays true after the change, for example "Before this change, the thumbnail folder did not exist."

## Exit-code rule

- To know the exit code of a command, run `node "<schemaDir>/exit-code.mjs" <command> <args...>`.
- Run the `exit-code.mjs` command alone, not in a chain.
- `exit-code.mjs` runs `<command>` in the current folder. If `<command>` must run in a folder that is not the OpenSpec root, start the call with `cd <folder> && `, and give the absolute path of `exit-code.mjs`. A command with the `cd <folder> && ` prefix is a single command.
- Read the last line of the output: `exit: <code>`.
- If the last line is `exit: not run (...)`, or has no `exit:`, the command did not run. Follow the failure rule.
- Do not add `echo $?`.

## Test rule

- When you change a behavior, write or update a test that fails if the behavior breaks.
- If the change replaces an old behavior, the test must also fail on the old behavior.
- A manual run is not a test. Write the test in a file that the test command of the repo runs.
- If the repo has no test setup, add the smallest test setup that needs no new dependency, for example `node:test` for JavaScript.

## ID rule

- Give each new item a number higher than each ID of its kind in the file.
- Do not add an ID to an existing item that has none.
- Use the plan.md IDs (`C<n>`, `OQ<n>`, `F<n>`, `D<n>`) only in plan.md, in tasks-preview.md, and in a reply to the user.
- Do not write the plan.md IDs in another file, a code comment, a commit message, a pull request, or a ticket.
- To refer to a plan.md item in a file other than plan.md and tasks-preview.md, use the item title, or a short form of its text, with the change name.
- If the ID comment of an older plan.md gives another form of this ID rule, follow this ID rule.
```

`plan-status.mjs` (D193) is in `package/skills/openspec-lite-schema/assets/plan-lite/plan-status.mjs`. Usage: `node plan-status.mjs <plan.md>`. It runs `git status --porcelain -- <plan.md>`. If the output is not empty, it prints the note "plan.md is not committed, so git diff cannot show the changes of this run alone. Commit plan.md before the next run." Otherwise, and if git fails, it prints nothing. It always exits with code 0. The agent copies the line, and does not read the git output itself.

`exit-code.mjs` (D197) is in `package/skills/openspec-lite-schema/assets/plan-lite/exit-code.mjs`. Usage: `node exit-code.mjs <command> [args...]`. It runs the command with no shell, except on Windows, where a shell starts `.cmd` shims such as `openspec.cmd`. It shows its output, and prints `exit: <code>` as the last line. If the command cannot start, the last line is `exit: not run (<error code>)`. It always exits with code 0. The scenario allowlist denies `echo $?`, and allows `node`, so the agent can read an exit code with it. On Windows, it refuses a command or an argument with a shell operator (`& | < > ^ % " !` or a line break), and prints `exit: not run (unsafe argument)`, because the shell could start a second command (D287). The script runs any command that it gets, so a permission rule that allows the script allows each command. The header of the script says so (D287).

`openspec-version.mjs` (D175) is in `package/skills/openspec-lite-schema/assets/plan-lite/openspec-version.mjs`. Its behavior:

- Usage: `node openspec-version.mjs`. It reads `openspec-version` from the `schema.yaml` next to it, and runs `openspec --version`.
- It compares the numbers of `MAJOR.MINOR.PATCH`, not the text. It accepts the operators `>=`, `<=`, `>`, `<`, and `=`, and joins the comparators with AND.
- It prints one line. Exit code 0: `ok: OpenSpec <v> is in the range <range>`. Exit code 2: `warn: …`, for a version outside the range or output with no version. Exit code 1: `fail: …`, if the command fails, `schema.yaml` has no `openspec-version` line, or the range has a part that is not `<op>X.Y.Z`, for example `^1.9.0`.
- `tests/openspec-version.test.mjs` covers each rule with a fake `openspec` on `PATH`.

`plan-hash.mjs` (D72, D91, D107, D124, D125, D126, D128, D129) is in `package/skills/openspec-lite-schema/assets/plan-lite/plan-hash.mjs`. Its behavior:

- Usage: `node plan-hash.mjs <plan.md>`. It prints a 64-character hex SHA-256.
- It strips a UTF-8 BOM and changes CRLF to LF.
- A `## ` line outside a ``` or ~~~ fence starts a section. A `## ` line inside a fence is content. As in CommonMark, a fence closes only with the same character, at least the same length, and no info string (D108).
- It hashes `Goal`, `Non-Goals`, `Constraints`, and `Background` (optional). It strips each `<!-- ... -->` HTML comment inside a section body, so a stray `<!--` cannot hide a heading (D124, D126). A comment inside a fence is content, and it stays in the hash (D129). It collapses whitespace and sorts the sections, so whitespace and section order do not change the hash.
- It ignores the text before the first `##` heading, for example the ID comment of the template (D140, D141).
- An empty `## Background` hashes the same as a missing one (D126).
- It exits with code 1 if a heading differs from a hashed title only in letter case, for example `## background` (D128).
- It exits with code 1 if the file cannot be read, or if `Goal`, `Non-Goals`, or `Constraints` is missing. `Background` is optional: no error if absent (D125).
- `tests/plan-hash.test.mjs` covers each rule.

`templates/plan.md` (D10, D124, D125, D134, D135, D136, D137, D140, D142, D144, D171, D180, D182, D184):

```markdown
<!-- Each C, OQ, F, and D ID is unique in this file only. Give each new item a number higher than each ID of its kind in this file. Gaps and any order are OK. Use the IDs only in this file, in tasks-preview.md, and in a reply to the user. In another file, refer to an item by its title, or a short form of its text, with the change name. -->

## Goal
<!-- The outcome(s) this change delivers. Prefer one outcome per change. More than one related outcome is OK: one per bullet, one or two sentences each. The first outcome is the main outcome. Keep each outcome that touches the same code as the main outcome. Otherwise, if an outcome can ship alone, ask the user to make it a separate change. -->

## Background
<!-- Optional. List scope items and link to source documents that set the context. -->

## Non-Goals
<!-- What this change will not do. One item per line. -->

## Constraints
<!-- Limits on the result that a user or a program sees, or what the change must not add, for example from the user, a ticket, or the platform. One item per line, as "- C<n>: <constraint>". A constraint is not a choice. If the result breaks it, the change is not done. A choice of how to meet the goal is a decision. -->

## Open Questions
<!-- Open points, as "- OQ<n>: <question>". Apply and the tasks preview keep only a point that they cannot decide and cannot find the answer to. Keep a question that the user said to keep open, and end it with "(kept open by the user)". When a question gets an answer, remove it: an answer of the user goes to another section of the plan. An answer that the agent found goes to another section, or only to the summary when the answer is obvious or is a choice that the decision rule does not record. -->

## Facts
<!-- Non-obvious facts found during exploration, grilling, the tasks preview, or apply, as "- F<n>: <fact>", with the source and a source emoji: 👤 the user, 📖 documentation, 🎫 a ticket, 📊 an external report, 🌐 online research or a community, 🔬 a test run or a probe, 🔍 a long analysis of the code. A non-obvious fact needs an answer of the user, a run or a test result, research of remote sources (documentation on the internet, another repo, logs, a remote database), a long analysis of the code, or other work that is worth an agent to find it. A run alone is not enough: if a reader can see the result in the code or in the file list, the fact is obvious. A fact that the user gave (👤) is always non-obvious. Do not record a guess. Do not record an obvious fact or a well-known fact: write such a fact in the "because" part of the 🤖 decision that it justifies. Do not record numbers or statistics that soon go out of date. A number as a reference or an example is OK. -->

## Decisions
<!-- Keep only the current decisions, not a history. When you add a decision, check the others. Remove each 🤖 decision that a new decision supersedes. If a new instruction of the user supersedes a decision with no 🤖, remove the old decision. Update each 🤖 decision that a new decision makes stale. Change a decision with no 🤖 only on an answer or an instruction of the user, or to move a choice that you added into its own 🤖 decision. Then remove each fact that justifies no current decision or constraint, except a non-obvious fact. -->
<!-- ### Decision D<n>: <title>, then "Chose X because Y." One decision records one choice. Add "Rejected Z because W." when there was an alternative. An agent ends the heading with 🤖, unless the decision records an answer or an instruction of the user. A decision with no 🤖 belongs to the user. Remove the 🤖 to accept a decision. -->
```

`## Decisions` holds only the current decisions, not a history. When an agent adds a decision, it removes each superseded decision and updates each stale one (D136). Entry format: `### Decision D<n>: <title>`, then "Chose X because Y." Add "Rejected Z because W." when there was an alternative (D92, D134).

## 5. When to Upgrade (D316)

plan-lite fits medium and large changes, also a large change with many related outcomes. A team can share `plan.md`, as it shares a stock change.

- The only reason to upgrade is a team convention: the team does not accept plan-lite and requires stock spec-driven changes.
- The size of the change is not a reason to upgrade.
- Work with other persons or agents is not a reason to upgrade.
- No skill recommends an upgrade. Only the end reply of the tasks preview names `openspec-lite-upgrade`, as a tip (D317). The user runs `openspec-lite-upgrade` when the team convention requires it.

## 6. Out of Scope

- A schema index with many versions. Add it when a second schema version exists (D40).
- Slash commands and raw harness manifests (D35, D42).
- The user-level schema location `${XDG_DATA_HOME}/openspec/schemas/` (D41).
- Upstream contribution of the schema to OpenSpec, until real use proves it (D14).
- Automated skill evals. Add them when a regression happens (D69).
- npm and skillpm delivery. skillpm installs one skill per package. Add per-skill npm packages when a user asks for npm (D70).
