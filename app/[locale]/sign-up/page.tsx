import { AccountForm } from "@/features/authentication";

export default async function Page({ searchParams }: { searchParams: Promise<{ role?: string | string[] }> }) {
  const { role } = await searchParams;
  const requestedRole = role === "organiser" ? "organiser" : role === "student" ? "participant" : undefined;
  return <AccountForm key={requestedRole ?? "choose"} mode="sign-up" requestedRole={requestedRole} />;
}
