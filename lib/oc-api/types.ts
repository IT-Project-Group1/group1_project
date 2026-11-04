/**
 * Types for the OpenCharities sandbox API (stateless, fake data).
 *
 * Source of truth: docs/sandbox-api.openapi.yaml. Everything is camelCase and
 * every resource id is called `id`. The CSV/JSON files in fixtures/ use older
 * snake_case names (ngo_id, kyb_status, ...); the fixture providers map them to
 * these types so fixture mode and API mode return identical shapes.
 */

// ---- Envelope --------------------------------------------------------------

export interface ApiMeta {
  requestId: string;
  /** true for every POST: the sandbox validates and answers, but stores nothing. */
  simulated: boolean;
}

export interface ApiListMeta extends ApiMeta {
  /** Pass as ?cursor= to get the next page; null on the last page. */
  nextCursor: string | null;
}

export interface ApiSuccess<T> {
  data: T;
  meta: ApiMeta;
}

export interface ApiListSuccess<T> {
  data: T[];
  meta: ApiListMeta;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface ApiErrorBody {
  error: { code: string; message: string; fields?: FieldError[] };
  meta: { requestId: string };
}

/** ?limit= is 1..100 (default 20). */
export interface ListParams {
  limit?: number;
  cursor?: string;
}

export type CashOutChannel = "mobile_money" | "bank_transfer" | "cash_pickup" | "voucher";

// ---- Platform ---------------------------------------------------------------

export interface Initiative {
  id: string;
  ngoId: string;
  title: string;
  summary: string;
  category: string;
  country: string;
  goalEur: number;
  raisedEur: number;
  status: "active" | "completed";
  startDate: string;
}

export interface InitiativeFilters extends ListParams {
  ngoId?: string;
  status?: Initiative["status"];
  category?: string;
}

export type KybStatus = "approved" | "in_review" | "submitted";

export interface Ngo {
  id: string;
  name: string;
  country: string;
  kybStatus: KybStatus;
  contactEmail: string;
  iban: string;
}

export interface NgoFilters extends ListParams {
  country?: string;
  kybStatus?: KybStatus;
}

export type PaymentMethod = "ideal" | "card" | "bank_transfer";

export interface Donation {
  id: string;
  initiativeId: string;
  amountEur: number;
  currency: "EUR";
  donorRef: string | null;
  paymentMethod: PaymentMethod;
  message: string | null;
  status: "settled" | "pending" | "refunded";
  createdAt: string;
}

export interface DonationFilters extends ListParams {
  initiativeId?: string;
  status?: Donation["status"];
}

export interface CreateDonationInput {
  initiativeId: string;
  /** > 0, at most 100000, whole cents. */
  amountEur: number;
  donorName?: string;
  paymentMethod?: PaymentMethod;
  message?: string;
}

// ---- Aid distribution -------------------------------------------------------

export interface Recipient {
  id: string;
  name: string;
  region: string;
  cashOutChannel: CashOutChannel;
  phone: string;
}

export interface RecipientFilters extends ListParams {
  region?: string;
  cashOutChannel?: CashOutChannel;
}

export type PayoutBatchStatus = "planned" | "scheduled" | "in_progress" | "completed" | "reconciling" | "failed";

export interface PayoutBatch {
  id: string;
  ngoId: string;
  plannedDate: string;
  numPayouts: number;
  totalEur: number;
  cashOutChannel: CashOutChannel;
  status: PayoutBatchStatus;
  /** Only on batches returned by POST. */
  recipientIds?: string[];
  /** Only on batches returned by POST. */
  createdAt?: string;
}

export interface PayoutBatchFilters extends ListParams {
  ngoId?: string;
  status?: PayoutBatchStatus;
  cashOutChannel?: CashOutChannel;
}

export interface CreatePayoutBatchInput {
  ngoId: string;
  /** 1..500 known recipient ids. */
  recipientIds: string[];
  amountPerRecipientEur: number;
  cashOutChannel: CashOutChannel;
  /** YYYY-MM-DD */
  plannedDate: string;
}

export interface CreateConfirmationInput {
  recipientId: string;
  status: "received" | "not_received";
  confirmedBy?: string;
}

export interface Confirmation {
  id: string;
  batchId: string;
  recipientId: string;
  status: string;
  confirmedBy: string | null;
  confirmedAt: string;
}

// ---- Offchain impact proof --------------------------------------------------

export type FieldAgentRole = "field_nurse" | "distribution_lead" | "logistics" | "community_liaison";
export type SyncStatus = "synced" | "queued" | "conflict";

export interface FieldAgent {
  id: string;
  name: string;
  role: FieldAgentRole;
  region: string;
  phone: string;
}

export interface FieldAgentFilters extends ListParams {
  role?: FieldAgentRole;
  region?: string;
}

export interface DeliveryEvent {
  id: string;
  agentId: string;
  lat: number;
  lon: number;
  /** "YYYY-MM-DD HH:MM:SS" — what the phone believed. */
  capturedAt: string;
  /** "YYYY-MM-DD HH:MM:SS" — when it reached a server. */
  syncedAt: string;
  syncDelayHours: number;
  itemCode: string;
  quantity: number;
  countersignInitials: string;
  syncStatus: SyncStatus;
}

export interface DeliveryEventFilters extends ListParams {
  agentId?: string;
  syncStatus?: SyncStatus;
}

/** Send exactly one of `content` (hashed server-side, UTF-8) or `hash` (64 hex chars). */
export interface CreateProofInput {
  content?: string;
  hash?: string;
  deliveryEventId?: string;
  label?: string;
}

export interface Proof {
  id: string;
  algorithm: "sha256";
  sha256: string;
  source: "content" | "hash";
  deliveryEventId: string | null;
  label: string | null;
  timestamp: string;
}

// ---- Employee-driven giving -------------------------------------------------

export interface Company {
  id: string;
  name: string;
  country: string;
  sector: string;
  employeeCount: number;
  annualGivingBudgetEur: number;
}

export interface GivingRound {
  id: string;
  companyId: string;
  title: string;
  status: "open" | "closed" | "upcoming";
  votingMethod: "quadratic";
  pointsPerEmployee: 100;
  /** NGO ids employees can vote on. */
  shortlist: string[];
  budgetEur: number;
  opensAt: string;
  closesAt: string;
  ballotsCast: number;
  /** Only on closed rounds. */
  result?: Record<string, unknown>[];
}

export interface GivingRoundFilters extends ListParams {
  companyId?: string;
  status?: GivingRound["status"];
}

export interface VoteAllocation {
  ngoId: string;
  /** 1..10 integer. n votes cost n squared points; a ballot may spend at most 100. */
  votes: number;
}

export interface CreateVoteInput {
  employeeId: string;
  /** 1..10 allocations. */
  allocations: VoteAllocation[];
}

export interface Vote {
  id: string;
  roundId: string;
  employeeId: string;
  allocations: Record<string, unknown>[];
  pointsSpent: number;
  pointsRemaining: number;
  castAt: string;
}

export interface Health {
  status: "ok";
  service: string;
  time: string;
}
