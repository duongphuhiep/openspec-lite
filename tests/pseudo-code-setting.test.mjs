import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const tmpRoot = mkdtempSync(join(tmpdir(), "openspec-lite-test-"));
after(() => rmSync(tmpRoot, { recursive: true, force: true }));

const script = fileURLToPath(new URL("../package/skills/openspec-lite-schema/assets/plan-lite/pseudo-code-setting.mjs", import.meta.url));
let n = 0;
const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
const config = (text) => {
  const file = join(tmpRoot, `config${n++}.yaml`);
  if (text !== undefined) writeFileSync(file, text);
  return file;
};

test("a missing config.yaml reads as missing, and the write creates the file with only the block", () => {
  const file = config();
  assert.equal(run(file).stdout, "setting: missing\n");
  const r = run(file, "C#");
  assert.equal(r.stdout, "written: C#\n");
  assert.equal(r.status, 0);
  assert.match(readFileSync(file, "utf8"), /^# openspec-lite: .*\nopenspec-lite:\n {2}pseudo-code-language: "C#"\n$/);
  assert.equal(run(file).stdout, "setting: C#\n");
});

test("the write keeps the other keys and comments byte for byte, with the block at the end", () => {
  const old = "schema: plan-lite # default\n\n# Project context\ncontext: |\n  Tech stack: Go\noperations:\n  archive:\n    guidance: []";
  const file = config(old);
  assert.equal(run(file, "Go").stdout, "written: Go\n");
  const text = readFileSync(file, "utf8");
  assert.ok(text.startsWith(old + "\n\n# openspec-lite:"));
  assert.ok(text.endsWith('openspec-lite:\n  pseudo-code-language: "Go"\n'));
});

test("a config.yaml that already has an openspec-lite: key does not change", () => {
  for (const old of ["openspec-lite:\n  other: 1\n", "openspec-lite: { pseudo-code-language: Go }\n", "\uFEFFopenspec-lite:\n  other: 1\n", '"openspec-lite":\n  other: 1\n']) {
    const file = config(old);
    assert.equal(run(file, "Go").stdout, `skipped: ${file} already has an openspec-lite: key\n`);
    assert.equal(readFileSync(file, "utf8"), old);
  }
});

test("the read gives the value without quotes and comments, and missing when the key is not in the block", () => {
  const cases = [
    ["openspec-lite:\n  pseudo-code-language: TypeScript\n", "TypeScript"],
    ["openspec-lite:  # settings\n  other: 1\n  pseudo-code-language: 'C++'  # my language\nschema: x\n", "C++"],
    ["openspec-lite:\n  pseudo-code-language: none\n", "none"],
    ["openspec-lite:\n  other: 1\npseudo-code-language: Go\n", "missing"],
    ["schema: plan-lite\n", "missing"],
    ["openspec-lite:\n  pseudo-code-language:\n", "missing"],
    ["openspec-lite:\n  pseudo-code-language:   # set later\n", "missing"],
    ["openspec-lite:\n  pseudo-code-language: \"F# # x\"  # mine\n", "F# # x"],
    ["openspec-lite:\n  pseudo-code-language: F#\n", "F#"],
    ["openspec-lite:\n# my comment\n\n  pseudo-code-language: Go\n", "Go"],
    ["\uFEFFopenspec-lite:\n  pseudo-code-language: Go\n", "Go"],
    ["openspec-lite:\r\n  pseudo-code-language: Go\r\n", "Go"],
    ["openspec-lite:\n  pseudo-code-language: None\n", "none"],
    ["openspec-lite:\n  pseudo-code-language: false\n", "none"],
    ["openspec-lite:\n  pseudo-code-language: Off\n", "none"],
    ["openspec-lite:\n  pseudo-code-language: null\n", "missing"],
    ["openspec-lite:\n  pseudo-code-language: ~\n", "missing"],
    ["openspec-lite:\n  sub:\n    pseudo-code-language: Go\n", "missing"],
    ["openspec-lite:\n  pseudo-code-language: >\n    Go\n", "missing"],
    ["openspec-lite:\n  pseudo-code-language: !!str Go\n", "missing"],
    ["openspec-lite: { other: 1, pseudo-code-language: \"C#\" }\n", "C#"],
    ["openspec-lite: {pseudo-code-language: Go}  # mine\n", "Go"],
    ["schema: x\n...\nopenspec-lite:\n  pseudo-code-language: Go\n", "missing"],
  ];
  for (const [text, value] of cases) assert.equal(run(config(text)).stdout, `setting: ${value}\n`, text);
});

test("a config.yaml with a YAML document end line does not change", () => {
  const old = "schema: plan-lite\n...\n";
  const file = config(old);
  assert.equal(run(file, "Go").stdout, `skipped: ${file} has a YAML document end line\n`);
  assert.equal(readFileSync(file, "utf8"), old);
});

test("the write keeps the CRLF line ends of the file", () => {
  const file = config("schema: plan-lite\r\n");
  assert.equal(run(file, "Go").stdout, "written: Go\n");
  const text = readFileSync(file, "utf8");
  assert.equal(text.replace(/\r\n/g, "").includes("\n"), false);
  assert.equal(run(file).stdout, "setting: Go\n");
});

test("no argument or an empty language is a usage error", () => {
  assert.equal(run().status, 2);
  assert.equal(run(config(), "").status, 2);
});

test("a write to a folder that does not exist is a file system error", () => {
  const r = run(join(tmpRoot, "no-such-dir", "config.yaml"), "Go");
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^pseudo-code-setting: /);
  assert.equal(existsSync(join(tmpRoot, "no-such-dir")), false);
});

test("the script imports only node: modules", () => {
  const imports = [...readFileSync(script, "utf8").matchAll(/^import .* from "([^"]+)";$/gm)].map((m) => m[1]);
  assert.ok(imports.length > 0);
  for (const name of imports) assert.match(name, /^node:/);
});
