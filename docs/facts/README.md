# Facts About External Tools

This folder holds verified facts about external tools, with their sources. The facts do not depend on openspec-lite, so other projects can use them.

| File | Tool |
| --- | --- |
| `openspec.md` | OpenSpec CLI (`@fission-ai/openspec`) |
| `apm.md` | Microsoft APM |
| `claude-cli.md` | Claude Code CLI, and observations of Claude models in it |
| `agent-skills.md` | Agent Skills spec, skill harnesses, skillpm, skill evaluation tools |
| `git.md` | git |
| `node.md` | Node.js |
| `other.md` | Other tools: markdown-it, Chrome, `gh`, the macOS shell, ADR guidance |

Rules:

- Put each fact in the file of its tool. If no file matches, put the fact in `other.md`.
- If a tool gets many facts in `other.md`, move them to a new `<tool>.md` file, and add the file to the table.
- Give each fact its source: a file and line, a URL, or a test with the tool version and the date.
- Do not record test results of openspec-lite skills here. The `defects.md` of a scenario run holds them.
