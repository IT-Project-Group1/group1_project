import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { URL, fileURLToPath } from "node:url";
import process from "node:process";
import { protectedDeploymentValues } from "../lib/config/deployment-safety.mjs";
const root = new URL("../", import.meta.url), rootPath = fileURLToPath(root), findings = [];
let checked = 0;
try {
  const secrets = protectedDeploymentValues(root);
  const visited = new Set();
  const dependencyRoots = [join(rootPath, "node_modules"), join(rootPath, ".next-online-test", "standalone", "node_modules"), join(rootPath, ".netlify", "functions-internal", "___netlify-server-handler", "node_modules")];
  function scan(path) {
    const real = realpathSync(path); if (visited.has(real)) return; visited.add(real);
    for (const item of readdirSync(path, { withFileTypes: true })) {
      const target = join(path, item.name);
      if (item.isSymbolicLink()) {
        const destination = realpathSync(target), dependency = relative(rootPath, target).split(sep).includes("node_modules") && dependencyRoots.some(base => destination.startsWith(base + sep));
        // Next's external-module links may point only to installed dependencies;
        // inspect those contents once rather than following arbitrary links.
        if (dependency && statSync(destination).isDirectory()) scan(destination);
        else findings.push({ path: relative(rootPath, target), reason: "unreviewed-symbolic-link" });
        continue;
      }
      if (item.isDirectory()) { if ([".firebase", ".secrets", ".git"].includes(item.name)) findings.push({ path: relative(rootPath, target), reason: "private-directory" }); else scan(target); continue; }
      if (!item.isFile()) continue;
      checked++;
      if (/^\.env(?:$|\.)/.test(item.name) && ![".env.example", ".env.online-test.example"].includes(item.name)) { findings.push({ path: relative(rootPath, target), reason: "environment-file" }); continue; }
      if (/service.account.*\.json|adminsdk.*\.json/i.test(item.name)) { findings.push({ path: relative(rootPath, target), reason: "credential-file" }); continue; }
      const bytes = readFileSync(target);
      if (bytes.subarray(0, 2048).includes(0)) continue;
      const text = bytes.toString("utf8");
      if (secrets.some(value => text.includes(value) || text.includes(JSON.stringify(value).slice(1, -1))) || /\bsb_secret_[A-Za-z0-9_-]{20,}|\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{24,}/.test(text)) findings.push({ path: relative(rootPath, target), reason: "protected-value" });
    }
  }
  for (const name of [".netlify/functions-internal", ".netlify/functions", ".netlify/edge-functions", ".netlify/edge-functions-dist", ".netlify/static", ".netlify/deploy", ".next-online-test"]) { const path = join(rootPath, name); if (existsSync(path)) scan(path); }
  if (!checked) throw new Error("No deployment artifacts found");
  process.stdout.write(JSON.stringify({ checkedFiles: checked, findings }) + "\n");
  if (findings.length) process.exitCode = 1;
} catch { process.stderr.write("Artifact privacy check could not complete. Do not deploy. No secret values were printed.\n"); process.exitCode = 1; }
