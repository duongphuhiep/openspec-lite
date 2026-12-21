// Usage: node project-language.mjs
// Finds the top programming language of the git files under the current folder, by bytes, as GitHub Linguist does.
// Output: one line, "language: <name> <share>%" or "language: none". <share> is the rounded percent of the counted bytes.
// It prints "language: none" also when git fails, for example with no git repo. It always exits with code 0.
// It uses only Node and git, and no network.
import { spawnSync } from "node:child_process";
import { lstatSync } from "node:fs";

// ponytail: a table of the common programming languages, not the full Linguist list. A missing extension is not counted.
const EXTENSIONS = {
  C: ["c"], "C#": ["cs"], "C++": ["cc", "cpp", "cxx", "c++", "hh", "hpp", "hxx"], Clojure: ["clj", "cljs", "cljc"],
  Crystal: ["cr"], Dart: ["dart"], Elixir: ["ex", "exs"], Erlang: ["erl"], "F#": ["fs", "fsx"], Go: ["go"],
  Groovy: ["groovy"], Haskell: ["hs"], Java: ["java"], JavaScript: ["js", "mjs", "cjs", "jsx"], Julia: ["jl"],
  Kotlin: ["kt", "kts"], Lua: ["lua"], Nim: ["nim"], "Objective-C": ["mm"], OCaml: ["ml", "mli"], PHP: ["php"], Perl: ["pm"],
  PowerShell: ["ps1", "psm1"], Python: ["py"], R: ["r"], Ruby: ["rb"], Rust: ["rs"], Scala: ["scala"],
  Shell: ["sh", "bash", "zsh"], Solidity: ["sol"], Swift: ["swift"], TypeScript: ["ts", "tsx", "mts", "cts"],
  "Visual Basic .NET": ["vb"], Zig: ["zig"],
};
// An ambiguous extension has more than one candidate language. The first candidate is the default.
const AMBIGUOUS = { h: ["C", "C++", "Objective-C"], m: ["Objective-C", "MATLAB"], pl: ["Perl", "Prolog"], v: ["Verilog", "Coq"] };
const BY_EXTENSION = Object.fromEntries(Object.entries(EXTENSIONS).flatMap(([lang, exts]) => exts.map((e) => [e, [lang]])));
Object.assign(BY_EXTENSION, AMBIGUOUS);
// Common Linguist aliases for a linguist-language override.
const ALIASES = { cpp: "C++", csharp: "C#", golang: "Go", js: "JavaScript", ts: "TypeScript", py: "Python", rb: "Ruby", sh: "Shell", bash: "Shell", objc: "Objective-C" };
const LANGUAGES = new Set([...Object.keys(EXTENSIONS), ...Object.values(AMBIGUOUS).flat()]);
const BY_LOWER_NAME = Object.fromEntries([...LANGUAGES].map((l) => [l.toLowerCase(), l]));

// Tool files, vendored files, build output, and documentation are not code that the user writes.
// The vendored folders and the documentation folders come from vendor.yml and documentation.yml of Linguist.
const SKIP_SEGMENTS = new Set([
  "openspec", "node_modules", "apm_modules", "vendor", "dist", "build", "extern", "external", "externals",
  "third_party", "third-party", "thirdparty", "3rd_party", "3rd-party", "3rdparty", "documentation",
]);
// A folder that Linguist skips only as the first folder of the path.
const SKIP_FIRST = new Set(["deps", "doc", "docs", "man", "examples", "demo", "demos", "sample", "samples"]);
const skipPath = (path) => {
  const parts = path.toLowerCase().split("/");
  const folders = parts.slice(0, -1);
  return (
    parts.some((p) => p.startsWith(".")) ||
    folders.some((p) => SKIP_SEGMENTS.has(p)) ||
    SKIP_FIRST.has(folders[0]) ||
    /\.min\.[^./]+$/.test(path)
  );
};

const git = (args, input) => spawnSync("git", args, { encoding: "utf8", input, maxBuffer: 1 << 30 });

function main() {
  const ls = git(["ls-files", "-z"]);
  if (ls.status !== 0) return null;
  const tracked = ls.stdout.split("\0").filter(Boolean);
  if (tracked.length === 0) return null;

  // Output of check-attr -z: <path> NUL <attribute> NUL <value> NUL, for each path and attribute.
  const names = ["linguist-language", "linguist-vendored", "linguist-generated", "linguist-documentation", "linguist-detectable"];
  const ca = git(["check-attr", "-z", "--stdin", ...names], tracked.join("\0"));
  if (ca.status !== 0) return null;
  const attrs = {};
  const f = ca.stdout.split("\0");
  for (let i = 0; i + 2 < f.length; i += 3) (attrs[f[i]] ??= {})[f[i + 1]] = f[i + 2];

  const files = [];
  for (const path of tracked) {
    const a = attrs[path] ?? {};
    const on = (n) => a[n] === "set" || a[n] === "true";
    if (on("linguist-generated") || on("linguist-documentation")) continue;
    if (on("linguist-vendored")) continue;
    if (a["linguist-detectable"] === "unset" || a["linguist-detectable"] === "false") continue;
    // linguist-vendored=false keeps a file that the path rules skip, as in Linguist.
    if (skipPath(path) && !(a["linguist-vendored"] === "unset" || a["linguist-vendored"] === "false")) continue;
    const override = a["linguist-language"];
    let candidates;
    if (override && !["unspecified", "unset", "set"].includes(override)) {
      const name = override.toLowerCase();
      const lang = BY_LOWER_NAME[name.replace(/-/g, " ")] ?? BY_LOWER_NAME[name] ?? ALIASES[name];
      if (!lang) continue; // an override to a language that is not a programming language of the table
      candidates = [lang];
    } else {
      const base = path.slice(path.lastIndexOf("/") + 1);
      const dot = base.lastIndexOf(".");
      candidates = dot > 0 ? BY_EXTENSION[base.slice(dot + 1).toLowerCase()] : undefined;
      if (!candidates) continue;
    }
    let stat;
    try {
      stat = lstatSync(path);
    } catch {
      continue; // a tracked file that is deleted in the work tree
    }
    if (stat.isFile()) files.push({ candidates, size: stat.size }); // not a symlink and not a submodule
  }

  const count = (pick) => {
    const total = {};
    for (const { candidates, size } of files) {
      const lang = candidates.length === 1 ? candidates[0] : pick(candidates);
      if (lang) total[lang] = (total[lang] ?? 0) + size;
    }
    // Most bytes first. An exact tie goes to the first name in alphabetic order, so that the output is stable.
    return Object.entries(total)
      .filter(([, bytes]) => bytes > 0)
      .sort(([la, a], [lb, b]) => b - a || (la < lb ? -1 : 1));
  };

  // Run 1 does not count an ambiguous extension.
  const ranking = count(() => null).map(([lang]) => lang);
  // Run 2 counts an ambiguous extension as the most popular language of run 1 that is one of its candidates.
  // If run 1 has none of its candidates, run 2 counts the extension as its first candidate.
  // ponytail: in an Objective-C repo with no .mm file, .h falls back to C, and in a MATLAB repo, .m falls back to Objective-C.
  // Add content heuristics, as Linguist has, if that matters.
  const result = count((candidates) => ranking.find((lang) => candidates.includes(lang)) ?? candidates[0]);
  if (result.length === 0) return null;
  const all = result.reduce((sum, [, bytes]) => sum + bytes, 0);
  return `${result[0][0]} ${Math.round((100 * result[0][1]) / all)}%`;
}

console.log(`language: ${main() ?? "none"}`);
