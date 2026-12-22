import { Timestamp, type DocumentSnapshot, type WriteBatch } from "firebase-admin/firestore";
import { getAdminServices, trustedAccount } from "@/lib/backend/admin";
import { AccessError } from "@/lib/backend/admin";
import { VotingServerError, type AdminWrite, type StoredDocument, type VotingTransaction } from "./server-rest";

const version = (stamp: Timestamp) => JSON.stringify([stamp.seconds, stamp.nanoseconds]);
const timestamp = (value: string) => { const pair = JSON.parse(value) as number[]; return new Timestamp(pair[0], pair[1]); };
function record(snapshot: DocumentSnapshot): StoredDocument | null { return snapshot.exists ? { id: snapshot.id, data: snapshot.data()!, updateTime: version(snapshot.updateTime!) } : null; }
function path(value: string) { if (!value.split("/").every(segment => /^[A-Za-z0-9_-]{1,128}$/.test(segment))) throw new VotingServerError("invalid-id"); return value; }
export function createCloudVotingAdminStore() {
  const { db } = getAdminServices();
  function mirror(value: string) { if (/^givingVotingRounds\/[^/]+$/.test(value)) return value.replace("givingVotingRounds/", "givingPublicRounds/"); if (/^givingProposals\/[^/]+$/.test(value)) return value.replace("givingProposals/", "givingPublicProposals/"); if (value === "givingRoundSchedules/university") return "givingPublicSettings/schedule"; return null; }
  const apply = (batch: WriteBatch, write: AdminWrite) => {
    const ref = db.doc(path(write.path)); if (write.version === null) batch.create(ref, write.data); else batch.update(ref, write.data, { lastUpdateTime: timestamp(write.version) });
    const publicPath = mirror(write.path);
    if (publicPath?.startsWith("givingPublicRounds/")) {
      const { id, title, proposalBrief = "", proposalSource = "students", audience = "university", method, status, manualVoting = true, opensAt, closesAt, budgetCents, projectIds, projects, deletionPending = false } = write.data;
      batch.set(db.doc(publicPath), { id, title, proposalBrief, proposalSource, audience, method, status, manualVoting, opensAt, closesAt, budgetCents, projectIds, projects, deletionPending });
    } else if (publicPath === "givingPublicSettings/schedule") batch.set(db.doc(publicPath), write.data);
  };
  return {
    transaction<T>(work: (transaction: VotingTransaction) => Promise<T>): Promise<T> {
      return db.runTransaction(async tx => {
        const deletes: string[] = [];
        const result = await work({ get: async value => record(await tx.get(db.doc(path(value)))), list: async value => (await tx.get(db.collection(path(value)))).docs.map(row => record(row)!), erase: values => { deletes.push(...values); } });
        for (const value of deletes) { tx.delete(db.doc(path(value))); const publicPath = mirror(value); if (publicPath) tx.delete(db.doc(publicPath)); }
        return result;
      });
    },
    async get(value: string) { return record(await db.doc(path(value)).get()); },
    async list(value: string) { return (await db.collection(path(value)).get()).docs.map(row => record(row)!); },
    async commit(writes: AdminWrite[]) {
      const batch = db.batch(); writes.forEach(write => apply(batch, write));
      try { await batch.commit(); } catch { throw new VotingServerError("round-changed", 409); }
    },
    async erase(values: string[], versions: Record<string, string> = {}) {
      for (let offset = 0; offset < values.length; offset += 200) { const batch = db.batch(); for (const value of values.slice(offset, offset + 200)) { if (versions[value]) batch.delete(db.doc(path(value)), { lastUpdateTime: timestamp(versions[value]) }); else batch.delete(db.doc(path(value))); const publicPath = mirror(value); if (publicPath) batch.delete(db.doc(publicPath)); } await batch.commit(); }
    },
    async deleteImage(value: string) {
      const { deleteOnlineObject } = await import("@/lib/storage/server"); await deleteOnlineObject(value);
    },
    async organiser(token: string | null) { try { return (await trustedAccount(token, true)).identity.uid; } catch (error) { throw new VotingServerError(error instanceof AccessError ? error.code : "organiser-required", error instanceof AccessError ? error.status : 403); } },
  };
}
