import samples from "@/fixtures/project-proposals/demo.json";

/** Temporary, explicit organiser testing action. Never seeds on startup. */
export function demoProposals(roundId: string, organiserUid: string) {
  return samples.map(sample => ({
    id: `demo-${roundId}-${sample.id}`,
    data: { title: sample.title, description: sample.description, requestedCents: sample.requestedCents,
      creatorUid: organiserUid, roundId: "university", votingRoundId: roundId, status: "published" as const },
  }));
}
