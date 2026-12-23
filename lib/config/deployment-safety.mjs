import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { URL } from "node:url";
import process from "node:process";
/** Values are compared in memory only. Never return them to a logger or browser. */
export function protectedDeploymentValues(root) {
  const names = ["OC_GROUP_KEY", "STRIPE_SECRET_KEY", "FIREBASE_ADMIN_PRIVATE_KEY", "FIREBASE_ADMIN_CLIENT_EMAIL", "SUPABASE_SECRET_KEY", "NETLIFY_AUTH_TOKEN", "ORGANISER_SETUP_INVITES_JSON", "OWNER_RECOVERY_UIDS", "LOCAL_ACCOUNT_RECOVERY_HASH"];
  const settings = [process.env];
  for (const name of [".env.local", ".env.online-test.local"]) { const path = new URL(name, root); if (existsSync(path)) settings.push(parseEnv(readFileSync(path, "utf8"))); }
  const values = settings.flatMap(config => names.flatMap(name => { const value = config[name]; return typeof value === "string" && value.length >= 16 ? [value, value.replace(/\\n/g, "\n")] : []; }));
  for (const config of settings) if (config.ORGANISER_SETUP_INVITES_JSON) { const invites = JSON.parse(config.ORGANISER_SETUP_INVITES_JSON); if (Array.isArray(invites)) for (const invite of invites) if (typeof invite?.token === "string" && invite.token.length >= 16) values.push(invite.token); }
  for (const config of settings) if (config.OWNER_RECOVERY_UIDS) values.push(...config.OWNER_RECOVERY_UIDS.split(",").map(value => value.trim()).filter(value => value.length >= 16));
  return [...new Set(values)];
}
