import { beforeAll, afterAll, describe, expect, it, vi } from "vitest";
import { getAdminServices, trustedAccount } from "@/lib/backend/admin";
import { registerAccount } from "@/lib/backend/registration";
import { accountControl, digest, recoveryControl, secret } from "./control";
import { createInvitation, enableRecovery, manageAccount, offlineInvitation } from "./server";
import { accountPreview, beginDeletion, beginReset, continueDeletion, continueReset, resetPreview } from "./deletion";
import { castOnlineVote } from "@/features/student-voting/online-server";
import { decideRequest } from "@/features/organiser-approval/server";
import type { DecodedIdToken } from "firebase-admin/auth";
import { deleteApp, getApps } from "firebase-admin/app";
import { POST as lifecyclePost, GET as lifecycleGet } from "@/app/api/accounts/lifecycle/route";
import { POST as bootstrapPost } from "@/app/api/accounts/bootstrap/route";
import * as adminModule from "@/lib/backend/admin";
import * as configModule from "@/lib/config/server";
import * as storageModule from "@/lib/storage/server";
import { createAdministrativeInvitation } from "./admin-recovery.mjs";
import { FieldValue } from "firebase-admin/firestore";

const enabled = process.env.ACCOUNT_LIFECYCLE_EMULATOR_TEST === "true";
describe.skipIf(!enabled).sequential("isolated account lifecycle acceptance (never cloud or saved emulators)", () => {
  let owner: DecodedIdToken, organiser: DecodedIdToken, recoveryKey: string;
  let replacementUid = "", suspendedUid = "";
  const credentials = new Map<string, { email: string; password: string }>();
  async function identity(uid: string, role = "organiser") {
    const { auth, db } = getAdminServices(), email = `${uid}@${role === "participant" ? "student" : "organisors"}.uibk.ac.at`, password = `Isolated-${uid}-Only-82!`;
    await auth.createUser({ uid, email, password }); credentials.set(uid, { email, password });
    if (role !== "unregistered") { await db.doc(`givingAccounts/${uid}`).set({ role, firstName: "Synthetic", lastName: "Verification", registrationVersion: 1, claimsPending: false }); await auth.setCustomUserClaims(uid, { role: "authenticated", app_role: role }); }
    return auth.verifyIdToken(await token(uid), true);
  }
  async function token(uid: string) {
    const response = await fetch("http://127.0.0.1:9599/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=local", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...credentials.get(uid), returnSecureToken: true }) });
    const result = await response.json() as { idToken?: string };
    if (!result.idToken) throw new Error("Synthetic sign-in failed"); return result.idToken;
  }
  const registration = (setupInvitation?: string) => ({ firstName: "Synthetic", lastName: "Verification", consent: true, ...(setupInvitation ? { setupInvitation } : {}) });
  async function remove(uid: string, key?: string) {
    const job = await beginDeletion(uid, "DELETE ACCOUNT", owner.uid, key);
    for (let i = 0; i < 8; i++) if ((await continueDeletion(job.jobId, job.receipt)).complete) return job;
    throw new Error("Deletion did not finish");
  }
  beforeAll(async () => {
    if (process.env.LOCAL_ADMIN_AUTH_HOST !== "127.0.0.1:9599" || process.env.LOCAL_ADMIN_FIRESTORE_HOST !== "127.0.0.1:8588" || process.env.FIREBASE_STORAGE_EMULATOR_HOST !== "127.0.0.1:9299" || process.env.NEXT_PUBLIC_APP_ENV !== "local") throw new Error("Refusing non-isolated endpoints");
    const { db, auth } = getAdminServices();
    if ((await db.listCollections()).length || (await auth.listUsers(1)).users.length) throw new Error("Refusing to use existing emulator data");
    await expect(recoveryControl(secret())).rejects.toMatchObject({ code: "recovery-denied" });
    expect(await db.listCollections()).toHaveLength(0);
    process.env.OWNER_RECOVERY_UIDS = "synthetic-owner";
    owner = await identity("synthetic-owner"); organiser = await identity("synthetic-organiser");
    await accountControl(); recoveryKey = (await enableRecovery(owner)).key;
  }, 30000);
  afterAll(async () => { vi.restoreAllMocks(); await Promise.all(getApps().filter(app => app.name === "oc-local-admin").map(deleteApp)); });
  it("serialises competing invitation redemptions at the three-active-organiser limit", async () => {
    const first = await identity("synthetic-third", "unregistered"), second = await identity("synthetic-fourth", "unregistered");
    const a = await createInvitation(first.email, owner.uid), b = await createInvitation(second.email, owner.uid);
    const results = await Promise.allSettled([registerAccount(first, registration(a.token)), registerAccount(second, registration(b.token))]);
    expect(results.filter(result => result.status === "fulfilled")).toHaveLength(1);
    const winner = results[0].status === "fulfilled" ? first : second;
    expect((await getAdminServices().db.doc(`givingAccountInvitations/${digest(results[0].status === "fulfilled" ? a.token : b.token)}`).get()).data()?.consumed).toBe(true);
    suspendedUid = winner.uid;
    expect((await getAdminServices().db.collection("givingAccounts").where("role", "==", "organiser").get()).size).toBe(3);
    const wrong = await identity("synthetic-wrong-email", "unregistered");
    await expect(registerAccount(wrong, registration(a.token))).rejects.toMatchObject({ code: "invalid-invitation" });
  }, 30000);
  it("protects the owner, frees suspended slots and blocks reactivation beyond capacity", async () => {
    await expect(manageAccount(organiser, owner.uid, "suspend")).rejects.toMatchObject({ code: "protected-account" });
    await expect(manageAccount(organiser, owner.uid, "password-link")).rejects.toMatchObject({ code: "protected-account" });
    await manageAccount(owner, suspendedUid, "suspend");
    expect((await getAdminServices().auth.getUser(suspendedUid)).disabled).toBe(true);
    const replacement = await identity("synthetic-replacement", "unregistered"); replacementUid = replacement.uid;
    const invite = await createInvitation(replacement.email, owner.uid);
    await registerAccount(replacement, registration(invite.token));
    await expect(manageAccount(owner, suspendedUid, "reactivate")).rejects.toMatchObject({ code: "capacity-reached" });
  }, 30000);
  it("handles Auth failures without reopening access, and retries pending administrative updates", async () => {
    const auth = getAdminServices().auth, original = auth.updateUser.bind(auth);
    const fail = vi.spyOn(auth, "updateUser").mockRejectedValueOnce(new Error("synthetic outage"));
    await expect(manageAccount(owner, replacementUid, "demote")).rejects.toThrow("synthetic outage");
    const profile = (await getAdminServices().db.doc(`givingAccounts/${replacementUid}`).get()).data()!;
    expect(profile.claimsPending).toBe(true); expect(profile.role).toBe("applicant");
    fail.mockImplementation(original); await manageAccount(owner, replacementUid, "retry");
    expect((await getAdminServices().db.doc(`givingAccounts/${replacementUid}`).get()).data()?.claimsPending).toBe(false);
    await decideRequest(owner.uid, replacementUid, "approved");
  }, 30000);
  it("rejects expired invitations and stale authentication", async () => {
    const user = await identity("synthetic-expired", "unregistered"), invite = await createInvitation(user.email, owner.uid);
    await getAdminServices().db.doc(`givingAccountInvitations/${digest(invite.token)}`).update({ expiresAt: 1 });
    await expect(registerAccount(user, registration(invite.token))).rejects.toMatchObject({ code: "invalid-invitation" });
    await expect(manageAccount({ ...owner, auth_time: 1 }, replacementUid, "demote")).rejects.toMatchObject({ code: "recent-authentication-required" });
  });
  it("enforces HTTP origin, sign-in and administrator permissions, and revokes sessions after a password change", async () => {
    const student = await identity("synthetic-api-student", "participant"), originalToken = await token(student.uid);
    const request = (body: Record<string, unknown>, bearer = originalToken, origin = "http://localhost:3001") => new Request("http://localhost:3001/api/accounts/lifecycle", { method: "POST", headers: { "Content-Type": "application/json", Origin: origin, ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) }, body: JSON.stringify(body) });
    expect((await lifecyclePost(request({ action: "delete", uid: owner.uid, confirmation: "DELETE ACCOUNT" }))).status).toBe(403);
    expect((await lifecyclePost(request({ action: "enable-recovery" }))).status).toBe(403);
    expect((await lifecyclePost(request({ action: "invite", email: "test@organisors.uibk.ac.at" }))).status).toBe(403);
    expect((await lifecyclePost(request({ action: "preview-delete" }, ""))).status).toBe(401);
    expect((await lifecyclePost(request({ action: "preview-delete" }, originalToken, "https://untrusted.invalid"))).status).toBe(403);
    expect((await lifecycleGet(new Request("http://localhost:3001/api/accounts/lifecycle", { headers: { Authorization: `Bearer ${originalToken}` } }))).status).toBe(403);
    const overview = await lifecycleGet(new Request("http://localhost:3001/api/accounts/lifecycle", { headers: { Authorization: `Bearer ${await token(owner.uid)}` } }));
    expect(overview.status).toBe(200);
    const catalogue = await overview.json() as { counts: { students: number }; users: { role: string }[] };
    expect(catalogue.counts.students).toBe(1);
    expect(catalogue.users.every(user => user.role === "organiser" || user.role === "applicant")).toBe(true);
    expect(JSON.stringify(catalogue)).not.toContain(student.email);
    expect(JSON.stringify(catalogue)).not.toContain(student.uid);
    const password = "New-Isolated-Test-Only-83!";
    const updated = await fetch("http://127.0.0.1:9599/identitytoolkit.googleapis.com/v1/accounts:update?key=local", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: originalToken, password, returnSecureToken: true }) });
    expect(updated.status).toBe(200);
    credentials.set(student.uid, { email: student.email!, password });
    const freshToken = await token(student.uid);
    await new Promise(resolve => setTimeout(resolve, 1100));
    expect((await lifecyclePost(request({ action: "revoke-sessions" }, freshToken))).status).toBe(200);
    await expect(getAdminServices().auth.verifyIdToken(originalToken, true)).rejects.toBeDefined();
    expect((await getAdminServices().auth.verifyIdToken(await token(student.uid), true)).uid).toBe(student.uid);
    const reset = await manageAccount(owner, student.uid, "password-link");
    expect(typeof reset.link).toBe("string");
    const oobCode = new URL(reset.link!).searchParams.get("oobCode");
    expect(!!oobCode).toBe(true);
    const changed = await fetch("http://127.0.0.1:9599/identitytoolkit.googleapis.com/v1/accounts:resetPassword?key=local", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ oobCode, newPassword: "Private-Reset-Test-Only-84!" }) });
    expect(changed.status).toBe(200);
    credentials.set(student.uid, { email: student.email!, password: "Private-Reset-Test-Only-84!" });
    expect((await getAdminServices().auth.verifyIdToken(await token(student.uid), true)).uid).toBe(student.uid);
  }, 30000);
  it("fails closed and retries online-storage grant revocation without calling cloud services", async () => {
    const student = await identity("synthetic-storage-failure", "participant"), services = getAdminServices();
    const job = await beginDeletion(student.uid, "DELETE ACCOUNT", student.uid), originalConfig = configModule.getServerEnvironment();
    const admin = vi.spyOn(adminModule, "getAdminServices").mockReturnValue(services);
    const config = vi.spyOn(configModule, "getServerEnvironment").mockReturnValue({ ...originalConfig, mode: "online-test" });
    const eq = vi.fn().mockResolvedValueOnce({ error: { message: "synthetic storage outage" } }).mockResolvedValue({ error: null });
    const storage = vi.spyOn(storageModule, "storageAdmin").mockReturnValue({ from: () => ({ delete: () => ({ eq }) }) } as unknown as ReturnType<typeof storageModule.storageAdmin>);
    try {
      await expect(continueDeletion(job.jobId, job.receipt)).rejects.toMatchObject({ code: "storage-unavailable" });
      expect((await services.auth.getUser(student.uid)).disabled).toBe(true);
      expect((await services.db.doc(`givingAccountJobs/${job.jobId}`).get()).data()?.phase).toBe("block");
      await continueDeletion(job.jobId, job.receipt);
      expect(eq).toHaveBeenLastCalledWith("owner_uid", student.uid);
    } finally { storage.mockRestore(); config.mockRestore(); admin.mockRestore(); }
    for (let i = 0; i < 5; i++) if ((await continueDeletion(job.jobId, job.receipt)).complete) break;
  }, 30000);
  it("enforces Firestore rules against direct privilege changes, direct ballots and client-side account creation", async () => {
    const applicant = await identity("synthetic-rules-applicant", "applicant"), bearer = await token(applicant.uid);
    const base = "http://127.0.0.1:8588/v1/projects/demo-oc-innsbruck/databases/(default)/documents";
    const headers = { Authorization: `Bearer ${bearer}`, "Content-Type": "application/json" };
    const names = await fetch(`${base}/givingAccounts/${applicant.uid}?updateMask.fieldPaths=firstName`, { method: "PATCH", headers, body: JSON.stringify({ fields: { firstName: { stringValue: "Updated" } } }) });
    expect(names.status).toBe(200);
    const role = await fetch(`${base}/givingAccounts/${applicant.uid}?updateMask.fieldPaths=role`, { method: "PATCH", headers, body: JSON.stringify({ fields: { role: { stringValue: "organiser" } } }) });
    expect(role.status).toBe(403);
    expect((await fetch(`${base}/givingAccountControl/state`, { headers })).status).toBe(403);
    const ballot = await fetch(`${base}/givingVotingRounds/no-round/ballots/${applicant.uid}`, { method: "PATCH", headers, body: JSON.stringify({ fields: { choices: { arrayValue: { values: [] } } } }) });
    expect(ballot.status).toBe(403);
    const unregistered = await identity("synthetic-direct-create", "unregistered"), otherHeaders = { ...headers, Authorization: `Bearer ${await token(unregistered.uid)}` };
    const create = await fetch(`${base}/givingAccounts/${unregistered.uid}`, { method: "PATCH", headers: otherHeaders, body: JSON.stringify({ fields: { role: { stringValue: "organiser" } } }) });
    expect(create.status).toBe(403);
  }, 30000);
  it("preserves votes, project records and results while deleting personal data; email re-registration cannot vote twice", async () => {
    const student = await identity("synthetic-student", "participant"), { db, auth } = getAdminServices();
    const oldToken = await token(student.uid), storage = "http://127.0.0.1:9299/v0/b/demo-oc-innsbruck.appspot.com/o", path = "proposal-images/retained-project/image.webp";
    const stored = await fetch(`${storage}?name=${encodeURIComponent(path)}`, { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "image/webp" }, body: new Uint8Array([82, 73, 70, 70, 4, 0, 0, 0, 87, 69, 66, 80]) });
    expect(stored.status).toBe(200);
    await db.doc("givingRoundSchedules/university").set({ proposalSource: "students" });
    await db.doc("givingProposalImages/blocked-upload").set({ ownerUid: student.uid, status: "pending", expiresAt: Date.now() + 60000 });
    await db.doc("givingVotingRounds/retained").set({ title: "Synthetic retained round", status: "open", audience: "university", method: "single", projectIds: ["retained-project"], projects: [], budgetCents: 10000 });
    await db.doc("givingVotingRounds/retained/ballots/synthetic-student").set({ choices: ["retained-project"], castAt: 100 });
    await db.doc("givingVotingRounds/retained/results/published").set({ unchanged: true });
    await db.doc("givingProposals/retained-project").set({ creatorUid: student.uid, title: "Preserved project" });
    await db.doc(`givingNotifications/${organiser.uid}/items/student`).set({ requestUid: student.uid });
    expect((await accountPreview(student.uid)).proposalsRetained).toBe(1);
    await expect(beginDeletion(student.uid, "yes", student.uid)).rejects.toMatchObject({ code: "confirmation-required" });
    const job = await beginDeletion(student.uid, "DELETE ACCOUNT", student.uid);
    await expect(continueDeletion(job.jobId, "wrong")).rejects.toMatchObject({ code: "job-denied" });
    await continueDeletion(job.jobId, job.receipt);
    expect((await auth.getUser(student.uid)).disabled).toBe(true);
    const blocked = await fetch(`${storage}?name=${encodeURIComponent("proposal-images/blocked-upload/image.webp")}`, { method: "POST", headers: { Authorization: `Firebase ${oldToken}`, "Content-Type": "image/webp" }, body: new Uint8Array([1, 2, 3]) });
    expect(blocked.status).toBe(403);
    for (let i = 0; i < 5; i++) if ((await continueDeletion(job.jobId, job.receipt)).complete) break;
    await expect(auth.getUser(student.uid)).rejects.toMatchObject({ code: "auth/user-not-found" });
    expect((await db.doc(`givingAccounts/${student.uid}`).get()).exists).toBe(false);
    expect((await db.doc(`givingNotifications/${organiser.uid}/items/student`).get()).exists).toBe(false);
    expect((await db.doc("givingProposals/retained-project").get()).data()?.creatorUid).toMatch(/^deleted-/);
    expect((await db.collection("givingVotingRounds/retained/ballots").get()).size).toBe(1);
    expect((await db.doc("givingVotingRounds/retained/results/published").get()).data()).toEqual({ unchanged: true });
    expect((await fetch(`${storage}/${encodeURIComponent(path)}?alt=media`, { headers: { Authorization: "Bearer owner" } })).status).toBe(200);
    expect((await continueDeletion(job.jobId, job.receipt)).complete).toBe(true);
    const old = credentials.get(student.uid)!; await auth.createUser({ uid: "synthetic-reregistered", ...old }); credentials.set("synthetic-reregistered", old);
    const fresh = await auth.verifyIdToken(await token("synthetic-reregistered"), true);
    await registerAccount(fresh, registration());
    await expect(castOnlineVote(await token(fresh.uid), { roundId: "retained", choices: ["retained-project"] })).rejects.toMatchObject({ code: "already-voted" });
  }, 30000);
  it("releases a deleted organiser position for an independently registered replacement", async () => {
    await remove(replacementUid);
    const fresh = await identity("synthetic-final-organiser", "unregistered"), invite = await createInvitation(fresh.email, owner.uid);
    await registerAccount(fresh, registration(invite.token));
    expect((await getAdminServices().db.doc(`givingAccounts/${fresh.uid}`).get()).data()?.role).toBe("organiser");
  }, 30000);
  it("requires recovery for administrative owner deletion and survives an Auth deletion failure", async () => {
    await expect(beginDeletion(owner.uid, "DELETE ACCOUNT", "offline-owner")).rejects.toMatchObject({ code: "recovery-denied" });
    const temporary = await identity("synthetic-retry-delete", "participant"), { auth } = getAdminServices();
    const job = await beginDeletion(temporary.uid, "DELETE ACCOUNT", temporary.uid);
    await continueDeletion(job.jobId, job.receipt); await continueDeletion(job.jobId, job.receipt); await continueDeletion(job.jobId, job.receipt);
    const fail = vi.spyOn(auth, "deleteUser").mockRejectedValueOnce(new Error("synthetic delete outage"));
    await expect(continueDeletion(job.jobId, job.receipt)).rejects.toThrow("synthetic delete outage");
    fail.mockRestore(); expect((await continueDeletion(job.jobId, job.receipt)).complete).toBe(true);
  }, 30000);
  it("resets only previewed accounts, retains all project data and restores a protected owner without an existing login", async () => {
    const { db, auth } = getAdminServices();
    const lostReceipt = await beginDeletion(owner.uid, "DELETE ACCOUNT", owner.uid, recoveryKey);
    const recover = (action: string) => bootstrapPost(new Request("http://localhost:3001/api/accounts/bootstrap", { method: "POST", headers: { Origin: "http://localhost:3001", "Content-Type": "application/json" }, body: JSON.stringify({ action, key: recoveryKey, jobId: lostReceipt.jobId }) }));
    const pending = await recover("status"); expect(pending.status).toBe(200);
    const pendingBody = await pending.json() as { jobs: { id: string }[] };
    expect(pendingBody.jobs.some(job => job.id === lostReceipt.jobId)).toBe(true);
    for (let i = 0; i < 6; i++) { const result = await recover("resume-deletion"); expect(result.status).toBe(200); if ((await result.json() as { complete: boolean }).complete) break; }
    await expect(auth.getUser(owner.uid)).rejects.toMatchObject({ code: "auth/user-not-found" });
    const interrupted = await identity("synthetic-interrupted", "participant");
    await beginDeletion(interrupted.uid, "DELETE ACCOUNT", interrupted.uid);
    const preview = await resetPreview();
    await expect(beginReset(recoveryKey, "RESET DEMO ACCOUNTS", "wrong")).rejects.toMatchObject({ code: "preview-changed" });
    const reset = await beginReset(recoveryKey, "RESET DEMO ACCOUNTS", preview.fingerprint);
    await expect(registerAccount(organiser, registration())).rejects.toMatchObject({ code: "reset-in-progress" });
    await expect(trustedAccount(await token(organiser.uid), true)).rejects.toMatchObject({ code: "reset-in-progress" });
    let complete = false;
    for (let i = 0; i < 120; i++) { complete = !!(await continueReset(recoveryKey, reset.resetId)).complete; if (complete) break; }
    expect(complete).toBe(true); expect((await auth.listUsers(100)).users).toHaveLength(0);
    expect((await db.collection("givingAccounts").get()).size).toBe(0);
    expect((await db.doc("givingProposals/retained-project").get()).exists).toBe(true);
    expect((await db.collection("givingVotingRounds/retained/ballots").get()).size).toBe(1);
    const noOwner = await identity("synthetic-empty-owner-list", "unregistered");
    await registerAccount(noOwner, registration());
    expect((await db.doc(`givingAccounts/${noOwner.uid}`).get()).data()?.role).toBe("applicant");
    const fresh = await identity("synthetic-restored-owner", "unregistered"), invitation = await offlineInvitation(recoveryKey, fresh.email);
    await registerAccount(fresh, registration(invitation.token));
    expect((await db.doc("givingAccountControl/state").get()).data()?.ownerUids).toContain(fresh.uid);
    expect((await db.doc("givingOrganiserSetup/state").get()).data()?.closed).toBe(true);
    const uninvited = await identity("synthetic-uninvited", "unregistered");
    await registerAccount(uninvited, registration());
    expect((await db.doc(`givingAccounts/${uninvited.uid}`).get()).data()?.role).toBe("applicant");
  }, 60000);
  it("requires explicit confirmation and recent authentication for simple self-deletion of every role", async () => {
    const { db, auth } = getAdminServices();
    for (const role of ["participant", "organiser", "owner"]) {
      const user = await identity(`synthetic-simple-${role}`, role === "owner" ? "organiser" : role);
      if (role === "owner") await db.doc("givingAccountControl/state").update({ ownerUids: FieldValue.arrayUnion(user.uid) });
      const bearer = await token(user.uid);
      const request = (confirmed?: boolean) => new Request("http://localhost:3001/api/accounts/lifecycle", { method: "POST", headers: { Origin: "http://localhost:3001", "Content-Type": "application/json", Authorization: `Bearer ${bearer}` }, body: JSON.stringify({ action: "delete", confirmed }) });
      expect((await lifecyclePost(request())).status).toBe(400);
      expect((await lifecyclePost(request(false))).status).toBe(400);
      const trusted = await trustedAccount(bearer);
      const stale = vi.spyOn(adminModule, "trustedAccount").mockResolvedValueOnce({ ...trusted, identity: { ...trusted.identity, auth_time: 1 } });
      try { expect((await lifecyclePost(request(true))).status).toBe(401); } finally { stale.mockRestore(); }
      expect((await auth.getUser(user.uid)).disabled).toBe(false);
      const response = await lifecyclePost(request(true)); expect(response.status).toBe(200);
      const job = await response.json() as { jobId: string; receipt: string };
      for (let i = 0; i < 8; i++) if ((await continueDeletion(job.jobId, job.receipt)).complete) break;
      await expect(auth.getUser(user.uid)).rejects.toMatchObject({ code: "auth/user-not-found" });
      expect((await db.doc(`givingAccounts/${user.uid}`).get()).exists).toBe(false);
    }
  }, 30000);
  it("recovers after the last protected organiser self-deletes with no configured recovery key", async () => {
    const { db, auth } = getAdminServices(), uid = "synthetic-restored-owner";
    expect((await db.collection("givingAccounts").where("role", "==", "organiser").get()).size).toBe(1);
    await db.doc("givingAccountControl/state").update({ recoveryHash: FieldValue.delete() });
    const response = await lifecyclePost(new Request("http://localhost:3001/api/accounts/lifecycle", { method: "POST", headers: { Origin: "http://localhost:3001", "Content-Type": "application/json", Authorization: `Bearer ${await token(uid)}` }, body: JSON.stringify({ action: "delete", confirmed: true }) }));
    expect(response.status).toBe(200); const job = await response.json() as { jobId: string; receipt: string };
    for (let i = 0; i < 8; i++) if ((await continueDeletion(job.jobId, job.receipt)).complete) break;
    await expect(auth.getUser(uid)).rejects.toMatchObject({ code: "auth/user-not-found" });
    expect((await db.collection("givingAccounts").where("role", "==", "organiser").get()).size).toBe(0);
    const stranger = await identity("synthetic-empty-uninvited", "unregistered"); await registerAccount(stranger, registration());
    expect((await db.doc(`givingAccounts/${stranger.uid}`).get()).data()?.role).toBe("applicant");
    const fresh = await identity("synthetic-cli-restored", "unregistered");
    const invitation = await createAdministrativeInvitation(db, fresh.email!);
    expect(invitation.expiresAt).toBeGreaterThan(Date.now());
    await registerAccount(fresh, registration(invitation.token));
    expect((await db.doc(`givingAccounts/${fresh.uid}`).get()).data()?.role).toBe("organiser");
    expect((await db.doc("givingAccountControl/state").get()).data()?.ownerUids).toContain(fresh.uid);
    expect((await db.doc("givingOrganiserSetup/state").get()).data()?.closed).toBe(true);
    expect((await db.doc(`givingAccountInvitations/${digest(invitation.token)}`).get()).data()?.consumed).toBe(true);
    const reuse = await identity("synthetic-cli-reuse", "unregistered");
    await expect(registerAccount(reuse, registration(invitation.token))).rejects.toMatchObject({ code: "invalid-invitation" });
    expect((await db.doc("givingProposals/retained-project").get()).exists).toBe(true);
  }, 30000);
});
