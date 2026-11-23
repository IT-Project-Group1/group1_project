import { afterEach, describe, expect, it, vi } from "vitest";
import { prepareProposalImage } from "./prepare-image";
const imageUpload = () => ({ bytes: new Uint8Array([82, 73, 70, 70, 5, 0, 0, 0, 87, 69, 66, 80, 0]), width: 600, height: 400 });

describe("image processing before upload", () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it("rejects disallowed types before decoding", async () => {
    const decoder = vi.fn(); vi.stubGlobal("createImageBitmap", decoder);
    await expect(prepareProposalImage(new File(["<svg/>"], "picture.svg", { type: "image/svg+xml" }))).rejects.toThrow("proposal_image_type");
    expect(decoder).not.toHaveBeenCalled();
  });
  it("resizes and re-encodes without uploading original filenames or metadata", async () => {
    const close = vi.fn(), draw = vi.fn();
    const canvas = { width: 0, height: 0, getContext: () => ({ drawImage: draw }), toBlob: vi.fn((done: (value: Blob) => void) => done(new Blob([imageUpload().bytes], { type: "image/webp" }))) };
    vi.stubGlobal("document", { createElement: () => canvas });
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue({ width: 3200, height: 1600, close }));
    const upload = await prepareProposalImage(new File(["jpeg"], "private-name.jpeg", { type: "image/jpeg" }));
    expect(upload.width).toBe(1600); expect(upload.height).toBe(800);
    expect(canvas.toBlob).toHaveBeenCalledWith(expect.any(Function), "image/webp", 0.85);
    expect(Object.keys(upload).sort()).toEqual(["bytes", "height", "width"]);
    expect(close).toHaveBeenCalledOnce();
  });
  it("refuses excessive decoded dimensions and releases the bitmap", async () => {
    const close = vi.fn(); vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue({ width: 10000, height: 10000, close }));
    await expect(prepareProposalImage(new File(["png"], "picture.png", { type: "image/png" }))).rejects.toThrow("proposal_image_dimensions");
    expect(close).toHaveBeenCalledOnce();
  });
  it("uses JPEG when the browser cannot encode WebP", async () => {
    const context = { drawImage: vi.fn(), fillRect: vi.fn(), fillStyle: "", globalCompositeOperation: "" };
    const jpeg = new Uint8Array([255, 216, 255, 224, 0, 0, 0, 0, 0, 0, 0, 255, 217]);
    const canvas = { width: 0, height: 0, getContext: () => context,
      toBlob: vi.fn((done: (value: Blob) => void, type: string) => done(new Blob([jpeg], { type: type === "image/webp" ? "image/png" : "image/jpeg" }))) };
    vi.stubGlobal("document", { createElement: () => canvas, documentElement: {} });
    vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => "white" }));
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue({ width: 600, height: 400, close: vi.fn() }));
    const result = await prepareProposalImage(new File(["png"], "image.png", { type: "image/png" }));
    expect(result.bytes).toEqual(jpeg);
    expect(canvas.toBlob).toHaveBeenLastCalledWith(expect.any(Function), "image/jpeg", 0.85);
    expect(context.fillRect).toHaveBeenCalledOnce();
  });
});
