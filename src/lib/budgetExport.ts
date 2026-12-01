// Budget exports people can hand to a funder, board or collaborator:
// an Excel workbook (one sheet per project), a printable page (Save as PDF),
// and a plain spreadsheet CSV. Everything is built on this computer.
import { strToU8, zipSync } from "fflate";
import { toCSV } from "./files";
import type { ExpenseRow, IncomeRow } from "./budget";
import { round2 } from "./util";

export interface BudgetSection {
  name: string;
  subtitle?: string;
  exp: ExpenseRow[];
  inc: IncomeRow[];
}

export interface SectionTotals {
  budgeted: number;
  paid: number;
  remaining: number;
  incomeGoal: number; // net of sponsor fees
  incomeRaised: number; // net of sponsor fees
  gap: number; // income goal − expenses (negative = shortfall)
}

export function sectionTotals(s: BudgetSection): SectionTotals {
  const budgeted = round2(s.exp.reduce((a, r) => a + r.line.amount, 0));
  const paid = round2(s.exp.reduce((a, r) => a + r.paid, 0));
  const incomeGoal = round2(s.inc.reduce((a, r) => a + r.goalNet, 0));
  const incomeRaised = round2(s.inc.reduce((a, r) => a + r.raisedNet, 0));
  return { budgeted, paid, remaining: round2(budgeted - paid), incomeGoal, incomeRaised, gap: round2(incomeGoal - budgeted) };
}

const incType = (r: IncomeRow) => (r.line.type === "in-kind" ? "In-kind" : "Income");
const feePct = (r: IncomeRow) => (r.feeRate ? `${+(r.feeRate * 100).toFixed(2)}%` : "");

// ---------- Spreadsheet CSV (readable, with totals) ----------

const CSV_COLS = ["Project", "Section", "Category", "Item", "Quantity", "Rate", "Budgeted", "Paid / raised", "Remaining", "Details", "Notes"] as const;

export function budgetSpreadsheetCSV(sections: BudgetSection[]): string {
  const rows: Record<string, unknown>[] = [];
  for (const s of sections) {
    const t = sectionTotals(s);
    for (const r of s.exp)
      rows.push({ Project: s.name, Section: "Expense", Category: r.line.category, Item: r.line.line_item, Quantity: r.line.quantity, Rate: r.line.rate, Budgeted: r.line.amount, "Paid / raised": r.paid, Remaining: round2(r.line.amount - r.paid), Notes: r.line.notes });
    rows.push({ Project: s.name, Section: "Expense", Item: "Total expenses", Budgeted: t.budgeted, "Paid / raised": t.paid, Remaining: t.remaining });
    for (const r of s.inc)
      rows.push({
        Project: s.name, Section: incType(r), Category: r.line.category, Item: r.line.line_item, Budgeted: r.goalNet, "Paid / raised": r.raisedNet, Remaining: round2(r.goalNet - r.raisedNet),
        Details: [r.line.confidence, r.line.expected_date && `expected ${r.line.expected_date}`, r.feeRate && `net of ${feePct(r)} sponsor fee`].filter(Boolean).join("; "),
        Notes: r.line.notes,
      });
    rows.push({ Project: s.name, Section: "Income", Item: "Total income (net)", Budgeted: t.incomeGoal, "Paid / raised": t.incomeRaised, Remaining: round2(t.incomeGoal - t.incomeRaised) });
    rows.push({ Project: s.name, Item: t.gap < 0 ? "Shortfall (income − expenses)" : "Surplus (income − expenses)", Budgeted: t.gap });
  }
  return toCSV(CSV_COLS, rows);
}

// ---------- Printable HTML (Print / Save as PDF) ----------

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const BUDGET_PRINT_CSS = `
  .bp h2 { margin-top: 22pt; } .bp h2:first-child { margin-top: 0; }
  .bp .sub { color: #555; margin: -4pt 0 10pt; }
  .bp table { width: 100%; border-collapse: collapse; font: 10pt/1.4 "Helvetica Neue", Arial, sans-serif; margin-bottom: 12pt; }
  .bp th, .bp td { padding: 4pt 6pt; border-bottom: 1px solid #ddd; text-align: left; vertical-align: top; }
  .bp th { border-bottom: 1.5px solid #111; font-weight: 700; }
  .bp .r { text-align: right; white-space: nowrap; }
  .bp tfoot td { font-weight: 700; border-top: 1.5px solid #111; border-bottom: 0; }
  .bp .muted { color: #666; }
  .bp .summary td { border: 0; padding: 2pt 6pt; }
  .bp .neg { color: #a1262f; }
  .bp .section { break-inside: avoid-page; }
  .bp .page { break-after: page; } .bp .page:last-child { break-after: auto; }
`;

