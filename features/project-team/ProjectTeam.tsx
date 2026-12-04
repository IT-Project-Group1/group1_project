import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Card } from "@/components/brand";
import styles from "./ProjectTeam.module.css";

const groups = [
  { key: "technical", accent: "blue", members: ["usama", "elias", "hani"] },
  { key: "business", accent: "mint", members: ["noah", "lucilla"] },
] as const;

const portraits: Partial<Record<string, string>> = {
  usama: "/images/team/usama-neutral-background.png",
  elias: "/images/team/elias-neutral-background.png",
  hani: "/images/team/hani-neutral-background.png",
  lucilla: "/images/team/lucilla-neutral-background.png",
};

export async function ProjectTeam({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "ProjectTeam" });
  return <section id="team" aria-labelledby="project-team-title" className={styles.section}>
    <h1 id="project-team-title">{t("title")}</h1>
    {groups.map(group => <section key={group.key} aria-labelledby={`team-${group.key}`} className={styles.group}>
      <h2 id={`team-${group.key}`}>{t(group.key)}</h2>
      <ul className={styles.members}>
        {group.members.map((key, index) => {
          const name = t(`members.${key}`);
          const portrait = portraits[key];
          const initials = name.split(/\s+/).map(part => part[0]).join("");
          return <li key={key} data-reveal="true" data-reveal-index={index}>
            <Card accent={group.accent} className={styles.member}>
              {portrait
                ? <div className={styles.portraitFrame} data-member={key}>
                    <Image src={portrait} width={600} height={800} sizes="(min-width: 1000px) 600px, (min-width: 640px) 90vw, 180vw" alt={name} className={styles.portrait} />
                  </div>
                : <span className={styles.initials} data-accent={group.accent} aria-hidden="true">{initials}</span>}
              <h3 className={styles.name}>{name}</h3>
            </Card>
          </li>;
        })}
      </ul>
    </section>)}
  </section>;
}
