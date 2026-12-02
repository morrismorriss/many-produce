// Phone quick add (the web page at mobile.html).
//
// The phone never edits vault files. It writes one small JSON file per item
// into `phone/` inside the vault (which lives in the user's Google Drive), and
// the desktop app picks those up, adds them to the ledger / to-dos / links,
// then moves the files to the trash. One file per item means the phone and
// the computer can never overwrite each other.
//
// So the phone can show projects, categories, links and to-dos, the desktop
// app keeps `phone/snapshot.json` up to date. The phone creates that file
// first (Google only lets the page read files it created), and the desktop
// app only ever updates it, never creates it.
import type { HubLink, HubTodo, LedgerEntry, VaultData } from "./types";
import { round2 } from "./util";
import { expenseActuals, incomeActuals, summarize } from "./budget";

/** Where the phone quick add is published (GitHub Pages). */
export const PHONE_URL = "https://morrismorriss.github.io/many-produce/";
export const PHONE_DIR = "phone";
/** Made in My Drive when the folder chooser can't be used; the person moves it into the vault. */
export const LOOSE_PHONE_DIR = "Many Produce phone";
/** Folders in the vault the desktop app checks for phone items. */
export const PHONE_DIRS = [PHONE_DIR, LOOSE_PHONE_DIR];
export const SNAPSHOT_FILE = "snapshot.json";
export const SNAPSHOT_PATH = `${PHONE_DIR}/${SNAPSHOT_FILE}`;
export const ENTRY_PREFIX = "entry-";

interface Base { v: 1; id: string; created: string }
export interface PhoneMoney extends Base {
  kind: "income" | "expense";
  date: string;
  amount: number;
  description: string;
  project: string;
  category: string;
  source: string;
  counterparty: string;
  notes: string;
}
export interface PhoneTodo extends Base { kind: "todo"; text: string; project: string; due: string }
export interface PhoneLink extends Base { kind: "link"; title: string; url: string; group: string; notes: string }
/** Tick off a to-do that's already in the vault. */
export interface PhoneDone extends Base { kind: "done"; todo: string; date: string }
export type PhoneItem = PhoneMoney | PhoneTodo | PhoneLink | PhoneDone;

export interface PhoneSnapshot {
  v: 1;
  updated: string;
  currency: string;
  last_project: string;
  projects: { slug: string; name: string; color: string }[];
  expense_categories: string[];
  income_categories: string[];
  money_sources: string[];
  links: HubLink[];
  todos: HubTodo[]; // open ones only
  /** Budget overview per open project (missing from snapshots made by 0.4.0). */
  budgets?: PhoneBudget[];
}

export interface PhoneBudget {
  project: string; // slug
  total: number;
  paid: number;
  still_to_pay: number;
  income_raised: number; // net of sponsor fees
  income_goal: number; // net of sponsor fees
  expenses: { item: string; category: string; budgeted: number; paid: number }[];
  income: { item: string; category: string; goal: number; raised: number; confidence: string; expected: string; in_kind: boolean }[];
}

export const entryFileName = (id: string) => `${ENTRY_PREFIX}${id}.json`;
/** snapshot.json, or a copy Drive made such as "snapshot (1).json". */
export const isSnapshotFile = (name: string) => /^snapshot(\s*\(\d+\))?\.json$/.test(name);
export const isEntryFile = (name: string) => name.startsWith(ENTRY_PREFIX) && name.endsWith(".json");

const str = (x: unknown, max = 500) => (typeof x === "string" ? x.trim().slice(0, max) : "");
const isoDate = (x: unknown) => (typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : "");

/** Read one phone file. Anything malformed comes back null and is left alone. */
export function parsePhoneItem(text: string): PhoneItem | null {
  let o: Record<string, unknown>;
  try { o = JSON.parse(text); } catch { return null; }
  if (!o || typeof o !== "object") return null;
  const id = str(o.id, 60).replace(/[^a-zA-Z0-9_-]/g, "");
  if (!id) return null;
  const base = { v: 1 as const, id, created: str(o.created, 40) };
  if (o.kind === "income" || o.kind === "expense") {
    const amount = round2(Math.abs(Number(o.amount)));
    if (!Number.isFinite(amount) || amount <= 0) return null;
    return {
      ...base, kind: o.kind, amount,
      date: isoDate(o.date) || base.created.slice(0, 10),
      description: str(o.description, 200), project: str(o.project, 80), category: str(o.category, 80),
      source: str(o.source, 80), counterparty: str(o.counterparty, 120), notes: str(o.notes, 2000),
    };
  }
  if (o.kind === "todo") {
    const text = str(o.text, 300);
    return text ? { ...base, kind: "todo", text, project: str(o.project, 80), due: isoDate(o.due) } : null;
  }
  if (o.kind === "done") {
    const todo = str(o.todo, 80);
    return todo ? { ...base, kind: "done", todo, date: isoDate(o.date) || base.created.slice(0, 10) } : null;
  }
  if (o.kind === "link") {
    const url = str(o.url, 2000);
    return url ? { ...base, kind: "link", url, title: str(o.title, 200), group: str(o.group, 80), notes: str(o.notes, 2000) } : null;
  }
  return null;
}

