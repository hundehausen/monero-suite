"use server";

import { put } from "@vercel/blob";
import { nanoid } from "nanoid";
import { stringify } from "yaml";
import { z } from "zod";
import { fullConfigSchema, type FullConfig } from "@/lib/config-schema";
import {
  filterServicesByArchitecture,
  generateAllServices,
} from "@/lib/service-generators";
import {
  generateComposeFile,
  generateEnvFile,
  generateBashScriptFile,
  getFirewallPorts,
} from "@/app/utils";
import {
  generateInstallationScript,
  installScriptHintsFromConfig,
} from "@/lib/script-generator";

const compiledFullConfigSchema = z.compile(fullConfigSchema);

export async function uploadInstallScript(
  config: FullConfig
): Promise<string> {
  const parsed = compiledFullConfigSchema.parse(config);

  const services = generateAllServices(parsed);
  const checkedServices = Object.values(
    filterServicesByArchitecture(services, parsed.architecture)
  ).filter((service) => service.checked !== false && service.checked !== "none");

  const compose = generateComposeFile(checkedServices);
  const composeYaml = stringify(compose);

  const envString = generateEnvFile(checkedServices, parsed.containerRuntime);

  const bashCommands = generateBashScriptFile(checkedServices);

  const isExposed = parsed.networkMode === "exposed";
  const firewallPorts = getFirewallPorts(checkedServices);

  const script = generateInstallationScript(
    composeYaml,
    bashCommands,
    envString || undefined,
    isExposed,
    firewallPorts,
    parsed.upgradeSystemPackages,
    installScriptHintsFromConfig(parsed)
  );

  const configId = nanoid();
  const blob = new Blob([script], { type: "text/plain" });
  const fileName = "install.sh";
  const filePathName = `${configId}/${fileName}`;
  const file = new File([blob], fileName, { type: "text/plain" });

  await put(filePathName, file, {
    access: "public",
    addRandomSuffix: false,
  });

  const baseUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000";

  return `${baseUrl}/install/${configId}`;
}
