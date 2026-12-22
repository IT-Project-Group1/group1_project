import { describe, expect, it, vi } from "vitest";
const fake = vi.hoisted(() => ({ where: vi.fn(() => "published-filter"), query: vi.fn(() => "published-query"), stop: vi.fn() }));
vi.mock("firebase/firestore", () => ({
  collection: vi.fn(() => "public-proposals"), where: fake.where, query: fake.query,
  onSnapshot: vi.fn((_source, next) => { queueMicrotask(() => next({ docs: [] })); return fake.stop; }),
}));
vi.mock("@/lib/firebase/client", () => ({ getDemoServices: () => ({ auth: { currentUser: null }, db: {} }) }));
vi.mock("@/lib/account", () => ({ getAccountProvider: vi.fn() }));
vi.mock("@/lib/backend/client", () => ({ authenticatedRequest: vi.fn() }));
import { createCloudProposalProvider } from "./cloud-provider";

describe("public cloud proposal listing", () => {
  it("constrains anonymous reads to published proposals as required by cloud rules", async () => {
    expect(await createCloudProposalProvider().list()).toEqual([]);
    expect(fake.where).toHaveBeenCalledWith("status", "==", "published");
    expect(fake.query).toHaveBeenCalledWith("public-proposals", "published-filter");
    expect(fake.stop).toHaveBeenCalledOnce();
  });
});
