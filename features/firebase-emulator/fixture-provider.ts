import type { EmulatorDemoProvider } from "./provider";
export function createFixtureEmulatorDemoProvider(): EmulatorDemoProvider {
  let signedIn = false;
  const notes: string[] = [];
  return {
    signIn() { signedIn = true; return Promise.resolve("fixture-demo"); },
    write() { if (!signedIn) return Promise.reject(new Error("demo_sign_in_required")); const id = `note-${notes.length + 1}`; notes.push(id); return Promise.resolve(id); },
    read() { return signedIn ? Promise.resolve([...notes]) : Promise.reject(new Error("demo_sign_in_required")); },
  };
}
