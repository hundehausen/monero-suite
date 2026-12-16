"use client";

import { Modal } from "@mantine/core";
import Preview from "./Preview";
import Selection from "./Selection";
import { useServicesContext, useHasDefaultDomain } from "@/hooks/services-context";
import { networkModes } from "@/hooks/use-services";
import { useMemo, useState } from "react";
import StackSummary from "./StackSummary";
import { ServiceEditorProvider } from "./services/ServiceCard";
import { availableServices, isEnabled } from "./services/sections";
import classes from "./StackSummary.module.css";
import {
  generateComposeFile,
  generateBashScriptFile,
  generateBashPreview,
  generateEnvFile,
  getFirewallPorts,
  generateScriptSummary,
} from "../utils";
import {
  generateInstallationScriptPhases,
  installScriptHintsFromConfig,
} from "@/lib/script-generator";
import { stringify } from "yaml";
import { useInstallScript } from "@/hooks/use-install-script";
import { getMonerodP2pPortCollisions, getMonerodZmqPortCollisions } from "@/lib/service-generators/monerod";
import { isValidP2PoolPayoutAddress } from "@/lib/schemas";
import { getDefaultSecretWarnings } from "@/lib/default-secrets";
import AdvancedConfigModal from "./services/MoneroNode/AdvancedConfigModal";
import type { InstallMethod } from "./Preview";

export default function Main() {
  const { services, stateFunctions, config } = useServicesContext();
  const [advancedOpened, setAdvancedOpened] = useState(false);
  const [review, setReview] = useState<InstallMethod | null>(null);
  const [baseline, setBaseline] = useState<string | null>(null);
  const selected = availableServices(services).filter(({ key }) => isEnabled(services, key));

  const checkedServices = useMemo(
    () => Object.values(services).filter(
      (service) => service.checked !== false && service.checked !== "none"
    ),
    [services]
  );

  const hasP2PoolInvalidAddress = useMemo(() => {
    if (stateFunctions.p2PoolMode === "none") return false;
    return !isValidP2PoolPayoutAddress(stateFunctions.p2PoolPayoutAddress);
  }, [stateFunctions.p2PoolMode, stateFunctions.p2PoolPayoutAddress]);

  const hasP2PPortCollision = useMemo(
    () =>
      getMonerodP2pPortCollisions(
        stateFunctions.p2pBindPort,
        stateFunctions.zmqPubEnabled,
        stateFunctions.zmqPubBindPort,
        stateFunctions.p2PoolMode,
        stateFunctions.isMonitoring,
        stateFunctions.isMoneroLws
      ).length > 0,
    [
      stateFunctions.p2pBindPort,
      stateFunctions.zmqPubEnabled,
      stateFunctions.zmqPubBindPort,
      stateFunctions.p2PoolMode,
      stateFunctions.isMonitoring,
      stateFunctions.isMoneroLws,
    ]
  );

  const hasZmqPortCollision = useMemo(
    () =>
      getMonerodZmqPortCollisions(
        stateFunctions.zmqPubEnabled,
        stateFunctions.zmqPubBindPort,
        stateFunctions.p2PoolMode,
        stateFunctions.isMonitoring,
        stateFunctions.p2pBindPort,
        stateFunctions.isMoneroLws
      ).length > 0,
    [
      stateFunctions.zmqPubEnabled,
      stateFunctions.zmqPubBindPort,
      stateFunctions.p2PoolMode,
      stateFunctions.isMonitoring,
      stateFunctions.p2pBindPort,
      stateFunctions.isMoneroLws,
    ]
  );

  const hasMonerodPortCollision = hasP2PPortCollision || hasZmqPortCollision;

  const hasDefaultDomain = useHasDefaultDomain();

  const defaultSecretWarnings = useMemo(
    () => getDefaultSecretWarnings(config).map((warning) => warning.message),
    [config]
  );

  const compose = useMemo(() => generateComposeFile(checkedServices), [checkedServices]);
  const serviceBashCommands = useMemo(
    () => generateBashScriptFile(checkedServices),
    [checkedServices]
  );
  const { containerRuntime } = stateFunctions;
  const envString = useMemo(
    () => generateEnvFile(checkedServices, containerRuntime),
    [checkedServices, containerRuntime]
  );
  const isExposed = stateFunctions.networkMode === networkModes.exposed;
  const firewallPorts = useMemo(() => getFirewallPorts(checkedServices), [checkedServices]);
  const composeYaml = useMemo(() => stringify(compose), [compose]);

  const upgradeSystemPackages = stateFunctions.upgradeSystemPackages;
  const bashCommands = useMemo(
    () => generateBashPreview(checkedServices, upgradeSystemPackages, containerRuntime),
    [checkedServices, upgradeSystemPackages, containerRuntime]
  );
  const installHints = useMemo(
    () => installScriptHintsFromConfig(config),
    [config]
  );
  const installPhases = useMemo(
    () =>
      generateInstallationScriptPhases(
        composeYaml,
        serviceBashCommands,
        envString || undefined,
        isExposed,
        firewallPorts,
        upgradeSystemPackages,
        installHints
      ),
    [
      composeYaml,
      serviceBashCommands,
      envString,
      isExposed,
      firewallPorts,
      upgradeSystemPackages,
      installHints,
    ]
  );
  const fullScript = useMemo(
    () => installPhases.map((phase) => phase.code).join(""),
    [installPhases]
  );

  const scriptSummary = useMemo(
    () =>
      generateScriptSummary(
        checkedServices,
        envString,
        installHints.configureFirewall,
        firewallPorts,
        upgradeSystemPackages,
        containerRuntime
      ),
    [checkedServices, envString, installHints, firewallPorts, upgradeSystemPackages, containerRuntime]
  );

  const {
    installationCommand,
    verboseInstallationCommand,
    isUploading,
    currentConfigIsUploaded,
    handleScriptGeneration,
  } = useInstallScript({ config });

  const install = {
    fullScript,
    installPhases,
    scriptSummary,
    hasDefaultDomain,
    hasP2PoolInvalidAddress,
    hasMonerodPortCollision,
    defaultSecretWarnings,
    installationCommand,
    verboseInstallationCommand,
    currentConfigIsUploaded,
    isUploading,
    containerRuntime,
    onGenerate: handleScriptGeneration,
  };

  const openAdvanced = () => setAdvancedOpened(true);
  return (
    <ServiceEditorProvider>
      <div className={`wrap ${classes.builder}`}>
        <Selection openAdvanced={openAdvanced} firewallPorts={firewallPorts} />
        <StackSummary
          selected={selected}
          containerCount={Object.keys(compose.services ?? {}).length}
          review={setReview}
          clearComparison={() => setBaseline(null)}
          openAdvanced={openAdvanced}
          hasPortCollision={hasMonerodPortCollision}
          missingAddress={hasP2PoolInvalidAddress}
          missingDomain={hasDefaultDomain}
        />
      </div>
      <Modal
        opened={review !== null}
        onClose={() => setReview(null)}
        size="58rem"
        radius="lg"
        title="Install your stack"
        closeButtonProps={{ "aria-label": "Close" }}
      >
        <Preview
          initialTab={review ?? "install-script"}
          composeYaml={composeYaml}
          bashCommands={bashCommands}
          envString={envString}
          install={install}
          baseline={baseline}
          setBaseline={setBaseline}
        />
      </Modal>
      <AdvancedConfigModal opened={advancedOpened} onClose={() => setAdvancedOpened(false)} />
    </ServiceEditorProvider>
  );
}
