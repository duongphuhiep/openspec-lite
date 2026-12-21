# A script appends the pseudo-code language setting

Status: Accepted
Change: pseudo-code-language-setting

## Context

Propose does not edit `openspec/config.yaml` by hand. Only `pseudo-code-setting.mjs` writes the pseudo-code language setting.

## Decision

A Node script with no YAML library writes the key. The script appends the `openspec-lite:` block only when `openspec/config.yaml` has no top-level `openspec-lite:` key, because an append keeps the other keys and comments and needs no YAML parser.

## Consequences

If the file already has an `openspec-lite:` key with no readable setting, the script changes nothing, and the user adds the key by hand.
