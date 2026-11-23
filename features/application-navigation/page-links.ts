const HOME = { href: "/", key: "home" } as const;
const PROPOSALS = { href: "/giving", key: "proposals" } as const;
const VOTE = { href: "/voting", key: "voting" } as const;
const RULES = { href: "/rules", key: "rules" } as const;

export const PAGE_LINKS = [HOME, PROPOSALS, VOTE, RULES] as const;

export function pageLinks(role?: string) {
  if (role === "organiser") return PAGE_LINKS.map(item => item.href === "/voting" ? { ...item, key: "rounds" as const } : item);
  if (role !== "participant") return PAGE_LINKS;
  return [RULES, PROPOSALS, VOTE];
}
