import { describe, expect, it } from "vitest";
import { budgetFromCSV } from "../src/lib/budget";
import { buildSnapshot, isEntryFile, parsePhoneItem, parseSnapshot, planPhoneImport, type PhoneItem } from "../src/lib/phone";
import { DEFAULT_SETTINGS, type LedgerEntry, type Project } from "../src/lib/types";

const settings = { ...DEFAULT_SETTINGS, last_project: "hamlet", expense_categories: ["Props", "Venue rental"], income_categories: ["Donations"] };
const projects = [{ slug: "hamlet", name: "Hamlet", color: "#c00", status: "planning" }, { slug: "old", name: "Old show", color: "#999", status: "closed" }] as unknown as Project[];
const data = { ledger: [] as LedgerEntry[], todos: [], links: [], projects, settings };

const item = (o: Record<string, unknown>) => parsePhoneItem(JSON.stringify({ v: 1, created: "2026-12-01T10:00:00Z", ...o }));

describe("phone quick add", () => {
  it("reads valid items and rejects bad ones", () => {
    expect(item({ id: "a1", kind: "expense", amount: "12.345", date: "2026-11-30", description: "Gaff tape" })).toMatchObject({ kind: "expense", amount: 12.35, date: "2026-11-30" });
    expect(item({ id: "a1", kind: "expense", amount: 0 })).toBeNull();
    expect(item({ id: "a1", kind: "expense", amount: -5 })).toMatchObject({ amount: 5 });
    expect(item({ id: "", kind: "todo", text: "x" })).toBeNull();
    expect(item({ id: "../../x", kind: "todo", text: "Call venue" })).toMatchObject({ id: "x" });
    expect(item({ id: "a2", kind: "link", url: "" })).toBeNull();
    expect(item({ id: "a3", kind: "rm -rf" })).toBeNull();
    expect(parsePhoneItem("not json")).toBeNull();
    expect(item({ id: "a4", kind: "income", amount: 50, date: "garbage" })).toMatchObject({ date: "2026-12-01" });
  });

  it("only picks up entry files", () => {
    expect(isEntryFile("entry-abc.json")).toBe(true);
    expect(isEntryFile("snapshot.json")).toBe(false);
    expect(isEntryFile("entry-abc.json.mp-tmp")).toBe(false);
  });

  it("turns items into ledger entries, to-dos, links and ticks", () => {
    const items = [
      item({ id: "e1", kind: "expense", amount: 20, date: "2026-11-30", description: "Gaff tape", project: "hamlet", category: "Props", source: "Card", counterparty: "Hardware store", notes: "for the set" }),
      item({ id: "i1", kind: "income", amount: 100, project: "unknown-project" }),
      item({ id: "t1", kind: "todo", text: "Call venue", project: "hamlet", due: "2026-12-05" }),
      item({ id: "l1", kind: "link", url: "canva.com/x", title: "Poster", group: "Design", notes: "final" }),
      item({ id: "d1", kind: "done", todo: "td123" }),
    ] as PhoneItem[];
    const plan = planPhoneImport(items, data);
    expect(plan.entries).toHaveLength(2);
    expect(plan.entries[0]).toMatchObject({ id: "ph-e1", kind: "expense", amount: 20, project_alloc: { hamlet: 1 }, category: "Props", source: "Card", counterparty: "Hardware store", notes: "for the set\nAdded from phone" });
    // Unknown project falls back to the last one used; missing category to the first.
    expect(plan.entries[1]).toMatchObject({ id: "ph-i1", kind: "income", description: "Income", project_alloc: { hamlet: 1 }, category: "Donations" });
    expect(plan.todos).toEqual([{ id: "ph-t1", text: "Call venue", done: false, project: "hamlet", due: "2026-12-05", created: "2026-12-01", done_date: "" }]);
    expect(plan.links).toEqual([{ id: "ph-l1", title: "Poster", url: "canva.com/x", group: "Design", notes: "final" }]);
    expect(plan.done).toEqual([{ id: "td123", date: "2026-12-01" }]);
  });

  it("never adds the same phone item twice", () => {
    const e = item({ id: "e1", kind: "expense", amount: 20 })!;
    const first = planPhoneImport([e, e], data);
    expect(first.entries).toHaveLength(1);
    expect(first.skipped).toBe(1);
    const again = planPhoneImport([e], { ...data, ledger: first.entries });
    expect(again.entries).toHaveLength(0);
    expect(again.skipped).toBe(1);
  });

  it("builds a snapshot without closed projects or finished to-dos", () => {
    const budgets = { hamlet: budgetFromCSV("category,type,line_item,quantity,rate,amount,notes\nProps,expense,Swords,1,300,300,\nDonations,income,Crowdfunding,1,1000,1000,\n") };
    const ledger = [
      { id: "e1", date: "2026-11-01", kind: "expense", amount: 120, category: "Props", project_alloc: { hamlet: 1 }, tags: [], source: "" },
      { id: "i1", date: "2026-11-02", kind: "income", amount: 400, category: "Donations", project_alloc: { hamlet: 1 }, tags: [], source: "" },
    ] as unknown as LedgerEntry[];
    const snap = buildSnapshot({ projects, settings, links: [], budgets, ledger, sponsors: [], todos: [{ id: "a", text: "x", done: true, project: "", due: "", created: "", done_date: "" }, { id: "b", text: "y", done: false, project: "", due: "", created: "", done_date: "" }] });
    expect(snap.budgets).toEqual([{
      project: "hamlet", total: 300, paid: 120, still_to_pay: 180, income_raised: 400, income_goal: 1000,
      expenses: [{ item: "Swords", category: "Props", budgeted: 300, paid: 120 }],
      income: [{ item: "Crowdfunding", category: "Donations", goal: 1000, raised: 400, confidence: "", expected: "", in_kind: false }],
    }]);
    expect(snap.projects.map((p) => p.slug)).toEqual(["hamlet"]);
    expect(snap.todos.map((t) => t.id)).toEqual(["b"]);
    expect(parseSnapshot(JSON.stringify({ ...snap, updated: "now" }))?.projects).toHaveLength(1);
    expect(parseSnapshot("{}")).toBeNull();
  });
});

