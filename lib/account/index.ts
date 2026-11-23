import { createEmulatorAccountProvider } from "./emulator-provider";
export type { AccountProvider, AccountRole, AccountSession, ProfileNameInput, RegistrationInput } from "./provider";
export { validateRegistration, validateSignIn, validateProfileNames } from "./validation";

export function getAccountProvider() { return createEmulatorAccountProvider(); }

export { signInForRole, AccountRoleMismatchError } from "./role-sign-in";

export { ACCOUNT_DOMAINS, ACCOUNT_LIMITS, roleForEmail } from "./policy";
