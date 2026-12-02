import { describe, expect, it } from "vitest";
import { spreadsheetSafeCSV, toCSV } from "../src/lib/files";

describe("spreadsheet-safe CSV exports", () => {
  it("neutralizes formulas but keeps numbers and normal text", () => {
    const csv = toCSV(["description", "amount", "notes"], [
      { description: '=HYPERLINK("http://evil.example","Click")', amount: -500, notes: "+1 555 0100" },
      { description: "@SUM(A1)", amount: "-12.50", notes: "- bullet" },
      { description: "Gaff tape, 2 rolls", amount: 1200, notes: "said \"thanks\"" },
      { description: "\tcmd", amount: "+3", notes: "50%" },
    ]);
    const safe = spreadsheetSafeCSV(csv);
    const lines = safe.trimEnd().split("\n");
    expect(lines[0]).toBe("description,amount,notes");
    expect(lines[1]).toBe(`"'=HYPERLINK(""http://evil.example"",""Click"")",-500,'+1 555 0100`);
    expect(lines[2]).toBe("'@SUM(A1),-12.50,'- bullet");
    expect(lines[3]).toBe('"Gaff tape, 2 rolls",1200,"said ""thanks"""');
    expect(lines[4]).toBe("'\tcmd,+3,50%");
    expect(safe.endsWith("\n")).toBe(true);
  });

  it("leaves a CSV with nothing risky unchanged", () => {
    const csv = toCSV(["a", "b"], [{ a: "x", b: 1 }, { a: "y, z", b: -2 }]);
    expect(spreadsheetSafeCSV(csv)).toBe(csv);
  });
});
