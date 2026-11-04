import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore, type Firestore } from "firebase/firestore";
import { emulatorsEnabled, FIREBASE_DEMO_PROJECT_ID, FIREBASE_EMULATOR_HOSTS } from "@/lib/config";

/**
 * Emulator-only Firebase client. The project id starts with "demo-", which
 * Firebase treats as "no real project": there is nothing to connect to except
 * the local emulators (npm run emulators). No data persists between runs.
 */
export function getDemoApp(): FirebaseApp {
  if (getApps().length > 0) return getApp();
  return initializeApp({ projectId: FIREBASE_DEMO_PROJECT_ID, apiKey: "demo-key", appId: "demo-app" });
}

let connected = false;

export function getDemoServices(): { auth: Auth; db: Firestore } {
  const app = getDemoApp();
  const auth = getAuth(app);
  const db = getFirestore(app);
  if (!connected) {
    if (!emulatorsEnabled()) {
      throw new Error("This template only talks to the Firebase emulators. Set NEXT_PUBLIC_FIREBASE_EMULATORS=true.");
    }
    connectAuthEmulator(auth, FIREBASE_EMULATOR_HOSTS.auth, { disableWarnings: true });
    connectFirestoreEmulator(db, FIREBASE_EMULATOR_HOSTS.firestore.host, FIREBASE_EMULATOR_HOSTS.firestore.port);
    connected = true;
  }
  return { auth, db };
}
