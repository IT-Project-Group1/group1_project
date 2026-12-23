import { spawn } from "node:child_process";
import { mkdir, mkdtemp, copyFile, writeFile } from "node:fs/promises";
import { fileURLToPath, URL } from "node:url";
import { join, resolve } from "node:path";
import { createConnection } from "node:net";
import process from "node:process";
import { lifecycleTestEnvironment } from "../lib/config/lifecycle-testing.mjs";
const root = resolve(fileURLToPath(new URL("../", import.meta.url)));
if (Number(process.versions.node.split(".")[0]) !== 24) throw new Error("Use Node.js 24");
async function unused(port) {
  await new Promise((resolve, reject) => {
    const socket = createConnection({ host: "127.0.0.1", port });
    socket.setTimeout(3000);
    socket.once("connect", () => { socket.destroy(); reject(new Error(`Refusing occupied verification port ${port}`)); });
    socket.once("error", error => { socket.destroy(); if (error.code === "ECONNREFUSED") resolve(); else reject(error); });
    socket.once("timeout", () => { socket.destroy(); reject(new Error("Verification port probe timed out")); });
  });
}
await Promise.all([9599, 8588, 9299, 4455, 4555, 9151].map(unused));
const base = join(root, ".secrets", "account-lifecycle-tests");
await mkdir(base, { recursive: true });
const directory = await mkdtemp(join(base, "run-"));
await copyFile(join(root, "firestore.emulator.rules"), join(directory, "firestore.rules"));
await copyFile(join(root, "storage.emulator.rules"), join(directory, "storage.rules"));
await writeFile(join(directory, "firebase.json"), JSON.stringify({ firestore: { rules: "firestore.rules" }, storage: { rules: "storage.rules" }, emulators: { auth: { host: "127.0.0.1", port: 9599 }, firestore: { host: "127.0.0.1", port: 8588, websocketPort: 9151 }, storage: { host: "127.0.0.1", port: 9299 }, ui: { enabled: false }, hub: { host: "127.0.0.1", port: 4455 }, logging: { host: "127.0.0.1", port: 4555 }, singleProjectMode: true } }));
const paths = [process.execPath, join(root, "node_modules/vitest/vitest.mjs"), join(root, "features/account-lifecycle/emulator.acceptance.test.ts"), root];
if (paths.some(path => /["`$%\r\n]/.test(path))) throw new Error("Unsupported shell metacharacter in verification path");
const command = `"${paths[0]}" "${paths[1]}" run "${paths[2]}" --root "${paths[3]}"`;
// emulators:exec starts fresh memory-only services and shuts them down on exit.
// No import/export arguments, no cloud project and no existing emulator data.
const child = spawn(process.execPath, [join(root, "node_modules/firebase-tools/lib/bin/firebase.js"), "emulators:exec", "--only", "auth,firestore,storage", "--project", "demo-oc-innsbruck", "--config", "firebase.json", command], { cwd: directory, env: lifecycleTestEnvironment(), stdio: "inherit", windowsHide: true });
child.on("error", () => { process.exitCode = 1; });
child.on("exit", code => { process.exitCode = code ?? 1; });
