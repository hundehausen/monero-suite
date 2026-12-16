"use client";

import { useState } from "react";
import { TbCheck, TbCopy, TbDownload } from "react-icons/tb";
import {
  Accordion,
  ActionIcon,
  Alert,
  Button,
  Card,
  Checkbox,
  CopyButton,
  Group,
  List,
  Stack,
  Text,
  TextInput,
  Tooltip,
  rem,
} from "@mantine/core";
import { SiGnubash } from "react-icons/si";
import { CodeHighlight } from "@mantine/code-highlight";
import type { ContainerRuntime } from "@/lib/service-types";
import type { InstallScriptPhase } from "@/lib/script-generator";
import { installScriptPhaseLines } from "@/lib/script-generator";
import SystemPackagesSection from "./services/SystemPackagesSection";

interface InstallScriptPanelProps {
  fullScript: string;
  installPhases: InstallScriptPhase[];
  scriptSummary: string[];
  hasDefaultDomain: boolean;
  hasP2PoolInvalidAddress: boolean;
  hasMonerodPortCollision: boolean;
  defaultSecretWarnings: string[];
  installationCommand: string | undefined;
  verboseInstallationCommand: string | undefined;
  currentConfigIsUploaded: boolean;
  isUploading: boolean;
  containerRuntime?: ContainerRuntime;
  onGenerate: () => void;
}

