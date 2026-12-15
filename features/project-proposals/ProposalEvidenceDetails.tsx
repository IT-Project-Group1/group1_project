"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/brand";
import type { ProposalEvidence, ProposalProvider } from "./provider";

export function ProposalEvidenceDetails({ proposalId, provider }: { proposalId: string; provider: ProposalProvider }) {
  const t = useTranslations("Proposals.supporting");
  const [evidence, setEvidence] = useState<ProposalEvidence | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const lock = useRef(false);
  const [downloading, setDownloading] = useState(false), [downloadError, setDownloadError] = useState(false);
  const downloadLock = useRef(false);
  async function download() {
    if (downloadLock.current || !evidence?.file) return;
    downloadLock.current = true; setDownloading(true); setDownloadError(false);
    try {
      const bytes = await provider.evidenceBytes(proposalId);
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: evidence.file.contentType }));
      const link = document.createElement("a");
      link.href = url; link.download = evidence.file.name;
      document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { setDownloadError(true); }
    finally { downloadLock.current = false; setDownloading(false); }
  }
  async function load() {
    if (lock.current) return;
    lock.current = true; setState("loading");
    try { setEvidence(await provider.evidence(proposalId)); setState("ready"); }
    catch { setState("error"); }
    finally { lock.current = false; }
  }
  return <details onToggle={event => { if (event.currentTarget.open && state === "idle") void load(); }}>
    <summary className="min-h-11 cursor-pointer py-2 font-semibold">{t("reviewTitle")}</summary>
    <div className="grid gap-3 pt-2">
      {state === "loading" && <p className="m-0" role="status">{t("loading")}</p>}
      {state === "error" && <><p className="m-0" role="alert">{t("loadError")}</p><div><Button variant="secondary" onClick={() => void load()}>{t("retry")}</Button></div></>}
      {state === "ready" && (evidence ? <>
        <p className="oc-muted m-0">{t("reviewNote")}</p>
        {evidence.supportingUrl && <div><h4>{t("urlLabel")}</h4><a className="break-words" href={evidence.supportingUrl} target="_blank" rel="noopener noreferrer">{evidence.supportingUrl}</a></div>}
        {evidence.file && <div className="grid gap-2"><h4>{t("fileTitle")}</h4><p className="m-0 break-words">{evidence.file.name}</p><div><Button variant="secondary" disabled={downloading} onClick={() => void download()}>{t(downloading ? "fileDownloading" : "downloadFile")}</Button></div>{downloadError && <p className="oc-hint m-0" role="alert">{t("fileDownloadError")}</p>}</div>}
        {evidence.supportingInformation && <div><h4>{t("informationLabel")}</h4><p className="m-0 break-words whitespace-pre-wrap">{evidence.supportingInformation}</p></div>}
      </> : <p className="oc-muted m-0">{t("empty")}</p>)}
    </div>
  </details>;
}