describe("phone inbox on the desktop", () => {
  it("adds phone items to the vault, trashes the files and refreshes the snapshot", async () => {
    const { MemoryFS } = await import("../src/lib/fs");
    const { sampleVault } = await import("../src/lib/seed");
    const { loadVault } = await import("../src/lib/vault");
    const { useStore } = await import("../src/store");
    const fs = new MemoryFS({
      ...sampleVault("2026-12-01"),
      "phone/snapshot.json": "{}",
      "phone/entry-e1.json": JSON.stringify({ v: 1, id: "e1", created: "2026-12-01T10:00:00Z", kind: "expense", amount: 42, date: "2026-12-01", description: "Gaff tape" }),
      "phone/entry-t1.json": JSON.stringify({ v: 1, id: "t1", created: "2026-12-01T10:00:00Z", kind: "todo", text: "Call the venue" }),
      "phone/entry-bad.json": "oops",
    });
    useStore.getState().init(fs, await loadVault(fs));
    await useStore.getState().syncPhone();
    const d = useStore.getState().data;
    expect(d.ledger.find((e) => e.id === "ph-e1")).toMatchObject({ amount: 42, description: "Gaff tape" });
    expect(d.todos.find((t) => t.id === "ph-t1")?.text).toBe("Call the venue");
    // Saved to disk, not just in memory.
    const reloaded = await loadVault(fs);
    expect(reloaded.ledger.some((e) => e.id === "ph-e1")).toBe(true);
    // Imported files are gone from phone/, the bad one is left for a person to look at.
    const left = (await fs.list("phone")).map((e) => e.name).sort();
    expect(left).toEqual(["entry-bad.json", "snapshot.json"]);
    const snap = parseSnapshot(await fs.read("phone/snapshot.json"));
    expect(snap?.todos.some((t) => t.id === "ph-t1")).toBe(true);
    expect(snap?.projects.length).toBeGreaterThan(0);

    // Running again changes nothing (no duplicates).
    const before = useStore.getState().data.ledger.length;
    await useStore.getState().syncPhone();
    expect(useStore.getState().data.ledger.length).toBe(before);
  });

  it("does nothing for a vault with no phone folder", async () => {
    const { MemoryFS } = await import("../src/lib/fs");
    const { sampleVault } = await import("../src/lib/seed");
    const { loadVault } = await import("../src/lib/vault");
    const { useStore } = await import("../src/store");
    const fs = new MemoryFS(sampleVault("2026-12-01"));
    useStore.getState().init(fs, await loadVault(fs));
    await useStore.getState().syncPhone();
    expect(await fs.read("phone/snapshot.json")).toBeNull();
  });
});

