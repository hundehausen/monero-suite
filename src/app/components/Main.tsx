"use client";

import { Box, Drawer, ScrollArea, Splitter } from "@mantine/core";
import { useHotkeys, useMounted } from "@mantine/hooks";
import Preview from "./Preview";
import Selection from "./Selection";
import { useServicesContext, useHasDefaultDomain } from "@/hooks/services-context";
import { networkModes } from "@/hooks/use-services";
import { useEffect, useMemo, type ReactNode } from "react";
import { useSectionFocus } from "./section-focus";
import {
  generateDockerComposeFile,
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
import { MD_UP, useLgUp, useMdUp } from "./shell-breakpoints";
import { desktopShellKind, type DesktopShellKind } from "./desktop-shell";
import AdvancedConfigModal, {
  AdvancedConfigForm,
} from "./services/MoneroNode/AdvancedConfigModal";

const SPLITTER_HEIGHT =
  "calc(100dvh - var(--app-shell-header-offset, 56px) - 2 * var(--app-shell-padding, 0px))";

const splitterChrome: {
  h: string;
  mx: number;
  styles: { pane: { overflow: "hidden"; minWidth: number } };
} = {
  h: SPLITTER_HEIGHT,
  mx: 8,
  styles: { pane: { overflow: "hidden", minWidth: 0 } },
};

function DesktopShell({
  kind,
  preview,
}: {
  kind: DesktopShellKind;
  preview: ReactNode;
}) {
  const { closeAdvanced, formOpened } = useSectionFocus();
  const advancedPane = (
    <ScrollArea h="100%" type="hover" offsetScrollbars>
      <Box p="sm">
        <AdvancedConfigForm onClose={closeAdvanced} showTitle />
      </Box>
    </ScrollArea>
  );
  const formPane = (
    <ScrollArea h="100%" type="hover" offsetScrollbars>
      <Box p="sm">{formOpened ? null : <Selection />}</Box>
    </ScrollArea>
  );

  if (kind === "advanced-3") {
    return (
      <Splitter {...splitterChrome} key="advanced-3">
        <Splitter.Pane defaultSize={25} min={15}>
          {formPane}
        </Splitter.Pane>
        <Splitter.Pane defaultSize={35} min={20}>
          {advancedPane}
        </Splitter.Pane>
        <Splitter.Pane defaultSize={40} min={25}>
          {preview}
        </Splitter.Pane>
      </Splitter>
    );
  }

  if (kind === "advanced-2") {
    return (
      <Splitter {...splitterChrome} key="advanced-2">
        <Splitter.Pane defaultSize={42} min={20}>
          {advancedPane}
        </Splitter.Pane>
        <Splitter.Pane defaultSize={58} min={25}>
          {preview}
        </Splitter.Pane>
      </Splitter>
    );
  }

  return (
    <Splitter {...splitterChrome} key="playground">
      <Splitter.Pane defaultSize={42} min={15}>
        {formPane}
      </Splitter.Pane>
      <Splitter.Pane defaultSize={58} min={25}>
        {preview}
      </Splitter.Pane>
    </Splitter>
  );
}

export default function Main() {
  const { services, stateFunctions, config } = useServicesContext();
  const { formOpened, closeForm, advancedOpened, closeAdvanced } =
    useSectionFocus();
  const mdUp = useMdUp();
  const lgUp = useLgUp();
  const mounted = useMounted();
  const showMobile = !mounted || !mdUp;
  const showDesktop = !mounted || mdUp;
  const shellKind = desktopShellKind({ advancedOpened, lgUp });

  useEffect(() => {
    const mediaQuery = window.matchMedia(MD_UP);
    const closeIfDesktop = () => {
      if (mediaQuery.matches) closeForm();
    };
    mediaQuery.addEventListener("change", closeIfDesktop);
    return () => mediaQuery.removeEventListener("change", closeIfDesktop);
  }, [closeForm]);

  useHotkeys(
    mdUp && advancedOpened ? [["Escape", closeAdvanced]] : [],
    []
  );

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

  const dockerCompose = useMemo(() => generateDockerComposeFile(checkedServices), [checkedServices]);
  const serviceBashCommands = useMemo(
    () => generateBashScriptFile(checkedServices),
    [checkedServices]
  );
  const envString = useMemo(() => generateEnvFile(checkedServices), [checkedServices]);
  const isExposed = stateFunctions.networkMode === networkModes.exposed;
  const firewallPorts = useMemo(() => getFirewallPorts(checkedServices), [checkedServices]);
  const dockerComposeYaml = useMemo(() => stringify(dockerCompose), [dockerCompose]);

  const upgradeSystemPackages = stateFunctions.upgradeSystemPackages;
  const bashCommands = useMemo(
    () => generateBashPreview(checkedServices, upgradeSystemPackages),
    [checkedServices, upgradeSystemPackages]
  );
  const installHints = useMemo(
    () => installScriptHintsFromConfig(config),
    [config]
  );
  const installPhases = useMemo(
    () =>
      generateInstallationScriptPhases(
        dockerComposeYaml,
        serviceBashCommands,
        envString || undefined,
        isExposed,
        firewallPorts,
        upgradeSystemPackages,
        installHints
      ),
    [
      dockerComposeYaml,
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
        isExposed,
        firewallPorts,
        upgradeSystemPackages
      ),
    [checkedServices, envString, isExposed, firewallPorts, upgradeSystemPackages]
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
    onGenerate: handleScriptGeneration,
  };

  const previewCard = (fill: boolean) => (
    <Preview
      composeYaml={dockerComposeYaml}
      bashCommands={bashCommands}
      envString={envString}
      hasDefaultDomain={hasDefaultDomain}
      install={install}
      fill={fill}
      compact={shellKind === "advanced-3"}
    />
  );

  return (
    <>
      <Drawer
        opened={formOpened}
        onClose={closeForm}
        title="Configure services"
        position="left"
        size="90%"
        hiddenFrom="md"
        padding="md"
        closeButtonProps={{ "aria-label": "Close" }}
        scrollAreaComponent={ScrollArea.Autosize}
      >
        {formOpened ? <Selection /> : null}
      </Drawer>
      {/* Both trees render until hydration and CSS hides one, so there is no
          layout flash and no mismatch (useMdUp is false on the server). After
          that only the tree for this viewport stays mounted — otherwise a
          phone would keep re-rendering the desktop form and preview too. */}
      {showMobile ? (
        <Box hiddenFrom="md" px={8}>
          {previewCard(false)}
        </Box>
      ) : null}
      {showDesktop ? (
        <Box visibleFrom="md">
          <DesktopShell kind={shellKind} preview={previewCard(true)} />
        </Box>
      ) : null}
      <AdvancedConfigModal
        opened={advancedOpened && !mdUp}
        onClose={closeAdvanced}
      />
    </>
  );
}
