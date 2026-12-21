# The pseudo-code language setting is a namespaced key in openspec/config.yaml

Status: Accepted
Change: pseudo-code-language-setting

## Context

The user reads and edits the pseudo-code of `plan.md`, so the pseudo-code language is the language that the user knows best. That language is not always the language of the repo, and a change can touch more than one language. OpenSpec 1.14.2 ignores an unknown top-level key in `openspec/config.yaml` with no warning, and still returns `context` from the same file (`docs/facts/openspec.md`).

## Decision

The setting is the top-level key `openspec-lite:` with `pseudo-code-language` in `openspec/config.yaml`, because the user already knows that file, and openspec-lite already writes the archive guidance there.

```javascript-pseudo-code
// propose, before it fills plan.md; no question about the language
// a failed script, or another output line: go on, and show the command and the error text in the summary
const setting = run("pseudo-code-setting.mjs")   // the key openspec-lite.pseudo-code-language

if (failed(setting)) {
  addNoPseudoCodeComment()
} else if (setting === "none") {
  addNoPseudoCodeComment()
} else if (setting) {
  addPseudoCodeComment(setting)      // the comment pins the language of this plan
} else {
  const { language, share } = run("project-language.mjs")   // see the ADR 2026-12-21-default-pseudo-code-language-from-project-language-mjs.md
  if (failed(language)) {
    addNoPseudoCodeComment()         // only the error in the summary
  } else if (!language) {
    addNoPseudoCodeComment()         // write no setting; a later run sets it after code exists
    tellUser(noLanguageNote())       // how to set the key to get pseudo-code
  } else {
    const write = run("pseudo-code-setting.mjs", language)   // a script writes the key, never the LLM
    if (write === "written") {
      tellUserOnce(fixedMessage(language, share, "openspec/config.yaml"))
    } else if (write === "skipped") {  // an openspec-lite: key with no readable value, or a YAML document end line
      tellUser(skippedNote(language))  // no write; the note gives the reason and the block form of the key
    }                                  // a failed write: only the error in the summary
    addPseudoCodeComment(language)     // in each case of the write
  }
}
```

## Consequences

A later change of the setting does not change old plans, because the pseudo-code comment of each `plan.md` pins its language.
