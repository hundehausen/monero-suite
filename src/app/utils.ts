import type { Service } from "@/hooks/use-services";
import { Compose } from "compose-spec-schema";
import { SYSTEM_PACKAGE_UPGRADE_BASH } from "@/lib/script-generator";
import { COMPOSE_PROJECT_NAME } from "@/lib/constants";

const dockerComposeBase: Compose = {
  name: COMPOSE_PROJECT_NAME,
  services: {},
  volumes: {},
  networks: {}
};

export const generateDockerComposeFile = (services: Service[]) => {
  const serviceCodes = services.map((service) => service.code);

  const volumes = services
    .filter((service) => service.volumes && service.checked)
    .map((service) => service.volumes);

  const networks = services
    .filter((service) => service.networks && service.checked)
    .map((service) => service.networks);

  return {
    ...dockerComposeBase,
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
  upgradeSystemPackages = false
): string {
  const serviceBash = generateBashScriptFile(services).trim();
  if (!upgradeSystemPackages && !serviceBash) {
    return "docker compose up -d && docker compose ps\n";
  }

  const parts = ["(\nset -e"];
  if (upgradeSystemPackages) {
    parts.push(SYSTEM_PACKAGE_UPGRADE_BASH.trim());
  }
  if (serviceBash) {
    parts.push('INSTALL_DIR="$PWD"', serviceBash);
  }
  parts.push("docker compose up -d\ndocker compose ps\n)");
  return parts.join("\n\n") + "\n";
}

function convertToEnvString(obj: {
  [key: string]: string | number | boolean;
}): string {
  return Object.entries(obj)
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
}

export const generateEnvFile = (services: Service[]) => {
  const allEnvs = services
    .filter((service) => service.env)
    .map((service) => service.env)
    .filter(
      (env): env is { [key: string]: string | number | boolean } =>
        env !== undefined
    );

  if (allEnvs.length === 0) return null;

  return allEnvs.map((serviceEnv) => convertToEnvString(serviceEnv)).join("\n");
};

export function generateScriptSummary(
  checkedServices: Service[],
  envString: string | null,
  configureFirewall: boolean,
  firewallPorts: string,
  upgradeSystemPackages = false
): string[] {
  const steps: string[] = [];

  steps.push("Authenticate sudo (prompt on the terminal if needed)");
  steps.push("Detect OS and package manager");
  steps.push("Validate network environment");
  steps.push("Refresh package indexes");
  if (upgradeSystemPackages) {
    steps.push("Upgrade existing system packages");
  }
  steps.push("Install Docker (skipped if already installed)");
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
