import { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDocFromServer, onSnapshot, runTransaction } from "firebase/firestore";
import { getDemoServices } from "@/lib/firebase/client";
import { getValidatedUser } from "@/lib/firebase/session";
import { normaliseEmail, roleForEmail, validName } from "./policy";
import { validateProfileNames, validateRegistration } from "./validation";
import type { AccountProvider, AccountSession } from "./provider";
import { onlineTesting } from "@/lib/config/environment";

export function createManagedAccountProvider(): AccountProvider {
  async function current(): Promise<AccountSession | null> {
    const { auth, db } = getDemoServices(), user = await getValidatedUser(auth);
    if (!user?.email || !roleForEmail(user.email)) return null;
    const data = (await getDocFromServer(doc(db, "givingAccounts", user.uid))).data();
    if (!data || data.disabled || !["organiser", "participant", "applicant"].includes(String(data.role)) || !validName(data.firstName) || !validName(data.lastName)) return null;
    // Keep an applicant session while its activation claims are being synchronised.
    const role = data.claimsPending && data.role === "organiser" ? "applicant" : data.role;
    if (onlineTesting() && !data.claimsPending) {
      let token = await user.getIdTokenResult();
      if (token.claims.role !== "authenticated" || token.claims.app_role !== role) token = await user.getIdTokenResult(true);
      if (token.claims.role !== "authenticated" || token.claims.app_role !== role) throw new Error("refresh-token-required");
    }
    return { id: user.uid, email: normaliseEmail(user.email), firstName: data.firstName as string, lastName: data.lastName as string, role: role as AccountSession["role"] };
  }
  return {
    current,
    subscribe(next, error) {
      const { auth, db } = getDemoServices(); let active = true, stop: (() => void) | undefined, revision = 0;
      const unsubscribe = onAuthStateChanged(auth, () => {
        stop?.(); const key = ++revision;
        // Validate restored credentials before Firestore opens a token-dependent
        // stream. Invalid emulator sessions must sign out without offline loops.
        void getValidatedUser(auth).then(user => {
        if (!active || key !== revision) return;
        if (!user?.email || !roleForEmail(user.email)) { next(null); return; }
        let lastRole = "";
        stop = onSnapshot(doc(db, "givingAccounts", user.uid), snapshot => {
          const role = String(snapshot.data()?.role ?? "");
          if (lastRole && role !== lastRole) void user.getIdToken(true).catch(error);
          lastRole = role;
          void current().then(value => { if (active && key === revision) next(value); }, () => { if (active && key === revision) error(); });
        }, error);
        }).catch(() => { if (active && key === revision) error(); });
      }, error);
      return () => { active = false; stop?.(); unsubscribe(); };
    },
    async signUp(input) {
      if (Object.keys(validateRegistration(input)).length) throw new Error("invalid_registration");
      const { auth } = getDemoServices();
      let user;
      try { user = (await createUserWithEmailAndPassword(auth, normaliseEmail(input.email), input.password)).user; }
      catch (error) { if (typeof error !== "object" || !error || !("code" in error) || error.code !== "auth/email-already-in-use") throw error; user = (await signInWithEmailAndPassword(auth, normaliseEmail(input.email), input.password)).user; }
      const response = await fetch("/api/accounts/register", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${await user.getIdToken()}` }, body: JSON.stringify({ firstName: input.firstName, lastName: input.lastName, consent: input.consent, setupInvitation: input.setupInvitation }) });
      if (!response.ok) { const result = await response.json() as { error?: { code?: string } }; throw Object.assign(new Error("Registration failed"), { code: result.error?.code ?? "registration-unavailable" }); }
      await user.getIdToken(true); const session = await current(); if (!session) throw new Error("profile_unavailable"); return session;
    },
    async signIn(email, password) { await signInWithEmailAndPassword(getDemoServices().auth, normaliseEmail(email), password); const session = await current(); if (!session) throw Object.assign(new Error("Complete registration"), { code: "account/profile-incomplete" }); await getDemoServices().auth.currentUser?.getIdToken(true); return session; },
    async updateName(input) {
      if (Object.keys(validateProfileNames(input)).length) throw new Error("invalid_profile_names");
      const { auth, db } = getDemoServices(), user = await getValidatedUser(auth); if (!user) throw new Error("sign-in-required");
      await runTransaction(db, async tx => { const ref = doc(db, "givingAccounts", user.uid); await tx.get(ref); tx.update(ref, { firstName: input.firstName.trim(), lastName: input.lastName.trim() }); });
      const session = await current(); if (!session) throw new Error("profile_unavailable"); return session;
    },
    signOut: () => signOut(getDemoServices().auth),
  };
}
