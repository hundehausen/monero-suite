import { test, expect } from "@playwright/test";

test("Podman selector generates Podman-specific files and install script", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/?containerRuntime=podman&isMonitoring=true&isPortainer=true");

  await expect(page.getByRole("radio", { name: /Podman/ })).toBeChecked();
  await page.getByRole("button", { name: "Review & install" }).click();

  await page.getByRole("tab", { name: /^Compose$/i }).click();
  const panel = page.getByRole("tabpanel", { name: /^Compose$/i });
  await expect(panel).toContainText("MONERO_SUITE_CONTAINER_SOCKET");
  await expect(panel).toContainText("org.monerosuite.project");
  await expect(panel).toContainText("--ban-list=/home/monero/ban_list.txt");

  await page.getByRole("tab", { name: ".env" }).click();
  await expect(page.getByRole("tabpanel", { name: ".env" })).toContainText(
    "MONERO_SUITE_CONTAINER_SOCKET=/run/podman/podman.sock"
  );

  await page.getByRole("tab", { name: "Bash" }).click();
  await expect(page.getByRole("tabpanel", { name: "Bash" })).toContainText(
    "podman compose up -d"
  );

  await page.getByRole("tab", { name: "Install script" }).click();
  const installPanel = page.getByRole("tabpanel", { name: "Install script" });
  await expect(installPanel).toContainText("installer sets up Podman");
  await page.getByRole("button", { name: "Expand all" }).click();
  await expect(installPanel).toContainText('CONTAINER_RUNTIME="podman"');
  await expect(installPanel).toContainText("podman-compose");
  await expect(installPanel).toContainText("podman.socket");
  await expect(installPanel).toContainText("$SUDO podman compose");
});
