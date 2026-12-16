import { isMap, isScalar, parseDocument } from "yaml";
import {
  APT_UPGRADE_BIN,
  APT_UPGRADE_ENV,
  COMPLETION_TEMPLATE,
  DNF_UPGRADE_BIN,
  INSTALLER_TEMPLATE,
  ENV_FILE_TEMPLATE,
  SETUP_TEMPLATE,
} from "./bash-templates";
import {
  bashSingleQuote,
  emptyInstallScriptHints,
  FULL_NODE_DISK_GB,
  PRUNED_NODE_DISK_GB,
  renderAccessUrlEchoes,
  renderSecretWarningEchoes,
  type InstallScriptHints,
} from "./install-next-steps";

export type { InstallScriptHints } from "./install-next-steps";
export {
  emptyInstallScriptHints,
  installScriptHintsFromConfig,
} from "./install-next-steps";

export const MONITORING_BASH_COMMANDS = `
# Set up monitoring configuration
cd "$INSTALL_DIR"
mkdir -p monitoring/grafana/dashboards monitoring/grafana/provisioning/{dashboards,datasources,plugins,alerting} monitoring/prometheus
# Download Prometheus and Grafana configs
curl -fsSL -o monitoring/prometheus/config.yaml https://raw.githubusercontent.com/lalanza808/docker-monero-node/master/files/prometheus/config.yaml
curl -fsSL -o monitoring/grafana/grafana.ini https://raw.githubusercontent.com/lalanza808/docker-monero-node/master/files/grafana/grafana.ini
# Download Grafana dashboards and provisioning
curl -fsSL -o monitoring/grafana/dashboards/node_stats.json https://raw.githubusercontent.com/lalanza808/docker-monero-node/master/files/grafana/dashboards/node_stats.json
curl -fsSL -o monitoring/grafana/provisioning/dashboards/all.yaml https://raw.githubusercontent.com/lalanza808/docker-monero-node/master/files/grafana/provisioning/dashboards/all.yaml
curl -fsSL -o monitoring/grafana/provisioning/datasources/all.yaml https://raw.githubusercontent.com/lalanza808/docker-monero-node/master/files/grafana/provisioning/datasources/all.yaml`;

export const CUPRATE_BASH_COMMANDS = `
# Set up Cuprate configuration
cd "$INSTALL_DIR"
mkdir -p cuprate
# Download Cuprated.toml (enables restricted RPC on 0.0.0.0:18089, required for the healthcheck)
curl -fsSL -o cuprate/Cuprated.toml https://raw.githubusercontent.com/hundehausen/cuprate-docker/main/config/Cuprated.toml`;

export const SYSTEM_PACKAGE_UPGRADE_BASH = `
# Upgrade existing system packages
if command -v apt-get >/dev/null; then
  ${APT_UPGRADE_ENV} ${APT_UPGRADE_BIN}
elif command -v dnf >/dev/null; then
  ${DNF_UPGRADE_BIN}
fi`;

function getSpinnerMessage(cmd: string, fallback: string): string {
  // Extract filepath from curl -o <path> for a meaningful message
  const curlMatch = cmd.match(/curl\s.*-o\s+(\S+)/);
  if (curlMatch) {
    const filepath = curlMatch[1];
    const parts = filepath.split("/");
    const filename = parts.pop() || filepath;
    const parent = parts.pop();
    // Include parent dir for context (e.g. "dashboards/all.yaml" vs "datasources/all.yaml")
    const label = parent ? `${parent}/${filename}` : filename;
    return `Downloading ${label}`;
  }

  // Extract package names from pkg_install
  const pkgMatch = cmd.match(/^pkg_install\s+(.+)$/);
  if (pkgMatch) {
    return `Installing packages: ${pkgMatch[1]}`;
  }

  if (cmd.startsWith("pkg_update")) {
    return "Refreshing package indexes";
  }

  if (cmd.startsWith("pkg_upgrade")) {
    return "Upgrading existing packages";
  }

  // mkdir
  if (cmd.startsWith("mkdir")) {
    return "Creating directories";
  }

  return fallback;
}

