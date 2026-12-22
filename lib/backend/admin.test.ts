import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
const fake = vi.hoisted(() => ({ verify: vi.fn(), profile: vi.fn(), db: { doc: vi.fn() } }));
vi.mock("firebase-admin/app", () => ({ getApps: () => [], initializeApp: vi.fn(() => ({})), cert: vi.fn(() => ({})) }));
vi.mock("firebase-admin/auth", () => ({ getAuth: () => ({ verifyIdToken: fake.verify }) }));
vi.mock("firebase-admin/firestore", () => ({ initializeFirestore: vi.fn(), getFirestore: () => fake.db }));
import { trustedAccount, verifiedIdentity } from "./admin";
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_ENV", "online-test"); vi.stubEnv("NEXT_PUBLIC_FIREBASE_EMULATORS", "false"); vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "group1-testing"); vi.stubEnv("FIREBASE_ADMIN_PROJECT_ID", "group1-testing");
  vi.stubEnv("FIREBASE_ADMIN_CLIENT_EMAIL", "synthetic@group1-testing.iam.gserviceaccount.com"); vi.stubEnv("FIREBASE_ADMIN_PRIVATE_KEY", "synthetic-placeholder-not-a-key"); vi.stubEnv("APP_ALLOWED_ORIGINS", "https://testing.example");
  for (const name of ["FIREBASE_AUTH_EMULATOR_HOST", "FIRESTORE_EMULATOR_HOST", "FIREBASE_STORAGE_EMULATOR_HOST"]) vi.stubEnv(name, undefined);
  fake.verify.mockResolvedValue({ uid: "student", email: "synthetic@student.uibk.ac.at", role: "authenticated", app_role: "participant", firebase: { sign_in_provider: "password" } });
  fake.profile.mockReturnValue({ role: "participant" }); fake.db.doc.mockReturnValue({ get: () => Promise.resolve({ data: fake.profile }) });
});
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });
describe("cloud trusted identities", () => {
  it("uses revoked/disabled verification and separate trusted application claims", async () => { expect((await trustedAccount("test-token")).profile.role).toBe("participant"); expect(fake.verify).toHaveBeenCalledWith("test-token", true); });
  it("refuses a technical role without organiser approval", async () => { await expect(trustedAccount("test-token", true)).rejects.toThrow("organiser-required"); });
  it.each([{ role: "organiser", disabled: true }, { role: "organiser", claimsPending: true }])("rejects inactive/pending activation profiles", async profile => { fake.profile.mockReturnValue(profile); await expect(trustedAccount("test-token", true)).rejects.toThrow("account-required"); });
  it("rejects missing Supabase technical claims and forged/stale app roles", async () => { fake.verify.mockResolvedValue({ uid: "student", email: "synthetic@student.uibk.ac.at", role: "organiser", app_role: "organiser" }); await expect(trustedAccount("test-token", true)).rejects.toThrow("refresh-token-required"); });
  it("sanitises invalid, expired or revoked identity errors", async () => { fake.verify.mockRejectedValue(new Error("internal identity details")); await expect(verifiedIdentity("test-token")).rejects.toThrow("sign-in-required"); await expect(verifiedIdentity(null)).rejects.toThrow("sign-in-required"); });
  it("does not give applicants organiser permissions", async () => { fake.profile.mockReturnValue({ role: "applicant" }); fake.verify.mockResolvedValue({ uid: "applicant", email: "synthetic@organisors.uibk.ac.at", role: "authenticated", app_role: "applicant" }); await expect(trustedAccount("test-token", true)).rejects.toThrow("organiser-required"); });
});
