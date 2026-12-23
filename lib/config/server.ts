import { getAppEnvironment, getPublicOnlineConfig } from "./environment";

export function getServerEnvironment() {
  const mode = getAppEnvironment();
  if (process.env.VERCEL === "1" && mode !== "online-test") throw new Error("Vercel cannot use local administrative access");
  if (mode === "online-test") {
    if (process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_STORAGE_EMULATOR_HOST) throw new Error("Emulator settings are forbidden online");
    if (process.env.FIREBASE_ADMIN_PROJECT_ID !== "group1-testing") throw new Error("Administrative project mismatch");
    return { mode, projectId: "group1-testing", clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL ?? "", privateKey: (process.env.FIREBASE_ADMIN_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"), supabaseSecret: process.env.SUPABASE_SECRET_KEY ?? "", origins: (process.env.APP_ALLOWED_ORIGINS ?? getPublicOnlineConfig().appUrl).split(",").map(value => value.trim()) };
  }
  const auth = process.env.LOCAL_ADMIN_AUTH_HOST ?? "127.0.0.1:9099", firestore = process.env.LOCAL_ADMIN_FIRESTORE_HOST ?? "127.0.0.1:8080";
  if (![auth, firestore].every(value => /^127\.0\.0\.1:\d{4,5}$/.test(value))) throw new Error("Local admin endpoints must use loopback");
  process.env.FIREBASE_AUTH_EMULATOR_HOST = auth;
  process.env.FIRESTORE_EMULATOR_HOST = firestore;
  const origins = (process.env.LOCAL_ALLOWED_ORIGINS ?? "http://localhost:3001,http://127.0.0.1:3001").split(",");
  if (!origins.every(value => /^http:\/\/(localhost|127\.0\.0\.1):\d{4,5}$/.test(value))) throw new Error("Local origins must use loopback");
  return { mode, projectId: "demo-oc-innsbruck", clientEmail: "", privateKey: "", supabaseSecret: "", origins };
}
export function getSetupInvitations(): { email: string; token: string }[] {
  const raw = process.env.ORGANISER_SETUP_INVITES_JSON;
  if (!raw) return [];
  const value: unknown = JSON.parse(raw);
  if (!Array.isArray(value) || value.length > 2 || value.some(row => !row || typeof row.email !== "string" || typeof row.token !== "string" || row.token.length < 24)) throw new Error("Invalid organiser invitation configuration");
  if (new Set(value.map(row => (row as { email: string }).email.trim().toLowerCase())).size !== value.length) throw new Error("Organiser invitations must use distinct emails");
  return value as { email: string; token: string }[];
}
export function getRecoveryUids() { return (process.env.OWNER_RECOVERY_UIDS ?? "").split(",").map(value => value.trim()).filter(Boolean); }
export function getLocalRecoveryHash() {
  return getAppEnvironment() === "local" && /^[a-f0-9]{64}$/.test(process.env.LOCAL_ACCOUNT_RECOVERY_HASH ?? "") ? process.env.LOCAL_ACCOUNT_RECOVERY_HASH! : "";
}
