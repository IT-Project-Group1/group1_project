import { inMemoryPersistence, setPersistence, signInAnonymously } from "firebase/auth";
import { addDoc, collection, getDocsFromServer, serverTimestamp } from "firebase/firestore";
import { getDemoDiagnosticsServices } from "@/lib/firebase/client";
import type { EmulatorDemoProvider } from "./provider";

export function createEmulatorDemoProvider(): EmulatorDemoProvider {
  function notes() {
    const { auth, db } = getDemoDiagnosticsServices();
    if (!auth.currentUser?.isAnonymous) throw new Error("demo_sign_in_required");
    return collection(db, "emulatorDemoNotes", auth.currentUser.uid, "notes");
  }
  return {
    async signIn() {
      const { auth } = getDemoDiagnosticsServices();
      await setPersistence(auth, inMemoryPersistence);
      return (auth.currentUser?.isAnonymous ? auth.currentUser : (await signInAnonymously(auth)).user).uid;
    },
    async write() { return (await addDoc(notes(), { text: "Emulator connection check", createdAt: serverTimestamp() })).id; },
    async read() { return (await getDocsFromServer(notes())).docs.map(note => note.id); },
  };
}
