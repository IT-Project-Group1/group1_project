import type { EmulatorDemoProvider } from "./provider";
/** Local diagnostics have no endpoint in the sandbox contract. */
export function createApiEmulatorDemoProvider(): EmulatorDemoProvider {
  const unavailable = () => Promise.reject(new Error("emulator_demo_api_unavailable"));
  return { signIn: unavailable, write: unavailable, read: unavailable };
}
