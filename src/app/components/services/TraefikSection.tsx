"use client";

import { Alert, Checkbox, Text, TextInput, Stack } from "@mantine/core";
import {
  useServicesContext,
  useTraefikState,
  useMonerodState,
  useStagenetState,
  useMonitoringState,
  usePortainerState,
  useMoneroLwsState,
  useMoneroPrismState,
  useMoneroPayState,
} from "@/hooks/services-context";
import ServiceCard from "./ServiceCard";
import { acmeEmailError } from "@/lib/schemas";

const TraefikSection = () => {
  const { services } = useServicesContext();
  const {
    isTraefik, setIsTraefik,
    acmeEmail, setAcmeEmail,
    isTraefikMonerod, setIsTraefikMonerod,
    isTraefikStagenet, setIsTraefikStagenet,
    isTraefikGrafana, setIsTraefikGrafana,
    isTraefikPortainer, setIsTraefikPortainer,
    isTraefikLws, setIsTraefikLws,
    isTraefikPrism, setIsTraefikPrism,
    isTraefikMoneroPay, setIsTraefikMoneroPay,
  } = useTraefikState();
  const { isMoneroPublicNode, moneroNodeDomain, setMoneroNodeDomain } = useMonerodState();
  const { isStagenetNode, isStagenetNodePublic, stagenetNodeDomain, setStagenetNodeDomain } = useStagenetState();
  const { isMonitoring, grafanaDomain, setGrafanaDomain } = useMonitoringState();
  const { isPortainer, portainerDomain, setPortainerDomain } = usePortainerState();
  const { isMoneroLws, lwsDomain, setLwsDomain } = useMoneroLwsState();
  const { isMoneroPrism, prismDomain, setPrismDomain } = useMoneroPrismState();
  const { isMoneroPay, moneroPayDomain, setMoneroPayDomain } = useMoneroPayState();

  const domainInputs = [
    {
      show: isMoneroPublicNode,
      checkboxLabel: "Monero Node",
      inputLabel: "Monero Node Domain",
      description: "The domain where your Monero node will be available. Connect from any wallet using this domain on port 443. This maps to the restricted RPC port 18089.",
      value: moneroNodeDomain,
      onChange: setMoneroNodeDomain,
      isEnabled: isTraefikMonerod,
      setIsEnabled: setIsTraefikMonerod,
    },
    {
      show: isStagenetNode && isStagenetNodePublic,
      checkboxLabel: "Stagenet Node",
      inputLabel: "Stagenet Node Domain",
      description: "The domain where your stagenet node will be available.",
      value: stagenetNodeDomain,
      onChange: setStagenetNodeDomain,
      isEnabled: isTraefikStagenet,
      setIsEnabled: setIsTraefikStagenet,
    },
    {
      show: isMonitoring,
      checkboxLabel: "Grafana",
      inputLabel: "Grafana Domain",
      description: "The domain where your Grafana dashboard will be available.",
      value: grafanaDomain,
      onChange: setGrafanaDomain,
      isEnabled: isTraefikGrafana,
      setIsEnabled: setIsTraefikGrafana,
    },
    {
      show: isPortainer,
      checkboxLabel: "Portainer",
      inputLabel: "Portainer Domain",
      description: "The domain where your Portainer instance will be available.",
      value: portainerDomain,
      onChange: setPortainerDomain,
      isEnabled: isTraefikPortainer,
      setIsEnabled: setIsTraefikPortainer,
    },
    {
      show: isMoneroPrism,
      checkboxLabel: "Monero Prism",
      inputLabel: "Monero Prism Domain",
      description: "The domain for your block explorer and its JSON API.",
      value: prismDomain,
      onChange: setPrismDomain,
      isEnabled: isTraefikPrism,
      setIsEnabled: setIsTraefikPrism,
    },
    {
      show: isMoneroLws,
      checkboxLabel: "Light Wallet Server",
      inputLabel: "Light Wallet Server Domain",
      description: "The domain where your Light Wallet Server REST API will be available.",
      value: lwsDomain,
      onChange: setLwsDomain,
      isEnabled: isTraefikLws,
      setIsEnabled: setIsTraefikLws,
    },
    {
      show: isMoneroPay,
      checkboxLabel: "MoneroPay",
      inputLabel: "MoneroPay Domain",
      description: "The domain where your MoneroPay HTTP API will be available.",
      value: moneroPayDomain,
      onChange: setMoneroPayDomain,
      isEnabled: isTraefikMoneroPay,
      setIsEnabled: setIsTraefikMoneroPay,
    },
  ];

  const visibleDomainInputs = domainInputs.filter((d) => d.show);
  const hasDefaultDomain = visibleDomainInputs.some((d) => d.isEnabled && d.value.includes("example.com"));

  return (
    <ServiceCard
      value="traefik"
      title="Traefik Reverse Proxy"
      checked={isTraefik}
      onToggle={setIsTraefik}
      toggleLabel="Traefik"
    >
      <Text size="sm">{services["traefik"].description}</Text>
      <Stack gap="md">
        {isTraefik && (
          <>
            <Alert variant="light" color="blue" title="DNS Setup Required">
              Make sure your domain&apos;s DNS A/AAAA records point to your server&apos;s IP address. Traefik will automatically obtain Let&apos;s Encrypt TLS certificates once DNS is configured.
            </Alert>
            {hasDefaultDomain && (
              <Alert variant="light" color="red" title="Domain not configured">
                Replace all <strong>example.com</strong> domains below before generating the install command.
              </Alert>
            )}
            <TextInput
              label="Let's Encrypt Email (optional)"
              description="Registered with Let's Encrypt so you get expiry and problem notices. Leave empty to register without a contact address."
              value={acmeEmail}
              onChange={(e) => setAcmeEmail(e.currentTarget.value)}
              error={acmeEmailError(acmeEmail) ?? undefined}
            />
            {visibleDomainInputs.length > 0 ? (
              visibleDomainInputs.map((input) => (
                <Stack key={input.checkboxLabel} gap="xs">
                  <Checkbox
                    checked={input.isEnabled}
                    label={input.checkboxLabel}
                    onChange={(event) => input.setIsEnabled(event.currentTarget.checked)}
                  />
                  {input.isEnabled && (
                    <TextInput
                      pl="xl"
                      label={input.inputLabel}
                      description={input.description}
                      value={input.value}
                      onChange={(e) => input.onChange(e.currentTarget.value)}
                      error={
                        input.value.includes("example.com")
                          ? "Replace with your actual domain"
                          : input.value && !/^[a-zA-Z0-9][a-zA-Z0-9.-]*[a-zA-Z0-9]$/.test(input.value)
                          ? "Invalid domain format"
                          : undefined
                      }
                    />
                  )}
                </Stack>
              ))
            ) : (
              <Text size="sm" c="dimmed">
                Enable services with web interfaces to configure their domains here.
              </Text>
            )}
          </>
        )}
      </Stack>
    </ServiceCard>
  );
};

export default TraefikSection;
