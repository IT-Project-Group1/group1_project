import { onlineTesting } from "./environment";
export function nextOutputDirectory() {
  const online = onlineTesting();
  if (process.env.VERCEL === "1" && !online) throw new Error("Vercel requires the explicit online testing environment");
  return online ? ".next-online-test" : process.env.LOCAL_VERIFICATION_BUILD === "true" ? ".next-verification" : ".next";
}
