import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ services: vi.fn(), validate: vi.fn(), observeAuth: vi.fn(), snapshot: vi.fn(), read: vi.fn(), stopAuth: vi.fn() }));
vi.mock("@/lib/firebase/client", () => ({ getDemoServices: mocks.services }));
vi.mock("@/lib/firebase/session", () => ({ getValidatedUser: mocks.validate }));
vi.mock("firebase/auth", () => ({
  onAuthStateChanged: mocks.observeAuth, createUserWithEmailAndPassword: vi.fn(),
  signInWithEmailAndPassword: vi.fn(), signOut: vi.fn(), deleteUser: vi.fn(),
}));
vi.mock("firebase/firestore", () => ({ doc: vi.fn(), getDocFromServer: mocks.read, onSnapshot: mocks.snapshot, runTransaction: vi.fn() }));
import { createEmulatorAccountProvider } from "./emulator-provider";

describe("profile reads after restored-session validation", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.services.mockReturnValue({ auth: {}, db: {} });
    mocks.observeAuth.mockReturnValue(mocks.stopAuth);
  });
  it("returns signed out without opening Firestore for a cleared stale session", async () => {
    mocks.validate.mockResolvedValue(null);
    expect(await createEmulatorAccountProvider().current()).toBeNull();
    expect(mocks.read).not.toHaveBeenCalled();
  });
  it("reports signed out without opening a profile listener after recovery", async () => {
    mocks.validate.mockResolvedValue(null);
    const next = vi.fn(), error = vi.fn();
    const stop = createEmulatorAccountProvider().subscribe(next, error);
    mocks.observeAuth.mock.calls[0][1]();
    await vi.waitFor(() => expect(next).toHaveBeenCalledWith(null));
    expect(mocks.snapshot).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    stop();
  });
  it("keeps genuine connectivity errors visible instead of pretending to sign out", async () => {
    mocks.validate.mockRejectedValue(new Error("offline"));
    const next = vi.fn(), error = vi.fn();
    const stop = createEmulatorAccountProvider().subscribe(next, error);
    mocks.observeAuth.mock.calls[0][1]();
    await vi.waitFor(() => expect(error).toHaveBeenCalledOnce());
    expect(next).not.toHaveBeenCalled();
    expect(mocks.snapshot).not.toHaveBeenCalled();
    stop();
  });
  it("does not open a late profile listener after unsubscribing during validation", async () => {
    let finish!: (user: unknown) => void;
    mocks.validate.mockReturnValue(new Promise(resolve => { finish = resolve; }));
    const next = vi.fn(), error = vi.fn();
    const stop = createEmulatorAccountProvider().subscribe(next, error);
    mocks.observeAuth.mock.calls[0][1]();
    stop();
    finish({ uid: "test", email: "test@student.uibk.ac.at", isAnonymous: false });
    await Promise.resolve();
    expect(mocks.snapshot).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
    expect(mocks.stopAuth).toHaveBeenCalledOnce();
  });
});
