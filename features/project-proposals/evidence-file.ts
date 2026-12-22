import type { ProposalEvidence, ProposalEvidenceFile, ProposalEvidenceUpload } from "./provider";
import { normaliseEvidence } from "./validation";
import { onlineReference, MAX_ONLINE_FILE_BYTES } from "@/lib/storage/reference";
import { onlineTesting } from "@/lib/config/environment";

export const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024;
export const EVIDENCE_EXTENSIONS = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
const unsafeNameCharacter = (character: string) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127 || character === "/" || character === "\\";

export function evidenceContentType(bytes: Uint8Array): keyof typeof EVIDENCE_EXTENSIONS | null {
  if (bytes.length < 12) return null;
  if (String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-") return "application/pdf";
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value)) return "image/png";
  if (String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}
export function validEvidenceUpload(file: ProposalEvidenceUpload): boolean {
  return file.bytes instanceof Uint8Array && file.bytes.length <= (onlineTesting() ? MAX_ONLINE_FILE_BYTES : MAX_EVIDENCE_BYTES)
    && evidenceContentType(file.bytes) === file.contentType && file.contentType in EVIDENCE_EXTENSIONS
    && typeof file.name === "string" && file.name.trim().length > 0 && file.name.length <= 255;
}
export function evidenceFile(id: string, file: ProposalEvidenceUpload): ProposalEvidenceFile {
  if (!validEvidenceUpload(file)) throw new Error("invalid_proposal_evidence_file");
  const extension = EVIDENCE_EXTENSIONS[file.contentType as keyof typeof EVIDENCE_EXTENSIONS];
  const base = [...file.name].map(character => unsafeNameCharacter(character) ? "_" : character).join("").trim().replace(/\.[^.]*$/, "").slice(0, 140) || "attachment";
  return { path: `proposal-evidence/${id}/attachment.${extension}`, name: `${base}.${extension}`, contentType: file.contentType, size: file.bytes.length };
}
export function validEvidenceFile(value: unknown, id: string): value is ProposalEvidenceFile {
  if (!value || typeof value !== "object") return false;
  const file = value as ProposalEvidenceFile;
  return /^[A-Za-z0-9_-]{1,128}$/.test(id) && typeof file.contentType === "string"
    && Object.hasOwn(EVIDENCE_EXTENSIONS, file.contentType)
    && (file.path === `proposal-evidence/${id}/attachment.${EVIDENCE_EXTENSIONS[file.contentType as keyof typeof EVIDENCE_EXTENSIONS]}` || !!onlineReference(file.path, "evidence", id))
    && typeof file.name === "string" && file.name.length > 0 && file.name.length <= 160
    && ![...file.name].some(unsafeNameCharacter)
    && file.name.endsWith(`.${EVIDENCE_EXTENSIONS[file.contentType as keyof typeof EVIDENCE_EXTENSIONS]}`)
    && Number.isSafeInteger(file.size) && file.size >= 12 && file.size <= (onlineReference(file.path) ? MAX_ONLINE_FILE_BYTES : MAX_EVIDENCE_BYTES);
}
export function decodeEvidence(value: Record<string, unknown>, id: string): ProposalEvidence | null {
  const notes = normaliseEvidence({ supportingUrl: value.supportingUrl as string | undefined, supportingInformation: value.supportingInformation as string | undefined });
  if (value.file !== undefined && !validEvidenceFile(value.file, id)) throw new Error("invalid_stored_evidence_file");
  return value.file ? { ...notes, file: value.file as ProposalEvidenceFile } : notes;
}
export async function prepareEvidenceFile(file: File): Promise<ProposalEvidenceUpload> {
  if (!Object.hasOwn(EVIDENCE_EXTENSIONS, file.type)) throw new Error("evidence_type");
  if (file.size < 12 || file.size > (onlineTesting() ? MAX_ONLINE_FILE_BYTES : MAX_EVIDENCE_BYTES)) throw new Error("evidence_size");
  const upload = { bytes: new Uint8Array(await file.arrayBuffer()), name: file.name, contentType: file.type };
  if (!validEvidenceUpload(upload)) throw new Error("evidence_type");
  return upload;
}
