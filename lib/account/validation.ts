import type { AccountRole, ProfileNameInput, RegistrationInput } from "./provider";
import { roleForEmail, validName } from "./policy";

export function validateProfileNames(input: ProfileNameInput) {
  const errors: Partial<Record<"firstName" | "lastName", boolean>> = {};
  if (!validName(input.firstName)) errors.firstName = true;
  if (!validName(input.lastName)) errors.lastName = true;
  return errors;
}

export function validateRegistration(input: RegistrationInput, requiredRole?: AccountRole) {
  const errors: Partial<Record<"firstName" | "lastName" | "email" | "password" | "consent", boolean>> = {};
  if (!validName(input.firstName)) errors.firstName = true;
  if (!validName(input.lastName)) errors.lastName = true;
  const role = roleForEmail(input.email);
  if (!role || (requiredRole && role !== requiredRole)) errors.email = true;
  if (input.password.length < 8 || input.password.length > 128) errors.password = true;
  if (!input.consent) errors.consent = true;
  return errors;
}

export function validateSignIn(email: string, password: string, requiredRole?: AccountRole) {
  const errors: Partial<Record<"email" | "password", boolean>> = {};
  const role = roleForEmail(email);
  if (!role || (requiredRole && role !== requiredRole)) errors.email = true;
  if (!password || password.length > 128) errors.password = true;
  return errors;
}
