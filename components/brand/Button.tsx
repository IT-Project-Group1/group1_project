import type { ButtonHTMLAttributes } from "react";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary";
}

/** Outlined pill button. One 44px size, as the brand requires. */
export function Button({ variant = "primary", className, type = "button", ...rest }: ButtonProps) {
  return <button type={type} data-variant={variant} className={["oc-btn", className].filter(Boolean).join(" ")} {...rest} />;
}

/** Same look, for navigation. Pass an <a> or a next-intl <Link> as children-less wrapper via `className`. */
export const buttonClassName = "oc-btn";
