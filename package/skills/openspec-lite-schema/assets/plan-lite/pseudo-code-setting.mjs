// Usage: node pseudo-code-setting.mjs <config.yaml> [<language>]
// With no <language>: reads the key openspec-lite.pseudo-code-language, and prints "setting: <value>" or "setting: missing".
// With <language>: if <config.yaml> has no top-level "openspec-lite:" key, appends the openspec-lite: block with the key,
// and prints "written: <language>". A missing <config.yaml> gets a new file with only the block.
// If <config.yaml> already has a top-level "openspec-lite:" key, it changes nothing, and prints "skipped: <config.yaml> already has an openspec-lite: key".
// An append keeps the other keys and the comments byte for byte, and needs no YAML parser.
// ponytail: it reads only the block form "openspec-lite:" with an indented "pseudo-code-language:" line, not the flow form {...}.
// Exit codes: 0 on each output above. 1 a file system error ("pseudo-code-setting: <message>"). 2 a usage error.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const [file, language] = process.argv.slice(2);
if (!file) {
  console.error("pseudo-code-setting: usage: node pseudo-code-setting.mjs <config.yaml> [<language>]");
  process.exit(2);
}

try {
  const text = existsSync(file) ? readFileSync(file, "utf8") : "";
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => /^openspec-lite:\s*(#.*)?$/.test(l));

  if (language === undefined) {
    let value = null;
    for (let i = start + 1; start >= 0 && i < lines.length && !/^\S/.test(lines[i]); i++) {
      const m = lines[i].match(/^\s+pseudo-code-language:\s*(.*)$/);
      if (m) value = m[1].replace(/\s+#.*$/, "").trim().replace(/^(["'])(.*)\1$/, "$2");
    }
    console.log(`setting: ${value || "missing"}`);
  } else if (start >= 0 || /^openspec-lite:/m.test(text)) {
    console.log(`skipped: ${file} already has an openspec-lite: key`);
  } else {
    const block =
      "# openspec-lite: the agents write the pseudo-code of plan.md in this language. Set the language that you know best, or none to get no pseudo-code.\n" +
      `openspec-lite:\n  pseudo-code-language: ${JSON.stringify(language)}\n`;
    const sep = text === "" || text.endsWith("\n") ? "" : "\n";
    writeFileSync(file, text + sep + (text === "" ? "" : "\n") + block);
    console.log(`written: ${language}`);
  }
} catch (e) {
  console.error(`pseudo-code-setting: ${e.message}`);
  process.exit(1);
}
