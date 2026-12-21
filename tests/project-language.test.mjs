import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const tmpRoot = mkdtempSync(join(tmpdir(), "openspec-lite-test-"));
after(() => rmSync(tmpRoot, { recursive: true, force: true }));

const script = fileURLToPath(new URL("../package/skills/openspec-lite-schema/assets/plan-lite/project-language.mjs", import.meta.url));
let n = 0;
const run = (cwd) => spawnSync(process.execPath, [script], { cwd, encoding: "utf8" }).stdout;

// A git repo with the files of `files` ({ path: size or text }), each file added to the index.
function repo(files, untracked = {}) {
  const dir = join(tmpRoot, `r${n++}`);
  mkdirSync(dir);
  spawnSync("git", ["init", "-q"], { cwd: dir });
  const write = (set) => {
    for (const [path, body] of Object.entries(set)) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), typeof body === "number" ? "x".repeat(body) : body);
    }
  };
  write(files);
  spawnSync("git", ["add", "-A"], { cwd: dir });
  write(untracked);
  return dir;
}

test("a JavaScript repo gives JavaScript 100%", () => {
  assert.equal(run(repo({ "a.js": 10, "lib/b.mjs": 30, "README.md": 500 })), "language: JavaScript 100%\n");
});

test("the share is the rounded percent of the counted bytes", () => {
  assert.equal(run(repo({ "a.go": 200, "b.ts": 100 })), "language: Go 67%\n");
});

test("a repo with only .md and .json files gives none", () => {
  assert.equal(run(repo({ "README.md": 10, "data.json": 10 })), "language: none\n");
});

test("a folder with no git repo gives none", () => {
  const dir = mkdtempSync(join(tmpdir(), "openspec-lite-nogit-"));
  try {
    writeFileSync(join(dir, "a.js"), "x");
    assert.equal(run(dir), "language: none\n");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a .h file counts as C when run 1 gives C", () => {
  // Without the .h file, Python wins. The .h file counts as C, so C wins.
  assert.equal(run(repo({ "a.c": 10, "b.py": 50, "c.h": 100 })), "language: C 69%\n");
});

test("a .h file counts as the most popular candidate of run 1, not only the top language", () => {
  // Run 1: Go first, C++ second. C++ is the first candidate of .h in the ranking.
  assert.equal(run(repo({ "a.go": 100, "b.cpp": 50, "c.h": 100 })), "language: C++ 60%\n");
});

test("an ambiguous extension with no candidate in run 1 counts as its first candidate", () => {
  assert.equal(run(repo({ "a.go": 10, "b.h": 1000 })), "language: C 99%\n");
  assert.equal(run(repo({ "a.pl": 500, "setup.sh": 50 })), "language: Perl 91%\n");
  // .m falls back to Objective-C, and .h falls back to C.
  assert.equal(run(repo({ "a.m": 300, "a.h": 100, "b.py": 10 })), "language: Objective-C 73%\n");
  assert.equal(run(repo({ "lib.h": 100 })), "language: C 100%\n");
});

test("a .mm file counts as Objective-C", () => {
  assert.equal(run(repo({ "a.mm": 100, "b.py": 10 })), "language: Objective-C 91%\n");
});

test("a symlink is not counted", () => {
  const dir = repo({ "a.py": 10 }, { "big.js": 1000 });
  symlinkSync("big.js", join(dir, "link.js"));
  spawnSync("git", ["add", "link.js"], { cwd: dir });
  assert.equal(run(dir), "language: Python 100%\n");
});

test("a linguist-language override wins over the extension", () => {
  assert.equal(run(repo({ "a.js": 10, "b.txt": 100, ".gitattributes": "*.txt linguist-language=Rust\n" })), "language: Rust 91%\n");
});

test("vendored, generated, documentation, tool, and minified files are skipped", () => {
  const dir = repo({
    "a.py": 10,
    "vendor/v.js": 1000,
    "dist/d.js": 1000,
    "x/node_modules/m.js": 1000,
    "openspec/schemas/s.mjs": 1000,
    ".claude/hook.js": 1000,
    "app.min.js": 1000,
    "gen.js": 1000,
    "docs/doc.js": 1000,
    ".gitattributes": "gen.js linguist-generated\ndocs/** linguist-documentation\n",
  });
  assert.equal(run(dir), "language: Python 100%\n");
});

test("the vendored and documentation folders of Linguist are skipped", () => {
  const dir = repo({ "src/main.cpp": 100, "third_party/sqlite/sqlite3.c": 1000, "External/x.c": 1000, "deps/d.c": 1000, "docs/site/app.js": 1000, "examples/e.py": 1000 });
  assert.equal(run(dir), "language: C++ 100%\n");
  // deps/ and examples/ count when they are not the first folder.
  assert.equal(run(repo({ "a.go": 10, "src/deps/d.py": 100 })), "language: Python 91%\n");
});

test("a linguist-language alias counts, and linguist-detectable=false skips a file", () => {
  assert.equal(run(repo({ "a.h": 100, "b.py": 20, ".gitattributes": "*.h linguist-language=cpp\n" })), "language: C++ 83%\n");
  assert.equal(run(repo({ "a.h": 100, "b.py": 20, ".gitattributes": "*.h linguist-detectable=false\n" })), "language: Python 100%\n");
});

test("linguist-vendored=false keeps a file that the path rules skip", () => {
  const dir = repo({ "a.py": 10, "vendor/v.js": 100, ".gitattributes": "vendor/** linguist-vendored=false\n" });
  assert.equal(run(dir), "language: JavaScript 91%\n");
});

test("an untracked file is not counted", () => {
  assert.equal(run(repo({ "a.py": 10 }, { "b.js": 1000 })), "language: Python 100%\n");
});

test("an exact tie goes to the first name in alphabetic order", () => {
  assert.equal(run(repo({ "a.rs": 10, "b.go": 10 })), "language: Go 50%\n");
});

test("the script imports only node: modules", () => {
  const imports = [...readFileSync(script, "utf8").matchAll(/^import .* from "([^"]+)";$/gm)].map((m) => m[1]);
  assert.ok(imports.length > 0);
  for (const name of imports) assert.match(name, /^node:/);
});
