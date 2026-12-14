import { test, expect } from "@playwright/test";

test("phone can switch to manual install from the stack bar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("radio", { name: "Pruned" })).toBeVisible();
  await page.getByRole("radio", { name: "Full node" }).click();
  await page.getByRole("button", { name: "Your stack (1)" }).click();
  await expect(page.getByText("~285 GB")).toBeInViewport();
  await page.getByRole("button", { name: "Manual", exact: true }).click();
  await page.getByRole("button", { name: "Get manual files" }).click();
  await expect(page.getByRole("tab", { name: "Docker Compose" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: "Download docker-compose.yml" })).toBeEnabled();
  await page.getByRole("tab", { name: "Bash" }).click();
  await expect(page.getByRole("tabpanel", { name: "Bash" })).toContainText("docker compose up -d");
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
});

test("search, dependencies and the default installer work together", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "Search services" }).fill("payments");
  await page.getByRole("switch", { name: "Enable MoneroPay" }).click();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  const stack = page.getByRole("complementary");
  await expect(stack.getByRole("button", { name: "Configure Monero Wallet RPC" })).toBeVisible();
  await stack.getByRole("button", { name: "Configure Monero Wallet RPC" }).click();
  await expect(page.getByRole("switch", { name: "Include Monero Wallet RPC in your stack" })).toBeDisabled();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByRole("button", { name: "Review & install" }).click();
  await expect(page.getByRole("tab", { name: "Install script" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: "Download install.sh" })).toBeEnabled();
});
