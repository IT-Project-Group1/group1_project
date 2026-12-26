// Offline administrative recovery. Never imported by website routes or components.
import process from "node:process";
import console from "node:console";
import { URL } from "node:url";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { cert, initializeApp, deleteApp } from "firebase-admin/app";
import { initializeFirestore } from "firebase-admin/firestore";
import { administrativeRecoveryConfiguration } from "../lib/config/admin-recovery.mjs";
import { createAdministrativeInvitation } from "../features/account-lifecycle/admin-recovery.mjs";

if (Number(process.versions.node.split(".")[0]) !== 24) throw new Error("Use Node.js 24");
const emailIndex = process.argv.indexOf("--email"), email = emailIndex < 0 ? "" : process.argv[emailIndex + 1];
if (!process.argv.includes("--confirm-owner-recovery") || !email || email.startsWith("--")) throw new Error("Read FINAL-HANDOVER.md. Supply --email and --confirm-owner-recovery only after authorisation.");
const root = new URL("../", import.meta.url);
let app;
try {
  const config = administrativeRecoveryConfiguration(root);
  app = initializeApp({ projectId: config.projectId, credential: cert(config) }, "offline-owner-recovery");
  const db = initializeFirestore(app, { preferRest: true });
  await mkdir(new URL(".secrets/", root), { recursive: true });
  const invitation = await createAdministrativeInvitation(db, email);
  const name = `.secrets/owner-invitation-${randomUUID()}.json`;
  await writeFile(new URL(name, root), JSON.stringify(invitation, null, 2), { flag: "wx", mode: 0o600 });
  console.info(`Private owner invitation saved to ${name}. Open privately; never upload or display its contents.`);
} catch {
  console.error("Owner recovery did not complete. Check the protected configuration, administrator access and available capacity. No credentials were printed.");
  process.exitCode = 1;
} finally { if (app) await deleteApp(app); }
