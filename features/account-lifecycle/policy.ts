export const RECENT_AUTH_SECONDS = 300;
export const CONFIRM_DELETE = "DELETE ACCOUNT";
export const CONFIRM_RESET = "RESET DEMO ACCOUNTS";
export function recentAuthentication(authTime: unknown, now = Date.now()) {
  return typeof authTime === "number" && authTime <= now / 1000 + 30 && now / 1000 - authTime <= RECENT_AUTH_SECONDS;
}
export function eligibleInvitationEmail(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9._%+-]+@organisors\.uibk\.ac\.at$/i.test(value) && value.length <= 254;
}
export function permittedAdministrativeAction(owner: boolean, protectedTarget: boolean, self: boolean, action: string) {
  if (self && ["suspend", "demote", "delete"].includes(action)) return false;
  if (protectedTarget && !self) return false;
  if (["delete", "password-link"].includes(action) && !owner) return false;
  return true;
}
