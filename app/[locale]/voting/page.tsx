import { VotingWorkspace, organiserPanel } from "@/features/student-voting";

export default async function Page({ searchParams }: { searchParams: Promise<{ round?: string | string[]; panel?: string | string[] }> }) {
  const { round, panel: requestedPanel } = await searchParams;
  const panel = organiserPanel(requestedPanel);
  return <VotingWorkspace key={`${typeof round === "string" ? round : "current"}:${panel}`} roundId={typeof round === "string" ? round : undefined} panel={panel} />;
}
