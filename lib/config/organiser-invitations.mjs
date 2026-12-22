import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { parseEnv } from "node:util";
import { URL } from "node:url";

/** Local protected-file operation; never return token values to a logger. */
export function prepareOrganiserInvitations(root, addresses) {
  const emails = addresses.map(value => value.trim().toLowerCase());
  if (emails.length !== 2 || new Set(emails).size !== 2 || emails.some(email => !/^[a-z0-9._%+-]+@organisors\.uibk\.ac\.at$/.test(email))) throw new Error("Provide exactly two distinct eligible organiser addresses");
  const path = new URL(".env.online-test.local", root), original = readFileSync(path, "utf8"), values = parseEnv(original);
  if (values.NEXT_PUBLIC_APP_ENV !== "online-test" || values.NEXT_PUBLIC_FIREBASE_PROJECT_ID !== "group1-testing" || values.NEXT_PUBLIC_FIREBASE_EMULATORS !== "false") throw new Error("Use only the intended testing configuration");
  if (values.ORGANISER_SETUP_INVITES_JSON?.trim() || existsSync(new URL(".secrets/organiser-invitations.json", root))) throw new Error("Invitations already exist; do not silently replace active invitations");
  const invitations = emails.map(email => ({ email, token: randomBytes(32).toString("base64url") }));
  const line = `ORGANISER_SETUP_INVITES_JSON='${JSON.stringify(invitations)}'`;
  const matches = original.match(/^ORGANISER_SETUP_INVITES_JSON=.*$/gm) ?? [];
  if (matches.length > 1) throw new Error("Remove duplicate invitation settings before generation");
  const updated = matches.length ? original.replace(/^ORGANISER_SETUP_INVITES_JSON=.*$/m, line) : `${original.trimEnd()}\n${line}\n`;
  mkdirSync(new URL(".secrets/", root), { recursive: true, mode: 0o700 });
  const copy = new URL(".secrets/organiser-invitations.json", root);
  writeFileSync(copy, JSON.stringify(invitations, null, 2) + "\n", { encoding: "utf8", mode: 0o600, flag: "wx" });
  writeFileSync(path, updated, { encoding: "utf8", mode: 0o600 });
  return { created: 2, protectedCopy: ".secrets/organiser-invitations.json" };
}
