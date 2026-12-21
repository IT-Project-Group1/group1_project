import { AccountForm } from "@/features/authentication";

export default async function Page({ searchParams }: { searchParams: Promise<{ role?: string | string[]; round?: string | string[] }> }) {
  const { role, round } = await searchParams;
  const requestedRole = role === "organiser" ? "organiser" : role === "student" ? "participant" : undefined;
  return <AccountForm key={`${requestedRole ?? "choose"}:${typeof round === "string" ? round : ""}`} mode="sign-up" requestedRole={requestedRole} returnRound={typeof round === "string" ? round : undefined} />;
}
