/**
 * Global Setup — Playwright
 *
 * Performs login for each role and saves storageState
 * so tests can reuse authenticated sessions without repeating login.
 */

import { chromium, type FullConfig } from "@playwright/test";
import * as fs from "fs";
import * as path from "path";
import { AUTH_STATE_DIR, TEST_USERS } from "./fixtures/test-users";

/**
 * Playwright Global Setup
 *
 * Runs once before all tests.
 * 1. Creates a browser context
 * 2. Logs in with each test user role (admin, coordinador, profesor, etc.)
 * 3. Saves the storage state (cookies, localStorage) for each role into files
 *
 * These state files are then used by individual tests to start already logged in.
 */
async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use?.baseURL || "http://localhost:4200";

  const authDir = path.resolve(AUTH_STATE_DIR);
  if (!fs.existsSync(authDir)) {
    fs.mkdirSync(authDir, { recursive: true });
  }

  const origin = new URL(baseURL);
  if (!["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname)) {
    throw new Error("Mock setup requires a local test server.");
  }
  const browser = await chromium.launch();
  const failed: string[] = [];

  for (const [role, creds] of Object.entries(TEST_USERS)) {
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      // Never fall back to an old session from a previous build.
      fs.rmSync(path.resolve(AUTH_STATE_DIR, role + ".json"), { force: true });
      await page.route("**/api/v1/config/public", (route) => route.fulfill({
        json: { success: true, data: { themeMode: "system" } },
      }));
      await page.goto(baseURL + "/es/login", { waitUntil: "domcontentloaded", timeout: 90_000 });

      await page.fill('[data-testid="login-email-input"]', creds.email);
      await page.fill('[data-testid="login-password-input"]', creds.password);
      await page.click('[data-testid="login-submit-btn"]');

      // Esperar redirección exitosa
      await page.waitForURL(/dashboard/, { timeout: 60_000 });

      const statePath = path.resolve(`${AUTH_STATE_DIR}/${role}.json`);
      await context.storageState({ path: statePath });

      console.log(`✅ Auth state saved for role: ${role}`);
    } catch {
      failed.push(role);
    } finally {
      await context.close();
    }
  }

  await browser.close();
  if (failed.length > 0) {
    throw new Error("Mock auth setup failed for roles: " + failed.join(", "));
  }
}

export default globalSetup;
