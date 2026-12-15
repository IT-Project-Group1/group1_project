"use client";

import { useRef, useState } from "react";
import { Button, Card } from "@/components/brand";
import { createEmulatorDemoProvider } from "./emulator-provider";

export interface EmulatorDemoLabels {
  signIn: string;
  write: string;
  read: string;
  status: string;
  notes: string;
  signedIn: string;
  written: string;
  readSuccess: string;
  connectionError: string;
}

export function EmulatorDemo({ labels }: { labels: EmulatorDemoLabels }) {
  const [status, setStatus] = useState("-");
  const [notes, setNotes] = useState<string[]>([]);
  const [provider] = useState(createEmulatorDemoProvider);
  const [busy, setBusy] = useState(false), [signedIn, setSignedIn] = useState(false);
  const lock = useRef(false);

  async function run(action: () => Promise<string>) {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try {
      setStatus(await action());
    } catch { setStatus(labels.connectionError); }
    finally { lock.current = false; setBusy(false); }
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap gap-4">
        <Button
          disabled={busy}
          onClick={() =>
            void run(async () => {
              await provider.signIn(); setSignedIn(true);
              return labels.signedIn;
            })
          }
        >
          {labels.signIn}
        </Button>
        <Button
          variant="secondary"
          disabled={busy || !signedIn}
          onClick={() =>
            void run(async () => {
              await provider.write();
              return labels.written;
            })
          }
        >
          {labels.write}
        </Button>
        <Button
          variant="secondary"
          disabled={busy || !signedIn}
          onClick={() =>
            void run(async () => {
              setNotes(await provider.read());
              return labels.readSuccess;
            })
          }
        >
          {labels.read}
        </Button>
      </div>
      <Card accent="lavender" className="grid gap-2">
        <p className="m-0" role="status">
          <strong>{labels.status}:</strong> {status}
        </p>
        <p className="m-0">
          <strong>{labels.notes}:</strong> {notes.join(", ") || "-"}
        </p>
      </Card>
    </div>
  );
}
