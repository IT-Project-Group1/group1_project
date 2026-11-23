import { ApplicationHome } from "@/features/application-home";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <ApplicationHome locale={locale} />;
}
