export type VotingMethod = "single" | "approval" | "ranked";
export type VotingStatus = "draft" | "open" | "closed" | "published";
export interface VotingProject { id: string; title: string; description: string; requestedCents: number; image?: ProposalImage; }
export interface VotingRound {
  id: string;
  title: string;
  proposalBrief?: string;
  proposalSource?: ProposalSource;
  manualVoting?: boolean;
  includeLegacyProposals?: boolean;
  deletionPending?: boolean;
  method: VotingMethod;
  status: VotingStatus;
  opensAt: number;
  closesAt: number;
  budgetCents: number;
  projectIds: string[];
  projects: VotingProject[];
}
export interface Ballot { choices: string[]; castAt: number; }
export interface ResultRow { projectId: string; title: string; points: number; fundingCents: number; }
export interface VotingResults {
  roundId: string;
  ballotCount: number;
  totalPoints: number;
  budgetCents: number;
  unallocatedCents: number;
  rows: ResultRow[];
}
export interface VotingOverview { round: VotingRound | null; ballot: Ballot | null; results: VotingResults | null; countedResults?: VotingResults | null; history: { id: string; title: string; deletionPending?: boolean }[]; currentRoundId?: string; }
export interface RoundConfiguration { title: string; method: VotingMethod; proposalBrief?: string; proposalSource?: ProposalSource; }
export type RoundAction = "create" | "configure" | "open" | "close" | "count" | "publish" | "demo-proposals" | "delete" | "delete-empty";
export interface VotingProvider {
  load(roundId?: string): Promise<VotingOverview>;
  cast(roundId: string, choices: string[]): Promise<Ballot>;
  manage(action: RoundAction, roundId?: string, configuration?: RoundConfiguration): Promise<string>;
}
import type { ProposalImage } from "@/features/project-proposals";
import type { ProposalSource } from "@/lib/proposal-source";
