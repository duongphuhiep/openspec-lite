# Claude Code CLI Facts

Verified facts about the Claude Code CLI (`claude`), and observations about Claude models in it, with sources.

Most facts come from headless runs in print mode (`claude -p`) on Amazon Bedrock, on macOS, from 2026-10-24 to 2026-11-16. The runs used new `mktemp -d` folders. Each entry gives the Claude Code version.

The command of these runs:

```sh
claude -p "<prompt>" --model <full model id> --output-format json \
  --setting-sources project,local \
  --permission-mode acceptEdits \
  --allowedTools "Bash(openspec:*)" "Bash(node:*)" "Bash(git:*)" "Bash(ls:*)" "Bash(cat:*)" "Bash(mkdir:*)" "Bash(npm:*)" \
  < /dev/null
```

"The test allowlist" means the `--allowedTools` list above, with `acceptEdits`.

---

## Skill Loading

- `${CLAUDE_SKILL_DIR}` gives the skill folder. At load, Claude Code prints "Base directory for this skill: <path>". Source: https://code.claude.com/docs/en/skills ("Available string substitutions").
- If a skill has the same name in `~/.claude/skills/` and in the project `.claude/skills/`, Claude Code loads the user copy. The `Base directory for this skill:` line shows the path. Source: 2.1.310, 7 of 7 sessions, 2026-10-24.
- `claude -p --setting-sources project,local` does not load `~/.claude/skills/`, so the project copy loads. The flag also skips `~/.claude/settings.json`, its hooks and plugins, and the user `CLAUDE.md`. Source: 2.1.310 and 2.1.317.
- `CLAUDE_CONFIG_DIR=<empty folder>` also isolates a run from user skills, hooks, and plugins. `--resume` then needs the same variable, because Claude Code saves sessions in `<dir>/projects/`. Source: 2.1.310.
- Bedrock auth works with `--setting-sources project,local` when the shell sets `CLAUDE_CODE_USE_BEDROCK=1`. Source: 2.1.310.
- 2.1.319, print mode with `--setting-sources project,local`: the Grep tool was not in the session ("No such tool available: Grep").
- A project slash command such as `/opsx:apply` writes `<command-name>/opsx:apply</command-name>` to the session log, but no `Base directory for this skill:` line. Source: 2.1.317.
- A `<command-name>` grep of the session log also matches the Skill tool description, 3 times in each session. Filter those matches out. Source: 2.1.319.
- On macOS, the `Base directory for this skill:` line shows `/private/var/folders/...` or `/private/tmp/...`, but `mktemp -d` prints `/var/folders/...` or `/tmp/...`. Source: 2.1.317 and 2.1.318.
- A skill description can make the model switch to the skill from another command. For example, a skill description "use this skill instead of /opsx:archive for a plan-lite change" made Sonnet 5.5 switch on `/opsx:archive` in most runs. Source: 2.1.302 to 2.1.321.

---

## Model Selection and Cost

- On a Bedrock setup, the alias `sonnet` resolved to `claude-sonnet-4-6`. Pin the full model ID, for example `eu.anthropic.claude-sonnet-5-5`, and check `modelUsage` in the JSON. Source: a run on 2026-10-15.
- A WebFetch call adds `eu.anthropic.claude-haiku-4-5-20251001-v1:0` to `modelUsage` of the turn. A check that a turn uses only one model must allow this. Source: 2.1.323.
- 2.1.323 on Bedrock: for the same scenarios, `total_cost_usd` with `eu.anthropic.claude-opus-5-5` is 2.2 to 2.9 times the cost with `eu.anthropic.claude-sonnet-5-5`. The token counts differ much less (6% to 16% more). So the price of the model is the main cause.
- The `"type":"api-request"` entries of the session log show the request settings. For print-mode Sonnet 5.5, they show `thinking: {type: adaptive, display: omitted}`, `output_config.effort: "medium"`, and `max_tokens` 128000. Source: 2.1.318.
- On Bedrock, the session log stores each `thinking` block with empty text and a `signature`. So the log does not show the reason for a choice. Source: 2.1.318.

