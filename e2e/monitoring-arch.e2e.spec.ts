import { test, expect, type Page } from "@playwright/test";

const MONITORING_IMAGES = [
  "grafana/grafana:latest",
  "prom/prometheus:latest",
  "lalanza808/exporter:1.0.0",
  "lalanza808/nodemapper:1.0.4",
];

async function composeYaml(page: Page): Promise<string> {
  await page.getByRole("button", { name: "Preview files" }).click();
  const tab = page.getByRole("tab", { name: /Docker Compose/i });
  await expect(tab).toHaveAttribute("aria-selected", "true");
  const yaml = await page
    .getByRole("tabpanel", { name: /Docker Compose/i })
    .locator("code")
    .allInnerTexts();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  return yaml.join("\n");
}

test.describe("monitoring architecture", () => {
  test("ARM64 shows Enable Monitoring and emits the stack in compose", async ({
    page,
  }) => {
    await page.goto("/?architecture=linux%2Farm64");
    await expect(page.getByRole("radio", { name: /ARM64/ })).toBeChecked();

    await expect(page.getByText(/only available on/i)).toHaveCount(0);
    await expect(page.getByLabel("Enable Monitoring")).toBeVisible();

    await page.getByLabel("Enable Monitoring").click();
    await page.getByRole("button", { name: "Done" }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
    const yaml = await composeYaml(page);
    for (const image of MONITORING_IMAGES) {
      expect(yaml, `ARM compose should include ${image}`).toContain(image);
    }
    expect(yaml).not.toContain("metal3d/xmrig");
  });

  test("ARM64 canned isMonitoring=true includes monitoring images", async ({
    page,
  }) => {
    await page.goto(
      "/?architecture=linux%2Farm64&isMonitoring=true&p2PoolMode=none&miningMode=none",
    );
    await expect(page.getByRole("radio", { name: /ARM64/ })).toBeChecked();

    const yaml = await composeYaml(page);
    expect(yaml).toContain("grafana/grafana:latest");
    expect(yaml).toContain("prom/prometheus:latest");
    expect(yaml).toContain("lalanza808/exporter:1.0.0");
    expect(yaml).toContain("lalanza808/nodemapper:1.0.4");
  });

  test("switching from AMD64 to ARM64 keeps monitoring and drops XMRig", async ({
    page,
  }) => {
    await page.goto(
      "/?architecture=linux%2Famd64&isMonitoring=true&p2PoolMode=full&miningMode=xmrig",
    );
    await expect(page.getByRole("radio", { name: /Intel \/ AMD/ })).toBeChecked();

    let yaml = await composeYaml(page);
    expect(yaml).toContain("grafana/grafana:latest");
    expect(yaml).toContain("metal3d/xmrig");

    await page.getByRole("radio", { name: /ARM64/ }).click();
    await expect(page.getByRole("radio", { name: /ARM64/ })).toBeChecked();

    yaml = await composeYaml(page);
    expect(yaml).toContain("grafana/grafana:latest");
    expect(yaml).toContain("prom/prometheus:latest");
    expect(yaml).not.toContain("metal3d/xmrig");
  });

  test("AMD64 still offers monitoring and XMRig", async ({ page }) => {
    await page.goto("/?architecture=linux%2Famd64&p2PoolMode=full");
    await expect(page.getByRole("radio", { name: /Intel \/ AMD/ })).toBeChecked();

    await expect(page.getByLabel("Enable Monitoring")).toBeVisible();

    await page.getByRole("button", { name: "P2Pool", exact: true }).click();
    await expect(page.getByRole("radio", { name: /XMRig/i })).toBeEnabled();
  });

  test("ARM64 still disables XMRig", async ({ page }) => {
    await page.goto("/?architecture=linux%2Farm64&p2PoolMode=full");
    await expect(page.getByRole("radio", { name: /ARM64/ })).toBeChecked();

    await page.getByRole("button", { name: "P2Pool", exact: true }).click();
    await expect(page.getByRole("radio", { name: /XMRig/i })).toBeDisabled();
  });

  test("mobile ARM64 still shows Enable Monitoring", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/?architecture=linux%2Farm64");
    await expect(page.getByRole("radio", { name: /ARM64/ })).toBeChecked();

    await expect(page.getByLabel("Enable Monitoring")).toBeVisible();
  });
});
