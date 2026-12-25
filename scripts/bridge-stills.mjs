// usage: node scripts/bridge-stills.mjs <outPrefix> <frame,frame,...> [scale] [compId]  (bundles once, GPU via ANGLE, jpeg)
// BRIDGE_ENTRY=src/sandboxes/<name>/index.tsx renders a sandbox copy instead of the main project entry.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

// Remotion bundles copy public/ into the temp dir; /tmp may be a small tmpfs on Linux.
// Set TMPDIR/TEMP/TMP before dynamically importing @remotion/* so os.tmpdir() uses REMOTION_TMP (default: ~/remotion-tmp).
const remotionTmp = process.env.REMOTION_TMP || path.join(os.homedir(), "remotion-tmp");
fs.mkdirSync(remotionTmp, { recursive: true });
process.env.TEMP = process.env.TMP = process.env.TMPDIR = remotionTmp;

const { bundle } = await import("@remotion/bundler");
const { renderStill, selectComposition } = await import("@remotion/renderer");

function findBrowser() {
  if (process.env.REMOTION_BROWSER_EXECUTABLE) return process.env.REMOTION_BROWSER_EXECUTABLE;
  const candidates =
    process.platform === "win32"
      ? ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"]
      : process.platform === "darwin"
        ? ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
        : ["/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  if (process.platform !== "win32") {
    for (const cmd of ["google-chrome", "chromium", "chromium-browser"]) {
      try {
        const out = execFileSync("which", [cmd], { encoding: "utf8" }).trim();
        if (out) return out;
      } catch {
        // ignore missing candidate
      }
    }
  }
  return undefined;
}

const [prefix, frames, scale = "0.5", compArg] = process.argv.slice(2);
if (!prefix || !frames) {
  console.error("Usage: node scripts/bridge-stills.mjs <outPrefix> <frame,frame,...> [scale] [compId]");
  process.exit(1);
}
fs.mkdirSync(path.dirname(path.resolve(`${prefix}0.jpg`)), { recursive: true });
const compId = compArg || process.env.BRIDGE_COMP || "BridgeShort";
const browserExecutable = findBrowser();
const chromiumOptions = { gl: process.env.REMOTION_GL || "angle" };
const serveUrl = await bundle({ entryPoint: path.resolve(process.env.BRIDGE_ENTRY || "src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({
  serveUrl,
  id: compId,
  ...(browserExecutable ? { browserExecutable } : {}),
  chromiumOptions,
});
const onBrowserLog = (l) => {
  if (l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 300));
};
for (const f of frames.split(",").map(Number)) {
  const t0 = Date.now();
  await renderStill({
    composition,
    serveUrl,
    frame: f,
    output: `${prefix}${f}.jpg`,
    imageFormat: "jpeg",
    jpegQuality: 88,
    scale: Number(scale),
    ...(browserExecutable ? { browserExecutable } : {}),
    chromiumOptions,
    timeoutInMilliseconds: 180000,
    onBrowserLog,
  });
  console.log("still", f, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