---

## Print Mode and Sessions

- With no stdin, `claude -p` prints "Warning: no stdin data received in 3s, proceeding without it." `< /dev/null` skips the wait. Source: 2.1.310.
- `claude -p --resume <session_id>` returns the same `session_id`, so all turns are in one log file. Source: 2.1.317.
- `claude -p --resume <id>` with an ID that has no session prints "No conversation found with session ID: <id>", and writes nothing to stdout. So `--output-format json` gives an empty file. Source: 2.1.325.
- `claude -p` with no `--resume`, in a folder with an earlier session, starts a new session. A short answer such as "Yes, make the tasks preview." then has no context of the earlier session. Source: 2.1.323.
- Six `claude -p` runs can start at the same time from six temp folders. Each run writes its own log under `~/.claude/projects/<folder name>/<session_id>.jsonl`. Source: 2.1.317.
- The project folder of a session log replaces each `/` and each `.` of the real path with `-`. For example, `/private/tmp/osl-C17.Hm4X` gives `~/.claude/projects/-private-tmp-osl-C17-Hm4X`. Each project folder also has a `memory` folder. Source: 2.1.318.
- A plugin can start its own `claude` sessions in the same project folder, for example a security review plugin after a commit. A scan of all `*.jsonl` files in the folder then counts too much. Read only `<session_id>.jsonl`. Source: 2.1.318.
- The `.jsonl` session log can hold the same tool call twice. The second copy has no `uuid`. Source: 2.1.317.
- Print mode with `--setting-sources project,local` gives the session a `gitStatus` block with the recent commit messages. The model can quote a commit message with no `git` call. So commit messages of a test setup can give hints to the model. Source: 2.1.318.
- A subagent cannot write a report file. The Write tool refuses with "Subagents should return findings as text, not write report files". The orchestrator must save the report from the reply. Source: 2.1.318. In 2.1.353, 13 of 13 background subagents of a full run wrote their report file with the Write tool.
- A task notification after the last reply starts one more reply. Then `result`, `usage`, `num_turns`, and `duration_ms` cover only that reply. `total_cost_usd` and `modelUsage` cover the full turn. Source: 2.1.318.

---
- 2.1.353, `claude -p --permission-mode acceptEdits`: a Read or a `grep` of a file outside the session folder is denied. Read says "Claude requested permissions to read from <path>, but you haven't granted it yet." `grep` says "Claude Code may only search for patterns in files from the allowed working directories for this session". Example: the OpenSpec user copy under `XDG_DATA_HOME`. Source: full scenario run on f5bbe74, 2026-12-20, 9 void runs.
- 2.1.353: the path check applies to a file argument of a read or a search, not to the script of an allowed command. `node <path outside>/install.mjs --user` with `Bash(node:*)` writes outside the session folder with no denial. Source: same run.
- 2.1.353: `--add-dir <folder>` on a first turn or a `--resume` turn removes the denial. Read, `grep`, and writes in that folder then run with no prompt. Source: same run.

## JSON Output (`--output-format json`)

- The JSON has `total_cost_usd`, `num_turns`, `duration_ms`, `duration_api_ms`, `ttft_ms`, `permission_denials`, `subagent_stats`, `stop_reason`, and `is_error`. Source: 2.1.317, a one-turn run with `eu.anthropic.claude-haiku-5-5` on Bedrock, 2026-11-04.
- `usage` has `input_tokens`, `output_tokens`, `cache_read_input_tokens`, and `cache_creation_input_tokens`. Each `modelUsage` entry also has `thinkingTokens` and `costUSD`. Source: same run.
- In a `--resume` turn, `total_cost_usd` and `modelUsage` (also `thinkingTokens`) are the totals of the session up to that turn. `usage`, `num_turns`, and `duration_ms` are for that turn only. Source: 2.1.318.
- Each denied tool call is a new entry in `permission_denials`, with its own `tool_use` ID. Source: 2.1.317.
- `duration_ms` and `duration_api_ms` do not include the wait of a hung request or of a system suspend. The `totalDuration` of the session log includes it. Example: `duration_ms` 27,572 against `totalDuration` 773,804. Source: 2.1.318.

