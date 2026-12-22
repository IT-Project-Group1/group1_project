import { notFound } from "next/navigation";
import { onlineTesting } from "@/lib/config/environment";
export default function ExamplesLayout({ children }: { children: React.ReactNode }) { if (onlineTesting()) notFound(); return children; }
