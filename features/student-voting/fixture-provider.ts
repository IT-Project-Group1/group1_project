import type { AccountSession } from "@/lib/account";
import type { RoundSchedule } from "@/features/round-schedule";
import { proposalCollectionActive } from "@/lib/round-timing";
import type { Ballot, VotingProject, VotingProvider, VotingResults, VotingRound } from "./provider";
import { calculateResults, validChoices, validConfiguration, VotingError, votingState } from "./logic";
import { demoProposals } from "./demo-proposals";
import { roundReferences } from "./round-navigation";

/** Empty offline reference; tests supply accounts, published projects and schedule explicitly. */
export function createFixtureVotingProvider(options: {
  account: () => AccountSession | null;
  schedule: () => RoundSchedule | null;
  projects: () => VotingProject[];
  now?: () => number;
  budgetCents?: number;
  browserId?: string;
}): VotingProvider {
  const now = options.now ?? Date.now;
  const records = new Map<string, { round: VotingRound; ballots: Map<string, Ballot>; results: VotingResults | null; countedResults: VotingResults | null }>();
  const demoProjects = new Map<string, VotingProject[]>();
  let current: string | undefined;
  let sequence = 0;
  function dates() {
    const schedule = options.schedule();
    if (!schedule?.votingOpensAt || !schedule.votingClosesAt || schedule.votingClosesAt <= now()) throw new VotingError("voting-dates-required");
    return schedule;
  }
  return {
    loadPublic(roundId) { return Promise.resolve().then(() => {
      const record = records.get(roundId);
      if (!record || record.round.deletionPending) throw new VotingError("round-not-found");
      if (record.round.audience !== "public") throw new VotingError("public-round-required");
      return structuredClone({ round: record.round, ballot: record.ballots.get(`public_${options.browserId ?? "fixture-browser"}`) ?? null,
        results: record.round.status === "published" ? record.results : null });
    }); },
    castPublic(roundId, choices) { return Promise.resolve().then(() => {
      const record = records.get(roundId), id = `public_${options.browserId ?? "fixture-browser"}`;
      if (!record) throw new VotingError("round-not-found");
      if (record.round.audience !== "public") throw new VotingError("public-round-required");
      if (record.ballots.has(id)) throw new VotingError("already-voted");
      if (votingState(record.round, now()) !== "open") throw new VotingError("voting-not-open");
      if (!validChoices(record.round.method, record.round.projectIds, choices)) throw new VotingError("invalid-ballot");
      const ballot = { choices: [...choices], castAt: now() };
      record.ballots.set(id, ballot); return structuredClone(ballot);
    }); },
    load(roundId) {
      const record = records.get(roundId ?? current ?? "");
      const account = options.account();
      const rounds = roundReferences([...records.values()].map(record => record.round), account?.role === "organiser", current);
      const history = [...records.values()].filter(value => value.round.status === "published").map(value => ({ id: value.round.id, title: value.round.title }));
      if (roundId && !record) return Promise.reject(new VotingError("round-not-found"));
      return Promise.resolve(structuredClone({ round: record?.round ?? null,
        ballot: account?.role === "participant" ? record?.ballots.get(account.id) ?? null : null,
        results: record?.round.status === "published" ? record.results : null,
        countedResults: account?.role === "organiser" && record?.round.status === "closed" ? record.countedResults : null, history, rounds, currentRoundId: current }));
    },
    cast(roundId, choices) {
      const account = options.account(), record = records.get(roundId);
      if (account?.role !== "participant") return Promise.reject(new VotingError("student-required"));
      if (!record) return Promise.reject(new VotingError("round-not-found"));
      if (record.round.audience === "public") return Promise.reject(new VotingError("public-voting-required"));
      if (record.ballots.has(account.id)) return Promise.reject(new VotingError("already-voted"));
      if (votingState(record.round, now()) !== "open") return Promise.reject(new VotingError("voting-not-open"));
      if (!validChoices(record.round.method, record.round.projectIds, choices)) return Promise.reject(new VotingError("invalid-ballot"));
      const ballot = { choices: [...choices], castAt: now() };
      record.ballots.set(account.id, ballot);
      return Promise.resolve(structuredClone(ballot));
    },
    manage(action, roundId, configuration) {
      try {
        const organiser = options.account();
        if (organiser?.role !== "organiser") throw new VotingError("organiser-required");
        if (action === "create") {
          if (!configuration || !validConfiguration(configuration)) throw new VotingError("invalid-configuration");
          if (current && records.get(current)!.round.status !== "published") throw new VotingError("finish-current-round");
          current = `round-${++sequence}`;
          records.set(current, { round: { id: current, title: configuration.title.trim(), proposalBrief: configuration.proposalBrief?.trim() ?? "", audience: configuration.audience ?? "university", proposalSource: configuration.audience === "public" ? "organisers" : configuration.proposalSource ?? "students", method: configuration.method, status: "draft",
            manualVoting: true, opensAt: 1, closesAt: 253402300799999,
            budgetCents: options.budgetCents ?? 10_000_000, projectIds: [], projects: [] }, ballots: new Map(), results: null, countedResults: null });
          return Promise.resolve(current);
        }
        const record = roundId ? records.get(roundId) : undefined;
        if (action === "delete-empty") {
          if (!record && current !== roundId) return Promise.resolve(roundId ?? "");
          if (!record || current !== roundId || record.round.status !== "draft") throw new VotingError("empty-draft-only");
          if (record.round.projects.length || record.ballots.size || record.results || options.projects().length || demoProjects.get(roundId!)?.length) throw new VotingError("round-not-empty");
          records.delete(roundId!); demoProjects.delete(roundId!); current = undefined;
          return Promise.resolve(roundId!);
        }
        if (action === "delete") {
          if (!record) return Promise.resolve(roundId ?? "");
          if (current === roundId && record.round.status !== "published") throw new VotingError("cannot-delete-current-round");
          if (record.round.status !== "published") throw new VotingError("delete-published-round-only");
          records.delete(roundId!); demoProjects.delete(roundId!);
          if (current === roundId) current = undefined;
          return Promise.resolve(roundId!);
        }
        if (!record || current !== roundId) throw new VotingError("not-current-round");
        if (action === "demo-proposals") {
          if (record.round.status !== "draft") throw new VotingError("method-locked");
          const schedule = options.schedule();
          if (!schedule || (schedule.activeRoundId !== undefined && schedule.activeRoundId !== roundId) || !schedule.submissionsEnabled
            || (schedule.proposalMode !== "manual" && (now() < schedule.proposalOpensAt || now() >= schedule.proposalClosesAt))) throw new VotingError("demo-submissions-closed");
          demoProjects.set(roundId!, demoProposals(roundId!, organiser.id).map(project => ({ id: project.id,
            title: project.data.title, description: project.data.description, requestedCents: project.data.requestedCents })));
        } else if (action === "configure") {
          if (record.round.status !== "draft") throw new VotingError("method-locked");
          if (!configuration || !validConfiguration(configuration)) throw new VotingError("invalid-configuration");
          if (configuration.audience !== undefined && configuration.audience !== (record.round.audience ?? "university")) throw new VotingError("audience-locked");
          if (configuration.proposalSource !== undefined && configuration.proposalSource !== (record.round.proposalSource ?? "students")) throw new VotingError("proposal-source-locked");
          record.round = { ...record.round, title: configuration.title.trim(), proposalBrief: configuration.proposalBrief?.trim() ?? "", method: configuration.method };
        } else if (action === "open") {
          if (record.round.status !== "draft") throw new VotingError("method-locked");
          const schedule = record.round.manualVoting ? options.schedule() : dates();
          if (!schedule) throw new VotingError("proposals-still-open");
          if (proposalCollectionActive(schedule, now())) throw new VotingError("proposals-still-open");
          const projects = structuredClone([...options.projects(), ...(demoProjects.get(roundId!) ?? [])]).sort((a, b) => a.id < b.id ? -1 : 1);
          if (!projects.length) throw new VotingError("no-published-projects");
          record.round = { ...record.round, status: "open", projects, projectIds: projects.map(project => project.id),
            opensAt: record.round.manualVoting ? now() : schedule.votingOpensAt!, closesAt: record.round.manualVoting ? 253402300799999 : schedule.votingClosesAt! };
        } else if (action === "close") {
          if (record.round.status !== "open") throw new VotingError("round-not-open");
          record.round = { ...record.round, status: "closed" };
        } else if (action === "count") {
          if (record.round.status !== "closed") throw new VotingError("close-before-counting");
          record.countedResults ??= calculateResults(record.round, [...record.ballots.values()]);
        } else if (action === "publish") {
          if (record.round.status === "published") return Promise.resolve(record.round.id);
          if (record.round.status !== "closed") throw new VotingError("close-before-publishing");
          if (!record.countedResults) throw new VotingError("count-before-publishing");
          record.results = structuredClone(record.countedResults);
          record.round = { ...record.round, status: "published" };
        } else throw new VotingError("invalid-request");
        return Promise.resolve(record.round.id);
      } catch (error) { return Promise.reject(error instanceof Error ? error : new Error("voting-unavailable")); }
    },
  };
}
