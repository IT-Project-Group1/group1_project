import { PublicVotingWorkspace } from "@/features/student-voting";

export default async function Page({ searchParams }: { searchParams: Promise<{ round?: string | string[] }> }) {
  const { round } = await searchParams;
  return <PublicVotingWorkspace key={typeof round === "string" ? round : ""} roundId={typeof round === "string" ? round : ""} />;
}
