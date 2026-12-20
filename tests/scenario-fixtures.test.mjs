import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const path = (p) => fileURLToPath(new URL(p, import.meta.url));
const change = "fixtures/scenarios/after-preview/openspec/changes/add-csv-export-to-report-page";

test("the after-preview fixture has a current preview", () => {
  const r = spawnSync(process.execPath, [path("../package/skills/openspec-lite-schema/assets/plan-lite/plan-hash.mjs"), path(`${change}/plan.md`)], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.match(readFileSync(path(`${change}/tasks-preview.md`), "utf8"), new RegExp(`^<!-- plan-sha256: ${r.stdout.trim()} -->$`, "m"));
});

test("the finished-upload-retry fixture has the exact pseudo-code comment of propose", () => {
  const propose = readFileSync(path("../package/skills/openspec-lite-propose/SKILL.md"), "utf8");
  const comment = propose.match(/^ *(<!-- Pseudo-code: .*-->)$/m)[1].replace(/<language>/g, "TypeScript").replace(/<tag>/g, "typescript");
  const plan = readFileSync(path("fixtures/scenarios/finished-upload-retry/openspec/changes/retry-upload/plan.md"), "utf8");
  assert.equal(plan.split("\n")[1], comment);
});

test("the repo copy openspec/schemas/plan-lite/ equals the shipped assets", () => {
  const assets = path("../package/skills/openspec-lite-schema/assets/plan-lite/");
  const repo = path("../openspec/schemas/plan-lite/");
  const files = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => relative(dir, join(e.parentPath, e.name))).sort();
  assert.deepEqual(files(repo), files(assets));
  for (const f of files(assets)) assert.equal(readFileSync(join(repo, f), "utf8"), readFileSync(join(assets, f), "utf8"), f);
});
