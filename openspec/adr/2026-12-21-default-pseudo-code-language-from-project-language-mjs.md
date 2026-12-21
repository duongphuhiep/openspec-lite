# The default pseudo-code language comes from project-language.mjs

Status: Accepted
Change: pseudo-code-language-setting

## Context

If the setting is missing, propose needs a default language with no question to the user.

## Decision

The default is the top programming language of the repo from `project-language.mjs`: `git ls-files`, skip the vendored, generated, and tool files, honor the `linguist-*` overrides of `.gitattributes` with `git check-attr`, map file extensions to languages, count only programming languages, and sum the bytes per language, as GitHub Linguist does.

```javascript-pseudo-code
// project-language.mjs: Node only, no dependency, no network
const files = gitLsFiles()   // a failed git command: return null
  .filter(f => !isVendored(f) && !isGenerated(f) && !isToolFile(f))   // honors linguist-* of .gitattributes (git check-attr)

function bytesPerLanguage(countAmbiguous) {
  const total = {}
  for (const file of files) {
    const candidates = languagesOf(file)            // linguist-language override, else the extension map
    const language = candidates.length === 1 ? candidates[0] : countAmbiguous(candidates)
    if (!language || !isProgrammingLanguage(language)) continue
    total[language] = (total[language] ?? 0) + sizeInBytes(file)
  }
  return total
}

// run 1: do not count an ambiguous extension, for example .h or .m
const ranking = rankByBytes(bytesPerLanguage(() => null))   // the most popular language first; an exact tie in alphabetic order

// run 2: count an ambiguous extension as the most popular language of run 1 that is one of its candidates,
// for example .h as C when C is the first match; if no language of run 1 matches, count the first candidate
const result = topLanguage(bytesPerLanguage(candidates =>
  ranking.find(language => candidates.includes(language)) ?? candidates[0]))

// take the top language, also when two languages are close in the byte share
return result   // null when the repo has no programming language, or when git fails
```

Rejected a check for an installed Linguist, enry, tokei, scc, or cloc, because few users have one and each needs its own output parser. Rejected `npx linguist-js`, because it needs the network and installs code at run time. Rejected the GitHub languages API, because it needs a GitHub remote, `gh`, and pushed code.

## Consequences

The script has no dependency outside Node and git, and needs no network.
