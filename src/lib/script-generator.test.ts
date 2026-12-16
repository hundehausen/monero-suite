import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  CUPRATE_BASH_COMMANDS,
  generateInstallationScript,
  generateInstallationScriptPhases,
  installScriptHintsFromConfig,
  MONITORING_BASH_COMMANDS,
} from "./script-generator";
import { generateBashScriptFile, getFirewallPorts } from "@/app/utils";
import { generateAllServices } from "./service-generators";
import { makeFullConfig } from "./make-full-config";

function sampleScript() {
  return generateInstallationScript(
    "services: {}\n",
    "",
    undefined,
    false,
    ""
  );
}

describe("generateInstallationScript spinner escapes", () => {
  it("emits printable \\\\r and \\\\033 for bash printf (not raw control bytes)", () => {
    const script = sampleScript();

    // Source must contain backslash-r as two characters
    expect(script).toContain("\\r");
    // Source must contain bash octal ESC escape
    expect(script).toContain("\\033[2K");

    // Must NOT contain raw CR (0x0D) or raw ESC (0x1B) in the spinner clear line
    expect(script.includes("\r")).toBe(false);
    expect(script.includes("\x1b")).toBe(false);
  });
});

describe("generateInstallationScript docker compose", () => {
  it("summarizes the services from the embedded Compose file", () => {
    const script = generateInstallationScript(
      "services:\n  monerod: {}\n  grafana: {}\n  tor: {}\n", ""
    );
    expect(script).toContain("INSTALL_SERVICES='monerod, grafana, tor'");
  });

  it("runs compose via $SUDO in the foreground, pull warn, up fatal", () => {
    const script = sampleScript();

    expect(script).toContain("run_compose pull");
    expect(script).not.toContain("run_cmd $SUDO docker compose pull");
    expect(script).toContain("PULL_FAILED=true");

    expect(script).toContain("run_compose up -d");
    expect(script).not.toContain("--wait");
    expect(script).toContain('sleep "${STARTUP_SETTLE_SECONDS:-5}"');
    expect(script).toContain(
      "run_compose ps -q --status restarting --status exited --status dead"
    );
    expect(script).toContain('$SUDO docker compose --progress quiet "$@" </dev/null');
    expect(script).not.toContain("run_cmd $SUDO docker compose up -d");
    expect(script).toContain("print_next_steps");

    expect(script).toContain("Monero Suite installation completed.");
    expect(script).toContain("Monero Suite installation completed with warnings.");
  });
});

describe("monitoring setup output", () => {
  function runMonitoring(verbose: boolean, fail = false) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "monitoring-output-"));
    try {
      const config = makeFullConfig({ services: { isMonitoring: true } });
      const commands = generateBashScriptFile(
        Object.values(generateAllServices(config)).filter((s) => s.checked === true)
      );
      const script = generateInstallationScript("services: {}", commands);
      const body = `
${script.slice(0, script.indexOf("# Main execution"))}
GREEN=; NC=; RED=; YELLOW=; BLUE=; GRAY=; MONERO_ORANGE=
VERBOSE=${verbose}
INSTALL_DIR='${dir}'
INSTALL_HOME='${dir}'
IS_PRUNED_NODE=false
FULL_DISK_GB=0
BLOCKCHAIN_PATH='${dir}'
CMD_LOG='${dir}/command.log'
confirm_overwrite_install_dir() { :; }
warn_disk_space() { :; }
selinux_is_enforcing() { return 1; }
curl() {
    printf '%s\\n' "$*" >> '${dir}/downloads'
    if [ "$3" = monitoring/grafana/grafana.ini ] && [ '${fail}' = true ]; then
        echo 'Grafana download failed' >&2
        return 22
    fi
    printf 'downloaded\\n' > "$3"
}
${script.slice(script.indexOf("# Function to setup Monero Suite"), script.indexOf("# Configure firewall"))}
}
setup_monero_suite
`;
      const result = spawnSync("bash", ["-c", body], { encoding: "utf8" });
      return {
        status: result.status,
        output: result.stdout + result.stderr,
        downloads: fs.readFileSync(path.join(dir, "downloads"), "utf8").trim().split("\n"),
      };
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }

  it("collapses successful setup in quiet mode and shows individual steps in verbose mode", () => {
    const quiet = runMonitoring(false);
    const verbose = runMonitoring(true);
    for (const result of [quiet, verbose]) {
      expect(result.status, result.output).toBe(0);
      expect(result.downloads).toHaveLength(5);
      expect(result.output).toContain("[✓] Configuring Grafana and Prometheus");
    }
    expect(quiet.output).not.toContain("Downloading dashboards/");
    expect(quiet.output).not.toContain("Creating directories");
    expect(verbose.output).toContain("Downloading dashboards/node_stats.json");
    expect(verbose.output).toContain("Downloading datasources/all.yaml");
  });

  it("stops at a failed download and reveals its file and error in quiet mode", () => {
    const result = runMonitoring(false, true);
    expect(result.status, result.output).toBe(1);
    expect(result.downloads).toHaveLength(2);
    expect(result.output).toContain("Downloading grafana/grafana.ini");
    expect(result.output).toContain("Grafana download failed");
    expect(result.output).not.toContain("[✓] Configuring Grafana and Prometheus");
  });
});

