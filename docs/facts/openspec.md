# OpenSpec Facts

Verified facts about the OpenSpec CLI (`@fission-ai/openspec`), with sources.

The facts come from OpenSpec **1.9.0**. On 2026-10-16, we checked them again on **1.14.2**. All `dist/` and `schemas/` line references are for 1.14.2. If a fact is different in the two versions, the entry says so.

"Tested" means a run in a new `mktemp -d` + `git init` folder, unless the entry says otherwise.

---

## Building Blocks

**Source**: `openspec schemas --json`, package templates

The default `spec-driven` schema has 4 artifacts:

```
proposal → specs + design → tasks
```

| Artifact | File                       | Purpose                                     |
| -------- | -------------------------- | ------------------------------------------- |
| proposal | proposal.md                | WHY (motivation, what changes, impact)      |
| specs    | specs/<capability>/spec.md | WHAT (requirements + scenarios, delta only) |
| design   | design.md                  | HOW (architecture, decisions, tradeoffs)    |
| tasks    | tasks.md                   | STEPS (implementation checklist)            |

- A **Capability** is a named area of functionality, for example `user-auth` or `billing/invoices`.
- A **Requirement** is a behavioral rule with RFC 2119 keywords (SHALL, SHOULD, MAY).
- A **Scenario** is a concrete WHEN/THEN example of a requirement that you can test.
- "Domain" is not an OpenSpec concept. The only concepts are Capability, Requirement, and Scenario.

**Spec-driven templates** (source: `schemas/spec-driven/templates/`):

- `proposal.md` has Why, What Changes, Capabilities, Impact.
- `design.md` has Context, Goals / Non-Goals, Decisions, Risks / Trade-offs.
- Neither template has a section for constraints or open questions.

**design.md is optional** (source: `schemas/spec-driven/schema.yaml`, 1.14.2, 2026-11-14): the `design` instruction says "create only if any apply", for example a cross-cutting change or a new external dependency. So a spec-driven change can have no `design.md`. `openspec validate` also passes when `design.md` has no `## Risks / Trade-offs` section (tested 2026-11-09).

**Open questions in design.md** (source: `openspec instructions design --change <name> --json`, 1.14.2, 2026-10-17):

- The `design` template has no `## Open Questions` heading.
- The `instruction` lists **Open Questions** as an optional section: "Unknowns that can safely be answered later without changing the specs, the approach, or the task breakdown. Omit if none."
- The `instruction` also says: "Open questions are for genuinely deferrable unknowns, not decisions you skipped. If a question would change the specs, the chosen approach, or the task breakdown, resolve it now - ask the user instead of guessing."

**Stores** (source: README): a store is a standalone OpenSpec repo that is registered on the machine. Stores are for planning across repos or teams. Stores are still in beta.

**Node requirement** (source: `package.json` `engines`): `@fission-ai/openspec` requires Node `>=20.19.0`.

**Versions** (tested 2026-10-16): `npm view @fission-ai/openspec@1 version` lists each 1.x version on its own line. The highest version on that date is 1.14.2.

---

## Downsides of the Spec-Driven Workflow

**Source**: analysis of the templates and the README

1. **Artifact proliferation**: a small change also needs 4 files.
2. **tasks.md is premature detail**: the file forces implementation thinking before exploration, and it can become stale.
3. **The boundary of spec and design is blurry**: "use optimistic locking" can be WHAT or HOW.
4. **Brownfield catch-up**: you need baseline specs before you write deltas. `/opsx:explore` can learn the current state first.
5. **Ceremony creep**: the floor is low, the ceiling is high, and teams drift toward the ceiling.

---

## Custom Schema Support

**Source**: `dist/core/artifact-graph/types.d.ts`, `schemas/spec-driven/schema.yaml`

Custom schemas are fully supported. A `schema.yaml` needs:

```yaml
name: <string> # required
version: <number> # required
description: <string> # optional
artifacts: # required
  - id: <string> # required
    generates: <string> # required (file glob or path)
    description: <string> # required
    template: <string> # required, relative to <schema>/templates/
    instruction: <string> # optional
    requires: <string[]> # optional, default []
apply: # optional
  requires: <string[]>
  tracks: <string>
  instruction: <string>
```

