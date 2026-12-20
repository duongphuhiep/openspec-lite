# Node.js Facts

Verified facts about Node.js, with sources. The tests ran on macOS with Node v24.13.0, unless the entry says otherwise.

---

## `node --test`

- `node --test <dir>/`, for example `node --test tests/`, `node --test src/`, or `node --test test/`, fails with "Cannot find module …/tests". Node reads the folder as a module path. Source: tests on 2026-10-15 to 2026-11-10. Not checked in the Node docs.
- `node --test` with no argument finds `tests/*.test.mjs`, and passes.
- `node --test <file>`, `node --test tests/*.test.mjs` (shell glob), and `node --test "test/*.test.js"` (glob in quotes) pass.

---

## Modules

- Node runs a `.js` file with ESM syntax and no `package.json` with no warning. `require()` of the file also works. So the claim "ESM needs `package.json` or `.mjs`" is false on Node 24. Source: a test in a temp folder, 2026-11-08.

---

## Child Processes

- `spawnSync(cmd, [args], { shell: true })` prints `[DEP0190] DeprecationWarning: Passing args to a child process with shell option true can lead to security vulnerabilities`. Source: a test on 2026-10-15.
- Without `shell: true`, Node does not find a Windows `.cmd` shim, for example `openspec.cmd`. Source: a test on 2026-10-15.

---

## `fs`

- `fs.renameSync` onto an existing non-empty folder fails with `ENOTEMPTY`. Source: a test on 2026-10-15.
- A failed `fs.renameSync` names both paths in its message, for example `EACCES: permission denied, rename '<from>' -> '<to>'`. So the message names the source folder also when the move did not occur. Source: a test in review round 10 of D350.
- `fs.readdirSync(dir, { recursive: true, withFileTypes: true })` gives entries with `parentPath`. Source: a test on 2026-10-15.
- Node 24.13.0 type stripping cannot import a `.ts` file with a constructor parameter property. Error: `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX TypeScript parameter property is not supported in strip-only mode`. Source: scenario 24d of the full run on f5bbe74, 2026-12-20.
