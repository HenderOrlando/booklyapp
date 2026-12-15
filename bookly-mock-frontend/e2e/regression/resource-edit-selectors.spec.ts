import { expect, test } from "../fixtures/base-test";
import { authStatePath } from "../fixtures/test-users";
import { gotoWithLocale, waitForPageReady } from "../helpers/navigation.helper";

test.describe("Resources Edit selectors regression", () => {
  test.describe.configure({ mode: "serial" });
  test.use({ storageState: authStatePath("admin") });

  const goToEditFromDetail = async (page: import("@playwright/test").Page) => {
    const editAction = page
      .locator("a[href*='editar'], button")
      .filter({ hasText: /editar/i })
      .first();

    await expect(editAction).toBeVisible({ timeout: 10000 });
    await editAction.click();
    await expect(page).toHaveURL(/\/es\/recursos\/res_001\/editar$/, {
      timeout: 10000,
    });
    await waitForPageReady(page);
  };

  test("persists single program selection after saving", async ({ page }) => {
    await gotoWithLocale(page, "/recursos/res_001/editar");
    await waitForPageReady(page);

    await page.getByRole("tab", { name: /programas/i }).click();

    await page.getByRole("button", { name: "Limpiar", exact: true }).click();

    const selectedCount = page.getByText(/^\d+ programas seleccionados$/);
    await expect(selectedCount).toContainText("0 programas seleccionados");

    const firstProgram = page.locator("#program-prog_001");
    const secondProgram = page.locator("#program-prog_002");

    await expect(firstProgram).not.toBeChecked();
    await expect(secondProgram).not.toBeChecked();

    await firstProgram.click();

    await expect(firstProgram).toBeChecked();
    await expect(secondProgram).not.toBeChecked();
    await expect(selectedCount).toContainText("1 programas seleccionados");

    await page.getByRole("button", { name: "Guardar Cambios", exact: true }).click();

    await expect(
      page.getByText(/recurso actualizado exitosamente/i),
    ).toBeVisible({ timeout: 10000 });
    await expect(page).toHaveURL(/\/es\/recursos\/res_001$/, {
      timeout: 10000,
    });

    await goToEditFromDetail(page);
    await page.getByRole("tab", { name: /programas/i }).click();

    await expect(
      page.locator("#program-prog_001"),
    ).toBeChecked();
    await expect(
      page.locator("#program-prog_002"),
    ).not.toBeChecked();
    await expect(
      page.getByText(/^\d+ programas seleccionados$/),
    ).toContainText("1 programas seleccionados");
  });

  test("creates a new characteristic in UI and persists it only after save", async ({
    page,
  }) => {
    const newCharacteristic = `Mesa interactiva ${Date.now()}`;
    const selected = page.getByTestId("resource-characteristics-selected");

    await gotoWithLocale(page, "/recursos/res_001/editar");
    await waitForPageReady(page);

    await page.getByRole("tab", { name: /características/i }).click();

    const searchInput = page.getByPlaceholder("Buscar o crear característica...");
    await searchInput.fill(newCharacteristic);

    await page.getByTestId("resource-characteristics-options")
      .getByRole("button", { name: 'Crear "' + newCharacteristic + '"', exact: true })
      .click();

    await expect(selected.getByText(newCharacteristic, { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Guardar Cambios", exact: true }).click();

    await expect(
      page.getByText(/recurso actualizado exitosamente/i),
    ).toBeVisible({ timeout: 10000 });
    await expect(page).toHaveURL(/\/es\/recursos\/res_001$/, {
      timeout: 10000,
    });

    await goToEditFromDetail(page);
    await page.getByRole("tab", { name: /características/i }).click();

    await expect(selected.getByText(newCharacteristic, { exact: true })).toBeVisible();
  });
});
