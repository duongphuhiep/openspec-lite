# Agent Skills Facts

Verified facts about the Agent Skills format, the harnesses that load skills, and the tools that install or evaluate skills, with sources.

For Claude Code, see also `claude-cli.md`. For Microsoft APM, see `apm.md`.

---

## Agent Skills Spec: Name, Folders, Paths

**Source**: https://agentskills.io/specification; https://github.com/agentskills/agentskills (commit 69ef37e) `docs/specification.mdx`, `docs/client-implementation/adding-skills-support.mdx`

- `name`: 1-64 characters. Only `a-z`, `0-9`, and `-`. It must not start or end with `-`. It must not contain `--`. It must match the parent folder name (`specification.mdx:58-65`).
- The optional folders are recommendations: `scripts/` (executable code), `references/` (docs loaded on demand), `assets/` (templates, images, data) (`specification.mdx:187-214`).
- File references in a skill use relative paths from the skill root (`specification.mdx:228`).
- The client guide tells clients to give the model the base directory of the skill, so that the model can resolve those paths (`adding-skills-support.mdx:157`, `:206-207`).

---

## Harnesses: Does the Model Get the Skill Directory?

| Harness | Gets it | Source |
| --- | --- | --- |
| Claude Code | Yes. `${CLAUDE_SKILL_DIR}` substitution. At load, prints "Base directory for this skill: <path>". | https://code.claude.com/docs/en/skills ("Available string substitutions") |
| OpenAI Codex CLI | Yes, as the `SKILL.md` path in the catalog. The prompt says to resolve relative paths against its folder. | `openai/codex` `codex-rs/ext/skills/src/catalog_prompt.rs:29` (commit 76ed3b4) |
| GitHub Copilot (VS Code) | Yes. The skill tool returns `Base directory: <path>`. | `microsoft/vscode` `extensions/copilot/src/extension/tools/node/skillTool.ts:93` (commit e84d1cd) |
| Gemini CLI | Yes. `activate_skill` returns a folder tree that starts with the absolute skill folder. | `google-gemini/gemini-cli` `packages/core/src/tools/activate-skill.ts:131-151` (commit 42c5182) |
| Cursor | Unverified. The source is closed and the docs were not reachable. | — |

If harness folders are symlinks to `.agents/skills/` (as with skillpm), a harness can report the symlink path or the real path. Both paths reach the same `assets/`. Not tested per harness.

---

## skillpm: Install, Placement, and One Skill per Package

**Source**: skillpm 2.0.0 (`npm pack skillpm@2.0.0`, `dist/commands/publish.js`, `dist/scanner/index.js`); https://github.com/sbroenne/skillpm `README.md` lines 19-54 (commit 3a531ea)

- Install: `npx skillpm install <pkg>`. It runs `npm install`, scans `node_modules/`, then links. Run `skillpm sync` after `npm install`, `npm ci`, or `npm update`.
- skillpm gives the harness wiring to the vercel-labs `skills` tool, pinned to `skills@1.7.0` (`src/utils/exec.ts:6`). It runs `npx --yes skills@1.7.0 add <skillDir> -y --json`. skillpm has no harness list of its own.
- The `skills` tool copies the skill into `.agents/skills/` and links harness folders to that copy. In `skills@1.7.0`, `src/agents.ts:158` maps `claude-code` to `.claude/skills`.
- The copy keeps the whole skill folder, also `assets/`. It skips only `metadata.json`, `.git`, `__pycache__`, and `__pypackages__` (`vercel-labs/skills` v1.7.0 `src/installer.ts:458-463`, `:500-530`).
- **One skill per package.** `publish` fails unless `skills/` holds exactly one skill: "A skillpm package must contain exactly one skill in skills/. Split multiple skills into separate npm packages." (`publish.js:44-45`). The scanner also returns only the first `skills/<name>/SKILL.md` of each package (`tryReadSkill`, `scanner/index.js:75-101`).
- The scanner walks nested `node_modules/` folders (`scanPackage` → `scanDirectory`), so it finds skills in dependency packages too.
- `publish` also requires `"keywords": ["agent-skill"]` in `package.json`, and runs the `skills-ref validate` reference validator.

---

## Skill Evaluation Tools

**Source**: the Codex skill-creator `SKILL.md` (github.com/openai/codex, `codex-rs/skills/src/assets/samples/skill-creator/SKILL.md`), the local Anthropic skill-creator plugin, developers.openai.com/blog/eval-skills, github.com/bjulius/skill-evaluator, 2026-11-02

- For `claude plugin eval`, see `claude-cli.md`.
- The Anthropic skill-creator uses `evals/evals.json`, and runs with-skill and baseline subagents in the same turn. For an edit, the baseline is a snapshot of the old skill. `scripts/aggregate_benchmark.py` gives pass rate, time, and tokens as mean ± stddev.
- The Codex skill-creator "Independent Forward-Testing" gives a subagent a realistic request and the skill in a temp workspace, with no expected answer. It has no baseline arm and no score.
- bjulius/skill-evaluator does static analysis only. It does not run the skill.

---

## mattpocock-skills: Glossary File Name

**Source**: `~/.claude/plugins/cache/claude-plugins-official/mattpocock-skills/1.3.1/CHANGELOG.md` (PR #1120, commit `006a52b`), read 2026-10-24

- Version 1.3.1 renames the `CONTEXT.md` / `CONTEXT-MAP.md` convention to `GLOSSARY.md` / `GLOSSARY-MAP.md`. This applies in `domain-modeling`, `grill-with-docs`, `tdd`, `triage`, and other skills.
- The changelog says: "the skills only look for `GLOSSARY.md`/`GLOSSARY-MAP.md` going forward." It tells users to `git mv` an old `CONTEXT.md`.
- Version 1.2.3 still uses `CONTEXT.md`.
