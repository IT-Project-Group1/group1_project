import { emulatorsEnabled, FIREBASE_DEMO_PROJECT_ID, FIREBASE_EMULATOR_HOSTS } from "@/lib/config";
import { normaliseEmail, roleForEmail, validName } from "@/lib/account/policy";
import { onlineTesting } from "@/lib/config/environment";
import { createCloudVotingAdminStore } from "./cloud-store";

type Value = { nullValue?: null; booleanValue?: boolean; integerValue?: string; doubleValue?: number; stringValue?: string; timestampValue?: string; arrayValue?: { values?: Value[] }; mapValue?: { fields?: Record<string, Value> } };
export interface StoredDocument { id: string; data: Record<string, unknown>; updateTime: string; }
export interface AdminWrite { path: string; data: Record<string, unknown>; version: string | null; }
export interface VotingTransaction {
  get(path: string): Promise<StoredDocument | null>;
  list(collection: string): Promise<StoredDocument[]>;
  erase(paths: string[]): void;
}
export class VotingServerError extends Error {
  readonly status: number;
  constructor(readonly code: string, status = 400) { super(code); this.status = status; }
}
export function encodeValue(value: unknown): Value {
  if (value === null) return { nullValue: null };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "number" && Number.isFinite(value)) return Number.isSafeInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encodeValue) } };
  if (value && typeof value === "object") return { mapValue: { fields: encodeFields(value as Record<string, unknown>) } };
  throw new Error("unsupported_firestore_value");
}
export function encodeFields(data: Record<string, unknown>): Record<string, Value> { return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, encodeValue(value)])); }
export function decodeValue(value: Value): unknown {
  if ("nullValue" in value) return null;
  if ("booleanValue" in value) return value.booleanValue;
  if ("stringValue" in value) return value.stringValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return value.doubleValue;
  if ("timestampValue" in value) return new Date(value.timestampValue!).getTime();
  if ("arrayValue" in value) return (value.arrayValue?.values ?? []).map(decodeValue);
  if ("mapValue" in value) return decodeFields(value.mapValue?.fields ?? {});
  throw new Error("unsupported_firestore_value");
}
export async function downloadPublicProjectImage(path: string, fetchImpl: typeof fetch = fetch) {
  if (onlineTesting()) { const { downloadOnlineImage } = await import("@/lib/storage/server"); return downloadOnlineImage(path); }
  if (!emulatorsEnabled() || FIREBASE_DEMO_PROJECT_ID !== "demo-oc-innsbruck" || FIREBASE_EMULATOR_HOSTS.storage.host !== "127.0.0.1") throw new VotingServerError("emulator-only", 503);
  if (!/^proposal-images\/[A-Za-z0-9_-]{1,128}\/image\.(webp|jpg)$/.test(path)) throw new VotingServerError("image-not-found", 404);
  const response = await fetchImpl(`http://127.0.0.1:${FIREBASE_EMULATOR_HOSTS.storage.port}/v0/b/${FIREBASE_DEMO_PROJECT_ID}.appspot.com/o/${encodeURIComponent(path)}?alt=media`, {
    headers: { Authorization: "Bearer owner" }, cache: "no-store", signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new VotingServerError("image-not-found", response.status === 404 ? 404 : 503);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length > 2 * 1024 * 1024) throw new VotingServerError("image-not-found", 404);
  return bytes;
}
function decodeFields(fields: Record<string, Value>) { return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, decodeValue(value)])); }
function stored(value: { name: string; fields?: Record<string, Value>; updateTime: string }): StoredDocument {
  return { id: value.name.slice(value.name.lastIndexOf("/") + 1), data: decodeFields(value.fields ?? {}), updateTime: value.updateTime };
}

