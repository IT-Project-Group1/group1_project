import type { AccountProvider, AccountSession } from "./provider";

export class AccountRoleMismatchError extends Error {
  readonly code = "account/role-mismatch";
  constructor() { super("Account role does not match selected login"); this.name = "AccountRoleMismatchError"; }
}

/** Role choice selects a login portal; it never assigns or changes an account role. */
export async function signInForRole(provider: AccountProvider, email: string, password: string, requiredRole?: AccountSession["role"]): Promise<AccountSession> {
  const session = await provider.signIn(email, password);
  if (requiredRole && session.role !== requiredRole && !(requiredRole === "organiser" && session.role === "applicant")) {
    await provider.signOut();
    throw new AccountRoleMismatchError();
  }
  return session;
}