- Validation rules: no duplicate ids, no cycles, and each `requires` entry must name an existing artifact id.
- **To omit an artifact**: remove it from the `artifacts` array. No `optional` flag exists.
- **The only skip flag**: `skip_specs: true` in the `.openspec.yaml` of a change allows zero spec deltas.
- **Unknown keys are dropped**: `SchemaYamlSchema` (`dist/core/artifact-graph/types.js:42`) is a plain `z.object`, not `.strict()`. Zod removes unknown keys, so a key such as `openspec-version` causes no error. OpenSpec does not read the key.
- **No archive block**: `SchemaYamlSchema` defines only `apply`.

**New rules in 1.14.2** (`dist/core/artifact-graph/types.js:3-18`, `:21-55`, `schema.js:83-88`, `:102`):

- Each `apply.requires` id must be an existing artifact. If not, the load fails with "Invalid apply.requires reference".
- `apply.requires` must have at least one entry.
- `generates`, `template`, and `apply.tracks` must be relative paths. They must not contain `..`, an absolute path, or a NUL character.
- `version` must be a positive integer. A schema can have 1000 artifacts at most.
- If `apply.tracks` matches no `generates` value, `openspec schema validate` gives a warning (`findApplyTracksWarning`).

**Templates** (tested 2026-10-14 and 2026-10-24):

- `template` resolves relative to `<schema>/templates/`. `template: templates/plan.md` fails with "Template not found: .../templates/templates/plan.md". Use `template: plan.md`. The stock schema uses `template: proposal.md`.
- `openspec instructions <artifact> --change <name> --json` returns the template content in `template`.
- The `template` field keeps the `<!-- ... -->` comments of the template file. The CLI does not strip or render them. `openspec validate` passes on a file that keeps the comments.
- An extra file in the schema folder, for example a `.mjs` script, causes no error.

---

## Schema Resolution Order

**Source**: `dist/core/artifact-graph/resolver.js:40-42`, `:55-91`, `:113-116`, `:125-153`

The CLI looks for `<name>/schema.yaml` in this order:

1. Project-local: `<projectRoot>/openspec/schemas/<name>/`
2. User override: `<data>/schemas/<name>/`
3. Package built-in: `<package>/schemas/<name>/`

