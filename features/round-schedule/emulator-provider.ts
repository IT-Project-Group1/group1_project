import { doc, getDocFromServer, onSnapshot, runTransaction } from "firebase/firestore";
import { manualProposals } from "@/lib/round-timing";
import { getAccountProvider } from "@/lib/account";
import { getDemoServices } from "@/lib/firebase/client";
import type { RoundScheduleProvider } from "./provider";
import { decodeSchedule, validSchedule } from "./validation";

export function createEmulatorScheduleProvider(): RoundScheduleProvider {
  const accounts = getAccountProvider();
  async function reference(organiser = false) {
    const account = await accounts.current();
    if (organiser && account?.role !== "organiser") throw new Error("schedule_organiser_required");
    return doc(getDemoServices().db, "givingRoundSchedules", "university");
  }
  return {
    async current() { return decodeSchedule((await getDocFromServer(await reference())).data()); },
    watch(next, error) {
      let active = true;
      let stop: (() => void) | undefined;
      void reference().then(ref => {
        if (!active) return;
        stop = onSnapshot(ref, { includeMetadataChanges: true }, snapshot => {
          if (!active || snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
          try { next(decodeSchedule(snapshot.data())); } catch { error(); }
        }, () => { if (active) error(); });
      }).catch(() => { if (active) error(); });
      return () => { active = false; stop?.(); };
    },
    async save(input) {
      if (!validSchedule(input)) throw new Error("invalid_round_schedule");
      const ref = await reference(true);
      await runTransaction(getDemoServices().db, async transaction => {
        const previous = decodeSchedule((await transaction.get(ref)).data());
        transaction.set(ref, { ...previous, ...input, submissionsEnabled: previous?.submissionsEnabled ?? false });
      });
    },
    async setEnabled(enabled) {
      if (typeof enabled !== "boolean") throw new Error("invalid_round_schedule");
      const ref = await reference(true);
      await runTransaction(getDemoServices().db, async transaction => {
        const previous = decodeSchedule((await transaction.get(ref)).data());
        transaction.set(ref, manualProposals(previous, enabled));
      });
    },
  };
}
