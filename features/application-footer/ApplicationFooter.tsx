import { getTranslations } from "next-intl/server";
import { ArrowUpRight } from "lucide-react";
import { Wordmark } from "@/components/brand";
import { Link } from "@/i18n/routing";
import styles from "./ApplicationFooter.module.css";

export async function ApplicationFooter({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "Footer" });
  return <div className={styles.content}>
    <div className={styles.columns}>
      <div className={styles.brand}>
        <Link href="/" aria-label={t("home")} className={styles.wordmark}><Wordmark /></Link>
        <p className="m-0">{t("description")}</p>
        <a className={styles.link} href="https://opencharities.com/">{t("officialWebsite")}<ArrowUpRight size={16} aria-hidden="true" /></a>
      </div>
      <nav aria-labelledby="footer-explore">
        <h2 id="footer-explore" className={styles.heading}>{t("explore")}</h2>
        <ul className={styles.list}>
          <li><Link className={styles.link} href="/giving">{t("projects")}</Link></li>
          <li><Link className={styles.link} href="/rules">{t("rules")}</Link></li>
        </ul>
      </nav>
      <nav aria-labelledby="footer-participate">
        <h2 id="footer-participate" className={styles.heading}>{t("participate")}</h2>
        <ul className={styles.list}>
          <li><Link className={styles.link} href={{ pathname: "/giving", query: { view: "submit" } }}>{t("submit")}</Link></li>
          <li><Link className={styles.link} href="/voting">{t("vote")}</Link></li>
          <li><Link className={styles.link} href="/results">{t("results")}</Link></li>
        </ul>
      </nav>
      <div>
        <h2 className={styles.heading}>{t("mail")}</h2>
        <p className={styles.contactNote}>{t("contactNote")}</p>
        <a className={styles.link} href="mailto:info@opencharities.com">{t("email")}</a>
      </div>
    </div>
    <div className={styles.bottom}>
      <p className="m-0">{t("prototype")}</p>
    </div>
  </div>;
}