- In 1.14.2, a schema name with `/`, `\`, `.`, `..`, a drive letter, or an absolute path resolves to null.

**User folder** (source: `dist/core/global-config.js` `getGlobalDataDir()`, 1.9.0 and 1.14.2, checked 2026-11-28):

- If `XDG_DATA_HOME` is set, `<data>` is `$XDG_DATA_HOME/openspec`, on all platforms.
- Else, on Windows, `<data>` is `%LOCALAPPDATA%\openspec`. If `LOCALAPPDATA` is not set, it is `~\AppData\Local\openspec`.
- Else, `<data>` is `~/.local/share/openspec`.

**Every folder in schemas/ is a schema**:

- The project schema folder is exactly `<projectRoot>/openspec/schemas/`.
- `isSchemaDir` treats each folder (or folder symlink) in it as a schema. It skips only its own temp folders: `.fork-staging-*` and `*.fork-backup-*`. In 1.14.2, it also skips `.init-staging-*` and `*.init-backup-*`, which `openspec schema init` creates.
- So a backup folder inside `openspec/schemas/` shows as a schema. A folder outside it, for example `openspec/schemas-backup/`, is not scanned.
- The same rule applies to `<data>/schemas/`. Put a backup of a user schema outside that folder.

**`openspec schema which <name> --json`** (source: `dist/commands/schema.js` of 1.9.0, and runs on 1.14.2, 2026-11-28 and 2026-11-30):

- The command exists in 1.9.0. It uses `process.cwd()` as the project root, so run it from the OpenSpec root.
- On a match, it prints `{"name", "source", "path", "shadows"}` on stdout and exits 0. `source` is `project`, `user`, or `package`. `path` is absolute.
- With no match, it prints `{"error": "Schema '<name>' not found", "available": [...]}` on stdout and exits 1.
- It prints "Note: Schema commands are experimental and may change." on stderr, not on stdout.
- A project copy shadows a user copy: `source` is `project`, and `shadows` lists the user copy.
- A project folder `openspec/schemas/<name>/` with no `schema.yaml` does not shadow: `source` is `user`.
- A user folder `<data>/schemas/<name>/` with no `schema.yaml` is not a schema. With no other copy, the command prints the `error` JSON.
- With only a user copy, `openspec new change --schema <name>` and `openspec status` work. `openspec instructions` gives no schema folder in its JSON.
- A change that uses a user copy breaks for a user with no copy of that schema. `openspec status --change <name>` fails with "Error: Unknown schema '<name>'. Available: spec-driven". `openspec validate <name>` reports that `.openspec.yaml` is not valid change metadata. So a teammate or a CI job needs the same schema. Tested on 1.14.2 with a second empty `XDG_DATA_HOME`, 2026-12-19.

---

## Root Resolution

**Source**: tested on 1.9.0, 2026-10-15, and on 1.14.2, 2026-10-24 to 2026-11-16

- OpenSpec finds its root by walking up to the nearest `openspec/` folder. Each `--json` result has `root.path` and `root.source: "nearest"`.
- OpenSpec searches only up from the current folder, never down. In a git repo with `svc/openspec/`, `openspec list --json` from `svc/src/deep/` gives `root.path` = `<abs>/svc`. From the git root, `root` is `null`.
- An `openspec/` folder is a root only if it holds `config.yaml`, `changes/`, or `specs/`. A folder with only `schemas/` is not a root.
- With no root, `openspec list --json` gives `root: null`, the code `no_openspec_root`, and the `fix` "Run openspec init to create a root here.".
- 1.14.2: with `root: null`, `openspec list --json` prints `"changes": []`, also when a subfolder root holds active changes. It exits with code 1 in 4 runs. One earlier run reported code 2, so do not rely on the exact code.
- 1.14.2: `openspec new change` in a folder with no root creates `openspec/` and prints: "Note: no OpenSpec root was found here, so one was created at openspec/. Run `openspec init` to finish setting this project up, or delete that directory if you meant a different project."
- 1.14.2: `openspec status --change <name>` prints `Change root: <real path>`. On macOS, a `/tmp/...` folder shows as `/private/tmp/...`.

---

## `openspec init`

**Source**: `openspec init --help`, and tests on 1.9.0, 2026-10-15

- `--tools <tools>` sets the AI tools with no prompt. Values: `all`, `none`, or a comma-separated list, for example `claude`, `codex`, `cursor`, `github-copilot`, `gemini`, `opencode`, `kiro`, `agents`.
- `openspec init --tools copilot` fails with exit code 1. The OpenSpec name is `github-copilot`. The APM name is `copilot`. The names `claude`, `codex`, `cursor`, `gemini`, `opencode`, and `kiro` are the same in OpenSpec and APM.
- `openspec init --tools none` creates `openspec/config.yaml`, `openspec/changes/`, and `openspec/specs/`. It installs no stock skills and no commands.
- `openspec init --tools claude` also installs 8 skills in `.claude/skills/`: `openspec-propose`, `openspec-explore`, `openspec-apply-change`, `openspec-archive-change`, `openspec-continue-change`, `openspec-ff-change`, `openspec-sync-specs`, `openspec-verify-change`. It also installs 8 commands in `.claude/commands/opsx/`: `apply`, `archive`, `continue`, `explore`, `ff`, `propose`, `sync`, `verify`. The `/opsx:*` commands need this step.
- `openspec init --tools codex` writes only `.agents/skills/`, with no `.codex/` folder.
- The new `config.yaml` has `schema: spec-driven` and commented examples for `context`, `rules`, and `operations`. `operations` is only in a comment, so the file has no `operations.archive.guidance` key.
- If `openspec/config.yaml` already exists, `openspec init --tools none` keeps the file as it is. It does not add `schema:` or the commented examples. `openspec new change` also keeps the file.
- `openspec init` is not necessary. `openspec new change <name> --schema <name>` creates `openspec/config.yaml`, `openspec/specs/`, and the change folder.

---

## `openspec/config.yaml`

**Source**: `dist/core/project-config.js:6-9`, `:75`, `:112`; `dist/commands/workflow/instructions.js:672`; stock skill `openspec-archive-change/SKILL.md:50`, `:58-67`; tests on 1.9.0 and 1.14.2, 2026-10-15 and 2026-10-16

**Operation guidance**:

- `config.yaml` can hold `operations.<id>.guidance`. The only operation IDs are `apply` and `archive`.
- The guidance is per project, not per schema.
- `guidance` must be a YAML list of strings (`OperationConfigSchema`). The CLI ignores a plain string. The `openspec instructions` commands then print: "Guidance for operation 'archive' must be an array of strings, ignoring this operation's guidance".
- `openspec instructions archive --change <name> --json` returns the guidance as `operationGuidance`. The stock archive skill runs this command, so stock `/opsx:archive` sees the guidance.
- The stock archive skill treats guidance as optional advice: "follow entries that are applicable and compatible with the built-in archive workflow", and "If guidance is inapplicable or conflicts with a controlling input, do not follow it". The skill treats `context` as "a required prompt-level input".
- `openspec archive` (the CLI) never reads guidance.

**An unknown top-level key is ignored**:

- 1.14.2: `config.yaml` can hold an unknown top-level key, for example `openspec-lite:` with a nested map. `openspec instructions` prints no warning, and still returns `context` from the same file. `openspec validate` behaves as before. Source: test on 1.14.2, 2026-12-21, in a temp repo.

**A duplicate key disables the whole file**:

- If `config.yaml` has two top-level `operations:` keys, the `openspec instructions` commands print "Warning: could not parse .../openspec/config.yaml (Map keys must be unique ...); ignoring it."
- OpenSpec then ignores the whole file, also `context` and `rules`, not only `operations`.
- The same happens with a duplicate nested key, for example two `pseudo-code-language:` lines under `openspec-lite:`, with a duplicate `openspec-lite:` key, and with a second YAML document after a `...` line: 1.14.2 prints "Warning: could not parse ... (Source contains multiple documents ...); ignoring it." Source: test on 1.14.2, 2026-12-21, in a temp repo.

**Warnings show only in `instructions`**: `openspec list` prints no config warning, in 1.9.0 and 1.14.2. Use `openspec instructions <artifact> --change <name> --json` to see the warnings.

---

## `openspec new change` and `.openspec.yaml`

**Source**: `openspec new change --help`, `dist/core/change-metadata/schema.d.ts`, tests on 1.9.0 and 1.14.2, 2026-10-14 to 2026-11-04

- `openspec new change <name>` accepts `--schema <name>`. The default is `spec-driven`. Other options: `--description`, `--goal`, `--json`, `--store`.
- `new change` writes only `.openspec.yaml` (`schema`, `created`). It does not create the artifact files.
- On an existing name, `new change` fails: "Change '<name>' already exists".
- **1.14.2 writes `skip_specs: true` by itself** for a custom schema with no `specs` artifact (tested with the custom schema `plan-lite`). 1.9.0 does not. A `spec-driven` change gets no flag in either version. So a tool that appends the flag makes a duplicate key on 1.14.2. Add the line only if it is missing.
- **A duplicate key breaks the change**: two `skip_specs: true` lines make each command on that change fail, for example "Invalid YAML in metadata file: Map keys must be unique". `validate` reports ".openspec.yaml is not valid change metadata".

The change metadata file has a **required** `schema` field (`z.ZodString`). Full shape:

```ts
{
  schema: string;              // required — controls which schema the change uses
  created?: string;
  goal?: string;
  affected_areas?: string[];
  initiative?: object;
  skip_specs?: boolean;
  retire_capabilities?: boolean;
}
```

**No upgrade command exists** (source: `dist/cli/index.js`, the full command surface):

- No `openspec change upgrade`, `migrate`, or schema switch command exists. In 1.14.2, the only new top-level command is `version`.
- To switch a change to another schema, edit the `schema:` value in `.openspec.yaml` by hand. The CLI does not create the missing artifacts.
- After a switch to `schema: spec-driven`, `openspec status` shows `proposal` ready and the rest blocked, in graph order. Extra files of the old schema in the folder cause no error.
- 1.14.2: `skip_specs: true` stays in the file after the switch. So `status` shows `[~] specs (skipped: change declares skip_specs)` and "Progress: 0/3 artifacts complete (1 skipped)".
- `openspec instructions <artifact> --change <name> --schema spec-driven --json` returns the spec-driven `outputPath` for each artifact of another schema. `.openspec.yaml` does not change.

---

## `openspec instructions` Output

**Source**: tests on 1.9.0 and 1.14.2, 2026-10-15 to 2026-10-25

- The top-level keys of `openspec instructions <artifact> --json` (1.14.2) are `changeName`, `artifactId`, `schemaName`, `changeDir`, `planningHome`, `outputPath`, `resolvedOutputPath`, `existingOutputPaths`, `description`, `instruction`, `template`, `dependencies`, `unlocks`, and `root`.
- 1.14.2 adds `planningHome`, `resolvedOutputPath`, and `existingOutputPaths`. `outputPath`, `template`, `changeDir`, and `root` are the same as in 1.9.0.
- The output can be large. For one change with a delta and `design.md`, `instructions tasks --json` gives 4201 bytes, and `"template"` starts at byte 3529. A cut such as `| head -c 3500` loses `template`.
- `openspec list --json` returns `changes[]` with `name`, task counts, `lastModified`, and `status`. It does not give the schema of a change.

---

## Spec Delta Format

**Source**: `schemas/spec-driven/schema.yaml` (`specs` instruction), and tests on 1.9.0 and 1.14.2

`templates/spec.md` has only `## Purpose` and `## ADDED Requirements`. In 1.14.2, it also has a `# Spec Delta` title. The `specs` instruction gives the full delta format:

