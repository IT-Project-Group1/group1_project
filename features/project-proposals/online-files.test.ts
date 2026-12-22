import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { imageFileError } from "./image-validation";
import { validEvidenceUpload } from "./evidence-file";
import { prepareProposalImage } from "./prepare-image";
beforeEach(() => { vi.stubEnv("NEXT_PUBLIC_APP_ENV", "online-test"); vi.stubEnv("NEXT_PUBLIC_FIREBASE_EMULATORS", "false"); vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "group1-testing"); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
describe("online upload boundaries", () => {
  it("accepts originals up to exactly 10 MB and rejects the next byte", () => { expect(imageFileError({ type: "image/jpeg", size: 10485760 })).toBeNull(); expect(imageFileError({ type: "image/jpeg", size: 10485761 })).toBe("size"); expect(imageFileError({ type: "image/svg+xml", size: 100 })).toBe("type"); });
  it("keeps 10 MB supporting PDF and rejects larger/incorrect bytes", () => { const bytes = new Uint8Array(10485760); bytes.set(new TextEncoder().encode("%PDF-1.7\n")); expect(validEvidenceUpload({ bytes, name: "support.pdf", contentType: "application/pdf" })).toBe(true); expect(validEvidenceUpload({ bytes: new Uint8Array(10485761), name: "support.pdf", contentType: "application/pdf" })).toBe(false); expect(validEvidenceUpload({ bytes, name: "support.png", contentType: "image/png" })).toBe(false); });
  it.each([[4000, 2000, 1600, 800], [400, 200, 400, 200]])("compresses %ix%i without upscaling", async (inputWidth, inputHeight, width, height) => {
    const close = vi.fn(), canvas = { width: 0, height: 0, getContext: () => ({ drawImage: vi.fn() }), toBlob: vi.fn((done: (blob: Blob) => void, type: string, quality: number) => { const data = new Uint8Array(quality > .65 ? 700 * 1024 : 450 * 1024); data.set(new TextEncoder().encode("RIFF0000WEBP")); done(new Blob([data], { type })); }) };
    vi.stubGlobal("createImageBitmap", () => Promise.resolve({ width: inputWidth, height: inputHeight, close })); vi.stubGlobal("document", { createElement: () => canvas });
    const result = await prepareProposalImage(new File(["original"], "original.jpg", { type: "image/jpeg" }));
    expect(result.width).toBe(width); expect(result.height).toBe(height); expect(result.bytes.length).toBe(450 * 1024); expect(canvas.toBlob).toHaveBeenCalledTimes(3); expect(close).toHaveBeenCalledOnce();
  });
});
