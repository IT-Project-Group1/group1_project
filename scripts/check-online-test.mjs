import { URL } from "node:url";
import console from "node:console";
import process from "node:process";
import { initializeApp, cert, deleteApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { initializeFirestore } from "firebase-admin/firestore";
import { onlineCheckConfiguration } from "../lib/config/online-check.mjs";
const { fetch, AbortSignal } = globalThis;

// Read-only checks. Never print raw SDK errors, payloads, user records or secrets.
async function main() {
  const settings = onlineCheckConfiguration(new URL("../", import.meta.url));
  if (!settings.valid) { console.info(JSON.stringify({ configurationValid: false, problems: settings.problems })); process.exitCode = 1; return; }
  console.info(JSON.stringify({ configurationValid: true, invitationsConfigured: settings.invitationsConfigured, recoveryConfigured: settings.recoveryConfigured }));
  const config = settings.config, app = initializeApp({ projectId: config.projectId, credential: cert({ projectId: config.projectId, clientEmail: config.clientEmail, privateKey: config.privateKey }) }, "online-readonly-check");
  const db = initializeFirestore(app, { preferRest: true });
  async function check(name, work) {
    try {
      const result = await work();
      const ok = result?.denied === true || !(result?.httpStatus >= 400 || ["schemaReachable", "accepted", "settingsVerified", "bucketsVerified"].some(key => result?.[key] === false));
      if (!ok) process.exitCode = 1;
      console.info(JSON.stringify({ check: name, ok, result }));
    }
    catch (error) { process.exitCode = 1; const code = error?.code; console.info(JSON.stringify({ check: name, ok: false, code: typeof code === "number" || (typeof code === "string" && /^[a-z0-9_/-]{1,70}$/i.test(code)) ? code : "request-failed" })); }
  }
  const request = (url, init = {}) => fetch(url, { ...init, signal: AbortSignal.timeout(20000) });
  try {
    await check("firebase-auth-admin", async () => { const result = await getAuth(app).listUsers(1); return { noUsers: result.users.length === 0 }; });
    await check("firestore-admin", async () => { const snap = await db.doc("givingOrganiserSetup/state").get(); return { setupExists: snap.exists, setupClosed: snap.exists ? snap.get("closed") === true : false }; });
    await check("firebase-email-password-settings", async () => {
      const { access_token: token } = await app.options.credential.getAccessToken();
      const response = await request(`https://identitytoolkit.googleapis.com/admin/v2/projects/${config.projectId}/config`, { headers: { Authorization: `Bearer ${token}` } });
      if (!response.ok) return { httpStatus: response.status, settingsVerified: false };
      const data = await response.json(); return { emailEnabled: data.signIn?.email?.enabled === true, passwordRequired: data.signIn?.email?.passwordRequired === true };
    });
    await check("supabase-buckets", async () => {
      const response = await request(`${config.supabaseUrl}/storage/v1/bucket`, { headers: { apikey: config.supabaseSecret, Authorization: `Bearer ${config.supabaseSecret}` } });
      if (!response.ok) return { httpStatus: response.status, bucketsVerified: false };
      const buckets = await response.json();
      return ["project-images", "supporting-documents"].map(name => { const bucket = buckets.find(row => row.name === name); return { bucket: name, exists: !!bucket, private: bucket?.public === false, limitBytes: bucket?.file_size_limit, allowedMimeTypes: bucket?.allowed_mime_types }; });
    });
    await check("supabase-upload-grants-schema", async () => {
      const response = await request(`${config.supabaseUrl}/rest/v1/upload_grants?select=id&limit=0`, { headers: { apikey: config.supabaseSecret, Authorization: `Bearer ${config.supabaseSecret}` } });
      return { httpStatus: response.status, schemaReachable: response.ok };
    });
    await check("supabase-publishable-key", async () => {
      const response = await request(`${config.supabaseUrl}/auth/v1/settings`, { headers: { apikey: config.publishableKey } });
      return { httpStatus: response.status, accepted: response.ok };
    });
    await check("firestore-anonymous-private-access", async () => {
      const response = await request(`https://firestore.googleapis.com/v1/projects/${config.projectId}/databases/(default)/documents/givingOrganiserSetup/state?key=${encodeURIComponent(config.apiKey)}`);
      return { httpStatus: response.status, denied: response.status === 403 };
    });
  } finally { await db.terminate(); await deleteApp(app); }
}
main().catch(() => { console.error("Online connectivity check could not complete. No credential values were printed."); process.exitCode = 1; });
