// Usage: node pseudo-code-setting.mjs <config.yaml> [<language>]
// With no <language>: reads the key openspec-lite.pseudo-code-language, and prints "setting: <value>" or "setting: missing".
// The read gives "none" for each letter case of none, and "missing" for an empty value, null, or ~.
// With <language>: if <config.yaml> has no top-level "openspec-lite:" key, appends the openspec-lite: block with the key,
// and prints "written: <language>". A missing <config.yaml> gets a new file with only the block.
// If <config.yaml> already has a top-level "openspec-lite:" key, it changes nothing, and prints "skipped: <config.yaml> already has an openspec-lite: key".
// If <config.yaml> has a YAML document end line "...", it changes nothing, and prints "skipped: <config.yaml> has a YAML document end line".
// An append keeps the other keys, the comments, and the line ends byte for byte, and needs no YAML parser.
// ponytail: it reads only the block form "openspec-lite:" with an indented "pseudo-code-language:" line, not the flow form {...}.
// Exit codes: 0 on each output above. 1 a file system error ("pseudo-code-setting: <message>"). 2 a usage error.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const [file, language] = process.argv.slice(2);
if (!file || language === "") {
  console.error("pseudo-code-setting: usage: node pseudo-code-setting.mjs <config.yaml> [<language>]");
  process.exit(2);
}

try {
  const raw = existsSync(file) ? readFileSync(file, "utf8") : "";
  const text = raw.replace(/^\uFEFF/, "");
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => /^["']?openspec-lite["']?:\s*(#.*)?$/.test(l));

  if (language === undefined) {
    let value = "";
    // The block ends at the next line that starts with a character that is not a space and not "#".
    for (let i = start + 1; start >= 0 && i < lines.length && !/^[^\s#]/.test(lines[i]); i++) {
      const m = lines[i].match(/^\s+["']?pseudo-code-language["']?:\s*(.*)$/);
      if (!m) continue;
      const quoted = m[1].match(/^(["'])(.*?)\1/);
      value = quoted ? quoted[2] : m[1].replace(/(^|\s)#.*$/, "").trim();
    }
    if (/^none$/i.test(value)) value = "none";
    if (/^(null|~)$/i.test(value)) value = "";
    console.log(`setting: ${value || "missing"}`);
  } else if (start >= 0 || /^["']?openspec-lite["']?\s*:/m.test(text)) {
    console.log(`skipped: ${file} already has an openspec-lite: key`);
  } else if (/^\.\.\.\s*$/m.test(text)) {
    console.log(`skipped: ${file} has a YAML document end line`);
  } else {
    const nl = text.includes("\r\n") ? "\r\n" : "\n";
    const block = [
      "# openspec-lite: the agents write the pseudo-code of plan.md in this language. Set the language that you know best, or none to get no pseudo-code.",
      "openspec-lite:",
      `  pseudo-code-language: ${JSON.stringify(language)}`,
      "",
    ].join(nl);
    const sep = text === "" || text.endsWith("\n") ? "" : nl;
    writeFileSync(file, raw + sep + (text === "" ? "" : nl) + block);
    console.log(`written: ${language}`);
  }
} catch (e) {
  console.error(`pseudo-code-setting: ${e.message}`);
  process.exit(1);
}
