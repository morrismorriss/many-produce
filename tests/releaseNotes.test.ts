import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import pkg from "../package.json";

const notes = (version: string) => spawnSync(process.execPath, ["scripts/release-notes.mjs", version], { encoding: "utf8" });

describe("release notes", () => {
  it("has a changelog section for the current version", () => {
    expect(notes(pkg.version).status).toBe(0);
  });

  it("prints only that version's section, with the install notes underneath", () => {
    const { stdout } = notes("v0.4.2");
    expect(stdout).toContain("Projects, budgets and links now reach the phone");
    expect(stdout).not.toContain("New app icon"); // 0.4.3
    expect(stdout).not.toContain("A Budget tab in phone quick add"); // 0.4.1
    expect(stdout).not.toContain("## [");
    expect(stdout.trimEnd().endsWith("Unsigned build. See the README for install steps.")).toBe(true);
  });

  it("reads the oldest section, which has nothing after it", () => {
    expect(notes("v0.1.0").stdout).toContain("The first version.");
  });

  it("fails when the version has no section", () => {
    const r = notes("v9.9.9");
    expect(r.status).toBe(1);
    expect(r.stdout).toBe("");
    expect(notes("v0.4").status).toBe(1); // not a prefix match
  });
});