describe("phone folder made on the phone and moved into the vault", () => {
  it("is picked up under its own name", async () => {
    const { MemoryFS } = await import("../src/lib/fs");
    const { sampleVault } = await import("../src/lib/seed");
    const { loadVault } = await import("../src/lib/vault");
    const { useStore } = await import("../src/store");
    const fs = new MemoryFS({
      ...sampleVault("2026-12-01"),
      "Many Produce phone/snapshot.json": "{}",
      "Many Produce phone/entry-x1.json": JSON.stringify({ v: 1, id: "x1", created: "2026-12-01T10:00:00Z", kind: "income", amount: 75, description: "Door sales" }),
    });
    useStore.getState().init(fs, await loadVault(fs));
    await useStore.getState().syncPhone();
    expect(useStore.getState().data.ledger.find((e) => e.id === "ph-x1")?.amount).toBe(75);
    expect((await fs.list("Many Produce phone")).map((e) => e.name)).toEqual(["snapshot.json"]);
    expect(parseSnapshot(await fs.read("Many Produce phone/snapshot.json"))?.projects.length).toBeGreaterThan(0);
  });
});

describe("snapshot updates for Google Drive", () => {
  it("recognises snapshot copies but not entries", async () => {
    const { isSnapshotFile } = await import("../src/lib/phone");
    expect(isSnapshotFile("snapshot.json")).toBe(true);
    expect(isSnapshotFile("snapshot (1).json")).toBe(true);
    expect(isSnapshotFile("snapshot(2).json")).toBe(true);
    expect(isSnapshotFile("entry-abc.json")).toBe(false);
    expect(isSnapshotFile("snapshot.json.mp-tmp")).toBe(false);
  });

  it("updates every snapshot copy in place, never by replacing the file", async () => {
    const { MemoryFS } = await import("../src/lib/fs");
    const { sampleVault } = await import("../src/lib/seed");
    const { loadVault } = await import("../src/lib/vault");
    const { useStore } = await import("../src/store");
    const fs = new MemoryFS({ ...sampleVault("2026-12-01"), "Many Produce phone/snapshot.json": "{}", "Many Produce phone/snapshot (1).json": "{}" });
    const inPlace: string[] = [];
    const replaced: string[] = [];
    const write = fs.write.bind(fs);
    Object.assign(fs, {
      writeInPlace: async (p: string, c: string) => { inPlace.push(p); await write(p, c); },
      write: async (p: string, c: string) => { replaced.push(p); await write(p, c); },
    });
    useStore.getState().init(fs, await loadVault(fs));
    await useStore.getState().syncPhone();
    expect(inPlace.sort()).toEqual(["Many Produce phone/snapshot (1).json", "Many Produce phone/snapshot.json"]);
    expect(replaced.filter((p) => p.includes("snapshot"))).toEqual([]);
    expect(parseSnapshot(await fs.read("Many Produce phone/snapshot (1).json"))?.budgets?.length).toBeGreaterThan(0);
  });
});
