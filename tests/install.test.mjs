import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const tmpRoot = mkdtempSync(join(tmpdir(), "openspec-lite-test-"));
after(() => rmSync(tmpRoot, { recursive: true, force: true }));

const realScript = fileURLToPath(
  new URL("../package/skills/openspec-lite-schema/scripts/install.mjs", import.meta.url),
);

// A fake skill folder with scripts/install.mjs and assets/plan-lite/ at the given version.
function makeSkill(version) {
  const skill = mkdtempSync(join(tmpRoot, "skill-"));
  mkdirSync(join(skill, "scripts"));
  copyFileSync(realScript, join(skill, "scripts", "install.mjs"));
  if (version !== undefined) {
    mkdirSync(join(skill, "assets", "plan-lite", "templates"), { recursive: true });
    writeFileSync(join(skill, "assets", "plan-lite", "schema.yaml"), `name: plan-lite\nversion: ${version}\n`);
    writeFileSync(join(skill, "assets", "plan-lite", "templates", "plan.md"), "## Goal\n");
  }
  return skill;
}

function makeRepo(version) {
  const repo = mkdtempSync(join(tmpRoot, "repo-"));
  if (version !== undefined) {
    const dir = join(repo, "openspec", "schemas", "plan-lite");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "schema.yaml"), `name: plan-lite\nversion: ${version}\n`);
    writeFileSync(join(dir, "stale.txt"), "old");
  }
  return repo;
}

function install(skill, repo, env = {}) {
  return spawnSync(process.execPath, [join(skill, "scripts", "install.mjs"), repo], {
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
}

const schemaOf = (repo) => readFileSync(join(repo, "openspec", "schemas", "plan-lite", "schema.yaml"), "utf8");

test("a first install copies the assets", () => {
  const repo = makeRepo();
  const r = install(makeSkill(1), repo);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /^status: installed$/m);
  assert.match(r.stdout, /^copied: openspec[\\/]schemas[\\/]plan-lite[\\/]schema\.yaml$/m);
  assert.match(r.stdout, /^copied: openspec[\\/]schemas[\\/]plan-lite[\\/]templates[\\/]plan\.md$/m);
  assert.doesNotMatch(r.stdout, /^backup:/m);
  assert.match(schemaOf(repo), /version: 1/);
});

test("a lower repo version moves to a timestamped backup, then copies", () => {
  const repo = makeRepo(1);
  const r = install(makeSkill(2), repo, { OPENSPEC_LITE_TIMESTAMP: "20261015-074500" });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /^status: replaced$/m);
  assert.match(r.stdout, /^backup: openspec[\\/]schemas-backup[\\/]plan-lite-v1-20261015-074500$/m);
  const backup = join(repo, "openspec", "schemas-backup", "plan-lite-v1-20261015-074500");
  assert.ok(existsSync(join(backup, "stale.txt")), "old files are in the backup");
  assert.ok(!existsSync(join(repo, "openspec", "schemas", "plan-lite", "stale.txt")), "no stale files remain");
  assert.match(schemaOf(repo), /version: 2/);
});

test("a repo copy with no readable version counts as lower", () => {
  const repo = makeRepo("x");
  const r = install(makeSkill(1), repo, { OPENSPEC_LITE_TIMESTAMP: "20261015-074500" });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /^backup: .*plan-lite-vunknown-20261015-074500$/m);
});

test("a second backup with the same timestamp gets a -2 suffix", () => {
  const repo = makeRepo(1);
  const env = { OPENSPEC_LITE_TIMESTAMP: "20261015-074500" };
  install(makeSkill(2), repo, env);
  writeFileSync(join(repo, "openspec", "schemas", "plan-lite", "schema.yaml"), "version: 1\n");
  const r = install(makeSkill(2), repo, env);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /^backup: .*plan-lite-v1-20261015-074500-2$/m);
  assert.deepEqual(readdirSync(join(repo, "openspec", "schemas-backup")).sort(), [
    "plan-lite-v1-20261015-074500",
    "plan-lite-v1-20261015-074500-2",
  ]);
});

test("an equal version prints status: current and copies nothing", () => {
  const repo = makeRepo(1);
  const r = install(makeSkill(1), repo);
  assert.equal(r.status, 0);
  assert.equal(r.stdout.trim(), `target: ${join("openspec", "schemas", "plan-lite")}\nstatus: current`);
  assert.ok(existsSync(join(repo, "openspec", "schemas", "plan-lite", "stale.txt")));
});

test("a higher repo version exits with code 2 and copies nothing", () => {
  const repo = makeRepo(3);
  const r = install(makeSkill(2), repo);
  assert.equal(r.status, 2);
  assert.match(r.stdout, /^status: newer$/m);
  assert.match(schemaOf(repo), /version: 3/);
});

test("missing shipped assets exit with code 3", () => {
  const r = install(makeSkill(), makeRepo());
  assert.equal(r.status, 3);
  assert.match(r.stdout, /^target: /);
  assert.match(r.stderr, /^install: shipped schema\.yaml/m);
  assert.doesNotMatch(r.stdout, /^status:/m);
});

test("a quoted higher repo version still exits with code 2", () => {
  const repo = makeRepo('"3" # pinned');
  const r = install(makeSkill(2), repo);
  assert.equal(r.status, 2);
  assert.match(r.stdout, /^status: newer$/m);
});

test("a failed create of schemas-backup/ says that the old schema is still in place", { skip: process.platform === "win32" || process.getuid?.() === 0 }, () => {
  const repo = makeRepo(1);
  const openspecDir = join(repo, "openspec");
  chmodSync(openspecDir, 0o500);
  try {
    const r = install(makeSkill(2), repo);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /^install: the old schema is still in openspec[\\/]schemas[\\/]plan-lite$/m);
  } finally {
    chmodSync(openspecDir, 0o755);
  }
});

