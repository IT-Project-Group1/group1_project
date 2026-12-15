import { OcApiError } from "./errors";
import type {
  ApiErrorBody,
  ApiListSuccess,
  ApiSuccess,
  Company,
  Confirmation,
  CreateConfirmationInput,
  CreateDonationInput,
  CreatePayoutBatchInput,
  CreateProofInput,
  CreateVoteInput,
  DeliveryEvent,
  DeliveryEventFilters,
  Donation,
  DonationFilters,
  FieldAgent,
  FieldAgentFilters,
  GivingRound,
  GivingRoundFilters,
  Health,
  Initiative,
  InitiativeFilters,
  ListParams,
  Ngo,
  NgoFilters,
  PayoutBatch,
  PayoutBatchFilters,
  Proof,
  Recipient,
  RecipientFilters,
  Vote,
} from "./types";

/** What actually went over the wire. Powers the "see the real call" demo. The key is never included. */
export interface ApiTrace {
  method: string;
  url: string;
  requestHeaders: Record<string, string>;
  requestBody?: unknown;
  status: number;
  durationMs: number;
  responseBody: unknown;
}

export interface OcApiClientOptions {
  baseUrl: string;
  /** Sent as X-OC-Group-Key. Server-side only: never construct a client with a key in the browser. */
  groupKey?: string;
  fetch?: typeof fetch;
  onTrace?: (trace: ApiTrace) => void;
}

type Query = object;

export function createOcApiClient(options: OcApiClientOptions) {
  const doFetch = options.fetch ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/+$/, "");

  async function request<T, R = ApiSuccess<T>>(
    method: "GET" | "POST",
    path: string,
    opts: { query?: Query; body?: unknown; auth?: boolean } = {},
  ): Promise<R> {
    const url = new URL(baseUrl + path);
    for (const [k, v] of Object.entries(opts.query ?? {}) as [string, string | number | undefined][]) {
      if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
    }
    const headers: Record<string, string> = { Accept: "application/json" };
    if (opts.body !== undefined) headers["Content-Type"] = "application/json";
    if (opts.auth !== false) {
      if (!options.groupKey) {
        throw new OcApiError(401, "missing_group_key", "OC_GROUP_KEY is not set. Add your group key to .env.local.");
      }
      headers["X-OC-Group-Key"] = options.groupKey;
    }

    const started = Date.now();
    const res = await doFetch(url, {
      method,
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const text = await res.text();
    let json: unknown;
    try {
      json = text ? JSON.parse(text) : undefined;
    } catch {
      json = text;
    }

    const shownHeaders = { ...headers };
    if (shownHeaders["X-OC-Group-Key"]) shownHeaders["X-OC-Group-Key"] = "[redacted]";
    options.onTrace?.({
      method,
      url: url.toString(),
      requestHeaders: shownHeaders,
      requestBody: opts.body,
      status: res.status,
      durationMs: Date.now() - started,
      responseBody: json,
    });

    if (!res.ok) {
      const body = json as Partial<ApiErrorBody> | undefined;
      throw new OcApiError(
        res.status,
        body?.error?.code ?? "http_error",
        body?.error?.message ?? `HTTP ${res.status}`,
        body?.meta?.requestId ?? res.headers.get("X-Request-Id") ?? undefined,
        body?.error?.fields,
      );
    }
    if (typeof json !== "object" || json === null || !("data" in json)) {
      throw new OcApiError(res.status, "bad_response", "The API answered 2xx without a { data, meta } envelope.");
    }
    return json as R;
  }

  const list = <T>(path: string, params: object = {}) =>
    request<T[], ApiListSuccess<T>>("GET", path, { query: params });
  const get = <T>(path: string) => request<T>("GET", path);
  const post = <T>(path: string, body: unknown) => request<T>("POST", path, { body });

  const id = encodeURIComponent;

  return {
    /** No key needed. */
    health: () => request<Health>("GET", "/v1/health", { auth: false }),

    initiatives: {
      list: (p?: InitiativeFilters) => list<Initiative>("/v1/initiatives", p),
      get: (initiativeId: string) => get<Initiative>(`/v1/initiatives/${id(initiativeId)}`),
    },
    ngos: {
      list: (p?: NgoFilters) => list<Ngo>("/v1/ngos", p),
      get: (ngoId: string) => get<Ngo>(`/v1/ngos/${id(ngoId)}`),
    },
    donations: {
      list: (p?: DonationFilters) => list<Donation>("/v1/donations", p),
      /** Simulated: validated, answered with 201, nothing stored or charged. */
      create: (input: CreateDonationInput) => post<Donation>("/v1/donations", input),
    },
    recipients: { list: (p?: RecipientFilters) => list<Recipient>("/v1/recipients", p) },
    payoutBatches: {
      list: (p?: PayoutBatchFilters) => list<PayoutBatch>("/v1/payout-batches", p),
      /** Simulated. */
      create: (input: CreatePayoutBatchInput) => post<PayoutBatch>("/v1/payout-batches", input),
      /** Simulated. 404 not_found if the batch id is unknown. */
      confirm: (batchId: string, input: CreateConfirmationInput) =>
        post<Confirmation>(`/v1/payout-batches/${id(batchId)}/confirmations`, input),
    },
    fieldAgents: { list: (p?: FieldAgentFilters) => list<FieldAgent>("/v1/field-agents", p) },
    deliveryEvents: { list: (p?: DeliveryEventFilters) => list<DeliveryEvent>("/v1/delivery-events", p) },
    proofs: {
      /** Simulated; the response carries the sha256 (of `content`, or the `hash` you sent). */
      create: (input: CreateProofInput) => post<Proof>("/v1/proofs", input),
    },
    companies: { list: (p?: ListParams) => list<Company>("/v1/companies", p) },
    givingRounds: {
      list: (p?: GivingRoundFilters) => list<GivingRound>("/v1/giving-rounds", p),
      /** Simulated quadratic ballot. Throws OcApiError 409 round_not_open if the round is not open. */
      vote: (roundId: string, input: CreateVoteInput) =>
        post<Vote>(`/v1/giving-rounds/${id(roundId)}/votes`, input),
    },

    /** Escape hatch used by the demo route. Prefer the typed methods above. */
    request,
  };
}

export type OcApiClient = ReturnType<typeof createOcApiClient>;
