import { spawn } from "node:child_process";
import { fileURLToPath, URL } from "node:url";
import process from "node:process";
import { dirname, join } from "node:path";
import { onlineLaunchEnvironment, onlineBuildEnvironment } from "../lib/config/launcher.mjs";

if (Number(process.versions.node.split(".")[0]) !== 24) throw new Error("Use Node.js 24");
const root = new URL("../", import.meta.url), command = process.argv[2] ?? "dev";
if (!["dev", "build", "start", "netlify-build"].includes(command)) throw new Error("Expected dev, build, start or netlify-build");
try {
  const loaded = onlineLaunchEnvironment(root), env = command === "build" || command === "netlify-build" ? onlineBuildEnvironment(loaded) : loaded;
  if (command === "netlify-build" && !env.npm_execpath) throw new Error("Use npm run build:netlify-online-test");
  const args = command === "netlify-build" ? [join(dirname(env.npm_execpath), "npx-cli.js"), "--yes", "netlify-cli@27.33.0", "build", "--offline"] : [fileURLToPath(new URL("node_modules/next/dist/bin/next", root)), command, ...(command === "build" ? [] : ["--port", "3002", "--hostname", "127.0.0.1"])];
  const child = spawn(process.execPath, args, { cwd: fileURLToPath(root), env, stdio: "inherit", windowsHide: true });
  process.on("SIGINT", () => {}); process.on("SIGTERM", () => child.kill("SIGTERM"));
  child.on("exit", code => { process.exitCode = code ?? 1; });
  child.on("error", () => { process.stderr.write("Online testing could not start. Check the protected configuration.\n"); process.exitCode = 1; });
} catch { process.stderr.write("Create and fill .env.online-test.local from the template before starting online testing. No values were printed.\n"); process.exitCode = 1; }
