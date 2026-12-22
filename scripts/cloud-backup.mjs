import process from "node:process";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath, URL } from "node:url";
import { cert, initializeApp, deleteApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { initializeFirestore } from "firebase-admin/firestore";
import { createClient } from "@supabase/supabase-js";
import { cloudOperationEnvironment } from "../lib/config/cloud-operations.mjs";

if (Number(process.versions.node.split(".")[0]) !== 24) throw new Error("Use Node.js 24");
if (!process.argv.includes("--confirm-private-backup")) throw new Error("Read docs/cloud/BACKUP-AND-SHUTDOWN.md; explicit private-backup confirmation is required");
const root = new URL("../", import.meta.url), output = new URL(`.firebase/cloud-backups/${new Date().toISOString().replace(/[:.]/g, "-")}/`, root);
let app;
try {
  const config = cloudOperationEnvironment(root);
  // Never reuse emulator settings inherited from another terminal.
  if (!config.supabaseUrl.startsWith("https://") || new URL(config.supabaseUrl).pathname !== "/") throw new Error("Invalid cloud storage configuration");
  app = initializeApp({ projectId: config.projectId, credential: cert({ projectId: config.projectId, clientEmail: config.clientEmail, privateKey: config.privateKey }) }, "private-backup");
  const db = initializeFirestore(app, { preferRest: true });
  await mkdir(output, { recursive: true });
  await writeFile(new URL("MANIFEST.json", output), JSON.stringify({ projectId: config.projectId, complete: false }));
  const rows = [], objects = new Set();
  function collect(value) { if (typeof value === "string" && /^supabase:(project-images|supporting-documents)\/[A-Za-z0-9_-]{1,128}\/[A-Za-z0-9_-]{1,128}\.(pdf|jpg|png|webp)$/.test(value)) objects.add(value); else if (value && typeof value === "object") for (const child of Object.values(value)) collect(child); }
  async function collection(ref) {
    for (const document of await ref.listDocuments()) {
      const snapshot = await document.get();
      if (snapshot.exists) { if (rows.length >= 5000) throw new Error("Backup exceeds the controlled-test size limit"); const data = snapshot.data(); rows.push({ path: document.path, data }); collect(data); }
      for (const nested of await document.listCollections()) await collection(nested);
    }
  }
  for (const ref of await db.listCollections()) if (ref.id.startsWith("giving") && ref.id !== "givingRateLimits") await collection(ref);
  await writeFile(new URL("firestore.json", output), JSON.stringify(rows, null, 2));
  const accounts = []; let pageToken;
  do { const page = await getAuth(app).listUsers(1000, pageToken); for (const user of page.users) accounts.push({ uid: user.uid, email: user.email, disabled: user.disabled, customClaims: user.customClaims }); pageToken = page.pageToken; } while (pageToken);
  // No passwords, password hashes, refresh tokens, private keys or service credentials.
  await writeFile(new URL("auth-identities.json", output), JSON.stringify(accounts, null, 2));
  const storage = createClient(config.supabaseUrl, config.supabaseSecret, { auth: { persistSession: false } });
  for (const value of objects) {
    const [bucket, ...parts] = value.slice("supabase:".length).split("/"), name = parts.join("/");
    const { data, error } = await storage.storage.from(bucket).download(name);
    if (error || !data || data.size > 10485760) throw new Error("A referenced private file could not be backed up");
    const target = new URL(`storage/${bucket}/${name}`, output); await mkdir(new URL("./", target), { recursive: true }); await writeFile(target, new Uint8Array(await data.arrayBuffer()));
  }
  await writeFile(new URL("MANIFEST.json", output), JSON.stringify({ projectId: config.projectId, complete: true, createdAt: new Date().toISOString(), records: rows.length, accounts: accounts.length, files: objects.size, passwordRestoreIncluded: false }, null, 2));
  process.stdout.write(`Private backup completed in ${fileURLToPath(output)}. Do not upload it to Git or chat.\n`);
} catch { process.stderr.write("Private backup did not complete. Check protected configuration, access and the incomplete manifest locally. No credentials were printed.\n"); process.exitCode = 1; }
finally { if (app) await deleteApp(app); }