```markdown
## ADDED Requirements

### Requirement: <name>

<text using SHALL/SHOULD/MAY>

#### Scenario: <name>

- **WHEN** <condition>
- **THEN** <expected outcome>

## MODIFIED Requirements

## REMOVED Requirements
```

- `openspec instructions specs --change <name> --schema spec-driven --json` gives the formats in `instruction`.
- **Scenarios are required**: each requirement in a delta must have at least one `#### Scenario:` block. Otherwise `validate` exits with code 1. It prints one `✗ [ERROR] … must include at least one scenario` line for each requirement, then three "Next steps" hints.
- **MODIFIED needs full content** (`schema.yaml:98`, `:126-132`): a MODIFIED requirement must hold the full updated requirement. Copy it from `openspec/specs/<capability>/spec.md`, then edit it. Partial content loses detail at archive time.
- **RENAMED needs `FROM:` and `TO:`**: `### Requirement: Login → Sign In` fails `validate` with "no requirement entries parsed".
- **REMOVED fields are not checked**: the instruction asks for `**Reason**` and `**Migration**`, but `validate` accepts a REMOVED requirement with neither field (1.9.0 and 1.14.2, 2026-10-16).
- **Keywords**: the instruction says to use SHALL or MUST for normative requirements. `validate` also accepts SHOULD and MAY.
- **Requirement length** (`schema.yaml:108`, 1.14.2): a requirement description has a limit of 500 characters. Above the limit, `validate` gives a warning, and `validate --strict` fails.
- **Purpose**: the instruction says that the first section of a delta is `## Purpose`, of one or two sentences and 50 or more characters, "describing what the capability is for". The instruction also says "Good spec content: - Observable behavior users or downstream systems rely on" (1.14.2, 2026-11-12).
- **Short Purpose** (1.14.2, 2026-11-04): a `## Purpose` shorter than 50 characters gives the warning "Purpose section is too brief". `openspec validate --all` still passes. With `--strict`, it fails.

