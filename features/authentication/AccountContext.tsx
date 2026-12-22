"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { getAccountProvider, signInForRole, AccountRoleMismatchError, type AccountSession, type ProfileNameInput, type RegistrationInput } from "@/lib/account";
import { SignOutDialog } from "./SignOutDialog";

interface AccountContextValue {
  session: AccountSession | null;
  loading: boolean;
  unavailable: boolean;
  signIn(email: string, password: string, requiredRole?: AccountSession["role"]): Promise<AccountSession>;
  signUp(input: RegistrationInput): Promise<AccountSession>;
  updateName(input: ProfileNameInput): Promise<void>;
  signOut(): Promise<boolean>;
}
const AccountContext = createContext<AccountContextValue | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [provider] = useState(getAccountProvider);
  const [session, setSession] = useState<AccountSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [confirmFailed, setConfirmFailed] = useState(false);
  const confirmation = useRef<{ promise: Promise<boolean>; resolve: (confirmed: boolean) => void } | null>(null);
  const signingOut = useRef(false);
  useEffect(() => () => { confirmation.current?.resolve(false); }, []);
  function finishSignOut(confirmed: boolean) {
    setConfirmOpen(false);
    confirmation.current?.resolve(confirmed);
    confirmation.current = null;
  }
  async function confirmSignOut() {
    if (signingOut.current) return;
    signingOut.current = true; setConfirmBusy(true); setConfirmFailed(false);
    try { await provider.signOut(); setSession(null); finishSignOut(true); }
    catch { setConfirmFailed(true); }
    finally { signingOut.current = false; setConfirmBusy(false); }
  }
  useEffect(() => {
    try {
      return provider.subscribe(value => { setSession(value); setLoading(false); setUnavailable(false); }, () => { setUnavailable(true); setLoading(false); });
    } catch { setUnavailable(true); setLoading(false); }
  }, [provider]);
  const value: AccountContextValue = {
    session, loading, unavailable,
    async signIn(email, password, requiredRole) {
      try {
        const account = await signInForRole(provider, email, password, requiredRole);
        setSession(account); setUnavailable(false);
        return account;
      } catch (error) {
        if (error instanceof AccountRoleMismatchError) setSession(null);
        throw error;
      }
    },
    async signUp(input) { const account = await provider.signUp(input); setSession(account); setUnavailable(false); return account; },
    async updateName(input) { const account = await provider.updateName(input); setSession(account); setUnavailable(false); },
    signOut() {
      if (confirmation.current) return confirmation.current.promise;
      if (!session) return Promise.resolve(false);
      let resolve!: (confirmed: boolean) => void;
      const promise = new Promise<boolean>(done => { resolve = done; });
      confirmation.current = { promise, resolve };
      setConfirmFailed(false); setConfirmOpen(true);
      return promise;
    },
  };
  return <AccountContext.Provider value={value}>{children}<SignOutDialog name={session ? `${session.firstName} ${session.lastName}`.trim() : undefined} open={confirmOpen} busy={confirmBusy} failed={confirmFailed} confirm={() => void confirmSignOut()} cancel={() => { if (!signingOut.current) finishSignOut(false); }} /></AccountContext.Provider>;
}

export function useAccount() {
  const value = useContext(AccountContext);
  if (!value) throw new Error("AccountProvider required");
  return value;
}
