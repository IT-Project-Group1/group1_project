/* global fetch, AbortSignal */
import console from "node:console";
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath, URL } from "node:url";
import { onlineLaunchEnvironment } from "../lib/config/launcher.mjs";

// Run after build:online-test. Only public reads and requests rejected before writes.
// This must exercise next start: a successful build alone misses external-loader errors.
async function main() {
  if (Number(process.versions.node.split(".")[0]) !== 24) throw new Error("Use Node.js 24");
  const root = new URL("../", import.meta.url), port = 3006;
  if (!existsSync(new URL(".next-online-test/BUILD_ID", root))) throw new Error("Run npm run build:online-test first");
  await new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(port, "127.0.0.1", () => probe.close(resolve));
  });
  const settings = onlineLaunchEnvironment(root);
  const origin = (settings.APP_ALLOWED_ORIGINS || settings.NEXT_PUBLIC_APP_URL).split(",")[0].trim();
  const control = spawnSync(process.execPath, ["--no-experimental-require-module", "-e", "process.exit(process.features.require_module ? 1 : 0)"], { windowsHide: true });
  if (control.status !== 0) throw new Error("Strict ESM-loader verification could not be established");
  const child = spawn(process.execPath, ["--no-experimental-require-module", fileURLToPath(new URL("node_modules/next/dist/bin/next", root)), "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: fileURLToPath(root), env: settings, windowsHide: true, stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "", launchError;
  child.on("error", error => { launchError = error; });
  child.stdout.on("data", chunk => { output = (output + chunk).slice(-200000); });
  child.stderr.on("data", chunk => { output = (output + chunk).slice(-200000); });
  const request = (path, init = {}) => fetch(`http://127.0.0.1:${port}${path}`, { ...init, signal: AbortSignal.timeout(15000) });
  const results = [];
  try {
    let ready = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      if (launchError || child.exitCode !== null) break;
      try { if ((await request("/en/sign-in")).status === 200) { ready = true; break; } } catch { /* Wait for this child only. */ }
      await delay(200);
    }
    if (!ready) throw new Error("Production server did not become ready");
    for (const [path, expected] of [["/api/accounts/recovery", 405], ["/api/accounts/register", 405], ["/api/accounts/lifecycle", 401], ["/api/accounts/bootstrap", 405], ["/api/organisers", 401], ["/api/online/voting", 200]]) {
      const response = await request(path);
      results.push({ path, method: "GET", expected, status: response.status });
      if (path === "/api/online/voting" && response.status === 200) {
        const body = await response.json();
        if (body.ballot != null || body.countedResults != null) throw new Error("Guest overview exposed private ballot/count data");
      }
    }
    for (const path of ["/api/accounts/recovery", "/api/accounts/register", "/api/accounts/lifecycle", "/api/organisers", "/api/online/voting"]) {
      for (const credential of ["absent", "malformed"]) {
        const headers = { "Content-Type": "application/json", Origin: origin };
        if (credential === "malformed") headers.Authorization = "Bearer malformed-local-verification-token";
        const response = await request(path, { method: "POST", headers, body: "{}" });
        const body = await response.json();
        results.push({ path, method: "POST", credential, expected: 401, status: response.status });
        if (body.error?.code !== "sign-in-required") throw new Error("Unexpected authentication guard response");
      }
      const response = await request(path, { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://not-allowed.invalid" }, body: "{}" });
      const body = await response.json();
      results.push({ path, method: "POST", credential: "disallowed-origin", expected: 403, status: response.status });
      if (body.error?.code !== "origin-denied") throw new Error("Origin enforcement did not reject the request");
    }
    const deniedRecovery = await request("/api/accounts/bootstrap", { method: "POST", headers: { "Content-Type": "application/json", Origin: origin }, body: JSON.stringify({ action: "preview", key: "invalid" }) });
    results.push({ path: "/api/accounts/bootstrap", method: "POST", credential: "invalid-offline-key", expected: 403, status: deniedRecovery.status });
    for (const locale of ["en", "nl", "de-AT"]) for (const page of ["account/edit", "account/users", "owner-recovery"]) {
      const path = `/${locale}/${page}`, response = await request(path), html = await response.text();
      results.push({ path, method: "GET", expected: 200, status: response.status });
      if (html.includes("MISSING_MESSAGE")) throw new Error("Lifecycle translation missing in production");
    }
    const passed = results.every(result => result.status === result.expected) && !output.includes("ERR_REQUIRE_ESM");
    console.info(JSON.stringify({ node: process.version, nativeRequireEsm: false, productionRuntimePassed: passed, cases: results, scope: "No valid user credentials, account changes, votes, recovery actions or other cloud writes are performed. The guest overview reads public Firestore records." }, null, 2));
    if (!passed) throw new Error("Production runtime regression detected");
  } finally {
    if (child.exitCode === null && !launchError) {
      const stopped = new Promise(resolve => child.once("close", resolve));
      child.kill();
      await Promise.race([stopped, delay(5000)]);
    }
  }
}
main().catch(() => {
  console.error("Firebase Admin production-runtime verification failed. Check the build, protected online settings, free port 3006 and database connectivity. No credential values or server logs were printed.");
  process.exitCode = 1;
});
