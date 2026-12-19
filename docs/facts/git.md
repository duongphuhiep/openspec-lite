# Git Facts

Verified facts about git, with sources.

---

## `git grep`

- `git grep` searches only tracked files. It does not find text in a new file that is not committed or staged. `git grep --untracked` finds it. Source: a test in a temp repo, git 2.53.0, 2026-11-04.
- `git grep --untracked <word>` exits with code 1 and prints nothing when it finds no match. Source: `git grep --untracked zzqqxxnotaword123`, git 2.56.1, 2026-11-16.
- To exclude folders, use pathspecs: `git -C <root> grep --untracked -il -e <word> -- ':!openspec' ':!.claude' ':!apm_modules'`. Source: a run on 2026-11-14.

---

## Empty Folders

- Git tracks files, not folders, so git keeps no empty folder. A fresh clone of a repo with an empty folder does not have that folder. Source: Git FAQ, "Can I add empty directories?", https://git.wiki.kernel.org/index.php/GitFaq#Can_I_add_empty_directories.3F.

---

## Sparse Checkout in Cone Mode

- A sparse checkout in cone mode always includes the files at the repo root, also when the cone is a subfolder. The other root folders stay out. Source: APM 0.33.0 subdirectory installs, 2026-10-15 (see `apm.md`, "Tested Installs").