export function budgetPrintHtml(title: string, sections: BudgetSection[], money: (n: number) => string, preparedOn: string): string {
  const pages = sections.map((s) => {
    const t = sectionTotals(s);
    const exp = s.exp.length
      ? `<table><thead><tr><th>Category</th><th>Item</th><th>Notes</th><th class="r">Budgeted</th><th class="r">Paid</th><th class="r">Remaining</th></tr></thead><tbody>${s.exp
          .map((r) => `<tr><td>${esc(r.line.category)}</td><td>${esc(r.line.line_item)}</td><td class="muted">${esc(r.line.notes || (r.line.quantity !== 1 ? `${r.line.quantity} × ${money(r.line.rate)}` : ""))}</td><td class="r">${money(r.line.amount)}</td><td class="r">${money(r.paid)}</td><td class="r">${money(r.line.amount - r.paid)}</td></tr>`)
          .join("")}</tbody><tfoot><tr><td colspan="3">Total expenses</td><td class="r">${money(t.budgeted)}</td><td class="r">${money(t.paid)}</td><td class="r">${money(t.remaining)}</td></tr></tfoot></table>`
      : `<p class="muted">No expense lines.</p>`;
    const inc = s.inc.length
      ? `<table><thead><tr><th>Source</th><th>Category</th><th>Status</th><th class="r">Goal (net)</th><th class="r">Raised (net)</th></tr></thead><tbody>${s.inc
          .map((r) => `<tr><td>${esc(r.line.line_item)}${r.line.type === "in-kind" ? ` <span class="muted">(in-kind)</span>` : ""}</td><td>${esc(r.line.category)}</td><td class="muted">${esc([r.line.confidence, r.line.expected_date && `expected ${r.line.expected_date}`, r.feeRate && `net of ${feePct(r)} fee`].filter(Boolean).join(" · "))}</td><td class="r">${money(r.goalNet)}</td><td class="r">${money(r.raisedNet)}</td></tr>`)
          .join("")}</tbody><tfoot><tr><td colspan="3">Total income</td><td class="r">${money(t.incomeGoal)}</td><td class="r">${money(t.incomeRaised)}</td></tr></tfoot></table>`
      : `<p class="muted">No income sources.</p>`;
    const summary = `<table class="summary"><tbody>
      <tr><td>Total expenses</td><td class="r">${money(t.budgeted)}</td></tr>
      <tr><td>Total income (goal, net of fees)</td><td class="r">${money(t.incomeGoal)}</td></tr>
      <tr><td><strong>${t.gap < 0 ? "Shortfall" : "Surplus"}</strong></td><td class="r ${t.gap < 0 ? "neg" : ""}"><strong>${money(t.gap)}</strong></td></tr>
    </tbody></table>`;
    return `<div class="page"><h1>${esc(s.name)} budget</h1>${s.subtitle ? `<p class="sub">${esc(s.subtitle)}</p>` : ""}${summary}<div class="section"><h2>Expenses</h2>${exp}</div><div class="section"><h2>Income</h2>${inc}</div><p class="muted" style="font-size:9pt">Prepared ${esc(preparedOn)}.</p></div>`;
  });
  return `<style>${BUDGET_PRINT_CSS}</style><div class="bp" aria-label="${esc(title)}">${pages.join("")}</div>`;
}

// ---------- Excel workbook (.xlsx) ----------

type Cell = string | number | { f: string; v: number } | null;
interface Row { cells: Cell[]; style?: "head" | "total" | "title" }

const xmlEsc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const colName = (i: number) => { let s = ""; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };

// Style ids in styles.xml below.
const ST = { text: 0, bold: 1, money: 2, boldMoney: 3, title: 4, headRight: 5 };

function sheetXml(rows: Row[], widths: number[], moneyCols: Set<number>): string {
  const body = rows.map((row, ri) => {
    const r = ri + 1;
    const cells = row.cells.map((c, ci) => {
      if (c === null || c === "") return "";
      const ref = `${colName(ci)}${r}`;
      const bold = row.style === "head" || row.style === "total";
      if (typeof c === "string") {
        const s = row.style === "title" ? ST.title : row.style === "head" && moneyCols.has(ci) ? ST.headRight : bold ? ST.bold : ST.text;
        return `<c r="${ref}" t="inlineStr" s="${s}"><is><t xml:space="preserve">${xmlEsc(c)}</t></is></c>`;
      }
      const s = moneyCols.has(ci) ? (bold ? ST.boldMoney : ST.money) : bold ? ST.bold : ST.text;
      if (typeof c === "number") return `<c r="${ref}" s="${s}"><v>${c}</v></c>`;
      return `<c r="${ref}" s="${s}"><f>${xmlEsc(c.f)}</f><v>${c.v}</v></c>`;
    });
    return `<row r="${r}">${cells.join("")}</row>`;
  });
  const cols = widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>${cols}</cols><sheetData>${body.join("")}</sheetData><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
}

