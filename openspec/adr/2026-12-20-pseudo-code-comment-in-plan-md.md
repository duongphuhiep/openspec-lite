# The pseudo-code rule lives in a comment of each plan.md of a coding project

Status: Accepted
Change: pseudo-code-in-plan-md

## Context

The pseudo-code practice applies only to coding projects. In a project that is not a coding project, `plan.md` holds no pseudo-code. The shipped `plan.md` template is the same for each repo, so the template cannot depend on the project type.

## Decision

When propose confirms that the repo is a coding project, propose adds the pseudo-code rule to the guidance comments of that `plan.md`. Propose writes one guidance comment right after the ID comment, with the main language and the block tag. The shipped template does not change.

Rejected an edit of each section comment, because one comment is easier to find and to delete.

## Consequences

The tasks preview and apply read the language from `plan.md`, and do not detect the language again. The plan hash ignores HTML comments, so the comment does not make a preview stale.
