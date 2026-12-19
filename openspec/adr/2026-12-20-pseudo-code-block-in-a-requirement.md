# Place of a pseudo-code block in a requirement and an ADR

Status: Accepted
Change: pseudo-code-in-plan-md

## Context

- 🔬 OpenSpec 1.14.2 accepts a fenced ```go-pseudo-code block in a requirement, after the SHALL sentence and before the first `#### Scenario:`. `openspec validate` passes, and `openspec archive --yes` copies the block unchanged into `openspec/specs/<capability>/spec.md`. Source: a probe in a temp repo with `openspec new change`, `openspec validate demo`, and `openspec archive demo --yes`.

## Decision

A pseudo-code block of a requirement goes after the SHALL sentence and before the first `#### Scenario:`. An ADR keeps a block in the section where the item goes: `## Context` for a fact, `## Decision` for a decision.

## Consequences

OpenSpec validates and archives this form, so a block of a promoted item reaches the main spec unchanged.
