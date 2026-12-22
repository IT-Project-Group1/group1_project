import type { AccountProvider, AccountRole, AccountSession } from "./provider";
import { validateProfileNames, validateRegistration } from "./validation";
import { ACCOUNT_LIMITS, AccountPolicyError, capacityError, normaliseEmail, roleForEmail } from "./policy";

/** Empty, in-memory reference implementation. No predefined accounts. */
export function createFixtureAccountProvider(): AccountProvider {
  const users = new Map<string, { session: AccountSession; password: string }>();
  const counts: Record<AccountRole, number> = { participant: 0, organiser: 0, applicant: 0 };
  const listeners = new Set<(session: AccountSession | null) => void>();
  let current: AccountSession | null = null;
  const emit = () => listeners.forEach(next => next(current ? { ...current } : null));
  return {
    current: () => Promise.resolve(current ? { ...current } : null),
    subscribe(next) { listeners.add(next); next(current ? { ...current } : null); return () => { listeners.delete(next); }; },
    signUp(input) {
      if (Object.keys(validateRegistration(input)).length) return Promise.reject(new Error("invalid_registration"));
      const email = normaliseEmail(input.email), role = roleForEmail(email)!;
      if (users.has(email)) return Promise.reject(new AccountPolicyError("auth/email-already-in-use"));
      const limit = ACCOUNT_LIMITS[role];
      if (limit !== null && counts[role] >= limit) return Promise.reject(capacityError());
      current = { id: `account-${users.size + 1}`, email, firstName: input.firstName.trim(), lastName: input.lastName.trim(), role };
      counts[role]++;
      users.set(email, { session: { ...current }, password: input.password });
      emit(); return Promise.resolve({ ...current });
    },
    signIn(email, password) {
      if (!roleForEmail(email)) return Promise.reject(new AccountPolicyError("account/email-domain"));
      const user = users.get(normaliseEmail(email));
      if (!user || user.password !== password) return Promise.reject(new AccountPolicyError("auth/invalid-credential"));
      current = { ...user.session }; emit(); return Promise.resolve({ ...current });
    },
    updateName(input) {
      if (Object.keys(validateProfileNames(input)).length) return Promise.reject(new Error("invalid_profile_names"));
      if (!current) return Promise.reject(new AccountPolicyError("account/sign-in-required"));
      const user = users.get(current.email)!;
      current = { ...current, firstName: input.firstName.trim(), lastName: input.lastName.trim() };
      user.session = { ...current };
      emit(); return Promise.resolve({ ...current });
    },
    signOut() { current = null; emit(); return Promise.resolve(); },
  };
}
