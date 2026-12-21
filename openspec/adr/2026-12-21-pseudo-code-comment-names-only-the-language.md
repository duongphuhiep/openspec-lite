# The pseudo-code comment names only the language

Status: Accepted
Change: pseudo-code-language-setting

## Context

The old pseudo-code comment started with "this is a <language> project". With the pseudo-code language setting, the language of the user can differ from the language of the repo.

## Decision

The pseudo-code comment starts with "write the pseudo-code in <language>", because the old text then states a false fact.

Rejected a comment that names `openspec/config.yaml` as the source, because the comment pins the language of the plan, and when propose cannot write the setting, the language does not come from `openspec/config.yaml`.

## Consequences

Old plans with the old comment still work, because the skills read the language that the comment names.
