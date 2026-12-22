import { createPrivateKey } from "node:crypto";
import { URL } from "node:url";
import { onlineLaunchEnvironment } from "./launcher.mjs";

/** CLI-only validation. Return credentials only to the trusted check process. */
export function onlineCheckConfiguration(root) {
  const env = onlineLaunchEnvironment(root);
  const names = ["NEXT_PUBLIC_FIREBASE_API_KEY", "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN", "NEXT_PUBLIC_FIREBASE_APP_ID", "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID", "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_APP_URL", "FIREBASE_ADMIN_CLIENT_EMAIL", "FIREBASE_ADMIN_PRIVATE_KEY", "SUPABASE_SECRET_KEY"];
  const missing = names.filter(name => !env[name]?.trim());
  if (missing.length) return { valid: false, problems: missing.map(name => `${name}: missing`) };
  const problems = [];
  if (env.FIREBASE_ADMIN_PROJECT_ID !== "group1-testing") problems.push("Administrative project mismatch");
  if (!env.FIREBASE_ADMIN_CLIENT_EMAIL.endsWith("@group1-testing.iam.gserviceaccount.com")) problems.push("Service account does not belong to testing project");
  if (env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN !== "group1-testing.firebaseapp.com") problems.push("Authentication domain mismatch");
  if (!env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.startsWith("sb_publishable_")) problems.push("Supabase browser key must be publishable");
  try { const url = new URL(env.NEXT_PUBLIC_SUPABASE_URL); if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co") || url.pathname !== "/" || url.search || url.hash || url.username || url.password) throw new Error(); } catch { problems.push("Invalid Supabase URL"); }
  if (env.NEXT_PUBLIC_APP_URL !== "http://localhost:3002") problems.push("Cloud-connected local application URL must use localhost:3002");
  if (!(env.APP_ALLOWED_ORIGINS ?? "").split(",").map(value => value.trim()).includes("http://localhost:3002")) problems.push("Allowed origins do not include localhost:3002");
  const privateKey = env.FIREBASE_ADMIN_PRIVATE_KEY.replace(/\\n/g, "\n");
  try { if (createPrivateKey(privateKey).asymmetricKeyType !== "rsa") throw new Error(); } catch { problems.push("Invalid service-account private key format"); }
  let invitations = [];
  try {
    invitations = env.ORGANISER_SETUP_INVITES_JSON ? JSON.parse(env.ORGANISER_SETUP_INVITES_JSON) : [];
    if (!Array.isArray(invitations) || (invitations.length !== 0 && (invitations.length !== 2 || invitations.some(row => typeof row.email !== "string" || !/^[^\s@]+@organisors\.uibk\.ac\.at$/.test(row.email) || typeof row.token !== "string" || row.token.length < 24) || new Set(invitations.map(row => row.email.toLowerCase())).size !== 2))) throw new Error();
  } catch { problems.push("Invalid organiser invitation array"); }
  if (problems.length) return { valid: false, problems };
  return { valid: true, invitationsConfigured: invitations.length === 2, recoveryConfigured: !!env.OWNER_RECOVERY_UIDS?.trim(), config: { projectId: "group1-testing", clientEmail: env.FIREBASE_ADMIN_CLIENT_EMAIL, privateKey, apiKey: env.NEXT_PUBLIC_FIREBASE_API_KEY, supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL, publishableKey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, supabaseSecret: env.SUPABASE_SECRET_KEY } };
}
