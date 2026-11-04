import type { ListParams, Ngo } from "@/lib/oc-api";

/**
 * The provider seam. UI and logic for this feature talk to NgoProvider and
 * nothing else. There are two implementations (fixture, api) that return
 * identical shapes (the camelCase API types); when we port the feature into the
 * real platform we swap in a third one that reads the real data.
 */
export interface NgoProvider {
  readonly source: "fixture" | "api";
  list(params?: ListParams): Promise<{ items: Ngo[]; nextCursor: string | null }>;
  get(ngoId: string): Promise<Ngo | undefined>;
}
