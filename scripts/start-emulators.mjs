import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { fileURLToPath, URL } from "node:url";
import process from "node:process";

const root = fileURLToPath(new URL("../", import.meta.url));
const data = fileURLToPath(new URL("../.firebase/local-data/", import.meta.url));
const cli = fileURLToPath(new URL("../node_modules/firebase-tools/lib/bin/firebase.js", import.meta.url));
const args = [cli, "emulators:start", "--only", "auth,firestore,storage", "--project", "demo-oc-innsbruck", "--export-on-exit", data];
if (existsSync(new URL("../.firebase/local-data/firebase-export-metadata.json", import.meta.url))) args.push("--import", data);
const child = spawn(process.execPath, args, { cwd: root, stdio: "inherit", windowsHide: true });
// Ctrl+C reaches the inherited terminal's Firebase process; wait for its graceful export.
process.on("SIGINT", () => {});
process.on("SIGTERM", () => { child.kill("SIGTERM"); });
child.on("error", error => { process.stderr.write(error.message + "\n"); process.exitCode = 1; });
child.on("exit", code => { process.exitCode = code ?? 1; });