---

## `skip_specs`

**Source**: tests on 1.9.0 and 1.14.2, 2026-10-14 to 2026-11-04; `dist/core/archive.js:1203-1228`

- With `skip_specs: true` and no deltas, `openspec validate <name>` passes. 1.14.2 prints the info line "skip_specs is set in .openspec.yaml: change declares no spec-level behavior changes, zero deltas accepted".
- With `skip_specs: true`, `openspec instructions specs --change <name> --json` returns `"skipped": true` and the warning "Do not create spec files - they will conflict with that marker." The JSON still holds the full `instruction` with the delta formats.
- With the flag and a delta file, `validate` fails ("skip_specs is set in .openspec.yaml but spec file…"), and `archive` refuses.
- A `spec-driven` change with `proposal.md`, `design.md`, and `tasks.md`, but no `specs/` and no `skip_specs`, fails `validate`: "Change must have at least one delta … If this change intentionally modifies no specs … set "skip_specs: true"". The validator code is `CHANGE_NO_DELTAS`.
- With `skip_specs: true` and no `specs/`, the same change passes `validate`. `openspec status` shows `[~] specs (skipped: change declares skip_specs)`. `openspec archive --yes` succeeds.

---

## Apply With No tasks.md

**Source**: read from the code, `dist/commands/workflow/instructions.js:380-500`, `dist/core/artifact-graph/graph.js:140`, `dist/utils/task-progress.js:87-93`, `dist/core/validation/validator.js:477`, stock skill `openspec-apply-change/SKILL.md`; tests on 1.9.0, 2026-10-14 and 2026-10-15