describe("generateInstallationScript SELinux bind mounts", () => {
  it("relabels host binds on enforcing hosts and leaves the embedded compose unlabeled", () => {
    const script = generateInstallationScript(
      "      - ./monitoring/prometheus/config.yaml:/etc/prometheus/config.yaml:ro\n",
      "",
      undefined,
      false,
      ""
    );

    expect(script).toContain("selinux_is_enforcing");
    expect(script).toContain("add_selinux_z_to_bind_mounts");
    expect(script).toContain("Labeling host bind mounts for SELinux");
    expect(script).toContain(
      "./monitoring/prometheus/config.yaml:/etc/prometheus/config.yaml:ro\n"
    );
    expect(script).not.toContain(
      "./monitoring/prometheus/config.yaml:/etc/prometheus/config.yaml:ro,z"
    );
  });
});

describe("generateInstallationScript privileges and install dir", () => {
  it("authenticates sudo on a TTY and detaches run_cmd from stdin", () => {
    const script = sampleScript();

    expect(script).toContain("$SUDO -n true");
    expect(script).toContain("$SUDO -v");
    expect(script).toContain('SUDO_TTY:-/dev/tty');
    expect(script).toContain("</dev/null");
    expect(script).toContain("check_privileges");
    expect(script).toContain("resolve_install_dir");
  });

  it("expands ~/ bind-mount sources using INSTALL_HOME, not SUDO_USER", () => {
    const script = sampleScript();

    expect(script).toContain("INSTALL_HOME");
    expect(script).toContain("INSTALL_DIR");
    expect(script).toMatch(/id -un/);
    expect(script).toMatch(/getent passwd/);
    expect(script).toMatch(/sed /);
    expect(script).toContain('cd "$INSTALL_DIR"');
    expect(script).not.toMatch(/getent passwd "\$\{SUDO_USER/);
  });

  it("points monitoring and cuprate setup at INSTALL_DIR", () => {
    expect(MONITORING_BASH_COMMANDS).toContain('cd "$INSTALL_DIR"');
    expect(MONITORING_BASH_COMMANDS).not.toContain("cd ~/monero-suite");
    expect(CUPRATE_BASH_COMMANDS).toContain('cd "$INSTALL_DIR"');
    expect(CUPRATE_BASH_COMMANDS).not.toContain("cd ~/monero-suite");

    const script = generateInstallationScript(
      "services: {}\n",
      MONITORING_BASH_COMMANDS + CUPRATE_BASH_COMMANDS
    );
    expect(script).toContain('cd "$INSTALL_DIR"');
    expect(script).not.toContain("cd ~/monero-suite");
    const bashN = spawnSync("bash", ["-n"], { input: script, encoding: "utf8" });
    expect(bashN.status, bashN.stderr || bashN.stdout).toBe(0);
  });
});

describe("generateInstallationScript system package upgrade", () => {
  it("refreshes indexes only by default and does not run pkg_upgrade", () => {
    const script = sampleScript();

    expect(script).toContain('UPGRADE_SYSTEM_PACKAGES="false"');
    expect(script).toContain("$SUDO apt-get update ;;");
    expect(script).toContain("$SUDO dnf makecache ;;");
    expect(script).toContain("$SUDO yum makecache ;;");
    expect(script).not.toMatch(/apt-get update && .*apt-get upgrade/);
    expect(script).toContain('show_spinner $! "Refreshing package indexes"');
    expect(script).toContain('if [ "$UPGRADE_SYSTEM_PACKAGES" = "true" ]; then');
    expect(script).toContain("run_cmd pkg_upgrade &");
  });

  it("emits a noninteractive distro upgrade when upgradeSystemPackages is on", () => {
    const script = generateInstallationScript(
      "services: {}\n",
      "",
      undefined,
      false,
      "",
      true
    );

    expect(script).toContain('UPGRADE_SYSTEM_PACKAGES="true"');
    expect(script).toContain("DEBIAN_FRONTEND=noninteractive");
    expect(script).toContain("NEEDRESTART_MODE=l");
    expect(script).toContain("Dpkg::Options::=--force-confold");
    expect(script).toContain("$SUDO dnf upgrade -y ;;");
    expect(script).toContain('show_spinner $! "Upgrading existing packages"');
  });
});

describe("generateInstallationScript firewall", () => {
  function exposedScript() {
    return generateInstallationScript(
      "services: {}\n",
      "",
      undefined,
      true,
      "80/tcp 443/tcp"
    );
  }

  it("detects SSH ports without defaulting to 22 or prompting", () => {
    const script = exposedScript();

    expect(script).toContain("detect_ssh_ports");
    expect(script).toContain("SSH_PORTS");
    expect(script).not.toContain("${ssh_port:-22}");
    expect(script).not.toContain("Detected SSH on port");
    expect(script).not.toContain("read -r -p");
    expect(script).toContain("SSH port could not be confirmed");
    expect(script).toContain("Skipping host firewall enable");
    expect(script).not.toContain("DEFAULT_FORWARD_POLICY");
    expect(script).toContain('NETWORK_MODE="exposed"');
    expect(script).toContain('FIREWALL_PORTS="80/tcp 443/tcp"');
    expect(script).toContain("setup_firewall $FIREWALL_PORTS");
  });

  it("allows SSH before default deny and before ufw enable", () => {
    const script = exposedScript();

    const allowSsh = script.indexOf("Allowing SSH on port");
    const deny = script.indexOf("ufw default deny incoming");
    const enable = script.indexOf("ufw --force enable");
    const rollback = script.indexOf("disabling ufw to avoid lockout");

    expect(allowSsh).toBeGreaterThan(-1);
    expect(deny).toBeGreaterThan(allowSsh);
    expect(enable).toBeGreaterThan(deny);
    expect(rollback).toBeGreaterThan(enable);
  });

  it.each([
    ["local", false, "auto", "skipped"],
    ["local", true, "auto", "skipped"],
    ["exposed", false, "auto", "SSH"],
    ["exposed", true, "auto", "SSH 18085/tcp 18089/tcp"],
    ["exposed", true, "off", "skipped"],
    ["local", true, "on", "SSH 18085/tcp 18089/tcp"],
    ["local", false, "on", "SSH"],
  ] as const)("runs the selected rules for %s public=%s firewall=%s", (networkMode, isMoneroPublicNode, firewallMode, expected) => {
    const config = makeFullConfig({
      networkMode, firewallMode, monerod: { isMoneroPublicNode, p2pBindPort: "18085" },
    });
    const services = Object.values(generateAllServices(config)).filter(
      (service) => service.checked !== false && service.checked !== "none"
    );
    const script = generateInstallationScript(
      "services: {}", "", undefined, networkMode === "exposed",
      getFirewallPorts(services), false, installScriptHintsFromConfig(config)
    );
    const result = spawnSync("bash", ["-eu"], { encoding: "utf8", input: `
${script.match(/^(?:CONFIGURE_FIREWALL|FIREWALL_PORTS)=.*$/gm)?.join("\n")}
rules=skipped
setup_firewall() { rules="SSH $*"; }
${script.slice(script.indexOf("# Configure firewall"), script.indexOf('section "Starting Services"'))}
echo "$rules"
` });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout.trim()).toBe(expected);
  });

  it("emits bash that parses (bash -n)", () => {
    const script = exposedScript();
    const bashN = spawnSync("bash", ["-n"], { input: script, encoding: "utf8" });
    expect(bashN.status, bashN.stderr || bashN.stdout).toBe(0);
  });
});

