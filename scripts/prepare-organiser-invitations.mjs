import { createInterface } from "node:readline/promises";
import console from "node:console";
import { stdin, stdout } from "node:process";
import { URL } from "node:url";
import { prepareOrganiserInvitations } from "../lib/config/organiser-invitations.mjs";

const prompt = createInterface({ input: stdin, output: stdout });
try {
  const first = await prompt.question("First organiser email: ");
  const second = await prompt.question("Second organiser email: ");
  const result = prepareOrganiserInvitations(new URL("../", import.meta.url), [first, second]);
  console.info(`Created ${result.created} email-bound invitations in the protected online configuration. Open ${result.protectedCopy} privately in VS Code to give each recipient their own token. No tokens were printed. Restart port3002 after generating.`);
} catch { console.error("Invitations were not completed. Check two eligible addresses, the testing configuration and whether invitations already exist. Existing invitation values will not be overwritten. No values were printed."); }
finally { prompt.close(); }
