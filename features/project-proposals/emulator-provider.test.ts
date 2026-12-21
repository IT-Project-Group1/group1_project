import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ services: vi.fn(), storage: vi.fn(), current: vi.fn(), list: vi.fn(), add: vi.fn(), collection: vi.fn(), doc: vi.fn(), update: vi.fn(), query: vi.fn(), where: vi.fn(), snapshot: vi.fn(), read: vi.fn(), set: vi.fn(), delete: vi.fn(), batch: vi.fn(), upload: vi.fn(), deleteImage: vi.fn(), bytes: vi.fn(), ref: vi.fn() }));
vi.mock("@/lib/firebase/client", () => ({ getDemoServices: mocks.services, getDemoStorage: mocks.storage }));
vi.mock("@/lib/account", () => ({ getAccountProvider: () => ({ current: mocks.current }) }));
vi.mock("firebase/firestore", () => ({ collection: mocks.collection, getDocFromServer: mocks.read, getDocsFromServer: mocks.list, addDoc: mocks.add, doc: mocks.doc, updateDoc: mocks.update, query: mocks.query, where: mocks.where, onSnapshot: mocks.snapshot, setDoc: mocks.set, deleteDoc: mocks.delete, writeBatch: mocks.batch, serverTimestamp: () => "server-time" }));
vi.mock("firebase/storage", () => ({ uploadBytes: mocks.upload, getBytes: mocks.bytes, deleteObject: mocks.deleteImage, ref: mocks.ref }));
import { createEmulatorProposalProvider } from "./emulator-provider";
const input = { title: "Student meals", description: "A proposal to provide more affordable meals for students.", requestedCents: 250000 };

