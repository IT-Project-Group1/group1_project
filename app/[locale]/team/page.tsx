import { ProjectTeam } from "@/features/project-team";

export default async function TeamPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <ProjectTeam locale={locale} />;
}
