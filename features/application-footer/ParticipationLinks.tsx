"use client";

import { useAccount } from "@/features/authentication";
import { useRoundSchedule } from "@/features/round-schedule";
import { Link } from "@/i18n/routing";
import styles from "./ApplicationFooter.module.css";

export function ParticipationLinks({ labels }: { labels: { participate: string; submit: string; vote: string; results: string } }) {
  const account = useAccount();
  const round = useRoundSchedule(account.session?.id, account.loading);
  const showSubmit = !round.loading && !round.failed && round.schedule?.proposalSource !== "organisers";
  return <nav aria-labelledby="footer-participate">
    <h2 id="footer-participate" className={styles.heading}>{labels.participate}</h2>
    <ul className={styles.list}>
      {showSubmit && <li><Link className={styles.link} href={{ pathname: "/giving", query: { view: "submit" } }}>{labels.submit}</Link></li>}
      <li><Link className={styles.link} href="/voting">{labels.vote}</Link></li>
      <li><Link className={styles.link} href="/results">{labels.results}</Link></li>
    </ul>
  </nav>;
}
