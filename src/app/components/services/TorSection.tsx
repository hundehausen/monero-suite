"use client";

import { useEffect } from "react";
import { TorProxyMode, torProxyModes } from "@/hooks/use-services";
import { Alert, Checkbox, Code, SegmentedControl, Text, Stack, Divider } from "@mantine/core";
import { useServicesContext, useContainerRuntimeState, useTorState, useNetworkModeState, useMonerodState } from "@/hooks/services-context";
import ExplainingLabel from "../ExplainingLabel";
import ServiceCard from "./ServiceCard";

const PROXY_LABELS: Record<TorProxyMode, string> = {
  none: "",
  "tx-only": "Tx only",
  full: "Full",
};

// Filtering the catalog unmounts cards. Preserve the last proxy mode across searches.
let lastProxyMode: TorProxyMode = torProxyModes.txonly;

const TorSection = () => {
  const { services } = useServicesContext();
  const {
    torProxyMode,
    setTorProxyMode,
    isHiddenServices,
    hsMonerod,
    setHsMonerod,
    hsMonerodP2P,
    setHsMonerodP2P,
    hsStagenet,
    setHsStagenet,
    hsP2Pool,
    setHsP2Pool,
    hsGrafana,
    setHsGrafana,
    hsLws,
    setHsLws,
    hsPrism,
    setHsPrism,
    hsMoneroPay,
    setHsMoneroPay,
    isGlobalTorProxy,
    setIsGlobalTorProxy,
  } = useTorState();
  const { networkMode } = useNetworkModeState();
  const { containerRuntime } = useContainerRuntimeState();
  const { anonymousInbound } = useMonerodState();
  const compose = `${containerRuntime} compose`;

  // Only show global tor proxy option when in local network mode
  const isLocalNetworkMode = networkMode === "local";

  const isTorOn = torProxyMode !== torProxyModes.none || isHiddenServices;
  const onionCount = [
    hsMonerod,
    hsMonerodP2P,
    hsStagenet,
    hsP2Pool,
    hsGrafana,
    hsLws,
    hsPrism,
    hsMoneroPay,
  ].filter(Boolean).length;

  // The row switch covers proxy and onion services together, so it needs the
  // last proxy mode to switch back on with.
  useEffect(() => {
    if (torProxyMode !== torProxyModes.none) lastProxyMode = torProxyMode;
  }, [torProxyMode]);

  const handleToggle = (on: boolean) => {
    if (on) {
      setTorProxyMode(lastProxyMode);
      return;
    }
    setTorProxyMode(torProxyModes.none);
    [
      setHsMonerod,
      setHsMonerodP2P,
      setHsStagenet,
      setHsP2Pool,
      setHsGrafana,
      setHsLws,
      setHsPrism,
      setHsMoneroPay,
    ].forEach((clear) => clear(false));
  };

  const stateLabel = [
    PROXY_LABELS[torProxyMode],
    onionCount > 0 ? `${onionCount} onion` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <ServiceCard
      value="tor"
      title="Tor Proxy & Tor Hidden Services"
      checked={isTorOn}
      onToggle={handleToggle}
      toggleLabel="Enable Tor"
      stateLabel={stateLabel}
    >
      <Text size="sm">{services["tor"].description}</Text>

      {isTorOn && (
        <Stack>
          {/* Tor Proxy Section */}
          <div>
            <Text size="sm" fw={500} mb="xs">
              Tor Proxy
            </Text>
            <SegmentedControl
              value={torProxyMode}
              fullWidth
              onChange={(value) => setTorProxyMode(value as TorProxyMode)}
              size="md"
              data={[
                {
                  label: "None",
                  value: torProxyModes.none,
                },
                {
                  label: (
                    <ExplainingLabel
                      label="Tx only"
                      explanation="Route transaction broadcasts from connected wallets through Tor. All other node traffic remains on the clearnet."
                    />
                  ),
                  value: torProxyModes.txonly,
                },
                {
                  label: (
                    <ExplainingLabel
                      label="Full"
                      explanation="Route all of monerod's p2p IPv4 traffic through Tor. Uses a SOCKS4 proxy."
                    />
                  ),
                  value: torProxyModes.full,
                },
              ]}
            />

            {torProxyMode !== torProxyModes.none && (
              <Alert variant="light" color="blue" title="Container Network" mt="sm">
                Enabling the Tor proxy creates a dedicated container network with static IPs so services can communicate through the Tor SOCKS proxy. Fixed IPs are used because DNS resolution is not available with the proxy flag in monerod.
              </Alert>
            )}

            {/* Global Tor Proxy Option - only visible when in local network mode and proxy is enabled */}
            {isLocalNetworkMode && torProxyMode !== torProxyModes.none && (
              <Checkbox
                mt="md"
                checked={isGlobalTorProxy}
                label={
                  <ExplainingLabel
                    label="Make Tor proxy available outside container network"
                    explanation="This will bind the SOCKS5 port of the Tor service to all network interfaces of the host, making it accessible from other devices on your local network. This option is only available when you're behind NAT. Do not use this option if your host is part of a public network."
                  />
                }
                onChange={(event) => setIsGlobalTorProxy(event.currentTarget.checked)}
              />
            )}
          </div>

          <Divider />

          {/* Tor Hidden Services Section */}
          <div>
            <Text size="sm" fw={500} mb="xs">
              Tor Hidden Services
            </Text>
            <Text size="sm" mb="sm">
              Select which services to expose as Tor hidden services. Each selected service gets its own .onion address.
            </Text>
            <Stack gap="xs">
              {services["monerod"]?.checked && (
                <Checkbox
                  checked={hsMonerod}
                  label="Monerod Mainnet (Restricted RPC)"
                  onChange={(event) => setHsMonerod(event.currentTarget.checked)}
                />
              )}
              {services["monerod"]?.checked && (
                <>
                  <Checkbox
                    checked={hsMonerodP2P}
                    label={
                      <ExplainingLabel
                        label="Monerod Mainnet (P2P Anonymous Inbound)"
                        explanation={
                          "Creates a hidden service for monerod P2P traffic on port 18084, allowing other Tor nodes to peer with your node anonymously. "
                          + `After first deployment, run \`${compose} logs tor\` to find the generated .onion address. `
                          + "Then set the monerod flag --anonymous-inbound=<your_onion_address>.onion:18084,127.0.0.1:18084 "
                          + `in the Anonymous Inbound field under Monerod Advanced Settings > Tor/I2P, and redeploy with \`${compose} up -d\`.`
                        }
                      />
                    }
                    onChange={(event) => setHsMonerodP2P(event.currentTarget.checked)}
                  />
                  {hsMonerodP2P && anonymousInbound.trim().length === 0 && (
                    <Alert variant="light" color="yellow" title="P2P Hidden Service Accepts No Connections Yet">
                      monerod will not listen on port 18084 until an Anonymous Inbound value is set. After your first deployment,
                      run <Code>{compose} logs tor</Code> to find the generated .onion address, then paste it into{" "}
                      <strong>Monerod Advanced Settings &gt; Tor/I2P &gt; Anonymous Inbound</strong> in the format{" "}
                      <Code>&lt;onion&gt;:18084,127.0.0.1:18084</Code>, and redeploy with <Code>{compose} up -d</Code>.
                    </Alert>
                  )}
                  {!hsMonerodP2P && anonymousInbound.trim().length > 0 && (
                    <Alert variant="light" color="blue" title="Anonymous Inbound Has No Hidden Service">
                      This Anonymous Inbound value has no effect: the Monerod Mainnet (P2P Anonymous Inbound) hidden service is
                      disabled, so nothing listens on or forwards to port 18084. Enable the hidden service above and complete
                      its setup steps to accept inbound P2P connections.
                    </Alert>
                  )}
                </>
              )}
              {services["monerod-stagenet"]?.checked && (
                <Checkbox
                  checked={hsStagenet}
                  label="Monerod Stagenet (Restricted RPC)"
                  onChange={(event) => setHsStagenet(event.currentTarget.checked)}
                />
              )}
              {services["p2pool"]?.checked && services["p2pool"].checked !== "none" && (
                <Checkbox
                  checked={hsP2Pool}
                  label="P2Pool (Stratum)"
                  onChange={(event) => setHsP2Pool(event.currentTarget.checked)}
                />
              )}
              {services["monitoring"]?.checked && (
                <Checkbox
                  checked={hsGrafana}
                  label="Grafana (Monitoring Dashboard)"
                  onChange={(event) => setHsGrafana(event.currentTarget.checked)}
                />
              )}
              {services["monero-prism"]?.checked && (
                <Checkbox
                  checked={hsPrism}
                  label="Monero Prism (Block Explorer)"
                  onChange={(event) => setHsPrism(event.currentTarget.checked)}
                />
              )}
              {services["monero-lws"]?.checked && (
                <Checkbox
                  checked={hsLws}
                  label="Light Wallet Server (REST API)"
                  onChange={(event) => setHsLws(event.currentTarget.checked)}
                />
              )}
              {services.moneropay?.checked && (
                <Checkbox
                  checked={hsMoneroPay}
                  label="MoneroPay API"
                  onChange={(event) => setHsMoneroPay(event.currentTarget.checked)}
                />
              )}
            </Stack>
            {isHiddenServices && (
              <Text size="sm" mt="xs">
                Use <Code>{compose} logs tor</Code> to get generated onion
                addresses, after the container has started.
              </Text>
            )}
          </div>
        </Stack>
      )}
    </ServiceCard>
  );
};

export default TorSection;