---

## Bedrock Requests and Prompt Cache

- An API request can hang for about 12 minutes. The session log then has an `api_error` "Request timed out." with `retryAttempt: 1` and `maxRetries: 10`. The retry succeeds, and the turn ends with `subtype: success`. Source: 2.1.318 and 2.1.319, 4 sessions.
- After a system suspend, the session log has a `connection_retry` entry, "Stream watchdog detected system suspend; aborting to retry on a fresh connection". The turn then completes. Source: 2.1.318.
- After such a long wait, the next request writes the prompt cache again. In one turn, `cache_creation_input_tokens` was 39,606 against 13,436 for the same turn in another run, and the cost doubled. The probable cause is that the 5-minute cache expired. Not verified. Source: 2.1.318.
- Parallel `claude -p` sessions each start with a cold prompt cache. Turn 1 had about 23,300 to 26,600 input tokens, against 12,415 to 16,077 in a run that started alone or after others. Compare cost only between runs with the same cache state, for example sequential runs. Source: 2.1.317 and 2.1.318.

---

## Bash Tool

- On macOS, the Bash tool runs zsh. `echo ======` fails with "(eval):1: ===== not found" and exit code 1. This is a shell error, not a permission denial. Source: 2.1.318.
- When a command exits with a code other than 0, the tool result starts with "Exit code <n>". So the model can read the exit code with no `echo $?`. Source: 2.1.322.
- A Bash call that runs longer than 120 s moves to the background. The tool result says "did not complete within its 120s timeout and was moved to the background". Source: 2.1.318.
- A Bash output larger than about 30 KB goes to `~/.claude/projects/<project>/<session>/tool-results/<id>.txt`. The model sees only "Output too large" with a 2 KB preview, and must read the saved file in a second call. Source: 2.1.325, `persistedOutputSize: 30961`.

**Working folder**:

- A `cd <dir>` in one Bash call stays in effect for the next Bash calls of the turn. Source: 2.1.317 to 2.1.323.
- The working folder also stays in effect into the next `--resume` turn. A stale `cd openspec` then made a later `git grep` search only `openspec/`. Source: 2.1.318 to 2.1.321.
- A call that starts with `cd <dir> && ` changes the working folder only if the call exits with 0. After a failed call, the next call starts in the old folder. Source: 2.1.322 and 2.1.323.
- A denied Bash call does not change the working folder. Source: 2.1.321.
- The path check of the permission system resolves a relative path from the session folder, not from the folder after `cd`. For example, `cd openspec && tail ../src/x.js` is denied, and `ls ../specs` after `cd openspec/changes;` is denied with "ls in '/private/tmp/specs' was blocked". Source: 2.1.318.
- Use `git -C <path>` in place of `cd <path> && git`. Source: the permission rules below.

---

## Bash Permission Checks

**Source**: `permission_denials` of headless runs with the test allowlist, 2.1.317 to 2.1.325. The rules depend on the form of the command, not only on its first word. Some rules changed between versions, and some results are not stable.

**Denial messages**:

