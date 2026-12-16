"use client";

import { Anchor, Checkbox, Text } from "@mantine/core";
import { useMoneroPrismState, useServicesContext } from "@/hooks/services-context";
import ServiceCard from "./ServiceCard";

export default function MoneroPrismSection() {
  const { services } = useServicesContext();
  const {
    isMoneroPrism, setIsMoneroPrism,
    prismUnrestrictedRpc, setPrismUnrestrictedRpc,
    prismDisableTools, setPrismDisableTools,
    prismPublicMode, setPrismPublicMode,
    prismHideMempoolTimes, setPrismHideMempoolTimes,
  } = useMoneroPrismState();

  return (
    <ServiceCard
      value="monero-prism"
      title="Monero Prism"
      checked={isMoneroPrism}
      onToggle={setIsMoneroPrism}
      toggleLabel="Enable Monero Prism"
    >
      <Text size="sm">{services["monero-prism"].description}</Text>
      <Text size="sm">
        Prism serves plain HTML with no JavaScript, cookies or third-party
        requests. It keeps no access logs. The entire explorer fits in a
        single Rust binary and needs no separate database or blockchain sync.
      </Text>
      <Text size="sm">
        <strong>Follow a transaction.</strong> Search by hash, check whether
        it’s still in the mempool and see how many confirmations it has once
        mined. Inspect fees, ring members and outputs, or look up a block by
        height.
      </Text>
      <Text size="sm">
        <strong>Verify a payment.</strong> Use a transaction key to prove a
        payment or a private view key to identify outputs sent to your wallet.
        Prism processes these keys on the explorer server.
      </Text>
      <Text size="sm">
        <strong>Build your own dashboard.</strong> The read-only JSON API
        provides network stats, fee estimates and mempool data. Open{" "}
        <code>/api</code> on your explorer for documentation.
      </Text>
      <Text size="sm" c="dimmed">
        Prism works with full and pruned nodes. On a pruned node, some older
        transaction details may be unavailable.
      </Text>
      {isMoneroPrism && (
        <>
          <Checkbox
            checked={prismUnrestrictedRpc}
            label="Allow Prism to use unrestricted RPC"
            description="Show alternative blocks, peer counts and the node version."
            onChange={(event) => setPrismUnrestrictedRpc(event.currentTarget.checked)}
          />
          <Checkbox
            checked={prismDisableTools}
            label="Disable verification tools"
            description="Remove payment verification, output decoding and raw transaction inspection for all visitors."
            onChange={(event) => setPrismDisableTools(event.currentTarget.checked)}
          />
          <Checkbox
            checked={prismPublicMode}
            label="Public mode"
            description="Hide local node and deployment details from pages and the JSON API, remove the alt blocks route, trim /health to readiness and network status, and hide mempool times. Disable verification tools too unless you deliberately offer them."
            onChange={(event) => setPrismPublicMode(event.currentTarget.checked)}
          />
          <Checkbox
            checked={prismHideMempoolTimes || prismPublicMode}
            disabled={prismPublicMode}
            label="Hide mempool times"
            description="Omit transaction receive timestamps and ages, the oldest mempool timestamp, and time sorting."
            onChange={(event) => setPrismHideMempoolTimes(event.currentTarget.checked)}
          />
        </>
      )}
      <Anchor href="https://github.com/hundehausen/monero-prism" target="_blank">
        Learn more about Monero Prism.
      </Anchor>
    </ServiceCard>
  );
}