test("--user: a failed backup says that the old user schema is still in place, with an absolute path", () => {
  const data = mkdtempSync(join(tmpRoot, "data-"));
  const target = join(data, "openspec", "schemas", "plan-lite");
  mkdirSync(target, { recursive: true });
  writeFileSync(join(target, "schema.yaml"), "name: plan-lite\nversion: 1\n");
  writeFileSync(join(data, "openspec", "schemas-backup"), "I am a file");
  const r = install(makeSkill(2), "--user", { XDG_DATA_HOME: data });
  assert.equal(r.status, 1);
  assert.ok(r.stderr.includes(`install: the old schema is still in ${target}\n`));
  assert.match(readFileSync(join(target, "schema.yaml"), "utf8"), /version: 1/);
});

test("--user: a user folder with no schema.yaml is replaced, with a vunknown backup", () => {
  const data = mkdtempSync(join(tmpRoot, "data-"));
  const target = join(data, "openspec", "schemas", "plan-lite");
  mkdirSync(target, { recursive: true });
  const r = install(makeSkill(2), "--user", { XDG_DATA_HOME: data, OPENSPEC_LITE_TIMESTAMP: "20261015-074500" });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /^status: replaced$/m);
  assert.ok(existsSync(join(data, "openspec", "schemas-backup", "plan-lite-vunknown-20261015-074500")));
  assert.match(readFileSync(join(target, "schema.yaml"), "utf8"), /version: 2/);
});

test("a file system error exits with code 1 and an install: message", () => {
  const file = join(mkdtempSync(join(tmpRoot, "notdir-")), "repo");
  writeFileSync(file, "I am a file");
  const r = install(makeSkill(1), file);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^install: /m);
  assert.doesNotMatch(r.stderr, /at .*install\.mjs/, "no stack trace");
  assert.doesNotMatch(r.stderr, /the old schema is (still )?in/, "a first install has no old schema");
});

test("--user installs and replaces in the OpenSpec user folder, with absolute paths", () => {
  const data = mkdtempSync(join(tmpRoot, "data-"));
  const env = { XDG_DATA_HOME: data, OPENSPEC_LITE_TIMESTAMP: "20261015-074500" };
  const target = join(data, "openspec", "schemas", "plan-lite");
  const first = install(makeSkill(1), "--user", env);
  assert.equal(first.status, 0);
  assert.match(first.stdout, /^status: installed$/m);
  assert.ok(first.stdout.includes(`copied: ${join(target, "schema.yaml")}\n`));
  const second = install(makeSkill(2), "--user", env);
  assert.match(second.stdout, /^status: replaced$/m);
  const backup = join(data, "openspec", "schemas-backup", "plan-lite-v1-20261015-074500");
  assert.ok(second.stdout.includes(`backup: ${backup}\n`));
  assert.ok(existsSync(join(backup, "schema.yaml")));
  assert.match(readFileSync(join(target, "schema.yaml"), "utf8"), /version: 2/);
  assert.ok(first.stdout.startsWith(`target: ${target}\n`));
  assert.equal(install(makeSkill(2), "--user", env).stdout, `target: ${target}\nstatus: current\n`);
  const newer = install(makeSkill(1), "--user", env);
  assert.equal(newer.status, 2);
  assert.match(newer.stdout, /^status: newer$/m);
  assert.match(readFileSync(join(target, "schema.yaml"), "utf8"), /version: 2/);
});

test("--user with no XDG_DATA_HOME uses ~/.local/share/openspec", { skip: process.platform === "win32" }, () => {
  const home = mkdtempSync(join(tmpRoot, "home-"));
  const env = { ...process.env, HOME: home };
  delete env.XDG_DATA_HOME;
  const r = spawnSync(process.execPath, [join(makeSkill(1), "scripts", "install.mjs"), "--user"], { encoding: "utf8", env });
  assert.equal(r.status, 0);
  assert.ok(r.stdout.startsWith(`target: ${join(home, ".local", "share", "openspec", "schemas", "plan-lite")}\n`));
});

test("when the copy fails after the move, stderr names the backup folder", { skip: process.platform === "win32" || process.getuid?.() === 0 }, () => {
  const repo = makeRepo(1);
  const skill = makeSkill(2);
  const blocked = join(skill, "assets", "plan-lite", "unreadable.txt");
  writeFileSync(blocked, "x");
  chmodSync(blocked, 0o000);
  try {
    const r = install(skill, repo, { OPENSPEC_LITE_TIMESTAMP: "20261015-074500" });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /^install: /m);
    assert.match(r.stderr, /^install: the old schema is in openspec[\\/]schemas-backup[\\/]plan-lite-v1-20261015-074500$/m);
  } finally {
    chmodSync(blocked, 0o644);
  }
});

test("--user: when the copy fails after the move, stderr names the absolute backup folder", { skip: process.platform === "win32" || process.getuid?.() === 0 }, () => {
  const data = mkdtempSync(join(tmpRoot, "data-"));
  const env = { XDG_DATA_HOME: data, OPENSPEC_LITE_TIMESTAMP: "20261015-074500" };
  assert.equal(install(makeSkill(1), "--user", env).status, 0);
  const skill = makeSkill(2);
  const blocked = join(skill, "assets", "plan-lite", "unreadable.txt");
  writeFileSync(blocked, "x");
  chmodSync(blocked, 0o000);
  try {
    const r = install(skill, "--user", env);
    assert.equal(r.status, 1);
    const backup = join(data, "openspec", "schemas-backup", "plan-lite-v1-20261015-074500");
    assert.ok(r.stderr.includes(`install: the old schema is in ${backup}\n`));
  } finally {
    chmodSync(blocked, 0o644);
  }
});