/** Trusted local server access only. Never imported by the voting client barrel. */
export function createVotingAdminStore(fetchImpl: typeof fetch = fetch) {
  if (onlineTesting()) return createCloudVotingAdminStore();
  if (!emulatorsEnabled() || FIREBASE_DEMO_PROJECT_ID !== "demo-oc-innsbruck"
    || FIREBASE_EMULATOR_HOSTS.firestore.host !== "127.0.0.1" || FIREBASE_EMULATOR_HOSTS.auth !== "http://127.0.0.1:9099") throw new VotingServerError("emulator-only", 503);
  const resource = `projects/${FIREBASE_DEMO_PROJECT_ID}/databases/(default)/documents`;
  const base = `http://${FIREBASE_EMULATOR_HOSTS.firestore.host}:${FIREBASE_EMULATOR_HOSTS.firestore.port}/v1/${resource}`;
  function safePath(path: string) {
    if (!path.split("/").every(segment => /^[A-Za-z0-9_-]{1,128}$/.test(segment))) throw new VotingServerError("invalid-id");
    return path;
  }
  async function request(url: string, init: RequestInit = {}) {
    return fetchImpl(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(15000), headers: { "Content-Type": "application/json", Authorization: "Bearer owner", ...init.headers } });
  }
  return {
    async transaction<T>(work: (transaction: VotingTransaction) => Promise<T>): Promise<T> {
      for (let attempt = 0; attempt < 3; attempt++) {
        const started = await request(`${base}:beginTransaction`, { method: "POST", body: JSON.stringify({ options: { readWrite: {} } }) });
        if (!started.ok) throw new VotingServerError("storage-unavailable", 503);
        const { transaction } = await started.json() as { transaction: string };
        const deletes: string[] = [];
        try {
          const value = await work({
            async get(path) {
              const response = await request(`${base}:batchGet`, { method: "POST", body: JSON.stringify({ transaction, documents: [`${resource}/${safePath(path)}`] }) });
              if (!response.ok) throw new VotingServerError(response.status === 409 ? "round-changed" : "storage-unavailable", response.status === 409 ? 409 : 503);
              const rows = await response.json() as { found?: Parameters<typeof stored>[0]; missing?: string }[];
              const row = rows.find(row => row.found || row.missing);
              if (!row) throw new VotingServerError("storage-unavailable", 503);
              return row.found ? stored(row.found) : null;
            },
            async list(collectionPath) {
              safePath(collectionPath);
              const segments = collectionPath.split("/"), collectionId = segments.pop()!;
              const parent = segments.length ? `${base}/${segments.join("/")}` : base;
              const response = await request(`${parent}:runQuery`, { method: "POST", body: JSON.stringify({ transaction, structuredQuery: { from: [{ collectionId }] } }) });
              if (!response.ok) throw new VotingServerError(response.status === 409 ? "round-changed" : "storage-unavailable", response.status === 409 ? 409 : 503);
              const rows = await response.json() as { document?: Parameters<typeof stored>[0] }[];
              return rows.flatMap(row => row.document ? [stored(row.document)] : []);
            },
            erase(paths) { deletes.push(...paths.map(safePath)); },
          });
          const committed = await request(`${base}:commit`, { method: "POST", body: JSON.stringify({ transaction, writes: deletes.map(path => ({ delete: `${resource}/${path}` })) }) });
          if (!committed.ok) throw new VotingServerError(committed.status === 409 || committed.status === 412 ? "round-changed" : "storage-unavailable", committed.status === 409 || committed.status === 412 ? 409 : 503);
          return value;
        } catch (error) {
          await request(`${base}:rollback`, { method: "POST", body: JSON.stringify({ transaction }) }).catch(() => {});
          if (error instanceof VotingServerError && error.code === "round-changed" && attempt < 2) continue;
          throw error;
        }
      }
      throw new VotingServerError("round-changed", 409);
    },
    async get(path: string): Promise<StoredDocument | null> {
      const response = await request(`${base}/${safePath(path)}`);
      if (response.status === 404) return null;
      if (!response.ok) throw new VotingServerError("storage-unavailable", 503);
      return stored(await response.json() as Parameters<typeof stored>[0]);
    },
    async list(collectionPath: string): Promise<StoredDocument[]> {
      safePath(collectionPath);
      const segments = collectionPath.split("/"), collectionId = segments.pop()!;
      const parent = segments.length ? `${base}/${segments.join("/")}` : base;
      const response = await request(`${parent}:runQuery`, { method: "POST", body: JSON.stringify({ structuredQuery: { from: [{ collectionId }] } }) });
      if (!response.ok) throw new VotingServerError("storage-unavailable", 503);
      const rows = await response.json() as { document?: Parameters<typeof stored>[0] }[];
      return rows.flatMap(row => row.document ? [stored(row.document)] : []);
    },
    async commit(writes: AdminWrite[]) {
      const response = await request(`${base}:commit`, { method: "POST", body: JSON.stringify({ writes: writes.map(write => ({
        update: { name: `${resource}/${safePath(write.path)}`, fields: encodeFields(write.data) },
        currentDocument: write.version === null ? { exists: false } : { updateTime: write.version },
      })) }) });
      if (response.status === 409 || response.status === 412 || response.status === 400) throw new VotingServerError("round-changed", 409);
      if (!response.ok) throw new VotingServerError("storage-unavailable", 503);
    },
    async erase(paths: string[], versions: Record<string, string> = {}) {
      for (let offset = 0; offset < paths.length; offset += 400) {
        const response = await request(`${base}:commit`, { method: "POST", body: JSON.stringify({ writes: paths.slice(offset, offset + 400).map(path => ({ delete: `${resource}/${safePath(path)}`, ...(versions[path] ? { currentDocument: { updateTime: versions[path] } } : {}) })) }) });
        if (!response.ok) throw new VotingServerError("round-delete-incomplete", 503);
      }
    },
    async deleteImage(path: string) {
      if (!/^proposal-images\/[A-Za-z0-9_-]{1,128}\/image\.(webp|jpg)$/.test(path)
        && !/^proposal-evidence\/[A-Za-z0-9_-]{1,128}\/attachment\.(pdf|jpg|png|webp)$/.test(path)) throw new VotingServerError("invalid-image-path");
      if (FIREBASE_EMULATOR_HOSTS.storage.host !== "127.0.0.1") throw new VotingServerError("emulator-only", 503);
      const response = await request(`http://${FIREBASE_EMULATOR_HOSTS.storage.host}:${FIREBASE_EMULATOR_HOSTS.storage.port}/v0/b/${FIREBASE_DEMO_PROJECT_ID}.appspot.com/o/${encodeURIComponent(path)}`, { method: "DELETE" });
      if (!response.ok && response.status !== 404) throw new VotingServerError("round-delete-incomplete", 503);
    },
    async organiser(token: string | null) {
      if (!token || token.length > 20000) throw new VotingServerError("sign-in-required", 401);
      const response = await fetchImpl(`${FIREBASE_EMULATOR_HOSTS.auth}/identitytoolkit.googleapis.com/v1/accounts:lookup?key=demo-key`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: token }), cache: "no-store", signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new VotingServerError("sign-in-required", 401);
      const result = await response.json() as { users?: { localId: string; email?: string; disabled?: boolean }[] };
      const user = result.users?.[0];
      if (!user?.email || user.disabled || roleForEmail(normaliseEmail(user.email)) !== "organiser") throw new VotingServerError("organiser-required", 403);
      const profileResponse = await request(`${base}/givingAccounts/${safePath(user.localId)}`);
      if (!profileResponse.ok) throw new VotingServerError("organiser-required", 403);
      const profile = stored(await profileResponse.json() as Parameters<typeof stored>[0]).data;
      if (profile.registrationVersion !== 1 || profile.role !== "organiser" || profile.disabled || profile.claimsPending || !validName(profile.firstName) || !validName(profile.lastName)) throw new VotingServerError("organiser-required", 403);
      return user.localId;
    },
  };
}
