import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { ArrowRight, Lightbulb, Vote, Trophy } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Card, buttonClassName } from "@/components/brand";
import styles from "./ApplicationHome.module.css";

const journey = [
  { key: "propose", accent: "blue", icon: Lightbulb, href: { pathname: "/giving", query: { view: "submit" } } },
  { key: "vote", accent: "mint", icon: Vote, href: "/voting" },
  { key: "results", accent: "lavender", icon: Trophy, href: "/results" },
] as const;
const process = ["account", "propose", "review", "vote", "results"] as const;

export async function ApplicationHome({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "ApplicationHome" });
  return <div className={styles.page}>
    <section className={styles.hero}>
      <div className={styles.heroCopy}>
      <p className="oc-eyebrow m-0">{t("eyebrow")}</p>
      <h1 className={styles.title}>{t("title")}</h1>
      <p className="oc-lead m-0">{t("lead")}</p>
      <div className="flex flex-wrap gap-4">
        <Link href="/giving" className={buttonClassName}>{t("visual.browse")}</Link>
      </div>
      </div>
      <figure className={styles.photos}>
        <Card accent="mint">
          <Image src="/images/home-samples/students-collaborating.jpg" width={1200} height={800} sizes="(min-width: 1000px) 440px, (min-width: 600px) 70vw, 90vw" preload alt={t("photos.mainAlt")} className={styles.mainPhoto} />
          <Card flat className={styles.photoInset}>
            <Image src="/images/home-samples/shared-study.jpg" width={700} height={467} sizes="(min-width: 1000px) 220px, 45vw" alt={t("photos.detailAlt")} className={styles.detailPhoto} />
          </Card>
        </Card>
        <figcaption className={styles.photoCaption}>
          <span>{t("photos.sampleLabel")}</span>
          <span>{t.rich("photos.credit", { yan: chunks => <a href="https://www.pexels.com/photo/people-inside-the-library-8199630/">{chunks}</a>, ludovic: chunks => <a href="https://www.pexels.com/photo/a-group-of-students-sitting-in-a-library-and-studying-16420457/">{chunks}</a> })}</span>
        </figcaption>
      </figure>
    </section>
    <section className={styles.journey} aria-labelledby="home-journey">
      <h2 id="home-journey">{t("visual.journeyTitle")}</h2>
      <ol className={styles.cards}>
        {journey.map((step, index) => <li key={step.key} data-reveal="true" data-reveal-index={index}>
          <Link href={step.href} className={`${styles.cardLink} oc-motion-link`} aria-labelledby={`journey-${step.key}`}>
            <Card accent={step.accent} data-motion="lift" className={styles.journeyCard}>
              <span className={styles.icon} data-accent={step.accent}><step.icon size={22} aria-hidden="true" /></span>
              <p className="oc-eyebrow m-0">{t("step", { number: index + 1 })}</p>
              <h3 id={`journey-${step.key}`}>{t(`visual.${step.key}.title`)}</h3>
              <p className="m-0">{t(`visual.${step.key}.text`)}</p>
              <span className={styles.action}>{t(`visual.${step.key}.action`)}<ArrowRight size={18} aria-hidden="true" /></span>
            </Card>
          </Link>
        </li>)}
      </ol>
    </section>
    <details data-reveal="true">
      <summary className="min-h-11 cursor-pointer py-2 font-semibold">{t("visual.fullProcess")}</summary>
      <ol className={styles.process}>{process.map(key => <li key={key}><h3>{t(`${key}.title`)}</h3><p className="mb-0">{t(`${key}.text`)}</p></li>)}</ol>
    </details>
    <div data-reveal="true"><Card accent="yellow" className="grid gap-3">
      <h2>{t("fundingTitle")}</h2><p className="m-0">{t("fundingText")}</p>
      <div><Link href="/rules">{t("rules")}</Link></div>
    </Card></div>
  </div>;
}
