import { describe, expect, it } from "vitest";
import type { AccountSession } from "@/lib/account";
import { createFixtureProposalProvider } from "./fixture-provider";
import { createApiProposalProvider } from "./api-provider";
const imageUpload = () => ({ bytes: new Uint8Array([82, 73, 70, 70, 5, 0, 0, 0, 87, 69, 66, 80, 0]), width: 600, height: 400 });

const input = { title: "Student meals", description: "A proposal to provide more affordable meals for students.", requestedCents: 250000 };
const owner: AccountSession = { id: "owner", email: "owner@organisors.uibk.ac.at", firstName: "Test", lastName: "Owner", role: "organiser" };

describe("proposal review and publication", () => {
  it("reports only the current account's published projects without exposing ownership fields", async () => {
    let account: AccountSession | null = { ...owner, id: "student", role: "participant" };
    const provider = createFixtureProposalProvider([], () => account);
    const mine = await provider.submit(input);
    account = { ...owner, id: "other" };
    const other = await provider.submit(input);
    await provider.review(mine.id, "shortlisted"); await provider.publish(mine.id);
    await provider.review(other.id, "shortlisted"); await provider.publish(other.id);
    account = { ...owner, id: "student", role: "participant" };
    await provider.submit(input);
    expect(await provider.listMine()).toEqual([{ ...mine, status: "published" }]);
    expect((await provider.listMine())[0]).not.toHaveProperty("creatorUid");
    account = null;
    await expect(provider.listMine()).rejects.toThrow("proposal_membership_required");
  });
  it("keeps supporting uploads private after publication and returns isolated file bytes", async () => {
    let account: AccountSession | null = { ...owner, role: "participant" };
    const provider = createFixtureProposalProvider([], () => account);
    const upload = { bytes: new TextEncoder().encode("%PDF-1.4\nSupporting costs\n%%EOF"), name: "costs.pdf", contentType: "application/pdf" };
    const saved = await provider.submit(input, imageUpload(), upload);
    expect(saved).not.toHaveProperty("file");
    upload.bytes[0] = 0;
    await expect(provider.evidenceBytes(saved.id)).rejects.toThrow("proposal_organiser_required");
    account = owner;
    expect((await provider.evidence(saved.id))?.file?.name).toBe("costs.pdf");
    const bytes = await provider.evidenceBytes(saved.id);
    expect(bytes[0]).toBe(37); bytes[0] = 0;
    expect((await provider.evidenceBytes(saved.id))[0]).toBe(37);
    await provider.review(saved.id, "shortlisted"); await provider.publish(saved.id);
    account = null;
    expect((await provider.list())[0]).not.toHaveProperty("file");
    await expect(provider.evidenceBytes(saved.id)).rejects.toThrow("proposal_organiser_required");
  });
  it("keeps supporting evidence organiser-only even after publication", async () => {
    let account: AccountSession | null = { ...owner, id: "student", role: "participant" };
    const provider = createFixtureProposalProvider([], () => account);
    const evidence = { supportingUrl: "https://example.org/project", supportingInformation: "Estimated costs and partner information" };
    const saved = await provider.submit({ ...input, ...evidence });
    expect(saved).toEqual({ ...input, id: saved.id, status: "submitted" });
    await expect(provider.evidence(saved.id)).rejects.toThrow("proposal_organiser_required");
    account = owner;
    expect(await provider.evidence(saved.id)).toEqual(evidence);
    const copy = await provider.evidence(saved.id);
    copy!.supportingInformation = "Changed outside provider";
    expect(await provider.evidence(saved.id)).toEqual(evidence);
    await provider.review(saved.id, "shortlisted");
    await provider.publish(saved.id);
    expect(await provider.evidence(saved.id)).toEqual(evidence);
    for (const audience of [{ ...owner, role: "participant" as const }, null]) {
      account = audience;
      expect(await provider.list()).toEqual([{ ...input, id: saved.id, status: "published" }]);
      await expect(provider.evidence(saved.id)).rejects.toThrow("proposal_organiser_required");
    }
  });
  it("reserves organiser-provided projects for organisers and publishes without student shortlisting", async () => {
    let account: AccountSession = { ...owner, role: "participant" };
    const provider = createFixtureProposalProvider([], () => account, () => "organisers");
    await expect(provider.submit(input, imageUpload())).rejects.toThrow("proposal_organiser_only");
    expect(await provider.list()).toEqual([]);
    account = owner;
    const project = await provider.submit(input, imageUpload());
    account = { ...owner, role: "participant" };
    expect(await provider.list()).toEqual([]);
    await expect(provider.publish(project.id)).rejects.toThrow("proposal_organiser_required");
    account = owner;
    await provider.publish(project.id);
    account = { ...owner, role: "participant" };
    expect(await provider.list()).toEqual([{ ...project, status: "published" }]);
    expect(await provider.imageBytes(project.image!)).toEqual(imageUpload().bytes);
  });
  it("keeps pictures optional and hides stored pictures until publication", async () => {
    let account: AccountSession | null = owner;
    const provider = createFixtureProposalProvider([], () => account);
    const plain = await provider.submit(input);
    expect(plain.image).toBeUndefined();
    const upload = imageUpload(), saved = await provider.submit(input, upload);
    expect(saved.image?.path).not.toContain(owner.id + "/");
    upload.bytes[0] = 0;
    expect((await provider.imageBytes(saved.image!))[0]).toBe(82);
    account = { ...owner, id: "student", role: "participant" };
    await expect(provider.imageBytes(saved.image!)).rejects.toThrow("proposal_image_unavailable");
    account = owner; await provider.review(saved.id, "shortlisted"); await provider.publish(saved.id);
    account = null;
    expect((await provider.imageBytes(saved.image!))[0]).toBe(82);
  });
  it("starts empty and refuses unsigned submissions", async () => {
    const provider = createFixtureProposalProvider();
    expect(await provider.list()).toEqual([]);
    await expect(provider.submit(input)).rejects.toThrow("proposal_membership_required");
  });
  it("stores explicitly submitted proposals and returns isolated copies", async () => {
    const provider = createFixtureProposalProvider([], () => owner);
    const saved = await provider.submit({ ...input, title: "  Student meals  " });
    expect(saved).toMatchObject({ title: "Student meals", status: "submitted" });
    saved.title = "Changed outside provider";
    expect((await provider.list())[0].title).toBe("Student meals");
  });
  it("rejects invalid requests without adding records", async () => {
    const provider = createFixtureProposalProvider([], () => owner);
    expect(() => provider.submit({ ...input, requestedCents: 10000001 })).toThrow("invalid_proposal");
    expect(await provider.list()).toEqual([]);
  });
  it("allows changes between all review states until publication, preserving project data", async () => {
    const provider = createFixtureProposalProvider([], () => owner);
    const original = await provider.submit(input);
    for (const status of ["shortlisted", "rejected", "shortlisted", "submitted", "rejected", "shortlisted"] as const) {
      await provider.review(original.id, status);
      expect((await provider.list())[0]).toEqual({ ...original, status });
    }
    await provider.publish(original.id);
    expect((await provider.list())[0]).toEqual({ ...original, status: "published" });
    await expect(provider.review(original.id, "rejected")).rejects.toThrow("invalid_review_decision");
    await expect(provider.review(original.id, "submitted")).rejects.toThrow("invalid_review_decision");
    await expect(provider.publish(original.id)).rejects.toThrow("proposal_not_shortlisted");
  });
  it("only publishes shortlisted proposals and rejects unknown records", async () => {
    const provider = createFixtureProposalProvider([], () => owner);
    const proposal = await provider.submit(input);
    await expect(provider.publish(proposal.id)).rejects.toThrow("proposal_not_shortlisted");
    await provider.review(proposal.id, "rejected");
    await expect(provider.publish(proposal.id)).rejects.toThrow("proposal_not_shortlisted");
    await expect(provider.review("missing", "shortlisted")).rejects.toThrow("proposal_not_found");
    await expect(provider.publish("missing")).rejects.toThrow("proposal_not_found");
  });
  it("shows voters and visitors only published records, even their own drafts stay off the public list", async () => {
    let session: AccountSession | null = { ...owner, role: "participant" };
    const provider = createFixtureProposalProvider([], () => session);
    const proposal = await provider.submit(input);
    expect(await provider.list()).toEqual([]);
    await expect(provider.review(proposal.id, "shortlisted")).rejects.toThrow("proposal_organiser_required");
    await expect(provider.publish(proposal.id)).rejects.toThrow("proposal_organiser_required");
    session = owner;
    expect(await provider.list()).toHaveLength(1);
    await provider.review(proposal.id, "shortlisted");
    session = null;
    expect(await provider.list()).toEqual([]);
    session = owner;
    await provider.publish(proposal.id);
    session = { ...owner, role: "participant" };
    expect((await provider.list()).map(row => row.status)).toEqual(["published"]);
    session = null;
    expect(await provider.list()).toHaveLength(1);
  });
  it("streams changes for the current audience and cleans up listeners", async () => {
    let session: AccountSession | null = null;
    const provider = createFixtureProposalProvider([], () => session);
    const counts: number[] = [];
    const stop = provider.watch(rows => { counts.push(rows.length); }, () => {});
    session = owner;
    const proposal = await provider.submit(input);
    await provider.review(proposal.id, "shortlisted");
    await provider.publish(proposal.id);
    session = null;
    expect(await provider.list()).toHaveLength(1);
    stop();
    const before = counts.length;
    session = owner;
    await provider.submit(input);
    expect(counts.length).toBe(before);
  });
  it("does not invent sandbox publication endpoints", async () => {
    const provider = createApiProposalProvider();
    await expect(provider.submit(input)).rejects.toThrow("proposal_api_unavailable");
    await expect(provider.publish("missing")).rejects.toThrow("proposal_api_unavailable");
    await expect(provider.evidence("missing")).rejects.toThrow("proposal_api_unavailable");
    await expect(provider.evidenceBytes("missing")).rejects.toThrow("proposal_api_unavailable");
  });
});
