import { signOut, type Auth, type User } from "firebase/auth";

const invalidSessionCodes = new Set([
  "auth/invalid-refresh-token", "auth/invalid-user-token", "auth/user-token-expired",
  "auth/user-disabled", "auth/user-not-found",
]);
const validated = new WeakSet<User>();
const pending = new WeakMap<User, Promise<User | null>>();

/** Verify restored emulator credentials before opening a Firestore connection. */
export async function getValidatedUser(auth: Auth): Promise<User | null> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) return null;
  const existing = pending.get(user);
  if (existing) return existing;
  const check = (async () => {
    try {
      // One forced refresh detects a browser session whose account was reset.
      // Later calls use the SDK's normal expiry-based refresh behaviour.
      await user.getIdToken(!validated.has(user));
      validated.add(user);
      return auth.currentUser === user ? user : null;
    } catch (error) {
      const code = typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
      if (typeof code !== "string" || !invalidSessionCodes.has(code)) throw error;
      validated.delete(user);
      // Never sign out a newer account while an older token request finishes.
      if (auth.currentUser === user) await signOut(auth);
      return null;
    }
  })();
  pending.set(user, check);
  try { return await check; }
  finally { pending.delete(user); }
}
