# Other Facts

Verified facts about tools that have no file of their own in `docs/facts/`, with sources.

---

## Markdown Lists (markdown-it)

- An unindented line inside a nested numbered list ends the list. markdown-it rendered the bullets after the line as a code block (`<pre><code>`), and restarted the outer list with `<ol start="3">`. If you indent the line to the content column of its list item, the list renders correctly. Source: a test with markdown-it on Node 24.13.0, 2026-10-15.

---

## Google Chrome: ES Modules From `file://`

- A page at a `file://` URL with `<script type="module">import {v} from "./m.js"</script>` does not load `m.js`. The console says "Access to script at 'file:///…/m.js' from origin 'null' has been blocked by CORS policy: Cross origin requests are only supported for protocol schemes: … http, https …". So a page that imports ES modules needs an HTTP server. Source: Google Chrome 157.0.8103.51 headless, a test in a temp folder, 2026-11-13.

---

## GitHub CLI (`gh`)

- `gh workflow run <file>.yml` with a login that has no admin rights on the repo failed with "HTTP 403: Must have admin rights to Repository". Use a login with admin rights, or the Actions tab. Source: a run on 2026-11-08.

---

## macOS Shell on This Machine

- The Claude Code Bash tool on this machine runs `grep` as `ugrep`. A missing file gives "ugrep: warning: ..." and exit code 2. A step that reads the exit code of a `grep` call can see 2, not 1. Source: Claude Code Bash tool, 2026-11-13.
- `grep` (ugrep 7.8.4) exits with code 1 when it finds no match. Source: `grep zzqq <file>`, 2026-11-16.
- zsh fails on `echo ======` with "(eval):1: ===== not found", because `=word` is a zsh filename expansion. Source: Claude Code Bash tool, 2026-11-05.

---

## ADR Guidance: Old ADRs

**Source**: `https://github.com/architecture-decision-record/architecture-decision-record` README, "Suggestions for writing good ADRs", read 2026-10-21

- The README says: "Don't alter existing information in an ADR. Instead, amend the ADR by adding new information, or supersede the ADR by creating a new ADR."
- The README also says: "In practice, mutability has worked better for our teams." Those teams add new information to the existing ADR, with a date stamp.
- The README does not list status values such as Proposed, Accepted, Superseded, or Deprecated.

---

## GitHub Linguist: Language Stats

- Linguist computes the language percentages of a repo from the bytes of code of each language. Source: https://github.com/github-linguist/linguist/blob/main/docs/how-linguist-works.md, read 2026-12-21.
- Linguist excludes binary data, vendored code, generated code, documentation, and the `data` and `prose` languages, for example SQL and Markdown. Source: the same page.
- The `.gitattributes` attributes `linguist-vendored`, `linguist-generated`, and `linguist-documentation` exclude a file from the stats. `-linguist-vendored` un-vendors a path that Linguist vendors by default, for example `jquery.js -linguist-vendored`. `linguist-language=<name>` classifies the file as `<name>` in the stats. Source: https://github.com/github-linguist/linguist/blob/main/docs/overrides.md, read 2026-12-21.
- The 2 pages do not say how Linguist counts symlinks and submodules.
- `vendor.yml` of Linguist marks as vendored, among others: `(3rd|[Tt]hird)[-_]?[Pp]arty/`, `(^|/)[Ee]xtern(als?)?/`, `^deps/`, `(^|/)[Vv]+endor/`, `(^|/)node_modules/`, and `(^|/)dist/`. Source: https://github.com/github-linguist/linguist/blob/main/lib/linguist/vendor.yml, read 2026-12-21.
- `documentation.yml` of Linguist marks as documentation, among others: `^[Dd]ocs?/`, `(^|/)[Dd]ocumentation/`, `^[Mm]an/`, `^[Ee]xamples/`, `^[Dd]emos?/`, and `^[Ss]amples?/`. A `^` pattern matches only the first folder of the path. Source: https://github.com/github-linguist/linguist/blob/main/lib/linguist/documentation.yml, read 2026-12-21.
