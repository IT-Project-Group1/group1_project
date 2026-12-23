// Explicit local-only bootstrap. This script never contacts Firebase or changes existing accounts.
import { randomBytes, createHash } from "node:crypto";
import { URL } from "node:url";
import process from "node:process";
import console from "node:console";
import { readFile, mkdir, writeFile } from "node:fs/promises";
const file = new URL("../../.env.local", import.meta.url);
const text = await readFile(file, "utf8").catch(() => "");
if (process.env.VERCEL || process.env.NEXT_PUBLIC_APP_ENV === "online-test" || /^NEXT_PUBLIC_APP_ENV\s*=\s*["']?online-test/m.test(text)) throw new Error("Local owner setup cannot configure online testing");
if (/^LOCAL_ACCOUNT_RECOVERY_HASH=[a-f0-9]{64}/m.test(text)) throw new Error("A local recovery key is already configured; use the existing protected file or rotate in the website");
const key = randomBytes(32).toString("base64url"), hash = createHash("sha256").update(key).digest("hex");
await mkdir(new URL("../../.secrets/", import.meta.url), { recursive: true });
await writeFile(new URL("../../.secrets/local-owner-recovery.json", import.meta.url), JSON.stringify({ key }, null, 2), { flag: "wx", mode: 0o600 });
await writeFile(file, text.replace(/^LOCAL_ACCOUNT_RECOVERY_HASH=.*$/m, "") + `\n# Local-only offline owner bootstrap; keep private.\nLOCAL_ACCOUNT_RECOVERY_HASH=${hash}\n`, { mode: 0o600 });
console.info("Local key saved in .secrets/local-owner-recovery.json. Restart the local server. Never upload or display that file.");
