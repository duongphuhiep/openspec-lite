// Usage: node pseudo-code-setting.mjs <config.yaml> [<language>]
// With no <language>: reads the key openspec-lite.pseudo-code-language, and prints "setting: <value>" or "setting: missing".
// The read gives "none" for each letter case of none, false, off, and no, and "missing" for an empty value, null, or ~.
// With <language>: if <config.yaml> has no top-level "openspec-lite:" key, appends the openspec-lite: block with the key,
// and prints "written: <language>". A missing <config.yaml> gets a new file with only the block.
// If <config.yaml> already has a top-level "openspec-lite:" key, it changes nothing, and prints "skipped: <config.yaml> already has an openspec-lite: key".
// If <config.yaml> has a YAML document end line "...", it changes nothing, and prints "skipped: <config.yaml> has a YAML document end line".
// An append keeps the other keys, the comments, and the line ends byte for byte, and needs no YAML parser.
// ponytail: it reads the block form "openspec-lite:" with an indented "pseudo-code-language:" line, and a flow form {...} on one line, not each YAML form.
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
  // Only the first YAML document counts: the lines before a document end line "...".
  const end = lines.findIndex((l) => /^\.\.\.\s*$/.test(l));
  const head = end >= 0 ? lines.slice(0, end) : lines;
  const start = head.findIndex((l) => /^["']?openspec-lite["']?:\s*(#.*)?$/.test(l));

  // A plain value, or a quoted value with no comment. A block scalar, a tag, an anchor, an alias, or a list or map is not readable.
  const parse = (v) => {
    const quoted = v.match(/^(["'])(.*?)\1/);
    if (quoted) return quoted[2];
    v = v.replace(/(^|\s)#.*$/, "").trim();
    return /^[|>!&*[{]/.test(v) ? "" : v;
  };

  if (language === undefined) {
    let value = "";
    let indent = null;
    // The block ends at the next line that starts with a character that is not a space and not "#".
    for (let i = start + 1; start >= 0 && i < head.length && !/^[^\s#]/.test(head[i]); i++) {
      if (/^\s*(#.*)?$/.test(head[i])) continue;
      // Only a direct child of openspec-lite: counts: a line at the indent of the first child.
      indent ??= head[i].match(/^\s*/)[0];
      const m = head[i].match(/^(\s+)["']?pseudo-code-language["']?:\s*(.*)$/);
      if (m && m[1] === indent) value = parse(m[2]);
    }
    // The flow form on one line: openspec-lite: { pseudo-code-language: Go }.
    const flow = head.map((l) => l.match(/^["']?openspec-lite["']?\s*:\s*\{.*?["']?pseudo-code-language["']?\s*:\s*("[^"]*"|'[^']*'|[^,}]*)/)).find(Boolean);
    if (flow) value = parse(flow[1].trim());
    if (/^(none|false|off|no)$/i.test(value)) value = "none";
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
