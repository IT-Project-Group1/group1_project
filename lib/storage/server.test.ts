import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { inspectImage } from "./server";
describe("server-side file validation", () => {
  it("decodes actual image dimensions", async () => { const data = await sharp({ create: { width: 40, height: 20, channels: 3, background: "white" } }).webp().toBuffer(); expect(await inspectImage(data, true)).toEqual({ width: 40, height: 20 }); });
  it("rejects spoofed, truncated and oversized files", async () => { await expect(inspectImage(new TextEncoder().encode("RIFF0000WEBP fake image bytes"), true)).rejects.toThrow("invalid-file"); await expect(inspectImage(new Uint8Array(10485761))).rejects.toThrow("invalid-file"); });
  it("rejects decoded images exceeding optimised dimensions", async () => { const data = await sharp({ create: { width: 1601, height: 1, channels: 3, background: "white" } }).webp().toBuffer(); await expect(inspectImage(data, true)).rejects.toThrow("invalid-file"); });
});
