# Microsoft APM Facts

Verified facts about Microsoft APM (Agent Package Manager, https://github.com/microsoft/apm), with sources.

"Docs" means files under `docs/src/content/docs/` of `microsoft/apm` at commit fe39119 (tag `v0.33.0`). "Tested" means a run on macOS with APM 0.33.0, in a new `mktemp -d` + `git init` folder, unless the entry says otherwise.

---

## Install and Skill Paths

**Source**: the docs

- Install: `apm install [PACKAGE_REF...] [-t <target>]`. With no arguments, APM installs from `apm.yml`. `apm install owner/repo --skill <name>` selects one skill (`reference/cli/install.md:11-18`, `:55`).
- With no `--skill`, APM installs all skills of a repo: each `skills/<name>/` goes to `<target>/skills/<name>/` (`reference/cli/install.md:100`, `reference/package-types.md:131-132`).
- Skills deploy at install time. `apm compile -t <target>` builds only context files, for example `AGENTS.md` and `CLAUDE.md` (`reference/cli/compile.md:81`, `:146`).
- The package source is a git repo. A registry HTTP API exists, but it is experimental (`reference/registry-http-api.md`).
- `apm.yml` accepts 13 target slugs: copilot, claude, grok-build, cursor, opencode, codex, gemini, antigravity, windsurf, kiro, agent-skills, hermes, grok-bot. APM auto-detects nine of them (`concepts/primitives-and-targets.md:81`, `reference/targets-matrix.md`).
- Project skill paths, default "skills convergence" (`producer/author-primitives/skills.md:96-127`):
  - `.claude/skills/<name>/` for claude
  - `.grok/skills/<name>/` for grok-build
  - `.kiro/skills/<name>/` for kiro
  - `.agents/skills/<name>/` for copilot, cursor, codex, gemini, opencode, windsurf, antigravity, hermes, agent-skills
  - `agent-data/workflows/<name>/` for grok-bot
  - `--legacy-skill-paths` restores the old per-target folders.
- Tested 2026-10-15: `--target codex`, `opencode`, `gemini`, `cursor`, and `windsurf` each deploy skills to `.agents/skills/<name>/` at project scope. `--target claude,copilot` deploys each skill to `.claude/skills/<name>/` and `.agents/skills/<name>/`.
- APM copies the whole skill folder with `shutil.copytree`, so `assets/` stays next to `SKILL.md` (`skills.md:121-124`, `src/apm_cli/integration/skill_integrator.py:369`).
- The docs say that a git repo with `skills/<name>/SKILL.md` needs no root `apm.yml`. If `apm.yml` exists, `name` and `version` are required (`reference/package-types.md:14-16`, `reference/manifest-schema.md:47-48`). **But** a test shows that a local folder with only `skills/<name>/` is rejected without `apm.yml` (see "Tested Installs").

**CLI targets in 0.33.0** (source: `apm install --help`):

- `--target` accepts agent-skills, agents, agy, all, antigravity, claude, codex, copilot, copilot-app, copilot-cowork, cursor, gemini, grok-build, grok-cloud, hermes, intellij, kiro, openclaw, opencode, vscode, and windsurf.
- `all` excludes agent-skills, antigravity, hermes, intellij, and the experimental targets.
- `apm install` prints two info lines: "Skipped inactive experimental resolver for target 'copilot-cowork' / 'copilot-app'". The install still works (tested 2026-11-05).

**Target auto-detection** (tested 2026-10-15, with OpenSpec 1.9.0 and 1.14.2 for the marker folders):

- With no `--target`, `apm install` detects the harness from marker folders.
- With `.claude/`, it prints "Targets: claude (source: auto-detect from .claude/)".
- With `.github/prompts/`, it detects `copilot`.
- With only `.agents/skills/` (no `.codex/`), it prints "found none in this project" and deploys nothing.

---

## Versions, Refs, and Updates

**Source**: the docs, and tests on 2026-10-15 to 2026-10-21

- Pin a ref: `apm install owner/repo#v1.0.0`. The ref can be a tag, a branch, or a full commit SHA (`consumer/manage-dependencies.md:56`, `:269-277`, `:336-357`). `@` is only for marketplace refs (`reference/cli/install.md:20`).
- A semver range also works, for example `owner/repo#^1.2.0`. APM resolves it against the remote tags. A `v{version}` tag matches.
- `#^1.0.0` resolves to the highest `v1.x.y` tag. The `1.0.0` is only the floor.
- `#^1` and `#^1.0` fail: "Invalid semver range in ref". A range needs a full `MAJOR.MINOR.PATCH`.
- `#*` and `#latest` fail: "all probes failed". APM has no `latest` keyword.
- `#>=1.0.0` is accepted (`--dry-run`). It has no upper limit, so it can install a future 2.x.
- With no ref, `apm install owner/repo/<path>` installs the HEAD of the default branch, not a release tag. The lockfile then has only `resolved_commit`.
- `apm.lock.yaml` records `constraint`, `resolved_ref`, the resolved commit SHA, and file hashes. A plain `apm install` replays the locked commits (`consumer/manage-dependencies.md:398-405`, `consumer/install-packages.md:144-148`).
- `apm update` moves each dependency to the newest ref that its constraint allows. It does not cross the constraint. A literal `#v1.0.0` stays. To move it, edit the ref in `apm.yml` and run `apm install` (`reference/cli/update.md`, `reference/cli/outdated.md:33`, `consumer/manage-dependencies.md:212-221`).
- `apm update --help`: `-g, --global` refreshes user-scope dependencies in `~/.apm/`.
- `microsoft/apm` uses `vMAJOR.MINOR.PATCH` release tags, for example `v0.32.0` and `v0.33.0` (`git ls-remote --tags`).

---

## User Scope

**Source**: the docs (`reference/cli/install.md:59`, `reference/targets-matrix.md`), and a test on 2026-10-21

- `apm install -g` installs to `~/.apm/`.
- User-scope skill paths from the docs:
  - `~/.agents/skills/` for copilot, cursor, windsurf
  - `~/.claude/skills/` for claude (inferred from "project and user scope"). APM honors `CLAUDE_CONFIG_DIR`.
  - `~/.config/opencode/skills/` for opencode
  - Codex and gemini are not verified.
- Test: `apm install -g owner/repo/<path>#^1.0.0 --target claude,copilot` wrote the skills to `~/.claude/skills/` only. No skill folder was in `~/.copilot/skills/`, `~/.github/skills/`, or `~/.agents/skills/`. A package that was already installed with `targets: [copilot]` in `~/.apm/apm.yml` had no files in `~/.copilot/skills/` either.
- A user-scope install in `~/.claude/skills/` stays after a later project install of the same skills. Claude Code then loads the user copy (see `claude-cli.md`, "Skill Loading").

---

## What an Install Downloads

**Source**: read from the source code at commit fe39119, not run

- APM always fetches with git. It does not download archives, so `.gitattributes` `export-ignore` has no effect (`src/apm_cli/deps/github_downloader.py:1995-2018`).
- A full-repo install (`owner/repo#ref`) copies the whole working tree, minus `.git`, into `apm_modules/<owner>/<repo>/` (`src/apm_cli/models/dependency/materialization.py:179-180`). The persistent cache keeps a full `git clone --bare` with the blobs of all branches (`src/apm_cli/cache/git_cache.py:507-525`).
- A subdirectory install (`owner/repo/<path>#ref`) uses a partial clone (`--filter=blob:none`) and a sparse checkout. APM downloads only the trees and the blobs under `<path>` (`git_cache.py:267-272`, `:516-524`). Semver ranges work for subdirectory installs (`consumer/manage-dependencies.md:345-358`).
- Deploy: for a package with `skills/<name>/SKILL.md`, APM copies only each `skills/<name>/` folder into the harness folders (`skill_integrator.py:602-605`, `:876-883`). Skill detection looks for `<package path>/skills/` (`src/apm_cli/models/format_detection.py:180-190`).
- With `SKILL.md` at the package root, APM copies the whole package folder into the harness, also `tests/` and `docs/` (`skill_integrator.py:1199-1208`).
- A package author has no exclude mechanism. There is no `.apmignore`. `includes:` in `apm.yml` does not filter the install (`reference/manifest-schema.md:262-285`).
- The lockfile `content_hash` covers the whole fetched package tree. `deployed_file_hashes` covers only the deployed files (`reference/lockfile-spec.md:215`, `:221`).

---

## Tested Installs

**Source**: tests on 2026-10-15 to 2026-11-08

- **A local folder with only `skills/<name>/SKILL.md` is rejected**: "no apm.yml, SKILL.md, or plugin.json found". With a minimal `apm.yml` (`name`, `version`) in that folder, the install works.
- **Deploy**: `assets/` stays next to `SKILL.md`. `LICENSE` and `apm.yml` reach `apm_modules/`, but APM does not deploy them.
- **`file://` URLs do not parse**: `file:///…/repo.git/package#^1.0.0` fails with "Invalid shorthand port". Local paths (`./path`, `/abs/path`) work, but they skip git.
- **A git worktree path** works the same as a repo path, for example `../repo-v1.4.0/package`.
- **Full-repo install** (`anthropics/skills`): `apm_modules/anthropics/skills/` held the whole tree, also `README.md`, `spec/`, and `template/` (887 files).
- **Subdirectory install** (`anthropics/skills/skills/xlsx`):
  - `apm_modules/` held only `skills/xlsx/`.
  - The cache kept a partial database (`db_v1/<id>__p`, `.promisor` packs, 0 blobs) and a sparse checkout with cone `skills/xlsx`.
  - The sparse checkout downloaded 56 blobs: the 53 files under `skills/xlsx/` and the 3 files at the repo root. Git cone mode always includes the files at the repo root (see `git.md`). APM did not download the other root folders.
- **Remote subdirectory install with a semver range** (`microsoft/apm/packages/apm-guide#^0.33.0`):
  - The range resolved to tag `v0.33.0`. `apm.lock.yaml` records `constraint: ^0.33.0`, `resolved_ref: v0.33.0`, and the commit SHA.
  - `apm_modules/` held only `packages/apm-guide/`. Its skill deployed to `.claude/skills/`.
  - The sparse checkout (cone `packages/apm-guide`) downloaded 37 of the 3051 files at the tag: the 11 files under the subdirectory and the 26 files at the repo root. APM did not download the root folders `tests/`, `src/`, and `docs/`.
- **A published subdirectory package with `apm.yml` + `skills/<name>/`** works from a remote git repo. `apm_modules/<owner>/<repo>/` holds only the subdirectory, and the cache sparse checkout holds the subdirectory and the root files.

---

## Package Layouts and Consumer Side Effects

**Source**: the `microsoft/apm` repo at tag `v0.33.0`, and the tests above, 2026-10-15

**Layouts in the APM repo**:

- `packages/*/` (for example `packages/apm-guide/`): `apm.yml` plus `.apm/skills/<name>/` and `.apm/agents/`. This is the native APM package layout.
- `packages/pr-description-skill/`: `apm.yml` plus `SKILL.md` at the package root, with `assets/`, `scripts/`, and `evals/`. With a root `SKILL.md`, the whole package folder deploys.
- Test fixtures with `skills/<name>/` (for example `tests/fixtures/agent_plugins/portable/`) also have a `plugin.json`. They are plugin packages, not plain skill collections.
- No package in the repo uses the plain form `apm.yml` + `skills/<name>/`. The local test above shows that this form also deploys.

**Consumer side effects of `apm install`**:

- APM creates `apm.yml` in the consumer if it is missing. It adds the package under `dependencies.apm`, and the `--target` values under `targets:`. It also writes `includes: auto`.
- APM adds `apm_modules/` to the `.gitignore` of the consumer.
- APM writes `apm.lock.yaml`.
- If each package fails validation, APM removes the `apm.yml` that it created ("Removed apm.yml created by the failed install").

**Cache on macOS**: `~/Library/Caches/apm/git/`.

- `db_v1/<id>/` is the full bare database.
- `db_v1/<id>__p/` is the partial database for sparse installs.
- `checkouts_v1/<id>/<commit>/full/` or `.../sparse-<id>/` are the checkouts.

---

## CI Setup (apm-action v1.10.0)

**Source**: `microsoft/apm` README "Get Started" and `microsoft/apm-action` README, read with `gh api` 2026-10-24; GitHub Actions runs 40135649274 and 40135803923, 2026-10-24

- `microsoft/apm-action@v1` with `setup-only: 'true'` installs the APM CLI and puts it on `PATH`. It does not read `apm.yml` and runs no install.
- The `apm-version` input defaults to `'0.14.0'`, not to the latest release (`action.yml` of v1.10.0). Pass `latest` to get the newest APM.
- APM 0.14.0 fails on a subdirectory install with a semver range: "all probes failed (marker-file, Contents API, git ls-remote, shallow-fetch)".
- With `apm-version: latest`, the action installed APM 0.35.0, and the same install passed.
- On Linux without Homebrew, the README install is `curl -sSL https://aka.ms/apm-unix | sh`. The release assets include `apm-linux-x86_64.tar.gz`. The latest APM release on 2026-10-24 is v0.35.0.
