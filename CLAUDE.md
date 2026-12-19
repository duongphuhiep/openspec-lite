## Communication Style

Write all prose in ASD-STE100 inspired Simplified Technical Language.

- Keep procedural sentences (steps) to 20 words or fewer.
- Keep descriptive sentences to 25 words or fewer.
- Write one instruction per sentence.
- Repeat the subject in each sentence. Do not use "it" or "this" when the reader can misread them.
- Use active voice and simple tenses.
- Do not put more than 3 nouns in a row.
- Put the "If..." clause at the start of the sentence.
- Use one word for one meaning.
- Do not apply these rules to code identifiers, domain terms.
- Keep exact technical terms. Do not replace them with vague words.
- Be explicit, not short. Clarity is more important than few words.
- Apply these rules to all prose: chat replies, code comments, commit messages, and docs.

## Write Instructions as Programming Codes

Consider instructions in `SKILL.md`, `schema.yaml`, and the template comments are Programming code in Natural language.

- A file is a program.
- An ordered step is a statement. A rule is a function that the steps call.
- A term in `GLOSSARY.md` is a type. Use the same term each time, as code uses the same name.

Apply the best practices of programming:

- **Isolate each unit.** Write each bullet or paragraph so that it is correct when an agent reads only that bullet or paragraph. Do not depend on "above" or "as before".
- **Be explicit, not short.** Clarity is more important than few words. Repeat the subject in each sentence. Do not use "it" or "this" when the reader can misread them.
- **Give one job to each unit.** If a bullet does two jobs, split it into two bullets.
- **Refactor when a unit grows.** A bullet can start simple and grow complex as you add rules. Then move a rule to a separate bullet, or split the bullet by its logic.
- **Keep the nesting flat.** If a bullet has four or more sub-levels, flatten it if you can.
- **Keep the order of execution clear.** Use numbered steps for the order. Put the rules that apply at all times in a separate list, not inside a step (D235, D236).
- **Write each branch.** For each "If..." condition, say what to do. Also say what to do in the other case, when it is not obvious.
- **Name the inputs and outputs.** Say which file, section, or command output a step reads, and what it writes.
- **Keep shared blocks equal.** An agent loads one skill at a time, so a skill cannot call a block in another skill. If two skills need the same rule, write the same block in each skill. `tests/skills.test.mjs` fails if one copy differs. When you edit one copy, edit each other copy (D237).
- **Remove dead code.** If a rule no longer applies, delete it. Do not keep it as history. `docs/decisions-archive.md` and git keep the history.

## Project Files and Source of Truth

| File | Purpose | Source of truth for |
| --- | --- | --- |
| `package/skills/*/SKILL.md`, `schema.yaml`, `templates/plan.md` | The skills, the schema, and the template | The exact rules that the agent follows |
| `docs/design.md` | Architecture, invariants, layout, delivery, tests, and a map of where each rule lives | How the parts fit. Read it first when you implement. |
| `docs/decisions.md` | The active decisions, one bullet each, with the reason | Why a rule exists |
| `docs/decisions-archive.md` | The full append-only log up to D358. Do not edit it. | The history of a decision |
| `docs/facts/<tool>.md` | Verified facts about external tools, with sources, one file for each tool. Other projects can use them. | How external tools behave |
| `GLOSSARY.md` | Glossary of project terms | What each term means |
| `.scenario-runs/<run>/defects.md` | The triaged defects of one scenario run: scenario, description, cause, action, and priority. Git does not track `.scenario-runs/`. | What is left to fix or decide after the run |
| `docs/test-scenarios.md` | Agent test scenarios that we run by hand before each release | What a good result is for the end user |
| `README.md` | User-facing overview and lifecycle | Nothing. It summarizes the files above. |

Rules:

- Do not copy a rule of a skill into `design.md`. `design.md` names the file that holds the rule.
- If a skill and `design.md` disagree on a rule, the skill is correct. Fix `design.md`.
- If `design.md` and `decisions.md` disagree, `design.md` is correct. Fix `decisions.md`.
- `decisions.md` holds only the active decisions. If a decision changes, edit its bullet in place. If a decision no longer applies, delete its bullet. Git keeps the old text.
- When you make a new decision, add a bullet with the next free ID (D359 and up) under its topic. Give the rule and the reason in 1 or 2 sentences each.
- A decision bullet records a rule and its reason. Do not add a bullet that only lists fixes. The commit message lists the fixes.
- If a change to the architecture, the invariants, or the rule map comes with a decision, update `design.md` in the same commit.
- When you find a new fact about OpenSpec or another tool, add it to the `docs/facts/<tool>.md` file of the tool, with its source. If no file matches, use `docs/facts/other.md`.
- Use the terms in `GLOSSARY.md`. Do not use the words in its _Avoid_ lists.

## Writing Test Scenarios

`docs/test-scenarios.md` holds the agent test scenarios. We run them by hand, or headless, before each release.

When you write a new scenario or refine an existing one:

- Write the expected result that is best for the end user. Find the most logical and useful result first.
- Do not copy the current skill behavior into the expected result. Question the skill. If the skill does something that does not help the user, write the better result.
- A scenario can fail on the current skills. That is correct when the skill is wrong. Then record the gap in the `defects.md` of the run, or fix the skill with a new decision.

## After Each Review, Grilling Round, or Scenario Run

After every grilling round, review round, or test scenario run, you MUST do both steps:

1. Record each new or changed decision in `docs/decisions.md`. If the round changed no rule, add no bullet.
2. Record all facts discovered about OpenSpec, apm, or other tools in the `docs/facts/<tool>.md` files, with their sources.

Do not mark the work complete until both files are updated.
