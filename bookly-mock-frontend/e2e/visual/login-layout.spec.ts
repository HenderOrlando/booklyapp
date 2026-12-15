import { expect, test } from "../fixtures/base-test";

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test("login layout " + viewport.width, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport);
    await page.goto("/es/login", { waitUntil: "domcontentloaded" });
    const controls = ["login-email-input", "login-password-input", "login-submit-btn"];
    await expect(page.getByTestId("login-submit-btn")).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await testInfo.attach("login-" + viewport.width, {
      body: await page.screenshot({ fullPage: true, animations: "disabled" }),
      contentType: "image/png",
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(viewport.width + 1);
    let bottom = 0;
    for (const id of controls) {
      const control = page.getByTestId(id);
      await expect(control).toBeVisible();
      const box = await control.boundingBox();
      if (!box) throw new Error("Control missing: " + id);
      expect(box.width).toBeGreaterThan(0);
      expect(box.height).toBeGreaterThan(0);
      expect(box.x).toBeGreaterThanOrEqual(-1);
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
      expect(box.y + 1, id + " overlaps the previous control").toBeGreaterThanOrEqual(bottom);
      bottom = box.y + box.height;
    }
    await page.getByTestId("login-submit-btn").click({ trial: true });
  });
}
