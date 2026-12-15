import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ apps: vi.fn(), initialise: vi.fn(), auth: vi.fn(), db: vi.fn(), connectAuth: vi.fn(), connectDb: vi.fn() }));
vi.mock("firebase/app", () => ({ getApps: mocks.apps, initializeApp: mocks.initialise }));
vi.mock("firebase/auth", () => ({ getAuth: mocks.auth, connectAuthEmulator: mocks.connectAuth }));
vi.mock("firebase/firestore", () => ({ getFirestore: mocks.db, connectFirestoreEmulator: mocks.connectDb }));
vi.mock("firebase/storage", () => ({ getStorage: vi.fn(), connectStorageEmulator: vi.fn() }));
vi.mock("@/lib/config", () => ({ emulatorsEnabled: () => true, FIREBASE_DEMO_PROJECT_ID: "demo-oc-innsbruck", FIREBASE_EMULATOR_HOSTS: { auth: "http://127.0.0.1:9099", firestore: { host: "127.0.0.1", port: 8080 } } }));
import { getDemoApp, getDemoDiagnosticsServices } from "./client";
describe("separate diagnostic Firebase app", () => {
  beforeEach(() => { vi.resetAllMocks(); delete (globalThis as { ocEmulatorDiagnostics?: unknown }).ocEmulatorDiagnostics; });
  it("creates the default app correctly when a named diagnostic app already exists", () => {
    const main = { name: "[DEFAULT]" };
    mocks.apps.mockReturnValue([{ name: "oc-emulator-diagnostics" }]);mocks.initialise.mockReturnValue(main);
    expect(getDemoApp()).toBe(main);
    expect(mocks.initialise).toHaveBeenCalledWith({ projectId: "demo-oc-innsbruck", apiKey: "demo-key", appId: "demo-app" });
  });
  it("connects diagnostics to its named app and reuses it without changing the main app", () => {
    const main = { name: "[DEFAULT]" }, diagnostic = { name: "oc-emulator-diagnostics" }, auth = {}, db = {};
    mocks.apps.mockReturnValue([main, diagnostic]);mocks.auth.mockReturnValue(auth);mocks.db.mockReturnValue(db);
    expect(getDemoDiagnosticsServices()).toEqual({ auth, db });
    expect(mocks.auth).toHaveBeenCalledWith(diagnostic);expect(mocks.db).toHaveBeenCalledWith(diagnostic);
    getDemoDiagnosticsServices();expect(mocks.connectDb).toHaveBeenCalledTimes(1);
    expect(getDemoApp()).toBe(main);expect(mocks.initialise).not.toHaveBeenCalled();
  });
});
