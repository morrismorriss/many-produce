import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { budgetFromCSV, expenseActuals, incomeActuals } from "../src/lib/budget";
import { budgetPrintHtml, budgetSpreadsheetCSV, budgetToXlsx, sectionTotals, type BudgetSection } from "../src/lib/budgetExport";
import type { LedgerEntry, Project } from "../src/lib/types";

const project = { slug: "a", name: "Hamlet <Redux>", fiscal_sponsor: "", sponsor_fee_rate: null } as unknown as Project;
const lines = budgetFromCSV(
  "category,type,line_item,quantity,rate,amount,notes\nArtist fees,expense,Director,1,1500,1500,\nVenue rental,expense,Theater,4,500,2000,4 weeks\nDonations,income,Crowdfunding,1,3000,3000,\n",
);
const ledger = [{ id: "e1", date: "2026-11-01", kind: "expense", amount: 500, category: "Artist fees", project_alloc: { a: 1 }, tags: [], source: "" }] as unknown as LedgerEntry[];
const section: BudgetSection = { name: project.name, exp: expenseActuals(lines, ledger, "a"), inc: incomeActuals(lines, ledger, project, []) };

describe("budget export", () => {
  it("totals expenses, income and the gap", () => {
    expect(sectionTotals(section)).toEqual({ budgeted: 3500, paid: 500, remaining: 3000, incomeGoal: 3000, incomeRaised: 0, gap: -500 });
  });

  it("writes a spreadsheet CSV with totals rows", () => {
    const csv = budgetSpreadsheetCSV([section]);
    expect(csv.split("\n")[0]).toBe("Project,Section,Category,Item,Quantity,Rate,Budgeted,Paid / raised,Remaining,Details,Notes");
    expect(csv).toContain("Total expenses,,,3500,500,3000");
    expect(csv).toContain("Shortfall (income − expenses),,,-500");
  });

  it("builds an xlsx with one sheet per project and SUM formulas", () => {
    const files = unzipSync(budgetToXlsx([section, { ...section }]));
    expect(Object.keys(files)).toEqual(expect.arrayContaining(["[Content_Types].xml", "xl/workbook.xml", "xl/worksheets/sheet1.xml", "xl/worksheets/sheet2.xml", "xl/styles.xml"]));
    const wb = strFromU8(files["xl/workbook.xml"]);
    expect(wb).toContain('name="Hamlet &lt;Redux&gt;"');
    expect(wb).toContain('name="Hamlet &lt;Redux&gt; (2)"');
    const sheet = strFromU8(files["xl/worksheets/sheet1.xml"]);
    expect(sheet).toContain("<f>SUM(E5:E6)</f><v>3500</v>");
    expect(sheet).toContain("Surplus / shortfall");
  });

  it("escapes names in the printable page", () => {
    const html = budgetPrintHtml("t", [section], (n) => `$${n}`, "2026-12-01");
    expect(html).toContain("Hamlet &lt;Redux&gt; budget");
    expect(html).toContain("Shortfall");
  });
});