export default function InstallScriptPanel({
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
  containerRuntime = "docker",
  onGenerate,
}: InstallScriptPanelProps) {
  const [verboseCommand, setVerboseCommand] = useState(false);
  const [openPhases, setOpenPhases] = useState<string[]>([]);
  const allPhasesOpen = openPhases.length === installPhases.length;

  const toggleAllPhases = () =>
    setOpenPhases(allPhasesOpen ? [] : installPhases.map((phase) => phase.id));
  const commandToCopy = verboseCommand
    ? verboseInstallationCommand
    : installationCommand;

  const handleDownload = () => {
    const blob = new Blob([fullScript], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "install.sh";
    a.click();
    URL.revokeObjectURL(url);
  };

  const blockers = [
    hasDefaultDomain &&
      "Replace all example.com domains in the Traefik section first.",
    hasP2PoolInvalidAddress &&
      "P2Pool requires a valid primary Monero address (95 characters, starting with 4) in the P2Pool section.",
    hasMonerodPortCollision &&
      "The P2P or ZMQ publisher bind port collides with a port monerod binds inside the container (RPC, ZMQ publisher, or P2P). Change it in the Monero Node section.",
  ].filter((reason): reason is string => typeof reason === "string");

  const isBlocked = blockers.length > 0;
  const blockReason = blockers.join(" ");

  return (
    <Stack gap="md" pt="md">
      <Text size="sm" c="dimmed">
        The installer sets up {containerRuntime === "podman" ? "Podman" : "Docker"} if needed and starts your stack on Debian,
        Ubuntu, Raspberry Pi OS, Mint, Pop!_OS, Fedora, CentOS Stream, Rocky Linux,
        AlmaLinux or RHEL. It may ask for your sudo password.
      </Text>

      {blockers.map((reason) => (
        <Alert key={reason} variant="light" color="red" title="Fix this first">
          {reason}
        </Alert>
      ))}

      <Card withBorder padding="md" radius="md">
        <Stack gap="sm">
          <Text fw={600}>Install options</Text>
          <Checkbox
            checked={verboseCommand}
            onChange={(event) => setVerboseCommand(event.currentTarget.checked)}
            label="Verbose command"
            description={`Show package manager and ${containerRuntime === "podman" ? "Podman" : "Docker"} installation output when you run the generated command.`}
            size="sm"
          />
          <SystemPackagesSection />
        </Stack>
      </Card>

      <Card withBorder padding="md" radius="md">
        <Stack gap="sm">
          <Text fw={600}>Run on your server</Text>
          <Text size="sm" c="dimmed">
            Generating a command uploads your configuration, including credentials,
            for up to 24 hours. To keep it local, download the script and run{" "}
            <code>bash install.sh</code>.
          </Text>
          <Group gap="sm" wrap="wrap">
            <Tooltip
              label={
                isBlocked
                  ? blockReason
                  : currentConfigIsUploaded
                    ? "Command is up to date — change settings to regenerate"
                    : ""
              }
              disabled={!isBlocked && !currentConfigIsUploaded}
            >
              <Button
                onClick={onGenerate}
                disabled={currentConfigIsUploaded || isBlocked}
                loading={isUploading}
              >
                Generate Install Command
              </Button>
            </Tooltip>
            <Tooltip label={blockReason} disabled={!isBlocked}>
              <Button
                variant="default"
                leftSection={<TbDownload />}
                disabled={isBlocked}
                onClick={handleDownload}
              >
                Download install.sh
              </Button>
            </Tooltip>
          </Group>
          {commandToCopy && <TextInput
            label="Paste this into your terminal:"
            value={commandToCopy}
            readOnly
            onFocus={(event) => event.currentTarget.select()}
            rightSection={
              <CopyButton value={commandToCopy} timeout={2000}>
                {({ copied, copy }) => (
                  <Tooltip
                    label={copied ? "Copied" : "Copy"}
                    withArrow
                    position="right"
                  >
                    <ActionIcon
                      aria-label={copied ? "Copied" : "Copy install command"}
                      color={copied ? "teal" : "gray"}
                      variant="subtle"
                      onClick={copy}
                    >
                      {copied ? (
                        <TbCheck style={{ width: rem(16) }} />
                      ) : (
                        <TbCopy style={{ width: rem(16) }} />
                      )}
                    </ActionIcon>
                  </Tooltip>
                )}
              </CopyButton>
            }
          />}
        </Stack>
      </Card>

      {defaultSecretWarnings.map((warning) => (
        <Alert key={warning} variant="light" color="yellow">
          {warning}
        </Alert>
      ))}

      <Accordion variant="contained" chevronPosition="left">
        <Accordion.Item value="summary">
          <Accordion.Control aria-label="What this script does">
            <Group gap="xs" wrap="nowrap">
              <Text size="sm" fw={500}>
                What this script does
              </Text>
              <Text size="xs" c="dimmed">
                {`${scriptSummary.length} steps`}
              </Text>
            </Group>
          </Accordion.Control>
          <Accordion.Panel>
            <List size="sm" spacing="xs">
              {scriptSummary.map((step, i) => (
                <List.Item key={i}>{step}</List.Item>
              ))}
            </List>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>

      <Stack gap="xs">
        <Group justify="space-between" align="center">
          <Text size="sm" fw={500}>
            Script by phase
          </Text>
          <Button
            variant="subtle"
            size="compact-xs"
            onClick={toggleAllPhases}
            aria-expanded={allPhasesOpen}
          >
            {allPhasesOpen ? "Collapse all" : "Expand all"}
          </Button>
        </Group>
        <Accordion
          multiple
          variant="separated"
          value={openPhases}
          onChange={setOpenPhases}
          chevronSize={16}
          // Highlighting a phase is the most expensive render in the app, so
          // only the phases the reader opened stay mounted.
          keepMounted={false}
        >
          {installPhases.map((phase) => (
            <Accordion.Item key={phase.id} value={phase.id}>
              <Accordion.Control icon={<SiGnubash size={16} />}>
                <div>
                  <Text size="sm" fw={500}>
                    {phase.title}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {`${phase.description} · ${installScriptPhaseLines(phase)} lines`}
                  </Text>
                </div>
              </Accordion.Control>
              <Accordion.Panel p={0}>
                <CodeHighlight language="bash" code={phase.code} radius={0} />
              </Accordion.Panel>
            </Accordion.Item>
          ))}
        </Accordion>
      </Stack>
    </Stack>
  );
}
