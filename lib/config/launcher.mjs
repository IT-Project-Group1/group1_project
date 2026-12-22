import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import process from "node:process";
import { URL } from "node:url";

/** Load explicitly, without printing values or modifying the default local configuration. */
export function onlineLaunchEnvironment(root) {
  const values = parseEnv(readFileSync(new URL(".env.online-test.local", root), "utf8"));
  if (values.NEXT_PUBLIC_APP_ENV !== "online-test" || values.NEXT_PUBLIC_FIREBASE_EMULATORS !== "false" || values.NEXT_PUBLIC_FIREBASE_PROJECT_ID !== "group1-testing") throw new Error("Online environment file is missing or inconsistent");
  const env = { ...process.env, ...values };
  for (const name of ["OC_GROUP_KEY", "STRIPE_SECRET_KEY", "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY", "NEXT_PUBLIC_PRIVY_APP_ID"]) env[name] = "";
  // Empty values also stop Next's dotenv loader from restoring local endpoints
  // out of .env.local after this launcher has selected the online environment.
  for (const name of ["FIREBASE_AUTH_EMULATOR_HOST", "FIRESTORE_EMULATOR_HOST", "FIREBASE_STORAGE_EMULATOR_HOST"]) env[name] = "";
  return env;
}

export function onlineBuildEnvironment(env) {
  const result = { ...env };
  for (const name of ["FIREBASE_ADMIN_PRIVATE_KEY", "FIREBASE_ADMIN_CLIENT_EMAIL", "SUPABASE_SECRET_KEY", "ORGANISER_SETUP_INVITES_JSON", "OWNER_RECOVERY_UIDS", "NETLIFY_AUTH_TOKEN"]) result[name] = "";
  return result;
}
