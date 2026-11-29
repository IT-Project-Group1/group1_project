import { describe, expect, it } from "vitest";
import { canSubmitProposal, isProposalSource } from "./proposal-source";

describe("proposal authoring permissions", () => {
  it.each([undefined, "students"] as const)("keeps legacy/student rounds open to signed-in students and organisers: %s", source => {
    expect(canSubmitProposal(source, "participant")).toBe(true);
    expect(canSubmitProposal(source, "organiser")).toBe(true);
    expect(canSubmitProposal(source, null)).toBe(false);
  });
  it("allows only organisers to provide projects in organiser rounds", () => {
    expect(canSubmitProposal("organisers", "organiser")).toBe(true);
    expect(canSubmitProposal("organisers", "participant")).toBe(false);
    expect(canSubmitProposal("organisers", undefined)).toBe(false);
  });
  it("does not accept unknown workflow choices", () => {
    expect(isProposalSource("students")).toBe(true);
    expect(isProposalSource("organisers")).toBe(true);
    for (const value of [null, "anyone", "", 1, {}]) expect(isProposalSource(value)).toBe(false);
  });
});
