"use client";

import { useState } from "react";
import { Button, Card } from "@/components/brand";
import type { ApiTrace } from "@/lib/oc-api/client";

interface PlaygroundResult {
  ok: boolean;
  trace: ApiTrace | null;
  error?: { status: number; code: string; message: string };
}

export interface ApiPlaygroundLabels {
  endpoint: string;
  send: string;
  sending: string;
  request: string;
  response: string;
  simulatedNote: string;
  connectionError: string;
}

const ENDPOINTS: { label: string; method: "GET" | "POST"; path: string; body?: unknown }[] = [
  { label: "GET /v1/health", method: "GET", path: "v1/health" },
  { label: "GET /v1/ngos?limit=3", method: "GET", path: "v1/ngos?limit=3" },
  { label: "GET /v1/initiatives", method: "GET", path: "v1/initiatives" },
  { label: "GET /v1/delivery-events?limit=3", method: "GET", path: "v1/delivery-events?limit=3" },
  { label: "GET /v1/giving-rounds", method: "GET", path: "v1/giving-rounds" },
  {
    label: "POST /v1/proofs (simulated)",
    method: "POST",
    path: "v1/proofs",
    body: { content: "hello from my prototype", label: "demo" },
  },
  {
    label: "POST /v1/donations (simulated)",
    method: "POST",
    path: "v1/donations",
    body: { initiativeId: "INI-001", amountEur: 25, paymentMethod: "ideal" },
  },
  {
    label: "POST /v1/donations (invalid: see error.fields)",
    method: "POST",
    path: "v1/donations",
    body: { initiativeId: "nope", amountEur: -5 },
  },
  {
    label: "POST /v1/giving-rounds/GR-001/votes (simulated)",
    method: "POST",
    path: "v1/giving-rounds/GR-001/votes",
    body: { employeeId: "emp-1", allocations: [{ ngoId: "NGO-001", votes: 5 }, { ngoId: "NGO-006", votes: 3 }] },
  },
];

export function ApiPlayground({ labels }: { labels: ApiPlaygroundLabels }) {
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PlaygroundResult | null>(null);

  async function send() {
    const endpoint = ENDPOINTS[index];
    if (!endpoint) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/sandbox/${endpoint.path}`, {
        signal: AbortSignal.timeout(10000),
        method: endpoint.method,
        headers: endpoint.body ? { "Content-Type": "application/json" } : undefined,
        body: endpoint.body ? JSON.stringify(endpoint.body) : undefined,
      });
      setResult((await res.json()) as PlaygroundResult);
    } catch {
      setResult({ ok: false, trace: null, error: { status: 0, code: "request_failed", message: labels.connectionError } });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-w-0 gap-5">
      <div className="flex min-w-0 flex-wrap items-end gap-4">
        <div className="oc-field min-w-0 w-full sm:w-auto">
          <label htmlFor="endpoint">{labels.endpoint}</label>
          <select id="endpoint" className="oc-input min-w-0 w-full" value={index} onChange={(e) => setIndex(Number(e.target.value))}>
            {ENDPOINTS.map((e, i) => (
              <option key={e.label} value={i}>
                {e.label}
              </option>
            ))}
          </select>
        </div>
        <Button onClick={() => void send()} disabled={busy} aria-busy={busy}>
          {busy ? labels.sending : labels.send}
        </Button>
      </div>
      <p className="oc-hint m-0">{labels.simulatedNote}</p>

      {result ? (
        <div className="grid min-w-0 gap-5 md:grid-cols-2">
          <Card accent="blue" className="grid min-w-0 gap-3">
            <h3>{labels.request}</h3>
            <pre className="oc-pre">
              {result.trace
                ? JSON.stringify(
                    {
                      method: result.trace.method,
                      url: result.trace.url,
                      headers: result.trace.requestHeaders,
                      body: result.trace.requestBody,
                    },
                    null,
                    2,
                  )
                : "(no request was sent)"}
            </pre>
          </Card>
          <Card accent="mint" className="grid min-w-0 gap-3">
            <h3>{labels.response}</h3>
            <pre className="oc-pre">
              {JSON.stringify(
                result.trace
                  ? { status: result.trace.status, durationMs: result.trace.durationMs, body: result.trace.responseBody }
                  : { error: result.error },
                null,
                2,
              )}
            </pre>
            {result.error ? <p role="alert" className="m-0 text-sm">{result.error.message}</p> : null}
          </Card>
        </div>
      ) : null}
    </div>
  );
}