/** IDs that phone items get in the vault, so the same file is never added twice. */
export const vaultId = (item: PhoneItem) => `ph-${item.id}`;

export interface PhoneImport {
  entries: LedgerEntry[];
  todos: HubTodo[];
  links: HubLink[];
  done: { id: string; date: string }[]; // to-dos to tick off
  skipped: number; // already in the vault
}

/** Turn phone items into ledger entries, to-dos and links, skipping any already added. */
export function planPhoneImport(items: PhoneItem[], data: Pick<VaultData, "ledger" | "todos" | "links" | "projects" | "settings">): PhoneImport {
  const have = new Set([...data.ledger.map((e) => e.id), ...data.todos.map((t) => t.id), ...data.links.map((l) => l.id)]);
  const slugs = new Set(data.projects.map((p) => p.slug));
  const fallback = slugs.has(data.settings.last_project) ? data.settings.last_project : data.projects[0]?.slug ?? "";
  const out: PhoneImport = { entries: [], todos: [], links: [], done: [], skipped: 0 };
  for (const it of items) {
    if (it.kind === "done") { out.done.push({ id: it.todo, date: it.date }); continue; }
    const id = vaultId(it);
    if (have.has(id)) { out.skipped++; continue; }
    have.add(id);
    if (it.kind === "income" || it.kind === "expense") {
      const project = slugs.has(it.project) ? it.project : fallback;
      const cats = it.kind === "income" ? data.settings.income_categories : data.settings.expense_categories;
      out.entries.push({
        id, date: it.date, kind: it.kind, amount: it.amount,
        description: it.description || (it.kind === "income" ? "Income" : "Expense"),
        project_alloc: project ? { [project]: 1 } : {},
        category: it.category || cats[0] || "Other",
        source: it.source, counterparty: it.counterparty, tags: [], receipt: "", restricted_to: "",
        linked_payment: "", linked_shopping_item: "",
        notes: [it.notes, "Added from phone"].filter(Boolean).join("\n"),
      });
    } else if (it.kind === "todo") {
      out.todos.push({ id, text: it.text, done: false, project: slugs.has(it.project) ? it.project : "", due: it.due, created: it.created.slice(0, 10), done_date: "" });
    } else if (it.kind === "link") {
      out.links.push({ id, title: it.title, url: it.url, group: it.group, notes: it.notes });
    }
  }
  return out;
}

/** What the phone needs to show: projects, categories, sources, links and open to-dos. */
export function buildSnapshot(d: Pick<VaultData, "projects" | "settings" | "links" | "todos" | "budgets" | "ledger" | "sponsors">): Omit<PhoneSnapshot, "updated"> {
  const open = d.projects.filter((p) => p.status !== "closed");
  const budgets: PhoneBudget[] = open.map((p) => {
    const lines = d.budgets[p.slug] ?? [];
    const exp = expenseActuals(lines, d.ledger, p.slug);
    const inc = incomeActuals(lines, d.ledger, p, d.sponsors);
    const s = summarize(exp, inc);
    return {
      project: p.slug, total: s.total, paid: s.paid, still_to_pay: s.stillToPay, income_raised: s.incomeRaised, income_goal: s.incomeProjected,
      expenses: exp.map((r) => ({ item: r.line.line_item, category: r.line.category, budgeted: r.line.amount, paid: r.paid })),
      income: inc.map((r) => ({ item: r.line.line_item, category: r.line.category, goal: r.goalNet, raised: r.raisedNet, confidence: r.line.confidence, expected: r.line.expected_date, in_kind: r.line.type === "in-kind" })),
    };
  });
  return {
    v: 1,
    currency: d.settings.currency,
    last_project: d.settings.last_project,
    projects: d.projects.filter((p) => p.status !== "closed").map((p) => ({ slug: p.slug, name: p.name, color: p.color })),
    expense_categories: d.settings.expense_categories,
    income_categories: d.settings.income_categories,
    money_sources: d.settings.money_sources.map((s) => s.name),
    links: d.links,
    todos: d.todos.filter((t) => !t.done),
    budgets,
  };
}

export function parseSnapshot(text: string | null): PhoneSnapshot | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text);
    return o && o.v === 1 && Array.isArray(o.projects) ? (o as PhoneSnapshot) : null;
  } catch {
    return null;
  }
}
