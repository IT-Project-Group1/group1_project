"use client";

import { useState } from "react";
import { Button, Input } from "@/components/brand";

export interface CheckoutFormProps {
  locale: string;
  labels: { amount: string; pay: string; paying: string; connectionError: string };
}

export function CheckoutForm({ locale, labels }: CheckoutFormProps) {
  const [amount, setAmount] = useState("10");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        signal: AbortSignal.timeout(10000),
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountEur: Number(amount), locale }),
      });
      const json = (await res.json()) as { url?: string; error?: { message: string } };
      if (!res.ok || !json.url) {
        setError(json.error?.message ?? labels.connectionError);
        return;
      }
      window.location.assign(json.url);
    } catch {
      setError(labels.connectionError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="grid max-w-sm gap-5">
      <Input
        id="amount"
        label={labels.amount}
        type="number"
        min={1}
        max={500}
        step="0.01"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        error={error ?? undefined}
      />
      <div>
        <Button type="submit" disabled={busy} aria-busy={busy}>
          {busy ? labels.paying : labels.pay}
        </Button>
      </div>
    </form>
  );
}
