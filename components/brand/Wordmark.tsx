/**
 * The OpenCharities wordmark, set in type: "Open" in the accent face, "Charities"
 * in DM Sans Bold. One word, always. No image asset is needed.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={["oc-wordmark", className].filter(Boolean).join(" ")} aria-label="OpenCharities">
      <span className="oc-wordmark-open" aria-hidden="true">
        Open
      </span>
      <span aria-hidden="true">Charities</span>
    </span>
  );
}
