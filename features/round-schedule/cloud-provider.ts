"use client";
import { doc, onSnapshot } from "firebase/firestore";
import { getDemoServices } from "@/lib/firebase/client";
import { authenticatedRequest } from "@/lib/backend/client";
import { decodeSchedule } from "@/lib/round-timing";
import type { RoundScheduleProvider } from "./provider";
export function createCloudScheduleProvider(): RoundScheduleProvider {
  return {
    async current() { return authenticatedRequest("/api/online/schedule"); },
    watch(next, error) { return onSnapshot(doc(getDemoServices().db, "givingPublicSettings", "schedule"), row => { try { next(decodeSchedule(row.data())); } catch { error(); } }, error); },
    async save(input) { await authenticatedRequest("/api/online/schedule", { input }); },
    async setEnabled(enabled) { await authenticatedRequest("/api/online/schedule", { enabled }); },
  };
}
