import { describe, expect, it } from "vitest";
import { generateBashPreview, generateBashScriptFile, generateEnvFile, generateScriptSummary } from "./utils";
import { generateInstallationScript } from "@/lib/script-generator";
import { generateAllServices } from "@/lib/service-generators";
import { makeFullConfig } from "@/lib/make-full-config";

describe("generateScriptSummary system packages", () => {
  it("always refreshes indexes and only upgrades when opted in", () => {
    const off = generateScriptSummary([], null, false, "");
    expect(off).toContain("Refresh package indexes");
    expect(off).not.toContain("Upgrade existing system packages");
    expect(off).not.toContain("Update system packages and install dependencies");

    const on = generateScriptSummary([], null, false, "", true);
    expect(on).toContain("Refresh package indexes");
    expect(on).toContain("Upgrade existing system packages");
    expect(on.indexOf("Refresh package indexes")).toBeLessThan(
      on.indexOf("Upgrade existing system packages")
    );
    expect(on.indexOf("Upgrade existing system packages")).toBeLessThan(
      on.indexOf("Install Docker (skipped if already installed)")
    );
  });

  it("mentions overwrite, disk space, and access URLs", () => {
    const steps = generateScriptSummary([], null, false, "");
    expect(steps).toContain(
      "Ask before overwriting docker-compose.yml and .env if they already exist"
    );
    expect(steps).toContain("Check free disk space for the blockchain");
    expect(steps).toContain("Print container status and access URLs");
    expect(
      steps.indexOf("Install Docker (skipped if already installed)")
    ).toBeLessThan(
      steps.indexOf(
        "Ask before overwriting docker-compose.yml and .env if they already exist"
      )
    );
  });
});

describe("generateBashPreview system packages", () => {
  const checked = (config = makeFullConfig()) =>
    Object.values(generateAllServices(config)).filter(
      (service) => service.checked !== false && service.checked !== "none"
    );

  it("starts the stack even if no service has setup commands", () => {
    const preview = generateBashPreview(checked(), false);
    expect(preview).toBe("docker compose up -d && docker compose ps\n");
    expect(generateBashScriptFile(checked())).toBe("");
  });

  it("shows the apt and dnf upgrade when opted in, without inlining them as service bash", () => {
    const preview = generateBashPreview(checked(), true);
    expect(preview).toContain("# Upgrade existing system packages");
    expect(preview).toContain("DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=l");
    expect(preview).toContain("apt-get upgrade -y");
    expect(preview).toContain("dnf upgrade -y");
    expect(generateBashScriptFile(checked())).toBe("");

    const script = generateInstallationScript(
      "services: {}\n",
      generateBashScriptFile(checked()),
      undefined,
      false,
      "",
      true
    );
    expect(script).toContain("DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=l");
    expect(script).toContain("dnf upgrade -y");
    expect(script.match(/apt-get upgrade/g)?.length).toBe(1);
  });

  it("puts the host upgrade above service setup commands", () => {
    const preview = generateBashPreview(
      checked(makeFullConfig({ services: { isMonitoring: true } })),
      true
    );
    expect(preview.indexOf("Upgrade existing system packages")).toBeLessThan(
      preview.indexOf("Set up monitoring configuration")
    );
    expect(preview).toContain('INSTALL_DIR="$PWD"');
    expect(preview.indexOf('cd "$INSTALL_DIR"')).toBeLessThan(preview.indexOf("docker compose up"));
  });
});


describe("container runtime selection", () => {
  const checked = () =>
    Object.values(generateAllServices(makeFullConfig())).filter(
      (service) => service.checked !== false && service.checked !== "none"
    );

  it("writes the selected runtime socket into .env", () => {
    expect(generateEnvFile([], "docker")).toContain(
      "MONERO_SUITE_CONTAINER_SOCKET=/var/run/docker.sock"
    );
    expect(generateEnvFile([], "podman")).toContain(
      "MONERO_SUITE_CONTAINER_SOCKET=/run/podman/podman.sock"
    );
  });

  it("renders runtime-specific manual commands and summary", () => {
    expect(generateBashPreview(checked(), false, "podman")).toBe(
      "podman compose up -d && podman compose ps\n"
    );
    const summary = generateScriptSummary([], null, false, "", false, "podman");
    expect(summary).toContain("Install Podman (skipped if already installed)");
    expect(summary).not.toContain("Install Docker (skipped if already installed)");
  });
});