function processIndividualCommands(commands: string): string {
  let currentDescription = "Running service configuration";
  const lines = commands.split("\n").filter((cmd) => cmd.trim());

  return lines
    .map((cmd) => {
      if (cmd.startsWith("#")) {
        currentDescription = cmd.replace(/^#\s*/, "");
        return `\n    ${cmd}`;
      }

      // cd must run in the foreground — backgrounding it in a subshell has no effect
      if (cmd.startsWith("cd ")) {
        return `\n    ${cmd}`;
      }

      const message = getSpinnerMessage(cmd, currentDescription);

      return `
    run_cmd ${cmd} &
    show_spinner $! "${message}"`;
    })
    .join("");
}

function processCustomCommands(commands: string): string {
  const monitoringSteps = MONITORING_BASH_COMMANDS.trim()
    .split("\n")
    .filter((cmd) => !cmd.startsWith("#"))
    .map((cmd) => {
      const label = cmd.startsWith("cd ")
        ? ""
        : `        printf '%s\\n' ${bashSingleQuote(getSpinnerMessage(cmd, "Configuring monitoring"))}\n`;
      return `${label}        ${cmd} || return $?`;
    })
    .join("\n");

  return commands
    .split(MONITORING_BASH_COMMANDS)
    .map(processIndividualCommands)
    .join(`
    configure_monitoring() {
${monitoringSteps}
    }
    run_cmd configure_monitoring &
    show_spinner $! "Configuring Grafana and Prometheus"
`);
}

export type InstallScriptPhase = {
  id: string;
  title: string;
  description: string;
  code: string;
};

/** Lines a phase shows once the code block trims its leading and trailing blank lines. */
export function installScriptPhaseLines(phase: InstallScriptPhase): number {
  return phase.code.replace(/^\n+|\n+$/g, "").split("\n").length;
}

const MAIN_EXECUTION_MARKER = "# Main execution\n";

/**
 * Assembles the install script as ordered phases for the review UI. The
 * phases are a pure split of the script: joining their code reproduces
 * generateInstallationScript byte for byte.
 */
export function generateInstallationScriptPhases(
  composeYaml: string,
  customBashCommands: string,
  envContent?: string,
  isExposed = false,
  firewallPorts = "",
  upgradeSystemPackages = false,
  hints: InstallScriptHints = emptyInstallScriptHints(isExposed)
): InstallScriptPhase[] {
  const services = parseDocument(composeYaml).get("services");
  const serviceNames = isMap(services)
    ? services.items.flatMap(({ key }) =>
        isScalar(key) && typeof key.value === "string" ? [key.value] : []
      )
    : [];
  const { configureFirewall } = hints;
  const runtime = hints.containerRuntime;
  const preamble = INSTALLER_TEMPLATE.replace(
    "${CONTAINER_RUNTIME_PLACEHOLDER}",
    runtime
  ).replace(
    "${NETWORK_MODE_PLACEHOLDER}",
    isExposed ? "exposed" : "local"
  )
    .replace("${INSTALL_SERVICES_PLACEHOLDER}", bashSingleQuote(serviceNames.join(", ")))
    .replace("${CONFIGURE_FIREWALL_PLACEHOLDER}", String(configureFirewall))
    .replace("${FIREWALL_PORTS_PLACEHOLDER}", configureFirewall ? firewallPorts : "")
    .replace(
      "${UPGRADE_SYSTEM_PACKAGES_PLACEHOLDER}",
      upgradeSystemPackages ? "true" : "false"
    )
    .replace(
      "${HAS_HIDDEN_SERVICES_PLACEHOLDER}",
      hints.hasHiddenServices ? "true" : "false"
    )
    .replace("${OFFLINE_MODE_PLACEHOLDER}", hints.offlineMode ? "true" : "false")
    .replace(
      "${IS_PRUNED_NODE_PLACEHOLDER}",
      hints.isPrunedNode ? "true" : "false"
    )
    .replace(
      "${BLOCKCHAIN_PATH_PLACEHOLDER}",
      bashSingleQuote(hints.blockchainPath)
    )
    .replace("${PRUNED_DISK_GB_PLACEHOLDER}", String(PRUNED_NODE_DISK_GB))
    .replace("${FULL_DISK_GB_PLACEHOLDER}", String(FULL_NODE_DISK_GB))
    .replace("__ACCESS_URLS__", renderAccessUrlEchoes(hints.accessLines, runtime))
    .replace(
      "__SECRET_WARNINGS__",
      renderSecretWarningEchoes(hints.secretWarnings)
    );

  // The template defines its helper functions first; the main run starts at
  // its own marker. If the marker ever moves, fall back to one phase.
  const mainIndex = preamble.indexOf(MAIN_EXECUTION_MARKER);
  const setupPhases: InstallScriptPhase[] =
    mainIndex === -1
      ? [
          {
            id: "setup",
            title: "Setup, checks and runtime install",
            description:
              "Helper functions, privilege and OS checks, and the container runtime install.",
            code: preamble,
          },
        ]
      : [
          {
            id: "helpers",
            title: "Helper functions",
            description:
              "Definitions used by the steps below. Nothing in this block runs on its own.",
            code: preamble.slice(0, mainIndex),
          },
          {
            id: "system",
            title: "System checks and runtime install",
            description:
              "Checks privileges, detects the OS and network, refreshes package indexes and installs the selected container runtime if needed.",
            code: preamble.slice(mainIndex),
          },
        ];

  const phases: InstallScriptPhase[] = [
    ...setupPhases,
    {
      id: "compose",
      title: "Write Compose file",
      description:
        "Writes docker-compose.yml with every service, and prepares host bind mounts.",
      code: SETUP_TEMPLATE.replace(
        "${COMPOSE_CONTENT}",
        () => composeYaml
      ),
    },
  ];

  if (envContent) {
    phases.push({
      id: "env",
      title: "Write .env",
      description: "Writes the environment file with service credentials.",
      code: ENV_FILE_TEMPLATE.replace("${ENV_CONTENT}", () => envContent),
    });
  }

  if (customBashCommands.trim() !== "") {
    phases.push({
      id: "services",
      title: "Service setup commands",
      description:
        "Downloads and prepares the extra files some services need, such as Grafana dashboards.",
      code: processCustomCommands(customBashCommands),
    });
  }

  phases.push({
    id: "start",
    title: configureFirewall ? "Firewall, start services and next steps" : "Start services and next steps",
    description:
      (configureFirewall ? "Configures the host firewall. " : "") +
      "Pulls the images, starts the services and prints access URLs.",
    code: COMPLETION_TEMPLATE,
  });

  return phases;
}

export function generateInstallationScript(
  composeYaml: string,
  customBashCommands: string,
  envContent?: string,
  isExposed = false,
  firewallPorts = "",
  upgradeSystemPackages = false,
  hints: InstallScriptHints = emptyInstallScriptHints(isExposed)
): string {
  return generateInstallationScriptPhases(
    composeYaml,
    customBashCommands,
    envContent,
    isExposed,
    firewallPorts,
    upgradeSystemPackages,
    hints
  )
    .map((phase) => phase.code)
    .join("");
}
