import { describe, expect, it } from "vitest";
import { normaliseProposal, parseEuros, validateProposal, splitProposalInput } from "./validation";

const valid = { title: "Student meals", description: "A fictional programme helping students with affordable meals.", requestedCents: 250000 };

describe("proposal validation", () => {
  it("keeps optional evidence separate and trims it", () => {
    expect(splitProposalInput({ ...valid, supportingUrl: "  https://example.org/project  ", supportingInformation: "  Cost breakdown  " })).toEqual({ proposal: valid, evidence: { supportingUrl: "https://example.org/project", supportingInformation: "Cost breakdown" } });
    expect(splitProposalInput({ ...valid, supportingUrl: " ", supportingInformation: " " })).toEqual({ proposal: valid, evidence: null });
  });
  it.each(["javascript:alert(1)", "data:text/html,test", "/project", "https://user:password@example.org", "https://example.org/a b", "https://example.org/" + "x".repeat(2048)])("rejects unsafe or invalid supporting link %s", supportingUrl => {
    expect(validateProposal({ ...valid, supportingUrl }).supportingUrl).toBe("supportingUrl");
  });
  it("limits additional information without making evidence mandatory", () => {
    expect(validateProposal(valid)).toEqual({});
    expect(validateProposal({ ...valid, supportingInformation: "x".repeat(2001) })).toEqual({ supportingInformation: "supportingInformation" });
  });
  it.each([["0.01", 1], ["1,05", 105], ["100000.00", 10000000], [" 2500 ", 250000]])("converts %s to exact integer cents", (input, expected) => {
    expect(parseEuros(input)).toBe(expected);
  });
  it.each(["", "1e3", "1.005", "1,000.00", "-1", "Infinity", "12 euros"])("refuses ambiguous or malformed amount %s", input => {
    expect(parseEuros(input)).toBeNaN();
  });
  it.each([0, -1, 10000001, 1.5, Number.NaN, Number.POSITIVE_INFINITY])("refuses out-of-range cents %s", requestedCents => {
    expect(validateProposal({ ...valid, requestedCents }).requestedCents).toBe("amount");
  });
  it("counts trimmed text and enforces both text limits", () => {
    expect(validateProposal({ ...valid, title: "    ", description: "too short" })).toEqual({ title: "title", description: "description" });
    expect(validateProposal({ ...valid, title: "x".repeat(121), description: "x".repeat(2001) })).toEqual({ title: "title", description: "description" });
    expect(normaliseProposal({ ...valid, title: "  Student meals  " }).title).toBe("Student meals");
  });
});