`openspec instructions apply` works with no `tasks.md` if the schema has `apply.requires: [<artifact>]` and no `apply.tracks`.

```js
const requiredArtifactIds = applyConfig?.requires ?? schema.artifacts.map((a) => a.id);
const tracksFile = applyConfig?.tracks ?? null;
// no tracksFile → state 'ready', instruction = apply.instruction or default text
```

- Apply is `blocked` only when an artifact in `requires` has no output file. For example, right after `openspec new change`, apply is `blocked`. After the artifact file is written, apply is `ready`.
- With no `tracks`, the state is `ready` with 0/0 tasks. There is no error.
- `openspec instructions apply --change <name> --json` returns `state`, `progress`, `instruction` from the schema, and `contextFiles`. `contextFiles` lists only schema artifacts. A file outside the schema is not in `contextFiles`.
- **Trap 1**: with no `apply` block, `requires` defaults to all artifacts. A missing optional artifact then blocks apply.
- **Trap 2**: with `tracks: <file>`, apply is `blocked` when the file is missing or has no checkboxes. In 1.14.2, checkboxes with no text also block (`:472`).
- **1.14.2**: an artifact that `skip_specs` skips counts as present for `apply.requires` (`:388-392`).
- **Blocked text**: in 1.9.0, the blocked text tells the agent to use the `openspec-continue-change` skill. In 1.14.2, the text is: "Cannot apply this change yet. Missing artifacts: <id>. Create it with `openspec instructions <id> --change <name>` (`openspec status --change <name>` shows what is left)." The 1.14.2 JSON also has `missingArtifacts`, `missingPrerequisites`, `taskTrackingConfigured`, and `tasks`.
- **Done signal**: `all_done` needs `tracksFile && remaining === 0 && total > 0` (`:481-485`). In 1.14.2, it also needs no unreadable tracked files. With no `tracks`, the state stays `ready`. So the CLI never reports such a change as done.
- **Stock apply skill**: the skill mostly follows the CLI output (`contextFiles`, `state`, `instruction`). But its text assumes tasks: "Mark task complete `- [ ]` → `- [x]`", "Progress: N/M tasks complete". With zero tasks, the agent depends on `apply.instruction`.
- **status**: an artifact that nothing depends on shows as not done. "All planning artifacts complete!" does not print until each artifact exists. This does not block apply.

---

## Archive

**Source**: `dist/core/archive.js:1185-1600` (merge skip at `:1361`, prompts at `:1282`, `:1311`, `:1418`, name at `:1330-1333`); tests on 1.9.0 and 1.14.2, 2026-10-15 to 2026-11-15

**Archive with no specs**:

- If a change has no `specs/` folder or an empty delta, `openspec archive` skips the whole spec merge, validate, and confirm block. It moves the change folder to `changes/archive/YYYY-MM-DD-<name>/`. No flag is necessary, and no error occurs.
- A zero-delta change with no `skip_specs` archives with only non-blocking proposal warnings (`:1209-1213`).
- 1.14.2 validates a `skip_specs` change that has files under `specs/`, or a marker that is not valid (`:1203-1228`).
- Archive checks only checkbox progress. With no tracked file and no `tasks.md`, the count is 0, and there is no warning. Archive does not check artifacts.
- 1.14.2: on a change with no tasks, `openspec archive <name> --yes` prints "Task status: No tasks" and exits with code 0. It keeps the HTML comments of the artifacts. It gives no warning about artifacts that it does not promote, also with operation guidance in `config.yaml`.

**Confirmation prompts**: `openspec archive` asks for confirmation in three cases. `--yes` skips each prompt.

- `--no-validate` is set: "Skipping validation may archive invalid specs."
- The tracked tasks file has unchecked tasks: "N incomplete task(s) found."
- The change has spec deltas: "Proceed with spec updates?"
- If the CLI cannot read an answer from stdin, it blocks. For incomplete tasks, the code is `archive_tasks_incomplete`. For the other two prompts, the code is `archive_confirmation_required`. This is the same in 1.9.0.

**Fenced block in a requirement** (source: a probe with `openspec new change`, `openspec validate`, and `openspec archive --yes` in a temp repo, 1.14.2, 2026-12-19):

