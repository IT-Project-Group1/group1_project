export type RegistrationTrace = (operation: string) => void;
const safeCodes = new Set(["permission-denied", "unauthenticated", "unavailable", "deadline-exceeded", "failed-precondition", "aborted", "invalid-argument", "resource-exhausted", "not-found", "already-exists", "internal", "auth/insufficient-permission", "auth/internal-error", "auth/user-not-found", "auth/invalid-credential", "ECONNRESET", "ETIMEDOUT", "ENOTFOUND"]);
export function registrationErrorFields(error: unknown) {
  const value = error && typeof error === "object" ? error : {};
  const name = "name" in value ? value.name : "";
  const code = "code" in value ? value.code : undefined;
  return {
    exceptionType: typeof name === "string" && ["Error", "TypeError", "SyntaxError", "RangeError", "FirebaseError", "GoogleError"].includes(name) ? name : "Error",
    errorCode: typeof code === "number" && Number.isInteger(code) && (code >= 0 && code <= 16 || [400, 401, 403, 404, 409, 429, 500, 502, 503, 504].includes(code)) ? code : typeof code === "string" && safeCodes.has(code) ? code : "unknown",
  };
}
