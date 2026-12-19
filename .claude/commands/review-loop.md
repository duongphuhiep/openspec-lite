---
description: Review a commit range in rounds with 3 fresh reviewer agents, fix the remarks, and commit each round, until a round has fewer than 3 remarks.
argument-hint: "[commitStart] [commitEnd] — default: origin/main local"
---

Loop this review process 10 times, or until a round has fewer than 4 remarks.

## Inputs

- `commitStart`: the first word of `$ARGUMENTS`. If `$ARGUMENTS` is empty, use `origin/main`.
- `commitEnd`: the second word of `$ARGUMENTS`. If it is missing, use `local`: the commits after `commitStart` and the uncommitted changes.
- If `origin/main` already holds some commits of the feature under review, ask me for the commit before the feature, and use it as `commitStart`.
- Find the intent of the change: the commit messages of the range, the decisions in `docs/decisions.md` that the commits name, and `docs/design.md`. If a decision is not in `docs/decisions.md`, search `docs/decisions-archive.md`.

## Rules for each round

- Start each round with 3 new reviewer agents. Give them no context from earlier rounds, because they must also review the fixes of earlier rounds.
- Start the 3 agents in one message, so that they run at the same time.
- Do not fix anything before all 3 agents report.
- The agents do not edit repo files. They can use scratch folders from `mktemp -d`.
- Do not review a file that I changed and did not commit, unless I ask. Leave the file out of the commit.

## The 3 reviewer agents

Give each agent: the range, the intent sources, the `CLAUDE.md` rules, and this command for exact line numbers (inspired by `/dakubo-review-commit-range`, but do not use that skill):

```sh
git diff <commitStart>...<commitEnd> -- <paths> | delta --line-numbers --no-gitconfig --paging=never | awk '{gsub(/\x1b\[[0-9;]*[mKJ]/, ""); print}'
```

For `commitEnd` = `local`, use `git diff <commitStart> -- <paths>`.

Tell each agent to read the full current files, not only the diff, to run the tests once, and to report only remarks that it checked against the current files.

1. **Code agent**: the code and the instruction files that the range changes (in this repo: `package/skills/*/SKILL.md`, the scripts, and their tests). It looks for logic gaps, missing or contradictory branches, text that an agent can misread, a mismatch with the invariants of `docs/design.md`, shared blocks that differ, and test gaps.
2. **Docs agent**: the schema, the design, the decisions, the scenarios, README, and GLOSSARY (in this repo: `schema.yaml`, `docs/design.md`, `docs/decisions.md`, `docs/test-scenarios.md`, `README.md`, `GLOSSARY.md`). It looks for contradictions between the files, scenarios that fail on a correct result or pass on a wrong result, start states that cannot work, a decision bullet that no longer matches the skills, and a rule map in `docs/design.md` that names the wrong file.
3. **Flow agent**: end-to-end flows of the feature. It follows the text literally as an agent, and runs the real CLI and scripts in scratch folders. For each flow, it checks what the user sees, which files change, and whether the agent can get stuck or take a wrong branch.

Each agent returns a table: `| # | Severity | Category | Location (file:line) | Message |`. Each message gives the defect, a concrete failure scenario, and a fix. After the table, the agent lists what it checked and found correct.

## Process for each remark

1. Merge the duplicates of the 3 reports.
2. Confirm that the remark is accurate, and not overstated or understated. If two agents disagree on a fact, check the fact yourself with a run.
3. Confirm that the category matches the remark, and is not overstated or understated.
4. Give the remark a priority: "MUST FIX", "Should-fix", "Nice-to-fix", or "Nitpick".
5. Plan the fix, and make a recommendation.
6. If the fix needs a choice, and no option is a clear winner, stop and ask me. Give the options, with your recommendation first. Record my decision in the review report.
7. Fix the remark.

## End of each round

1. Run the tests. Do not commit if a test fails.
2. If a fix makes a new rule or changes a rule, add or edit its bullet in `docs/decisions.md`, with the reason. If a fix only corrects text, add no bullet.
3. If a fix changes a decision bullet, edit the bullet in place. If a fix ends a decision, delete its bullet.
4. If a fix changes the architecture, an invariant, or the rule map, update `docs/design.md` in the same commit.
5. Record each new fact about an external tool in the matching `docs/facts/<tool>.md` file, with its source.
6. Write the review report: `.review-reports/review_<YYYYMMDDHHMMSS>_<model>_<commitStart>-<commitEnd>_round<n>.md`. Start with the range, the reviewers, the counts, and each user decision. Then give one block for each remark:

   ```
   #: <n>
   Category: <category> (confirmed)
   Priority: <priority>
   Message: <defect and failure>
   Fix: <what changed, with the decision item>
   Location: <file:line>
   ────────────────────────────────────────
   ```

7. Commit the fixes of the round: `fix the remarks of review round <r> of <feature>`. The commit body lists the fixes, the counts (raw remarks, remarks after the merge, fixed, rejected), each user decision, and the IDs of each added or edited decision.
8. Tell me the result of the round in a few lines. Then start the next round.

## Stop

- Stop when a round has fewer than 3 remarks after the merge, or after round 10.
- At the stop, give me the number of remarks of each round and the commit of each round.