- A fenced block, for example ` ```go-pseudo-code `, after the SHALL sentence and before the first `#### Scenario:` of a requirement, passes `openspec validate`.
- `openspec archive --yes` copies the block unchanged into `openspec/specs/<capability>/spec.md`.

**SHALL sentence inside a fenced block** (source: a probe with `openspec validate` in a temp repo, 1.14.2, 2026-12-20):

- The parser reads no text inside a fenced block. A `## ` line or a `#### Scenario:` line inside the fence is not a heading.
- If a requirement has no prose text, and its only SHALL sentence is inside a fenced block, `openspec validate` fails with `ADDED "<name>" is missing requirement text`.
- If a requirement has prose text with no SHALL and no MUST, and its only SHALL sentence is inside a fenced block, `openspec validate` gives only the warning `should contain SHALL or MUST`, and exits with code 0. `openspec validate --strict` fails.
- With a SHALL sentence in prose before the block, the same delta passes `openspec validate`.
- The 500-character check of a requirement description does not count the text inside a fenced block. A requirement with a 40-line fenced block passes `openspec validate --strict` (source: a probe with `openspec validate --strict`, 1.14.2, 2026-12-20).
- A `#### <title>` heading that is not `#### Scenario:`, for example `#### Retry loop`, before the fence of a requirement passes `openspec validate --strict`. But `openspec show <change> --json --deltas-only` lists the heading as a scenario named `Retry loop`, with the fence as its `rawText`. So OpenSpec reads each `####` heading under a requirement as a scenario (source: a probe with `openspec validate --strict` and `openspec show --json --deltas-only`, 1.14.2, 2026-12-20).

**Archive folder name**:

- The name uses the local date, not the UTC date. `formatLocalDate()` uses `getFullYear()`, `getMonth()`, and `getDate()`. A run that crosses local midnight archives to the next date.
- 1.14.2: if a change name already starts with a date, archive keeps that name and adds no second date.
- If `openspec/changes/archive/<YYYY-MM-DD>-<name>/` already exists, `openspec archive <name> --yes` exits with code 1: "Error: Archive '<YYYY-MM-DD>-<name>' already exists." In 1.14.2, "Task status: No tasks" comes before the error. The change stays in `openspec/changes/`.

**Merge of deltas**:

- With a delta at `specs/<capability>/spec.md` and no `skip_specs`, `archive --yes` merges the delta into `openspec/specs/<capability>/spec.md`.
- For a capability that does not exist yet, the CLI creates `openspec/specs/<capability>/spec.md`. It replaces the `# Spec Delta` title with `# <capability> Specification`.
- If the delta has a `## Purpose` section, the CLI uses it. If not, it writes "TBD - created by archiving change <name>. Update Purpose after archive."
- 1.14.2: if the carried Purpose has fewer than 50 characters, archive warns "carried Purpose is under 50 characters; openspec validate --strict reports it as too brief". The archive still succeeds.
- The CLI copies a scenario heading into the main spec as it is, also with trailing characters such as an emoji.
- The archived change folder keeps the delta and `.openspec.yaml`.

---

## Validate and List With No Specs or Broken Specs

**Source**: tests on 1.14.2, 2026-11-05 to 2026-11-10

- `openspec list --specs --json` prints `{"specs": [], "root": {...}}` and exits with code 0.
- `openspec list --specs` prints "No specs found." and exits with code 0.
- `openspec validate --specs` prints "- Validating..." and "No items found to validate.", and exits with code 0. So no `openspec` command fails when a repo has no spec.
- `openspec validate --specs --json` with no spec prints `"items": []` and `summary.totals.items: 0`, and exits with code 0.
- With one valid spec and one spec that holds only `# broken`, `openspec validate --specs --json` exits with code 1. It still prints the full JSON on stdout, with `summary.totals` = `{"items": 2, "passed": 1, "failed": 1}`.
- With only one spec, which holds only `# broken`, `openspec validate --specs --json` exits with code 1.
- In a folder with no OpenSpec root, `openspec validate --specs --json --no-interactive` exits with code 1. Its JSON has no `summary`, only `{"status": [{"severity": "error", "code": "no_openspec_root", "message": "No OpenSpec root found from the current directory.", ...}]}`. Source: scenario 4d run on 1.14.2, 2026-12-20, read with `exit-code.mjs` in an empty folder.
