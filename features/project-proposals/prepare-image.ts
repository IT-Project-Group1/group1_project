"use client";
import { imageFileError, MAX_IMAGE_SIDE, validImageUpload } from "./image-validation";
import type { ProposalImageUpload } from "./provider";
import { onlineTesting } from "@/lib/config/environment";
import { OPTIMISED_IMAGE_BYTES } from "@/lib/storage/reference";

export async function prepareProposalImage(file: File): Promise<ProposalImageUpload> {
  const error = imageFileError(file);
  if (error) throw new Error(`proposal_image_${error}`);
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width < 1 || bitmap.height < 1 || bitmap.width * bitmap.height > 20_000_000) throw new Error("proposal_image_dimensions");
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale)), height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("proposal_image_decode");
    context.drawImage(bitmap, 0, 0, width, height);
    const encode = (type: string, quality = 0.85) => new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("proposal_image_decode")), type, quality));
    let encoded = await encode("image/webp");
    if (onlineTesting()) for (const quality of [0.75, 0.65, 0.55]) { if (encoded.size <= OPTIMISED_IMAGE_BYTES) break; encoded = await encode("image/webp", quality); }
    // Some browsers decode WebP but cannot encode it. Re-encode JPEG rather than
    // accidentally uploading their PNG fallback under a WebP content type.
    if (encoded.type !== "image/webp") {
      context.globalCompositeOperation = "destination-over";
      context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--oc-white").trim();
      context.fillRect(0, 0, width, height);
      encoded = await encode("image/jpeg");
      if (encoded.type !== "image/jpeg") throw new Error("proposal_image_decode");
    }
    const upload = { bytes: new Uint8Array(await encoded.arrayBuffer()), width, height };
    if (!validImageUpload(upload)) throw new Error("proposal_image_size");
    return upload;
  } finally { bitmap.close(); }
}