function sectionRows(s: BudgetSection): Row[] {
  const t = sectionTotals(s);
  const rows: Row[] = [{ cells: [`${s.name} budget`], style: "title" }];
  if (s.subtitle) rows.push({ cells: [s.subtitle] });
  rows.push({ cells: [] });

  // Expenses: Category | Item | Qty | Rate | Budgeted | Paid | Remaining | Notes
  rows.push({ cells: ["Expenses"], style: "head" });
  rows.push({ cells: ["Category", "Item", "Quantity", "Rate", "Budgeted", "Paid", "Remaining", "Notes"], style: "head" });
  const expStart = rows.length + 1;
  for (const r of s.exp) {
    const n = rows.length + 1;
    rows.push({ cells: [r.line.category, r.line.line_item, r.line.quantity, r.line.rate, r.line.amount, r.paid, { f: `E${n}-F${n}`, v: round2(r.line.amount - r.paid) }, r.line.notes || null] });
  }
  const expEnd = rows.length;
  const expTotalRow = rows.length + 1;
  const sum = (col: string, v: number) => (s.exp.length ? { f: `SUM(${col}${expStart}:${col}${expEnd})`, v } : 0);
  rows.push({ cells: ["Total expenses", null, null, null, sum("E", t.budgeted), sum("F", t.paid), sum("G", t.remaining)], style: "total" });
  rows.push({ cells: [] });

  // Income: Source | Category | Type | Status | Goal (net) | Raised (net) | Still to raise | Notes
  rows.push({ cells: ["Income"], style: "head" });
  rows.push({ cells: ["Source", "Category", "Type", "Status", "Goal (net)", "Raised (net)", "Still to raise", "Notes"], style: "head" });
  const incStart = rows.length + 1;
  for (const r of s.inc) {
    const n = rows.length + 1;
    const status = [r.line.confidence, r.line.expected_date && `expected ${r.line.expected_date}`, r.feeRate && `net of ${feePct(r)} fee`].filter(Boolean).join("; ");
    rows.push({ cells: [r.line.line_item, r.line.category, incType(r), status || null, r.goalNet, r.raisedNet, { f: `E${n}-F${n}`, v: round2(r.goalNet - r.raisedNet) }, r.line.notes || null] });
  }
  const incEnd = rows.length;
  const incTotalRow = rows.length + 1;
  const isum = (col: string, v: number) => (s.inc.length ? { f: `SUM(${col}${incStart}:${col}${incEnd})`, v } : 0);
  rows.push({ cells: ["Total income", null, null, null, isum("E", t.incomeGoal), isum("F", t.incomeRaised), isum("G", round2(t.incomeGoal - t.incomeRaised))], style: "total" });
  rows.push({ cells: [] });

  rows.push({ cells: ["Surplus / shortfall (income − expenses)", null, null, null, { f: `E${incTotalRow}-E${expTotalRow}`, v: t.gap }], style: "total" });
  return rows;
}

function sheetName(name: string, used: Set<string>): string {
  const base = (name.replace(/[[\]:*?/\\]/g, " ").trim() || "Budget").slice(0, 31);
  let n = base, i = 2;
  while (used.has(n.toLowerCase())) { const suf = ` (${i++})`; n = base.slice(0, 31 - suf.length) + suf; }
  used.add(n.toLowerCase());
  return n;
}

export function budgetToXlsx(sections: BudgetSection[]): Uint8Array {
  const used = new Set<string>();
  const sheets = (sections.length ? sections : [{ name: "Budget", exp: [], inc: [] }]).map((s) => ({
    name: sheetName(s.name, used),
    xml: sheetXml(sectionRows(s), [22, 30, 10, 12, 14, 14, 14, 40], new Set([3, 4, 5, 6])),
  }));
  const files: Record<string, Uint8Array> = {
    "[Content_Types].xml": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`),
    "_rels/.rels": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
    "xl/workbook.xml": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xmlEsc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets><calcPr fullCalcOnLoad="1"/></workbook>`),
    "xl/_rels/workbook.xml.rels": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`),
    "xl/styles.xml": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00;[Red]-#,##0.00"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="right"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`),
  };
  sheets.forEach((s, i) => (files[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(s.xml)));
  return zipSync(files);
}
