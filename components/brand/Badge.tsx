import type { HTMLAttributes } from "react";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  /** Status badges always carry a text label; never rely on colour alone. */
  tone?: "neutral" | "success" | "warning" | "risk" | "info";
}

export function Badge({ tone = "neutral", className, ...rest }: BadgeProps) {
  return <span data-tone={tone} className={["oc-badge", className].filter(Boolean).join(" ")} {...rest} />;
}
