import { ProposalWorkspace } from "@/features/project-proposals";
import { ProposerReport } from "@/features/proposer-report";

export default async function GivingPage({ searchParams }: { searchParams: Promise<{ view?: string | string[] }> }) {
  const { view } = await searchParams;
  if (view === "mine") return <ProposerReport />;
  const selected = view === "submit" || view === "manage" ? view : "published";
  return <ProposalWorkspace key={selected} view={selected} />;
}
