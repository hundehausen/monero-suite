import type { Service } from "@/hooks/use-services";
import { Compose } from "compose-spec-schema";
import { SYSTEM_PACKAGE_UPGRADE_BASH } from "@/lib/script-generator";
import {
  COMPOSE_PROJECT_NAME,
  CONTAINER_RUNTIME_SOCKETS,
  CONTAINER_SOCKET_ENV,
  PROJECT_LABEL_KEY,
} from "@/lib/constants";
import { containerRuntimes, type ContainerRuntime } from "@/lib/service-types";

const composeBase: Compose = {
  name: COMPOSE_PROJECT_NAME,
  services: {},
  volumes: {},
  networks: {}
};

function withProjectLabel(code: Service["code"]): Service["code"] {
  const labeled: Record<string, unknown> = {};
  for (const [name, rawSpec] of Object.entries(code)) {
    if (!rawSpec || typeof rawSpec !== "object") continue;
    const spec = rawSpec as Record<string, unknown>;
    const currentLabels = spec.labels;
    const labels: Record<string, string> = {};
    if (Array.isArray(currentLabels)) {
      for (const entry of currentLabels) {
        if (typeof entry !== "string") continue;
        const [key, ...rest] = entry.split("=");
        if (key) labels[key] = rest.join("=");
      }
    } else if (currentLabels && typeof currentLabels === "object") {
      Object.assign(labels, currentLabels);
    }
    labels[PROJECT_LABEL_KEY] = COMPOSE_PROJECT_NAME;
    labeled[name] = { ...spec, labels };
  }
  return labeled as Service["code"];
}

export const generateComposeFile = (services: Service[]) => {
  const serviceCodes = services.map((service) => withProjectLabel(service.code));

  const volumes = services
    .filter((service) => service.volumes && service.checked)
    .map((service) => service.volumes);

  const networks = services
    .filter((service) => service.networks && service.checked)
    .map((service) => service.networks);

  return {
    ...composeBase,
    services: serviceCodes.reduce((acc, service) => {
      return {
        ...acc,
        ...service,
      };
    }, {}),
    volumes: volumes.reduce((acc, volume) => {
      return {
        ...acc,
        ...volume,
      };
    }, {}),
    networks: networks.reduce((acc, network) => {
      return {
        ...acc,
        ...network,
      };
    }, {}),
  } as Compose;
};


export const getFirewallPorts = (services: Service[]): string => {
  return services
    .filter((service) => service.ufw)
    .map((service) => service.ufw)
    .flat()
    .filter(Boolean)
    .join(" ");
};

export const generateBashScriptFile = (services: Service[]) => {
  return services
    .filter((service) => service.bash)
    .map((service) => service.bash)
    .join("\n")
    .replace(/\n{2,}/g, "\n\n");
};

export function generateBashPreview(
  services: Service[],
  upgradeSystemPackages = false,
  containerRuntime: ContainerRuntime = containerRuntimes.docker
): string {
  const compose = `${containerRuntime} compose`;
  const serviceBash = generateBashScriptFile(services).trim();
  if (!upgradeSystemPackages && !serviceBash) {
    return `${compose} up -d && ${compose} ps\n`;
  }

  const parts = ["(\nset -e"];
  if (upgradeSystemPackages) {
    parts.push(SYSTEM_PACKAGE_UPGRADE_BASH.trim());
  }
  if (serviceBash) {
    parts.push('INSTALL_DIR="$PWD"', serviceBash);
  }
  parts.push(`${compose} up -d\n${compose} ps\n)`);
  return parts.join("\n\n") + "\n";
}

function convertToEnvString(obj: {
  [key: string]: string | number | boolean;
}): string {
  return Object.entries(obj)
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
}

export const generateEnvFile = (
  services: Service[],
  containerRuntime: ContainerRuntime = containerRuntimes.docker
) => {
  const allEnvs = services
    .filter((service) => service.env)
    .map((service) => service.env)
    .filter(
      (env): env is { [key: string]: string | number | boolean } =>
        env !== undefined
    );

  const runtimeEnv = `${CONTAINER_SOCKET_ENV}=${CONTAINER_RUNTIME_SOCKETS[containerRuntime]}`;
  return [runtimeEnv, ...allEnvs.map((serviceEnv) => convertToEnvString(serviceEnv))].join("\n");
};

export function generateScriptSummary(
  checkedServices: Service[],
  envString: string | null,
  configureFirewall: boolean,
  firewallPorts: string,
  upgradeSystemPackages = false,
  containerRuntime: ContainerRuntime = containerRuntimes.docker
): string[] {
  const steps: string[] = [];

  steps.push("Authenticate sudo (prompt on the terminal if needed)");
  steps.push("Detect OS and package manager");
  steps.push("Validate network environment");
  steps.push("Refresh package indexes");
  if (upgradeSystemPackages) {
    steps.push("Upgrade existing system packages");
  }
  steps.push(
    `Install ${containerRuntime === containerRuntimes.podman ? "Podman" : "Docker"} (skipped if already installed)`
  );
  steps.push("Ask before overwriting docker-compose.yml and .env if they already exist");
  steps.push("Check free disk space for the blockchain");

  const serviceNames = checkedServices.map((s) => s.name);
  steps.push(
    `Write docker-compose.yml with ${serviceNames.length} service${serviceNames.length !== 1 ? "s" : ""}: ${serviceNames.join(", ")}`
  );

  if (envString) {
    steps.push("Write .env configuration file");
  }

  const hasBash = checkedServices.some((s) => s.bash);
  if (hasBash) {
    steps.push("Run service-specific setup commands");
  }

  if (configureFirewall) {
    steps.push(`Configure firewall (detected SSH${firewallPorts ? `, ${firewallPorts}` : " only"})`);
  }

  steps.push("Pull container images and start services");
  steps.push("Print container status and access URLs");

  return steps;
}
