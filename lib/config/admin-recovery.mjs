import process from "node:process";
import { onlineLaunchEnvironment } from "./launcher.mjs";

export function administrativeRecoveryConfiguration(root) {
  if (process.env.VERCEL || ["FIREBASE_AUTH_EMULATOR_HOST", "FIRESTORE_EMULATOR_HOST", "FIREBASE_STORAGE_EMULATOR_HOST"].some(name => process.env[name])) throw new Error("Use an offline administrator terminal without emulator overrides");
  const env = onlineLaunchEnvironment(root);
  if (env.FIREBASE_ADMIN_PROJECT_ID !== "group1-testing" || !env.FIREBASE_ADMIN_CLIENT_EMAIL?.endsWith("@group1-testing.iam.gserviceaccount.com") || !env.FIREBASE_ADMIN_PRIVATE_KEY) throw new Error("Approved testing-project credentials are required");
  return { projectId: "group1-testing", clientEmail: env.FIREBASE_ADMIN_CLIENT_EMAIL, privateKey: env.FIREBASE_ADMIN_PRIVATE_KEY.replace(/\\n/g, "\n") };
}
