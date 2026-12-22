import { describe, expect, it } from "vitest";
import { onlineReference, MAX_ONLINE_FILE_BYTES } from "./reference";
describe("private storage references", () => {
  it("separates provider, bucket, purpose and proposal", () => { expect(onlineReference("supabase:project-images/project-a/grant-a.webp", "image", "project-a")?.object).toBe("project-a/grant-a.webp"); expect(onlineReference("supabase:supporting-documents/project-a/grant-a.pdf", "evidence", "project-a")).not.toBeNull(); });
  it.each(["https://example.test/x.webp", "supabase:project-images/../x.webp", "supabase:other/a/b.webp", "supabase:project-images/a/b.pdf", "supabase:project-images/a/b.webp?token=x", "supabase:project-images/a/b.webp/extra"])("rejects unsafe reference %s", value => expect(onlineReference(value)).toBeNull());
  it("rejects cross-proposal and cross-purpose attachment", () => { expect(onlineReference("supabase:project-images/a/b.webp", "image", "different")).toBeNull(); expect(onlineReference("supabase:supporting-documents/a/b.webp", "image")).toBeNull(); expect(MAX_ONLINE_FILE_BYTES).toBe(10485760); });
});
