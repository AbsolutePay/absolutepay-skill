#!/usr/bin/env node
// Installs the AbsolutePay agent skill into a coding agent's skills directory.
// Zero dependencies. Usage:
//   npx absolutepay-skill                 # install for Claude Code (personal: ~/.claude/skills)
//   npx absolutepay-skill --project       # install into ./.claude/skills (this repo, committable)
//   npx absolutepay-skill --cursor        # also write a Cursor rule (.cursor/rules/absolutepay.mdc)
//   npx absolutepay-skill --dir <path>    # install into a custom skills dir
//   npx absolutepay-skill --print         # print the SKILL.md to stdout (pipe anywhere)

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_SRC = resolve(HERE, "..", "skills", "absolutepay");
const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const val = (f) => (args.includes(f) ? args[args.indexOf(f) + 1] : undefined);

if (has("--help") || has("-h")) {
  console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 9).join("\n").replace(/^\/\/ ?/gm, ""));
  process.exit(0);
}

if (has("--print")) {
  process.stdout.write(readFileSync(join(SKILL_SRC, "SKILL.md"), "utf8"));
  process.exit(0);
}

// Resolve the target skills directory.
let base;
if (val("--dir")) base = resolve(val("--dir"));
else if (has("--project")) base = resolve(process.cwd(), ".claude", "skills");
else base = join(homedir(), ".claude", "skills");

const dest = join(base, "absolutepay");
mkdirSync(base, { recursive: true });
cpSync(SKILL_SRC, dest, { recursive: true });
console.log(`\n✓ AbsolutePay skill installed → ${dest}`);

// Optional: also emit a Cursor rule that points at the skill (Cursor reads .cursor/rules/*.mdc).
if (has("--cursor")) {
  const rulesDir = resolve(process.cwd(), ".cursor", "rules");
  mkdirSync(rulesDir, { recursive: true });
  const rule = `---\ndescription: Integrate AbsolutePay (crypto payments) — SDKs or signed REST API.\nglobs:\nalwaysApply: false\n---\n\n` + readFileSync(join(SKILL_SRC, "SKILL.md"), "utf8").replace(/^---[\s\S]*?---\n/, "");
  writeFileSync(join(rulesDir, "absolutepay.mdc"), rule);
  console.log(`✓ Cursor rule written → ${join(rulesDir, "absolutepay.mdc")}`);
}

console.log(`\nUse it:`);
console.log(`  • Claude Code: ask your agent to "integrate AbsolutePay" — it will pick up the skill.`);
console.log(`  • Any agent:  point it at ${join(dest, "SKILL.md")} (+ the references/ folder).`);
console.log(`\nDocs: https://docs.absolutepay.io\n`);
