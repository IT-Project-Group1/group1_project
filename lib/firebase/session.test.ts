import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Auth, User } from "firebase/auth";

const mocks = vi.hoisted(() => ({ signOut: vi.fn() }));
vi.mock("firebase/auth", () => ({ signOut: mocks.signOut }));
import { getValidatedUser } from "./session";

function setup() {
  const token = vi.fn().mockResolvedValue("local-token");
  const user = { getIdToken: token } as unknown as User;
  const auth = { currentUser: user, authStateReady: vi.fn().mockResolvedValue(undefined) } as unknown as Auth;
  return { auth, user, token };
}

describe("restored emulator sessions", () => {
  beforeEach(() => { vi.resetAllMocks(); });
  it("forces validation once, then uses normal token refresh", async () => {
    const { auth, user, token } = setup();
    expect(await getValidatedUser(auth)).toBe(user);
    expect(await getValidatedUser(auth)).toBe(user);
    expect(token.mock.calls).toEqual([[true], [false]]);
    expect(mocks.signOut).not.toHaveBeenCalled();
  });
  it.each(["auth/invalid-refresh-token", "auth/user-token-expired", "auth/invalid-user-token", "auth/user-disabled", "auth/user-not-found"])("clears %s and returns a signed-out session", async code => {
    const { auth, token } = setup();
    token.mockRejectedValue({ code });
    expect(await getValidatedUser(auth)).toBeNull();
    expect(mocks.signOut).toHaveBeenCalledExactlyOnceWith(auth);
  });
  it("preserves the session on a network failure and retries later", async () => {
    const { auth, user, token } = setup();
    token.mockRejectedValueOnce({ code: "auth/network-request-failed" });
    await expect(getValidatedUser(auth)).rejects.toEqual({ code: "auth/network-request-failed" });
    expect(mocks.signOut).not.toHaveBeenCalled();
    expect(await getValidatedUser(auth)).toBe(user);
    expect(token).toHaveBeenLastCalledWith(true);
  });
  it("shares simultaneous validation instead of making duplicate refresh requests", async () => {
    const { auth, user, token } = setup();
    let finish!: (token: string) => void;
    token.mockReturnValue(new Promise<string>(resolve => { finish = resolve; }));
    const first = getValidatedUser(auth), second = getValidatedUser(auth);
    await vi.waitFor(() => expect(token).toHaveBeenCalledOnce());
    finish("token");
    expect(await Promise.all([first, second])).toEqual([user, user]);
  });
  it("does not sign out a new account when an old validation fails late", async () => {
    const { auth, token } = setup();
    let fail!: (error: unknown) => void;
    token.mockReturnValue(new Promise((_, reject) => { fail = reject; }));
    const result = getValidatedUser(auth);
    await vi.waitFor(() => expect(token).toHaveBeenCalledOnce());
    Object.assign(auth, { currentUser: { getIdToken: vi.fn() } });
    fail({ code: "auth/invalid-refresh-token" });
    expect(await result).toBeNull();
    expect(mocks.signOut).not.toHaveBeenCalled();
  });
  it("returns null for a signed-out browser", async () => {
    const { auth, token } = setup();
    Object.assign(auth, { currentUser: null });
    expect(await getValidatedUser(auth)).toBeNull();
    expect(token).not.toHaveBeenCalled();
  });
});
