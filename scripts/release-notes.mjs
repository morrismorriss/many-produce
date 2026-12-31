// Print the notes for one release: that version's section of CHANGELOG.md,
// with the install notes underneath. The release workflow runs this.
//
//   node scripts/release-notes.mjs v0.4.3
//
// Fails if the version has no section or the section is empty, so a release
// can't go out with blank notes.
import { readFileSync } from "node:fs";

const INSTALL_NOTES = "Unsigned build. See the README for install steps.";

const version = (process.argv[2] ?? "").replace(/^v/, "");
if (!version) {
  console.error("Usage: node scripts/release-notes.mjs <version>");
  process.exit(1);
}

const lines = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8").split(/\r?\n/);
const start = lines.findIndex((l) => l.startsWith(`## [${version}]`));
const rest = start < 0 ? [] : lines.slice(start + 1);
const end = rest.findIndex((l) => l.startsWith("## "));
const section = rest.slice(0, end < 0 ? undefined : end).join("\n").trim();
if (!section) {
  console.error(`CHANGELOG.md has nothing for version ${version}. Add a "## [${version}] - YYYY-MM-DD" section first.`);
  process.exit(1);
}

console.log(`${section}\n\n---\n\n${INSTALL_NOTES}`);