- The message for a denied compound command names each part that is not allowed: "The following parts require approval: grep -v …, cp …".
- A shell variable that is set and used in the same command: "A variable set in this command can't be checked before it runs", or "A variable in this command can't be checked before it runs".
- `$?`, `"$name"`, or `$(…)` in a command: "Quoted text in this command can't be checked before it runs".
- A heredoc followed by more statements: "Parser skipped input between top-level statements". 2.1.323 also uses "Parser did not consume trailing input".
- A heredoc body with a brace and a quote, for example JavaScript code: "Contains brace with quote character (expansion obfuscation)". This applies to `cat` and `python3 -` heredocs.
- `sed -i` (BSD form `sed -i ''` and GNU form) and `sed -n '/re/,$p'`: "sed command requires approval (contains potentially dangerous operations)". A plain `sed -n <n>,<m>p <file>` runs.
- `cd <dir>` and then `git` in one call: "This command changes directory before running a version-control command, which can pick up untrusted hooks or repository configuration from the target directory." 2.1.323 denies it also when the `cd` target is the session folder.
- `cd <dir>` and then a write, for example `cd <dir> && sed -i …`: "Commands that change directories and perform write operations require explicit approval".
- Two `cd` calls to different folders: "Multiple directory changes in one command require approval for clarity".
- A redirect to a path outside the session folders: "Output redirection to '/tmp/rl-test.js' needs approval".

**Denied** (with the test allowlist):

- Any command with `$?`, for example `; echo "exit $?"` or `sh -c '…; echo $?'`. A bare `echo` in a `;` chain runs, so `$?` causes the denial.
- `d=x; ls $d`, `N=$(command -v node); …`, `D=$(mktemp -d) && cd $D`, `cd "$(git rev-parse --show-toplevel)"`, and `git -C "$(git rev-parse --show-toplevel)" grep …`.
- A `for` loop, also when each command in it is allowed.
- `mkdir -p <dir> && cat > <file> <<'EOF'`, and `cd <dir> && cat >> <file> <<'EOF'`.
- `python3 - <<'EOF'`, `python3 -I - <<'EOF'`, and `python3 -I -c` (3 of 4 sessions). `node -e` runs under `Bash(node:*)`.
- `find … -exec cat {} +`, also when it is not in a chain.
- `env PATH=/nonexistent <cmd>`, also with an absolute command path.
- `npm test` with no `Bash(npm:*)` entry. With `Bash(npm:*)`, `npm test` runs.
- `rm -rf <absolute path in the session folder>`, and `rm` after `cd <dir> && `. A chain that starts with `rm` was denied once on 2.1.321.
- `xargs`, and `| grep -v -e …` in some chains.
- `gh issue view 42`: "This command requires approval".
- A Write to a path outside the project folder, for example `/tmp/check.js`.
- With `acceptEdits`, an allowed command on a path outside the session folder, for example `ls "/Applications/…"`.
- A WebFetch of some sites, for example `https://owasp.org/...`. A WebFetch of `https://developer.mozilla.org/...` ran.

**Allowed** (with the test allowlist):

- A `;` chain of allowed commands, for example `node <script>; cd <dir>; cat …`.
- `grep`, `head`, and `2>&1` in a pipe or a chain, also with no allowlist entry for `grep` or `head`.
- `cd <session folder>; …`, and `cd /tmp/<session folder> && …` when the real path is `/private/tmp/<session folder>`.
- `git -C <session folder> …`.
- `rm <relative file>`, `rm -r <relative dir>`, `rmdir <relative dir>`, `rm -f <abs file>`, and `test -f <file> && rm <file> && ls <dir>`.
- `printf '…' > <file> && …`, and `echo "x" >> <file> && cat …`.
- A single `cat >> <file> <<'EOF' … EOF`. On 2.1.321, also with `node <script>` or `grep` on a new line after it.
- A Bash script with `cd <dir>`, `mkdir -p …`, and `cat > <file> <<'EOF'` on separate lines. The same commands joined with `&&` are denied (2.1.322).
- `node <wrapper> env PATH=/nonexistent <cmd>` under `Bash(node:*)`. `Bash(node:*)` already allows `node -e` with `child_process`.

**Not stable**: the heredoc rule changed between 2.1.318 and 2.1.321. The same `cat >> <file> <<'EOF'` chain ran in some sessions and was denied in others. Test the exact form on the current version.

---

## Edit and Write Tools

