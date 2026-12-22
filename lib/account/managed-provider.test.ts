import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const fake = vi.hoisted(() => ({ validated: vi.fn(), listen: vi.fn(), authChanged: undefined as (() => void) | undefined, stop: vi.fn() }));
vi.mock("firebase/auth", () => ({ onAuthStateChanged: (_auth: unknown, callback: () => void) => { fake.authChanged = callback; return fake.stop; }, createUserWithEmailAndPassword: vi.fn(), signInWithEmailAndPassword: vi.fn(), signOut: vi.fn() }));
vi.mock("firebase/firestore", () => ({ doc: vi.fn(() => ({})), onSnapshot: fake.listen, getDocFromServer: vi.fn(), runTransaction: vi.fn() }));
vi.mock("@/lib/firebase/client", () => ({ getDemoServices: () => ({ auth: {}, db: {} }) }));
vi.mock("@/lib/firebase/session", () => ({ getValidatedUser: fake.validated }));
import { createManagedAccountProvider } from "./managed-provider";
beforeEach(() => { vi.clearAllMocks(); fake.authChanged = undefined; });
afterEach(() => vi.restoreAllMocks());
describe("restored account subscriptions", () => {
  it("does not open Firestore after an invalid/restored session signs out", async () => { fake.validated.mockResolvedValue(null); const next = vi.fn(), error = vi.fn(), stop = createManagedAccountProvider().subscribe(next, error); fake.authChanged?.(); await vi.waitFor(() => expect(next).toHaveBeenCalledWith(null)); expect(fake.listen).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); stop(); });
  it("waits for validation before opening a private profile stream", async () => { let complete!: (user: unknown) => void; fake.validated.mockReturnValue(new Promise(resolve => { complete = resolve; })); const stop = createManagedAccountProvider().subscribe(vi.fn(), vi.fn()); fake.authChanged?.(); expect(fake.listen).not.toHaveBeenCalled(); complete({ uid: "synthetic", email: "synthetic@student.uibk.ac.at" }); await vi.waitFor(() => expect(fake.listen).toHaveBeenCalledOnce()); stop(); });
  it("ignores an old validation result after unmount/account replacement", async () => { let complete!: (user: unknown) => void; fake.validated.mockReturnValue(new Promise(resolve => { complete = resolve; })); const stop = createManagedAccountProvider().subscribe(vi.fn(), vi.fn()); fake.authChanged?.(); stop(); complete({ uid: "old", email: "old@student.uibk.ac.at" }); await Promise.resolve(); expect(fake.listen).not.toHaveBeenCalled(); expect(fake.stop).toHaveBeenCalledOnce(); });
});
