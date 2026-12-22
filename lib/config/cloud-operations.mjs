import { onlineLaunchEnvironment } from "./launcher.mjs";
import process from "node:process";
import { URL } from "node:url";
/** Server-only CLI configuration. Values must never be logged. */
export function cloudOperationEnvironment(root) {
  if (["FIREBASE_AUTH_EMULATOR_HOST", "FIRESTORE_EMULATOR_HOST", "FIREBASE_STORAGE_EMULATOR_HOST"].some(name => process.env[name])) throw new Error("Use a separate terminal without emulator overrides for a cloud backup");
  const env = onlineLaunchEnvironment(root);
  if (env.FIREBASE_ADMIN_PROJECT_ID !== "group1-testing" || !env.FIREBASE_ADMIN_CLIENT_EMAIL || !env.FIREBASE_ADMIN_PRIVATE_KEY || !env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SECRET_KEY) throw new Error("Protected cloud configuration is incomplete");
  const url = new URL(env.NEXT_PUBLIC_SUPABASE_URL);
  if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co") || url.pathname !== "/" || url.username || url.password || url.search || url.hash) throw new Error("Invalid Supabase project URL");
  return { projectId: "group1-testing", clientEmail: env.FIREBASE_ADMIN_CLIENT_EMAIL, privateKey: env.FIREBASE_ADMIN_PRIVATE_KEY.replace(/\\n/g, "\n"), supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL, supabaseSecret: env.SUPABASE_SECRET_KEY };
}
