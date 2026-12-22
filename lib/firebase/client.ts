import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore, type Firestore } from "firebase/firestore";
import { connectStorageEmulator, getStorage, type FirebaseStorage } from "firebase/storage";
import { emulatorsEnabled, FIREBASE_DEMO_PROJECT_ID, FIREBASE_EMULATOR_HOSTS } from "@/lib/config";
import { onlineTesting, getPublicOnlineConfig } from "@/lib/config/environment";

/**
 * Emulator-only Firebase client. The project id starts with "demo-", which
 * Firebase treats as "no real project": there is nothing to connect to except
 * the local emulators (npm run emulators). The launcher controls local import/export.
 */
export function getDemoApp(): FirebaseApp {
  if (onlineTesting()) {
    const config = getPublicOnlineConfig();
    const { apiKey, authDomain, projectId, appId, messagingSenderId } = config;
    return getApps().find(app => app.name === "oc-online-test") ?? initializeApp({ apiKey, authDomain, projectId, appId, messagingSenderId }, "oc-online-test");
  }
  const existing = getApps().find(app => app.name === "[DEFAULT]");
  if (existing) return existing;
  return initializeApp({ projectId: FIREBASE_DEMO_PROJECT_ID, apiKey: "demo-key", appId: "demo-app" });
}

type EmulatorServices = { auth: Auth; db: Firestore };
const runtime = globalThis as typeof globalThis & { ocEmulatorServices?: EmulatorServices; ocEmulatorStorage?: FirebaseStorage; ocEmulatorDiagnostics?: EmulatorServices };

/** Developer diagnostics must never replace a student's or organiser's Auth session. */
export function getDemoDiagnosticsServices(): EmulatorServices {
  if (!emulatorsEnabled()) throw new Error("Local Firebase emulators are required.");
  if (runtime.ocEmulatorDiagnostics) return runtime.ocEmulatorDiagnostics;
  const app = getApps().find(value => value.name === "oc-emulator-diagnostics")
    ?? initializeApp({ projectId: FIREBASE_DEMO_PROJECT_ID, apiKey: "demo-key", appId: "demo-diagnostics" }, "oc-emulator-diagnostics");
  const auth = getAuth(app), db = getFirestore(app);
  if (!auth.emulatorConfig) connectAuthEmulator(auth, FIREBASE_EMULATOR_HOSTS.auth, { disableWarnings: true });
  connectFirestoreEmulator(db, FIREBASE_EMULATOR_HOSTS.firestore.host, FIREBASE_EMULATOR_HOSTS.firestore.port);
  runtime.ocEmulatorDiagnostics = { auth, db };
  return runtime.ocEmulatorDiagnostics;
}

export function getDemoStorage(): FirebaseStorage {
  if (!emulatorsEnabled()) throw new Error("Local Firebase emulators are required.");
  if (runtime.ocEmulatorStorage) return runtime.ocEmulatorStorage;
  const storage = getStorage(getDemoApp(), `gs://${FIREBASE_DEMO_PROJECT_ID}.appspot.com`);
  connectStorageEmulator(storage, FIREBASE_EMULATOR_HOSTS.storage.host, FIREBASE_EMULATOR_HOSTS.storage.port);
  storage.maxUploadRetryTime = 15_000;
  storage.maxOperationRetryTime = 15_000;
  runtime.ocEmulatorStorage = storage;
  return storage;
}

export function getDemoServices(): EmulatorServices {
  if (onlineTesting()) {
    const app = getDemoApp();
    return { auth: getAuth(app), db: getFirestore(app) };
  }
  if (!emulatorsEnabled()) {
    throw new Error("This template only talks to the Firebase emulators. Set NEXT_PUBLIC_FIREBASE_EMULATORS=true.");
  }
  // Keep the same configured SDK instances across Next.js development reloads.
  if (runtime.ocEmulatorServices) return runtime.ocEmulatorServices;
  const app = getDemoApp();
  const auth = getAuth(app);
  const db = getFirestore(app);
  if (!auth.emulatorConfig) connectAuthEmulator(auth, FIREBASE_EMULATOR_HOSTS.auth, { disableWarnings: true });
  connectFirestoreEmulator(db, FIREBASE_EMULATOR_HOSTS.firestore.host, FIREBASE_EMULATOR_HOSTS.firestore.port);
  runtime.ocEmulatorServices = { auth, db };
  return runtime.ocEmulatorServices;
}
