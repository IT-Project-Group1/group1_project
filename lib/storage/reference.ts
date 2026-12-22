export const MAX_ONLINE_FILE_BYTES = 10 * 1024 * 1024;
export const OPTIMISED_IMAGE_BYTES = 500 * 1024;
export type StoragePurpose = "image" | "evidence";
export function onlineReference(path: unknown, purpose?: StoragePurpose, proposalId?: string) {
  if (typeof path !== "string") return null;
  const match = /^supabase:(project-images|supporting-documents)\/([A-Za-z0-9_-]{1,128})\/([A-Za-z0-9_-]{1,128})\.(webp|jpg|png|pdf)$/.exec(path);
  if (!match || (proposalId && match[2] !== proposalId) || (purpose && match[1] !== (purpose === "image" ? "project-images" : "supporting-documents")) || (match[1] === "project-images" && match[4] !== "webp")) return null;
  return { bucket: match[1], proposalId: match[2], grantId: match[3], object: path.slice(path.indexOf(":") + 1).split("/").slice(1).join("/") };
}
