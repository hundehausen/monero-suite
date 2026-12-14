import { test, expect } from "@playwright/test";

for (const width of [390, 1100, 1440]) {
  test(`advanced settings persist after closing at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    await page.goto("/");
    const open = page.getByRole("button", { name: "Advanced Configuration" });
    await open.click();
    const dialog = page.getByRole("dialog", { name: "Advanced node settings" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("switch", { name: /Disable Logging/ }).click();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/moneroNodeNoLogs=true/);
    await open.click();
    await expect(dialog.getByRole("switch", { name: /Disable Logging/ })).toBeChecked();
  });
}
