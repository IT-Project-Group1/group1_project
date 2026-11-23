import { ProposalWorkspace } from "@/features/project-proposals";

export default async function GivingPage({ searchParams }: { searchParams: Promise<{ view?: string | string[] }> }) {
  const { view } = await searchParams;
  const selected = view === "submit" || view === "manage" ? view : "published";
  return <ProposalWorkspace key={selected} view={selected} />;
}
