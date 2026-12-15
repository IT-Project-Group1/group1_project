import { describe, expect, it } from "vitest";
import { decodeEvidence, evidenceContentType, evidenceFile, MAX_EVIDENCE_BYTES, prepareEvidenceFile, validEvidenceFile, validEvidenceUpload } from "./evidence-file";

const pdf = () => ({ bytes: new TextEncoder().encode("%PDF-1.4\nSupporting document\n%%EOF"), name: "costs.pdf", contentType: "application/pdf" });
describe("private supporting attachments", () => {
  it("keeps filenames out of storage paths and prevents executable download extensions", () => {
    const upload = { ...pdf(), name: "../costs.exe" };
    const file = evidenceFile("project-id", upload);
    expect(file).toMatchObject({ path: "proposal-evidence/project-id/attachment.pdf", contentType: "application/pdf" });
    expect(file.name).not.toContain("/");
    expect(file.name.endsWith(".pdf")).toBe(true);
    expect(validEvidenceFile(file, "project-id")).toBe(true);
    expect(validEvidenceFile(file, "other-project")).toBe(false);
    expect(validEvidenceFile({ ...file, path: "https://example.org/costs.pdf" }, "project-id")).toBe(false);
  });
  it("checks file signatures, MIME types and bounded sizes", () => {
    expect(validEvidenceUpload(pdf())).toBe(true);
    expect(validEvidenceUpload({ ...pdf(), contentType: "image/png" })).toBe(false);
    expect(validEvidenceUpload({ ...pdf(), bytes: new TextEncoder().encode("<script>alert(1)</script>") })).toBe(false);
    const oversized = new Uint8Array(MAX_EVIDENCE_BYTES + 1); oversized.set(pdf().bytes);
    expect(validEvidenceUpload({ ...pdf(), bytes: oversized })).toBe(false);
    expect(validEvidenceUpload({ ...pdf(), bytes: new Uint8Array() })).toBe(false);
    expect(evidenceContentType(new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,0]))).toBe("image/png");
    expect(evidenceContentType(new Uint8Array([255,216,255,0,0,0,0,0,0,0,0,0]))).toBe("image/jpeg");
    expect(evidenceContentType(new Uint8Array([82,73,70,70,0,0,0,0,87,69,66,80]))).toBe("image/webp");
  });
  it("prepares a supported browser file and rejects invalid types before reading it", async () => {
    const original = pdf();
    expect(await prepareEvidenceFile(new File([original.bytes], original.name, { type: original.contentType }))).toEqual(original);
    await expect(prepareEvidenceFile(new File([original.bytes], "unsafe.html", { type: "text/html" }))).rejects.toThrow("evidence_type");
    await expect(prepareEvidenceFile(new File([], "empty.pdf", { type: "application/pdf" }))).rejects.toThrow("evidence_size");
  });
  it("reads old notes without losing them, and rejects forged file references", () => {
    expect(decodeEvidence({ supportingInformation: "Existing private note" }, "old")).toEqual({ supportingInformation: "Existing private note" });
    expect(decodeEvidence({ file: evidenceFile("project", pdf()) }, "project")?.file).toMatchObject({ name: "costs.pdf" });
    expect(() => decodeEvidence({ file: evidenceFile("other", pdf()) }, "project")).toThrow("invalid_stored_evidence_file");
  });
});
