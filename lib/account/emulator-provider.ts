import { createUserWithEmailAndPassword, deleteUser, onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from "firebase/auth";
import { doc, getDocFromServer, onSnapshot, runTransaction } from "firebase/firestore";
import { getDemoServices } from "@/lib/firebase/client";
import { getValidatedUser } from "@/lib/firebase/session";
import type { AccountProvider, AccountSession, RegistrationInput } from "./provider";
import { validateProfileNames, validateRegistration } from "./validation";
import { ACCOUNT_LIMITS, AccountPolicyError, REGISTRATION_VERSION, capacityError, normaliseEmail, roleForEmail, validName } from "./policy";

function profile(user: User, data: Record<string, unknown> | undefined): AccountSession | null {
  const role = user.email ? roleForEmail(user.email) : null;
  if (user.isAnonymous || !user.email || !role || data?.registrationVersion !== REGISTRATION_VERSION
    || data.role !== role || typeof data.firstName !== "string" || typeof data.lastName !== "string"
    || !validName(data.firstName) || !validName(data.lastName)) return null;
  return { id: user.uid, email: normaliseEmail(user.email), firstName: data.firstName, lastName: data.lastName, role };
}

/** Profile + capacity slot are committed together; transaction retries handle concurrent registrations. */
async function registerProfile(user: User, input: RegistrationInput): Promise<AccountSession> {
  const role = roleForEmail(user.email ?? "");
  if (!role || user.isAnonymous || !user.email) throw new AccountPolicyError("account/email-domain");
  const { db } = getDemoServices();
  return runTransaction(db, async transaction => {
    const accountRef = doc(db, "givingAccounts", user.uid);
    const quotaRef = doc(db, "givingAccountQuotas", role);
    const roundRef = doc(db, "givingRounds", "university");
    const account = await transaction.get(accountRef);
    const quota = await transaction.get(quotaRef);
    const round = await transaction.get(roundRef);
    const existing = profile(user, account.data());
    if (existing) return existing;
    const count: unknown = quota.exists() ? quota.data().count : 0;
    if (typeof count !== "number" || !Number.isInteger(count) || count < 0) throw new AccountPolicyError("account/quota-unavailable");
    const limit = ACCOUNT_LIMITS[role];
    if (limit !== null && count >= limit) throw capacityError();
    const firstName = input.firstName.trim(), lastName = input.lastName.trim();
    transaction.set(accountRef, { role, firstName, lastName, registrationVersion: REGISTRATION_VERSION });
    transaction.set(quotaRef, { count: count + 1, lastAccountUid: user.uid });
    if (!round.exists()) transaction.set(roundRef, { createdByUid: user.uid, phase: "proposals", budgetCents: 10_000_000 });
    return { id: user.uid, email: normaliseEmail(user.email!), firstName, lastName, role };
  });
}

export function createEmulatorAccountProvider(): AccountProvider {
  return {
    async current() {
      const { auth, db } = getDemoServices();
      const user = await getValidatedUser(auth);
      if (!user || user.isAnonymous || !roleForEmail(user.email ?? "")) return null;
      return profile(user, (await getDocFromServer(doc(db, "givingAccounts", user.uid))).data());
    },
    subscribe(next, error) {
      const { auth, db } = getDemoServices();
      let stopProfile: (() => void) | undefined;
      let generation = 0;
      let active = true;
      const stopAuth = onAuthStateChanged(auth, () => {
        stopProfile?.();
        const version = ++generation;
        void getValidatedUser(auth).then(user => {
          if (!active || version !== generation) return;
          if (!user || user.isAnonymous || !roleForEmail(user.email ?? "")) { next(null); return; }
          stopProfile = onSnapshot(doc(db, "givingAccounts", user.uid), snapshot => {
            if (active && version === generation) next(profile(user, snapshot.data()));
          }, () => { if (active && version === generation) error(); });
        }).catch(() => { if (active && version === generation) error(); });
      }, error);
      return () => { active = false; generation++; stopAuth(); stopProfile?.(); };
    },
    async signUp(input) {
      if (Object.keys(validateRegistration(input)).length) throw new Error("invalid_registration");
      const { auth, db } = getDemoServices();
      let created = false;
      let user: User;
      try {
        user = (await createUserWithEmailAndPassword(auth, normaliseEmail(input.email), input.password)).user;
        created = true;
      } catch (caught) {
        if (!(typeof caught === "object" && caught !== null && "code" in caught && caught.code === "auth/email-already-in-use")) throw caught;
        // Existing pre-policy accounts can complete names with their current credentials, keeping their UID.
        user = (await signInWithEmailAndPassword(auth, normaliseEmail(input.email), input.password)).user;
        const existing = await getDocFromServer(doc(db, "givingAccounts", user.uid));
        if (existing.data()?.registrationVersion === REGISTRATION_VERSION) {
          await signOut(auth);
          throw new AccountPolicyError("auth/email-already-in-use");
        }
      }
      try { return await registerProfile(user, input); }
      catch (caught) {
        let failure = caught;
        // A concurrent final registration can make rules reject the stale transaction
        // before Firestore retries it. Report the now-full quota as a capacity error.
        if (typeof caught === "object" && caught !== null && "code" in caught && caught.code === "permission-denied") {
          const role = roleForEmail(user.email ?? "");
          if (role) {
            try {
              const quota = await getDocFromServer(doc(db, "givingAccountQuotas", role));
              const limit = ACCOUNT_LIMITS[role];
              if (limit !== null && quota.exists() && typeof quota.data().count === "number" && quota.data().count >= limit) failure = capacityError();
            } catch { /* Keep the original error if the server cannot confirm capacity. */ }
          }
        }
        if (created) {
          // Confirm that a possibly interrupted commit did not succeed before removing the provisional Auth user.
          try {
            const committed = profile(user, (await getDocFromServer(doc(db, "givingAccounts", user.uid))).data());
            if (committed) return committed;
            await deleteUser(user);
          } catch { await signOut(auth).catch(() => {}); }
        } else { await signOut(auth); }
        throw failure;
      }
    },
    async signIn(email, password) {
      if (!roleForEmail(email)) throw new AccountPolicyError("account/email-domain");
      const { auth, db } = getDemoServices();
      const user = (await signInWithEmailAndPassword(auth, normaliseEmail(email), password)).user;
      const account = profile(user, (await getDocFromServer(doc(db, "givingAccounts", user.uid))).data());
      if (!account) { await signOut(auth); throw new AccountPolicyError("account/profile-incomplete"); }
      return account;
    },
    async updateName(input) {
      if (Object.keys(validateProfileNames(input)).length) throw new Error("invalid_profile_names");
      const { auth, db } = getDemoServices();
      const user = await getValidatedUser(auth);
      if (!user) throw new AccountPolicyError("account/sign-in-required");
      return runTransaction(db, async transaction => {
        const ref = doc(db, "givingAccounts", user.uid);
        const account = profile(user, (await transaction.get(ref)).data());
        if (!account) throw new AccountPolicyError("account/profile-incomplete");
        const names = { firstName: input.firstName.trim(), lastName: input.lastName.trim() };
        transaction.update(ref, names);
        return { ...account, ...names };
      });
    },
    async signOut() { await signOut(getDemoServices().auth); },
  };
}
