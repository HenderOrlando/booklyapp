import { expect, test } from "@playwright/test";

// No fixture, test accounts, route interception or write access in this suite.
test("login and public configuration come from the QA service", async ({ page, request }) => {
  expect(process.env.PLAYWRIGHT_DATA_MODE).toBe("serve");
  const gateway = new URL(process.env.NEXT_PUBLIC_API_GATEWAY_URL ?? "");
  expect(gateway.protocol).toBe("https:");
  expect(gateway.username + gateway.password).toBe("");
  const path = "/api/v1/config/public";
  const upstream = await request.get(new URL(path, gateway).href, { maxRedirects: 0 });
  expect(upstream.status(), "QA gateway public config").toBe(200);
  const reference = await upstream.json();
  expect(reference.success).toBe(true);
  expect(reference.data.themeMode).toMatch(/^(light|dark|system)$/);

  const proxied = await request.get(path, { maxRedirects: 0 });
  expect(proxied.status(), "Next.js proxy to the QA gateway").toBe(200);
  const result = await proxied.json();
  expect(result.success).toBe(true);
  expect(result.data.themeMode).toBe(reference.data.themeMode);
  await page.goto("/es/login", { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("login-server-credentials-hint")).toBeVisible();
  await expect(page.getByTestId("login-mock-credentials")).toHaveCount(0);
  await expect(page.getByTestId("login-submit-btn")).toBeEnabled();
});
