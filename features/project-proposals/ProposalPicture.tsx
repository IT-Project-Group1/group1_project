"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Button } from "@/components/brand";
import { getProposalProvider } from "./client";
import type { ProposalImage, ProposalImageUpload } from "./provider";
import { imageContentType } from "./image-validation";

export function ProposalPicture({ image, preview, title }: { image?: ProposalImage; preview?: ProposalImageUpload; title: string }) {
  const t = useTranslations("Proposals");
  const [provider] = useState(getProposalProvider);
  const [view, setView] = useState<{ key: string | ProposalImageUpload; url?: string; failed?: boolean } | null>(null);
  const [retry, setRetry] = useState(0);
  const path = image?.path, width = image?.width, height = image?.height;
  const key = path ?? preview;
  useEffect(() => {
    if (!key || (!path && !preview)) return;
    let active = true, objectUrl: string | undefined;
    const data = preview ? Promise.resolve(preview.bytes) : provider.imageBytes({ path: path!, width: width!, height: height! });
    void data.then(bytes => {
      if (!active) return;
      objectUrl = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: imageContentType(bytes) ?? "image/webp" }));
      setView({ key, url: objectUrl });
    }).catch(() => { if (active) setView({ key, failed: true }); });
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [provider, key, path, width, height, preview, retry]);
  const dimensions = image ?? preview;
  if (!dimensions || !key) return null;
  if (view?.key === key && view.failed) return <div className="grid gap-2"><p role="alert">{t("imageLoadError")}</p><div><Button variant="secondary" onClick={() => setRetry(value => value + 1)}>{t("retryImage")}</Button></div></div>;
  if (view?.key !== key || !view.url) return <p role="status">{t("imageLoading")}</p>;
  return <Image src={view.url} alt={t("imageAlt", { title })} width={dimensions.width} height={dimensions.height} unoptimized className="h-auto max-h-80 w-full object-contain" onError={() => setView({ key, failed: true })} />;
}
