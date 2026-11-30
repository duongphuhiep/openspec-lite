// Usage: node install.mjs <repoRoot> | node install.mjs --user
// Installs or replaces plan-lite from this skill's assets/plan-lite/, in <repoRoot>/openspec/schemas/plan-lite/
// or, with --user, in the OpenSpec user folder <data>/schemas/plan-lite/.
// Output: "target: <path>" first, then "status: installed|replaced|current|newer", "backup: <path>", and "copied: <path>" lines.
// The paths, also in "install:" lines, are relative to <repoRoot>, or absolute with --user.
// Exit codes: 0 installed, replaced, or current. 1 a file system error ("install: <message>").
// 2 the installed version is higher. 3 the shipped assets are bad.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync } from "node:fs";
import { homedir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

// Same rule as getGlobalDataDir() of OpenSpec (dist/core/global-config.js).
function openspecDataDir() {
  if (process.env.XDG_DATA_HOME) return join(process.env.XDG_DATA_HOME, "openspec");
  if (process.platform === "win32") return join(process.env.LOCALAPPDATA || join(homedir(), "AppData", "Local"), "openspec");
  return join(homedir(), ".local", "share", "openspec");
}

const shipped = fileURLToPath(new URL("../assets/plan-lite/", import.meta.url));
const user = process.argv[2] === "--user";
// OpenSpec reads each folder in schemas/ as a schema, so the backups go to a sibling folder.
const home = user ? openspecDataDir() : join(process.argv[2] ?? ".", "openspec");
const target = join(home, "schemas", "plan-lite");
const show = (p) => (user ? p : relative(join(home, ".."), p));

// Accepts `version: 1`, `version: "1"`, and a trailing `# comment`.
function readVersion(dir) {
  try {
    const m = readFileSync(join(dir, "schema.yaml"), "utf8").match(/^version:\s*["']?(\d+)["']?\s*(?:#.*)?$/m);
    return m ? Number(m[1]) : null;
  } catch {
    return null;
  }
}

// ponytail: local time is enough for a human-readable backup name. OPENSPEC_LITE_TIMESTAMP is a test hook.
function timestamp() {
  if (process.env.OPENSPEC_LITE_TIMESTAMP) return process.env.OPENSPEC_LITE_TIMESTAMP;
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function listFiles(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => show(join(e.parentPath, e.name)))
    .sort();
}

console.log(`target: ${show(target)}`);
const newVersion = readVersion(shipped);
if (newVersion === null) {
  console.error(`install: shipped schema.yaml is missing or has no version: ${shipped}`);
  process.exit(3);
}

const exists = existsSync(target);
const oldVersion = exists ? readVersion(target) : null;

if (exists && oldVersion !== null && oldVersion > newVersion) {
  console.log("status: newer");
  console.error(`install: installed schema v${oldVersion} is newer than shipped v${newVersion}`);
  process.exit(2);
}
if (exists && oldVersion === newVersion) {
  console.log("status: current");
  process.exit(0);
}

let backup = null;
try {
  if (exists) {
    const backupDir = join(home, "schemas-backup");
    const base = join(backupDir, `plan-lite-v${oldVersion ?? "unknown"}-${timestamp()}`);
    backup = base;
    for (let i = 2; existsSync(backup); i++) backup = `${base}-${i}`;
    mkdirSync(backupDir, { recursive: true });
    renameSync(target, backup);
  }
  cpSync(shipped, target, { recursive: true });
} catch (e) {
  console.error(`install: ${e.message}`);
  if (backup && existsSync(backup)) console.error(`install: the old schema is in ${show(backup)}`);
  else if (exists) console.error(`install: the old schema is still in ${show(target)}`);
  process.exit(1);
}

console.log(`status: ${exists ? "replaced" : "installed"}`);
if (backup) console.log(`backup: ${show(backup)}`);
for (const f of listFiles(target)) console.log(`copied: ${f}`);
