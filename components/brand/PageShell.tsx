import type { ReactNode } from "react";
import { Link } from "@/i18n/routing";
import { Wordmark } from "./Wordmark";

export interface PageShellProps {
  children: ReactNode;
  /** Label of the link back to the demo landing page. */
  homeLabel: string;
  /** Footer line. */
  footerNote: string;
  /** Optional application footer content; defaults to the starter footer. */
  footerContent?: ReactNode;
  /** Slot for the language switcher. */
  headerEnd?: ReactNode;
}

/** Header with wordmark, centred reading column, and the page's one purple footer band. */
export function PageShell({ children, homeLabel, footerNote, footerContent, headerEnd }: PageShellProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-5 py-4">
        <Link href="/" aria-label={homeLabel} style={{ textDecoration: "none" }}>
          <Wordmark />
        </Link>
        {headerEnd}
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-16">{children}</main>
      <footer className="oc-footer">
        {footerContent ?? <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-6">
          <Wordmark />
          <p className="m-0 text-sm">{footerNote}</p>
        </div>}
      </footer>
    </div>
  );
}
