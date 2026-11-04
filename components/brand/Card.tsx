import type { HTMLAttributes } from "react";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Decorative colour of the offset shadow. Choose it explicitly; never by position. */
  accent?: "lavender" | "mint" | "blue" | "yellow";
  /** A card nested in another card is flat: outline only, no shadow. */
  flat?: boolean;
}

export function Card({ accent = "lavender", flat = false, className, ...rest }: CardProps) {
  return <div data-accent={accent} data-flat={flat} className={["oc-card", className].filter(Boolean).join(" ")} {...rest} />;
}
