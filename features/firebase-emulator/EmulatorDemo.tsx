"use client";

import { useState } from "react";
import { signInAnonymously } from "firebase/auth";
import { addDoc, collection, getDocs, serverTimestamp } from "firebase/firestore";
import { Button, Card } from "@/components/brand";
import { getDemoServices } from "@/lib/firebase/client";

export interface EmulatorDemoLabels {
  signIn: string;
  write: string;
  read: string;
  status: string;
  notes: string;
}

export function EmulatorDemo({ labels }: { labels: EmulatorDemoLabels }) {
  const [status, setStatus] = useState("-");
  const [notes, setNotes] = useState<string[]>([]);

  async function run(action: () => Promise<string>) {
    try {
      setStatus(await action());
    } catch (err) {
      setStatus(`${err instanceof Error ? err.message : String(err)} (are the emulators running?)`);
    }
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap gap-4">
        <Button
          onClick={() =>
            void run(async () => {
              const { auth } = getDemoServices();
              const cred = await signInAnonymously(auth);
              return `Signed in as ${cred.user.uid}`;
            })
          }
        >
          {labels.signIn}
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            void run(async () => {
              const { db } = getDemoServices();
              const ref = await addDoc(collection(db, "notes"), { text: "Hello emulator", createdAt: serverTimestamp() });
              return `Wrote notes/${ref.id}`;
            })
          }
        >
          {labels.write}
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            void run(async () => {
              const { db } = getDemoServices();
              const snap = await getDocs(collection(db, "notes"));
              setNotes(snap.docs.map((d) => d.id));
              return `Read ${snap.size} note(s)`;
            })
          }
        >
          {labels.read}
        </Button>
      </div>
      <Card accent="lavender" className="grid gap-2">
        <p className="m-0">
          <strong>{labels.status}:</strong> {status}
        </p>
        <p className="m-0">
          <strong>{labels.notes}:</strong> {notes.join(", ") || "-"}
        </p>
      </Card>
    </div>
  );
}
