export type AppEnvironment = "local" | "online-test";
export interface PublicOnlineConfig { apiKey: string; authDomain: string; projectId: string; appId: string; messagingSenderId: string; supabaseUrl: string; supabaseKey: string; appUrl: string; }
export function validateEnvironment(input: { mode?: string; emulators?: string; projectId?: string }): AppEnvironment {
  const mode = input.mode ?? "local";
  if (mode !== "local" && mode !== "online-test") throw new Error("Invalid application environment");
  if (mode === "local" && input.emulators === "false") throw new Error("Local mode requires emulators");
  if (mode === "local" && input.projectId && input.projectId !== "demo-oc-innsbruck") throw new Error("Local mode cannot select a cloud project");
  if (mode === "online-test" && (input.emulators !== "false" || input.projectId !== "group1-testing")) throw new Error("Online testing requires group1-testing and disabled emulators");
  return mode;
}
export function getAppEnvironment(): AppEnvironment { return validateEnvironment({ mode: process.env.NEXT_PUBLIC_APP_ENV, emulators: process.env.NEXT_PUBLIC_FIREBASE_EMULATORS, projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID }); }
export function onlineTesting() { return getAppEnvironment() === "online-test"; }
export function getPublicOnlineConfig(): PublicOnlineConfig {
  if (!onlineTesting()) throw new Error("Online configuration is unavailable in local mode");
  const config = { apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "", authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "", projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "", appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "", messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "", supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "", appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "" };
  if (Object.values(config).some(value => !value)) throw new Error("Online public configuration is incomplete");
  if (!config.supabaseKey.startsWith("sb_publishable_")) throw new Error("Use a Supabase publishable key, never a secret or service-role key");
  const storage = new URL(config.supabaseUrl);
  if (storage.protocol !== "https:" || !storage.hostname.endsWith(".supabase.co") || storage.username || storage.password || storage.pathname !== "/" || storage.search || storage.hash) throw new Error("Invalid Supabase project URL");
  const app = new URL(config.appUrl);
  if ((app.protocol !== "https:" && !(app.protocol === "http:" && ["localhost", "127.0.0.1"].includes(app.hostname))) || app.username || app.password || app.pathname !== "/" || app.search || app.hash) throw new Error("Online application URL requires an HTTPS origin or HTTP loopback origin");
  return config;
}