describe("generateInstallationScriptPhases", () => {
  const phasesWith = (env?: string, bash = "") =>
    generateInstallationScriptPhases("services: {}\n", bash, env, true, "443/tcp");

  it("joins back to the same script generateInstallationScript returns", () => {
    const args = [
      "services: {}\n",
      MONITORING_BASH_COMMANDS,
      "KEY=value\n",
      true,
      "443/tcp",
      true,
    ] as const;
    const script = generateInstallationScript(...args);
    const joined = generateInstallationScriptPhases(...args)
      .map((phase) => phase.code)
      .join("");
    expect(joined).toBe(script);
  });

  it("splits a plain script into helpers, checks, compose and start", () => {
    expect(phasesWith().map((phase) => phase.id)).toEqual([
      "helpers",
      "system",
      "compose",
      "start",
    ]);
  });

  it("adds .env and service phases only when they have content", () => {
    expect(phasesWith("KEY=value\n").map((phase) => phase.id)).toContain("env");
    expect(phasesWith(undefined, MONITORING_BASH_COMMANDS).map((p) => p.id)).toContain(
      "services"
    );
  });

  it("puts each part of the script in its own phase", () => {
    const phases = phasesWith("GF_SECURITY_ADMIN_PASSWORD=secret\n", CUPRATE_BASH_COMMANDS);
    const byId = Object.fromEntries(phases.map((phase) => [phase.id, phase.code]));
    expect(byId.helpers).not.toContain("# Main execution");
    expect(byId.system).toContain("install_runtime");
    expect(byId.compose).toContain("MONERO_COMPOSE_EOF");
    expect(byId.env).toContain("GF_SECURITY_ADMIN_PASSWORD=secret");
    expect(byId.services).toContain("Cuprated.toml");
    expect(byId.start).toContain("setup_firewall");
    expect(byId.start).toContain("print_next_steps");
  });

  it("keeps $ sequences in the Compose file and .env unchanged", () => {
    const phases = generateInstallationScriptPhases(
      "services:\n  monerod:\n    command:\n      - --rpc-login=user:pa$$word\n",
      "",
      "PW=pa$&x\n"
    );
    const byId = Object.fromEntries(phases.map((phase) => [phase.id, phase.code]));
    expect(byId.compose).toContain("--rpc-login=user:pa$$word");
    expect(byId.compose).not.toContain("COMPOSE_CONTENT");
    expect(byId.env).toContain("PW=pa$&x");
  });
});


describe("generateInstallationScript container runtime", () => {
  it("defaults to Docker when no runtime hint is supplied", () => {
    const script = sampleScript();
    expect(script).toContain('CONTAINER_RUNTIME="docker"');
    expect(script).not.toContain("CONTAINER_RUNTIME_PLACEHOLDER");
  });

  it("renders the Podman installer, socket service, and graph root probe", () => {
    const config = makeFullConfig({ containerRuntime: "podman" });
    const script = generateInstallationScript(
      "services: {}\n",
      "",
      "MONERO_SUITE_CONTAINER_SOCKET=/run/podman/podman.sock\n",
      false,
      "",
      false,
      installScriptHintsFromConfig(config)
    );
    expect(script).toContain('CONTAINER_RUNTIME="podman"');
    expect(script).toContain("install_runtime");
    expect(script).toContain("pkg_install podman podman-compose");
    expect(script).toContain("systemctl enable --now podman.socket");
    expect(script).toContain("{{.Store.GraphRoot}}");
    expect(script).toContain("$SUDO podman compose");
    expect(script).toContain("MONERO_SUITE_CONTAINER_SOCKET=/run/podman/podman.sock");
    expect(script).not.toContain("CONTAINER_RUNTIME_PLACEHOLDER");
  });
});
