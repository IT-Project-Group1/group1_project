import type { ProposalImage, ProposalImageUpload } from "./provider";
import { onlineReference, MAX_ONLINE_FILE_BYTES } from "@/lib/storage/reference";
import { onlineTesting } from "@/lib/config/environment";

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const MAX_IMAGE_SIDE = 1600;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export function imageContentType(bytes: Uint8Array): "image/webp" | "image/jpeg" | null {
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
  return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP" ? "image/webp" : null;
}
export function imagePath(proposalId: string, contentType: string = "image/webp") { return `proposal-images/${proposalId}/image.${contentType === "image/jpeg" ? "jpg" : "webp"}`; }
export function validImageReference(value: unknown, proposalId?: string): value is ProposalImage {
  if (!value || typeof value !== "object") return false;
  const image = value as ProposalImage;
  return typeof image.path === "string" && ((/^proposal-images\/[A-Za-z0-9_-]{1,128}\/image\.(webp|jpg)$/.test(image.path)
    && (proposalId === undefined || image.path === imagePath(proposalId) || image.path === imagePath(proposalId, "image/jpeg"))) || !!onlineReference(image.path, "image", proposalId))
    && Number.isInteger(image.width) && image.width > 0 && image.width <= MAX_IMAGE_SIDE
    && Number.isInteger(image.height) && image.height > 0 && image.height <= MAX_IMAGE_SIDE;
}
export function validImageUpload(image: ProposalImageUpload) {
  return validImageReference({ path: imagePath("validation"), width: image.width, height: image.height })
    && image.bytes instanceof Uint8Array && image.bytes.byteLength > 12 && image.bytes.byteLength <= MAX_IMAGE_BYTES
    && imageContentType(image.bytes) !== null;
}
export function imageFileError(file: Pick<File, "type" | "size">): "type" | "size" | null {
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) return "type";
  return file.size <= 0 || file.size > (onlineTesting() ? MAX_ONLINE_FILE_BYTES : MAX_IMAGE_BYTES) ? "size" : null;
}