describe("account-backed proposal storage", () => {
  it("scopes the personal published-project query to the authenticated UID", async () => {
    mocks.current.mockResolvedValue({ id: "student", role: "participant" });
    mocks.list.mockResolvedValue({ docs: [] });
    const provider = createEmulatorProposalProvider();
    expect(await provider.listMine()).toEqual([]);
    expect(mocks.where).toHaveBeenCalledWith("status", "==", "published");
    expect(mocks.where).toHaveBeenCalledWith("creatorUid", "==", "student");
    mocks.current.mockResolvedValue(null);
    await expect(provider.listMine()).rejects.toThrow("proposal_membership_required");
    expect(mocks.list).toHaveBeenCalledOnce();
  });
  it("streams server-confirmed round titles, reports invalid data and unsubscribes", () => {
    const stop = vi.fn(), next = vi.fn(), error = vi.fn();
    mocks.collection.mockReturnValue("round-catalogue");
    mocks.snapshot.mockReturnValue(stop);
    const unsubscribe = createEmulatorProposalProvider().watchRounds(next, error);
    expect(mocks.collection).toHaveBeenCalledWith({}, "givingVotingRounds");
    const receive = mocks.snapshot.mock.calls[0][2];
    const docs = [{ id: "summer", data: () => ({ title: "Summer projects", opensAt: 10 }) }];
    receive({ metadata: { fromCache: true, hasPendingWrites: false }, docs });
    receive({ metadata: { fromCache: false, hasPendingWrites: true }, docs });
    expect(next).not.toHaveBeenCalled();
    receive({ metadata: { fromCache: false, hasPendingWrites: false }, docs });
    expect(next).toHaveBeenLastCalledWith([{ id: "summer", title: "Summer projects", opensAt: 10 }]);
    receive({ metadata: { fromCache: false, hasPendingWrites: false }, docs: [{ id: "bad", data: () => ({ title: 12 }) }] });
    expect(error).toHaveBeenCalledOnce();
    unsubscribe(); expect(stop).toHaveBeenCalledOnce();
  });
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.services.mockReturnValue({ db: {} });
    mocks.read.mockResolvedValue({ exists: () => true, data: () => ({ proposalClosesAt: 10000 }) });
    mocks.query.mockReturnValue("published-query");
    mocks.where.mockReturnValue("published-filter");
    mocks.current.mockResolvedValue({ id: "account-id", email: "private@example.org", role: "participant" });
  });
  it("denies logged-out submissions before writing", async () => {
    mocks.current.mockResolvedValue(null);
    await expect(createEmulatorProposalProvider().submit(input)).rejects.toThrow("proposal_membership_required");
    expect(mocks.add).not.toHaveBeenCalled();
  });
  it("uploads a private file and atomically attaches its claim and evidence", async () => {
    const batch = { set: vi.fn(), update: vi.fn(), commit: vi.fn().mockResolvedValue(undefined) };
    mocks.batch.mockReturnValue(batch);
    mocks.doc.mockReturnValueOnce("schedule").mockReturnValueOnce({ id: "file-project" }).mockReturnValueOnce("file-claim").mockReturnValueOnce("private-evidence");
    mocks.ref.mockReturnValue("private-file");
    const attachment = { bytes: new TextEncoder().encode("%PDF-1.4\nCost estimates\n%%EOF"), name: "costs.pdf", contentType: "application/pdf" };
    const saved = await createEmulatorProposalProvider().submit(input, undefined, attachment);
    expect(saved).toEqual({ ...input, id: "file-project", status: "submitted" });
    expect(mocks.set).toHaveBeenCalledWith("file-claim", { ownerUid: "account-id", status: "pending", createdAt: "server-time", expiresAt: 10000 });
    expect(mocks.ref).toHaveBeenCalledWith(undefined, "proposal-evidence/file-project/attachment.pdf");
    expect(mocks.upload).toHaveBeenCalledWith("private-file", attachment.bytes, { contentType: "application/pdf", customMetadata: {} });
    expect(batch.update).toHaveBeenCalledWith("file-claim", { status: "attached" });
    expect(batch.set).toHaveBeenLastCalledWith("private-evidence", { creatorUid: "account-id", file: { path: "proposal-evidence/file-project/attachment.pdf", name: "costs.pdf", size: attachment.bytes.length, contentType: "application/pdf" } });
    expect(batch.commit).toHaveBeenCalledOnce();
  });
  it("removes pending private uploads when the submission commit fails", async () => {
    mocks.doc.mockReturnValueOnce("schedule").mockReturnValueOnce({ id: "failed-file" }).mockReturnValueOnce("file-claim");
    mocks.ref.mockReturnValue("private-file");
    mocks.batch.mockReturnValue({ set: vi.fn(), update: vi.fn(), commit: vi.fn().mockRejectedValue(new Error("closed")) });
    mocks.deleteImage.mockResolvedValue(undefined); mocks.delete.mockResolvedValue(undefined);
    await expect(createEmulatorProposalProvider().submit(input, undefined, { bytes: new TextEncoder().encode("%PDF-1.4\nCost estimates\n%%EOF"), name: "costs.pdf", contentType: "application/pdf" })).rejects.toThrow("closed");
    expect(mocks.deleteImage).toHaveBeenCalledWith("private-file");
    expect(mocks.delete).toHaveBeenCalledWith("file-claim");
    expect(mocks.add).not.toHaveBeenCalled();
  });
  it("blocks file reads for students before storage access and refuses invalid uploads before writes", async () => {
    const provider = createEmulatorProposalProvider();
    await expect(provider.evidenceBytes("saved")).rejects.toThrow("proposal_organiser_required");
    expect(mocks.bytes).not.toHaveBeenCalled(); expect(mocks.read).not.toHaveBeenCalled();
    await expect(provider.submit(input, undefined, { bytes: new Uint8Array(20), name: "fake.pdf", contentType: "application/pdf" })).rejects.toThrow("invalid_proposal_evidence_file");
    expect(mocks.set).not.toHaveBeenCalled(); expect(mocks.upload).not.toHaveBeenCalled();
  });
  it("writes private evidence atomically with a public proposal, without exposing it in the return value", async () => {
    const batch = { set: vi.fn(), commit: vi.fn().mockResolvedValue(undefined) };
    mocks.batch.mockReturnValue(batch);
    mocks.doc.mockReturnValueOnce("schedule").mockReturnValueOnce({ id: "with-evidence" }).mockReturnValueOnce("private-evidence");
    const evidence = { supportingUrl: "https://example.org/project", supportingInformation: "Project cost breakdown" };
    const saved = await createEmulatorProposalProvider().submit({ ...input, ...evidence });
    expect(saved).toEqual({ ...input, id: "with-evidence", status: "submitted" });
    expect(batch.set).toHaveBeenNthCalledWith(1, { id: "with-evidence" }, { ...input, creatorUid: "account-id", status: "submitted", roundId: "university" });
    expect(batch.set).toHaveBeenNthCalledWith(2, "private-evidence", { ...evidence, creatorUid: "account-id" });
    expect(batch.commit).toHaveBeenCalledOnce();
    expect(mocks.add).not.toHaveBeenCalled();
  });
  it("does not fall back to a public-only write if the evidence batch fails", async () => {
    mocks.doc.mockReturnValueOnce("schedule").mockReturnValueOnce({ id: "failed" });
    mocks.batch.mockReturnValue({ set: vi.fn(), commit: vi.fn().mockRejectedValue(new Error("permission-denied")) });
    await expect(createEmulatorProposalProvider().submit({ ...input, supportingInformation: "Costs" })).rejects.toThrow("permission-denied");
    expect(mocks.add).not.toHaveBeenCalled();
  });
  it("denies evidence reads before database access for students and visitors", async () => {
    const provider = createEmulatorProposalProvider();
    await expect(provider.evidence("saved")).rejects.toThrow("proposal_organiser_required");
    mocks.current.mockResolvedValue(null);
    await expect(provider.evidence("saved")).rejects.toThrow("proposal_organiser_required");
    expect(mocks.read).not.toHaveBeenCalled();
    mocks.current.mockResolvedValue({ id: "owner", role: "organiser" });
    mocks.read.mockResolvedValue({ exists: () => false });
    expect(await provider.evidence("saved")).toBeNull();
    expect(mocks.doc).toHaveBeenCalledWith({}, "givingProposalEvidence", "saved");
    mocks.read.mockResolvedValue({ exists: () => true, data: () => ({ supportingUrl: "javascript:alert(1)" }) });
    await expect(provider.evidence("saved")).rejects.toThrow("invalid_proposal_evidence");
  });
  it("rejects student projects and uploads in organiser-only rounds before any write", async () => {
    mocks.read.mockResolvedValue({ exists: () => true, data: () => ({ proposalSource: "organisers", proposalClosesAt: 10000 }) });
    const image = { bytes: new Uint8Array([82, 73, 70, 70, 5, 0, 0, 0, 87, 69, 66, 80, 0]), width: 600, height: 400 };
    await expect(createEmulatorProposalProvider().submit(input, image)).rejects.toThrow("proposal_organiser_only");
    expect(mocks.add).not.toHaveBeenCalled();
    expect(mocks.set).not.toHaveBeenCalled();
    expect(mocks.upload).not.toHaveBeenCalled();
    mocks.current.mockResolvedValue({ id: "owner", role: "organiser" });
    mocks.add.mockResolvedValue({ id: "saved" });
    await expect(createEmulatorProposalProvider().submit(input)).resolves.toMatchObject({ id: "saved", status: "submitted" });
  });
  it("uploads before atomically attaching the image and keeps author IDs out of the public reference", async () => {
    const batch = { set: vi.fn(), update: vi.fn(), commit: vi.fn().mockResolvedValue(undefined) };
    mocks.batch.mockReturnValue(batch);
    mocks.read.mockResolvedValue({ exists: () => true, data: () => ({ proposalClosesAt: 10000 }) });
    mocks.doc.mockReturnValueOnce("schedule").mockReturnValueOnce({ id: "proposal-image" }).mockReturnValueOnce("claim");
    mocks.ref.mockReturnValue("stored-image");
    const image = { bytes: new Uint8Array([82, 73, 70, 70, 5, 0, 0, 0, 87, 69, 66, 80, 0]), width: 600, height: 400 };
    const result = await createEmulatorProposalProvider().submit({ ...input, supportingInformation: "Partner confirmed the estimated costs" }, image);
    expect(result.image).toEqual({ path: "proposal-images/proposal-image/image.webp", width: 600, height: 400 });
    expect(mocks.set).toHaveBeenCalledWith("claim", { ownerUid: "account-id", status: "pending", createdAt: "server-time", expiresAt: 10000 });
    expect(mocks.upload).toHaveBeenCalledWith("stored-image", image.bytes, { contentType: "image/webp", customMetadata: {} });
    expect(batch.update).toHaveBeenCalledWith("claim", { status: "attached" });
    expect(batch.set).toHaveBeenLastCalledWith(undefined, { supportingInformation: "Partner confirmed the estimated costs", creatorUid: "account-id" });
    expect(result).not.toHaveProperty("supportingInformation");
    expect(batch.commit).toHaveBeenCalledOnce();
    expect(mocks.deleteImage).not.toHaveBeenCalled();
  });
  it("cleans up an unattached upload after a failed proposal write", async () => {
    mocks.read.mockResolvedValue({ exists: () => true, data: () => ({ proposalClosesAt: 10000 }) });
    mocks.doc.mockReturnValueOnce("schedule").mockReturnValueOnce({ id: "failed-image" }).mockReturnValueOnce("claim");
    mocks.ref.mockReturnValue("stored-image");
    mocks.batch.mockReturnValue({ set: vi.fn(), update: vi.fn(), commit: vi.fn().mockRejectedValue(new Error("closed")) });
    mocks.deleteImage.mockResolvedValue(undefined); mocks.delete.mockResolvedValue(undefined);
    const image = { bytes: new Uint8Array([82, 73, 70, 70, 5, 0, 0, 0, 87, 69, 66, 80, 0]), width: 600, height: 400 };
    await expect(createEmulatorProposalProvider().submit(input, image)).rejects.toThrow("closed");
    expect(mocks.deleteImage).toHaveBeenCalledWith("stored-image");
    expect(mocks.delete).toHaveBeenCalledWith("claim");
    expect(mocks.add).not.toHaveBeenCalled();
  });
  it("enforces validation before accessing the database", async () => {
    await expect(createEmulatorProposalProvider().submit({ ...input, requestedCents: -1 })).rejects.toThrow("invalid_proposal");
    expect(mocks.add).not.toHaveBeenCalled();
  });
  it("stores the account UID without exposing email or UID in public results", async () => {
    mocks.add.mockResolvedValue({ id: "saved" });
    expect(await createEmulatorProposalProvider().submit(input)).toEqual({ ...input, id: "saved", status: "submitted" });
    expect(mocks.add).toHaveBeenCalledWith(undefined, { ...input, creatorUid: "account-id", roundId: "university", status: "submitted" });
  });
  it("binds new submissions to the configured round rather than a past round", async () => {
    mocks.read.mockResolvedValue({ exists: () => true, data: () => ({ activeRoundId: "summer-2026", proposalClosesAt: 10000 }) });
    mocks.add.mockResolvedValue({ id: "saved" });
    expect(await createEmulatorProposalProvider().submit(input)).toMatchObject({ votingRoundId: "summer-2026" });
    expect(mocks.add).toHaveBeenCalledWith(undefined, expect.objectContaining({ votingRoundId: "summer-2026", creatorUid: "account-id" }));
  });
  it("reads user-created records only and omits private fields", async () => {
    mocks.list.mockResolvedValue({ docs: [{ id: "saved", data: () => ({ ...input, creatorUid: "account-id", status: "published" }) }] });
    const rows = await createEmulatorProposalProvider().list();
    expect(rows).toEqual([{ ...input, id: "saved", status: "published" }]);
    expect(mocks.where).toHaveBeenCalledWith("status", "==", "published");
    expect(mocks.list).toHaveBeenCalledWith("published-query");
    expect(mocks.collection).toHaveBeenCalledWith({}, "givingProposals");
  });
  it("does not hide corrupt data or connectivity failures", async () => {
    mocks.list.mockResolvedValueOnce({ docs: [{ id: "bad", data: () => ({ ...input, requestedCents: -1, status: "submitted" }) }] });
    await expect(createEmulatorProposalProvider().list()).rejects.toThrow("invalid_proposal");
    mocks.list.mockRejectedValueOnce(new Error("unavailable"));
    await expect(createEmulatorProposalProvider().list()).rejects.toThrow("unavailable");
  });
  it("prevents participants from issuing a review write", async () => {
    await expect(createEmulatorProposalProvider().review("saved", "shortlisted")).rejects.toThrow("proposal_organiser_required");
    await expect(createEmulatorProposalProvider().publish("saved")).rejects.toThrow("proposal_organiser_required");
    expect(mocks.update).not.toHaveBeenCalled();
    mocks.current.mockResolvedValue({ id: "owner", email: "owner@example.org", role: "organiser" });
    await createEmulatorProposalProvider().review("saved", "shortlisted");
    expect(mocks.update).toHaveBeenCalledWith(undefined, { status: "shortlisted" });
    await createEmulatorProposalProvider().publish("saved");
    expect(mocks.update).toHaveBeenLastCalledWith(undefined, { status: "published" });
  });
  it("loads all review states only for the organiser", async () => {
    mocks.current.mockResolvedValue({ id: "owner", role: "organiser" });
    mocks.list.mockResolvedValue({ docs: [] });
    await createEmulatorProposalProvider().list();
    expect(mocks.query).not.toHaveBeenCalled();
  });
  it("streams server-confirmed publication updates and unsubscribes cleanly", async () => {
    const stop = vi.fn(), next = vi.fn(), error = vi.fn();
    mocks.list.mockResolvedValue({ docs: [], metadata: { hasPendingWrites: false } });
    mocks.snapshot.mockReturnValue(stop);
    const unsubscribe = createEmulatorProposalProvider().watch(next, error);
    await vi.waitFor(() => expect(mocks.snapshot).toHaveBeenCalledTimes(1));
    expect(next).toHaveBeenCalledWith([]);
    const deliver = mocks.snapshot.mock.calls[0][2] as (snapshot: unknown) => void;
    const published = { docs: [{ id: "published", data: () => ({ ...input, status: "published" }) }], metadata: { fromCache: false, hasPendingWrites: false } };
    deliver({ ...published, metadata: { fromCache: true, hasPendingWrites: false } });
    expect(next).toHaveBeenCalledTimes(1);
    deliver({ ...published, metadata: { fromCache: false, hasPendingWrites: true } });
    expect(next).toHaveBeenCalledTimes(1);
    deliver(published);
    expect(next).toHaveBeenLastCalledWith([{ ...input, id: "published", status: "published" }]);
    expect(error).not.toHaveBeenCalled();
    unsubscribe();
    expect(stop).toHaveBeenCalledOnce();
  });

});
