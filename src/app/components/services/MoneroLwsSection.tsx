"use client";

import { Anchor, Text, Code, Stack } from "@mantine/core";
import { useServicesContext, useContainerRuntimeState, useMoneroLwsState } from "@/hooks/services-context";
import ServiceCard from "./ServiceCard";

const MoneroLwsSection = () => {
  const { services } = useServicesContext();
  const {
    isMoneroLws,
    setIsMoneroLws,
  } = useMoneroLwsState();
  const { containerRuntime } = useContainerRuntimeState();
  const compose = `${containerRuntime} compose`;

  // filterServicesByArchitecture drops this service on arm64 because the
  // published image is amd64-only. Render nothing rather than dereferencing
  // an undefined entry and crashing the whole page.
  const service = services["monero-lws"];
  if (!service) return null;

  return (
    <ServiceCard
      value="monero-lws"
      checked={isMoneroLws}
      onToggle={setIsMoneroLws}
      toggleLabel="Enable monero-lws"
      title="Light Wallet Server"
    >
      <Text size="sm">{service.description}</Text>
      <Anchor href="https://github.com/vtnerd/monero-lws" target="_blank">
        Learn more about monero-lws.
      </Anchor>

      {isMoneroLws && (
        <>
          <Text size="sm">
            Light wallets connect on port 8443. New accounts must be approved on
            the admin API on port 8081:
          </Text>
          <Stack gap={4}>
            <Code block>
              {compose} exec monero-lws monero-lws-admin list_requests
            </Code>
            <Code block>
              {compose} exec monero-lws monero-lws-admin accept_requests create ADDRESS
            </Code>
          </Stack>
        </>
      )}
    </ServiceCard>
  );
};

export default MoneroLwsSection;
