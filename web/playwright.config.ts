import { existsSync } from "node:fs";
import path from "node:path";
import { chromium, defineConfig } from "@playwright/test";

const rootDir = path.resolve(import.meta.dirname, "..");
const venvPython = path.join(
  rootDir,
  ".venv",
  process.platform === "win32" ? "Scripts" : "bin",
  process.platform === "win32" ? "python.exe" : "python",
);
const pythonCmd = existsSync(venvPython) ? `"${venvPython}"` : "python";

const hasBundledChromium = existsSync(chromium.executablePath());
const useOptions = hasBundledChromium
  ? {}
  : {
      channel: existsSync("C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe")
        ? ("chrome" as const)
        : ("msedge" as const),
    };

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:8010",
    headless: true,
    ...useOptions,
  },
  webServer: {
    command: `${pythonCmd} -m uvicorn app.main:app --host 127.0.0.1 --port 8010`,
    cwd: rootDir,
    url: "http://127.0.0.1:8010/health",
    reuseExistingServer: !process.env.CI,
    timeout: 20_000,
  },
});
