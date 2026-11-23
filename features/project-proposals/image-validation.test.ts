import { describe, expect, it } from "vitest";
import { imageFileError, imagePath, MAX_IMAGE_BYTES, validImageReference, validImageUpload } from "./image-validation";

export function imageUpload() {
  return { bytes: new Uint8Array([82, 73, 70, 70, 5, 0, 0, 0, 87, 69, 66, 80, 0]), width: 600, height: 400 };
}
describe("optional proposal pictures", () => {
  it("accepts the three raster formats and enforces the input size cap", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"]) expect(imageFileError({ type, size: MAX_IMAGE_BYTES })).toBeNull();
    expect(imageFileError({ type: "image/svg+xml", size: 100 })).toBe("type");
    expect(imageFileError({ type: "application/pdf", size: 100 })).toBe("type");
    expect(imageFileError({ type: "image/png", size: 0 })).toBe("size");
    expect(imageFileError({ type: "image/png", size: MAX_IMAGE_BYTES + 1 })).toBe("size");
  });
  it("requires bounded dimensions and normalized WebP bytes before storage", () => {
    const image = imageUpload();
    expect(validImageUpload(image)).toBe(true);
    for (const invalid of [{ ...image, bytes: new Uint8Array([1, 2, 3]) }, { ...image, width: 1601 }, { ...image, height: 0 }, { ...image, width: 1.2 }]) expect(validImageUpload(invalid)).toBe(false);
  });
  it("accepts canonical proposal-only paths, refusing URLs and path mismatches", () => {
    const image = { path: imagePath("proposal-1"), width: 600, height: 400 };
    expect(validImageReference(image, "proposal-1")).toBe(true);
    expect(validImageReference(image, "proposal-2")).toBe(false);
    expect(validImageReference({ ...image, path: "https://external.invalid/image.webp" })).toBe(false);
    expect(validImageReference({ ...image, path: "proposal-images/../image.webp" })).toBe(false);
  });
});
