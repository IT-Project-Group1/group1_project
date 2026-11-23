import { VotingWorkspace } from "@/features/student-voting";

export default async function Page({ searchParams }: { searchParams: Promise<{ round?: string | string[] }> }) {
  const { round } = await searchParams;
  return <VotingWorkspace view="results" key={typeof round === "string" ? round : "current"} roundId={typeof round === "string" ? round : undefined} />;
}
