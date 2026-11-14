import { getGivingDemoSeed, getGivingRoundProvider, GivingOverview } from "@/features/giving-rounds";
import type { GivingRound } from "@/lib/oc-api";

export const dynamic = "force-dynamic";

export default async function GivingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const provider = getGivingRoundProvider();
  let rounds: GivingRound[] = [];
  let failed = false;
  try {
    rounds = (await provider.list({ limit: 20 })).items;
  } catch {
    failed = true;
  }
  return <GivingOverview demo={getGivingDemoSeed()} locale={locale} rounds={rounds} source={provider.source} failed={failed} />;
}