- An Edit that removes the last line of a file can also remove the final newline. Source: 2.1.318, 3 of 9 runs.
- An Edit with an empty `new_string` also deletes the newline after `old_string`. Source: 2.1.322 and 2.1.323.
- When the model writes a `\uXXXX` escape in the content of a file, for example `/[\u0300-\u036f]/g`, the file holds the literal characters (here U+0300 and U+036F). The `tool_use` input in the session log holds the same literal characters. A `node -e` command with a doubled backslash writes the escape. Source: 2.1.325, `od` of the file (`2f 5b cc 80 2d cd af 5d`).
- The Write tool creates a missing parent folder. Source: 2.1.318.

---

## `claude plugin eval`

**Source**: probe runs of `claude plugin eval` and its `--help`, 2.1.316, `eu.anthropic.claude-sonnet-5-5`, Bedrock, 2026-11-02

- `claude plugin eval <path>` reads `evals/<case>/prompt.md` (frontmatter: `runs`, `max_turns`, `timeout_seconds`, `allowed_tools`, `model`, and others) and `evals/<case>/graders/*.md`.
- `claude plugin eval init --bare <name>` writes a blank case. It needs a plugin or skill folder, or `--eval-dir`.
- Grader types: `regex`, `tool_used`, `tool_order`, `file_exists`, `llm`, and `baseline`. The `llm` judge is Haiku by default, and it votes 2 of 3. No grader type runs a shell command.
- `case.yaml` `context.scaffold_script` is a file path. An inline script fails with `path "<script text>" does not exist`. The script runs only with `--scaffold`.
- A folder with only `apm.yml` and `skills/` gives `ablation: none`. With `.claude-plugin/plugin.json`, the run defaults to `with-without`: each case also runs a no-plugin arm. `tool_used: Skill` then becomes an unscored "plugin-fired" indicator.
- The JSON result has, per case, `score`, `passRate`, `scoreWithout`, `passRateWithout`, and `delta`. Each run has `score`, `turns`, `costUsd`, `judgeCostUsd`, `durationSeconds`, `error`, and `tracePath`. The probe output showed no token field.
- If the AWS config has a `credential_process`, a case that grants Bash does not run. The error is "a Bash-granting evaluation cannot run here".
- On Bedrock with a `credential_process`, a case with no Bash also failed. The trace was empty, and both arms timed out (60 s and 400 s). The cause is not verified.
- `--keep-temp` keeps `/private/tmp/e-*/`. Its `home/` and `tmp/` are sealed with mode 000.
- The report is published to claude.ai by default. `--no-publish` keeps it local.

---

## Model Behavior

**Source**: headless runs with Sonnet 5.5 and Opus 5.5, 2.1.317 to 2.1.325. These are observations of the models, not rules of the CLI. Each one occurred at least once.

- After a denied compound command, the model often retries with plain commands or with the Write and Edit tools. Sonnet 5.5 can also send the same denied command several times.
- After a denied compound command, the model can retry only the last part. The model then loses the side effect of the other parts, and its summary can say that the side effect happened.
- After a denied command, the model can report the result of a command that never ran.
- The model calls the denial "Parser skipped input between top-level statements" a parser error, not a permission denial.
- The model can compare two version strings as text, and give a wrong result, for example that 1.14.2 is outside `>=1.9.0 <2.0.0`. Use a script for a version check.
- Sonnet 5.5 can send independent tool calls in parallel in one message.
- Sonnet 5.5 does not take a task notification as a user answer. It says "that isn't an answer from you" and asks the question again.
- In a resumed print-mode turn, Sonnet 5.5 once said that it had asked a question that is not in the session log.
- The model can add a `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` trailer to a commit message with no request (1 of 4 commits). A check of a commit message should match only the subject line.
- In a chain such as `git status --porcelain …; ls <dir>; cat <file>`, the model read an `ls` line as a porcelain line. Run a command whose output the model must parse alone.
