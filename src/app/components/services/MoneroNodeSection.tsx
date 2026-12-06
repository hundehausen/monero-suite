"use client";

import { Button, Group, Radio, Stack, Text } from "@mantine/core";
import { useServicesContext, useMonerodState } from "@/hooks/services-context";
import AccordionItemComponent from "./AccordionItemComponent";
import SelectableOptionCard from "./SelectableOptionCard";
import { useSectionFocus } from "../section-focus";
import { ADVANCED_CONFIG_ID } from "./MoneroNode/AdvancedConfigModal";

const MoneroNodeSection = () => {
  const { services } = useServicesContext();
  const { advancedOpened, toggleAdvanced } = useSectionFocus();
  const {
    isMoneroPublicNode,
    setIsMoneroPublicNode,
    isPrunedNode,
    setIsPrunedNode,
  } = useMonerodState();

  return (
    <AccordionItemComponent
      value="mainnet-node"
      title="Monero Node"
      alwaysOn
    >
      <Text size="sm">{services["monerod"].description}</Text>
      <Radio.Group
        value={isMoneroPublicNode ? "public" : "private"}
        onChange={(value) => setIsMoneroPublicNode(value === "public")}
        label="Node visibility"
        description="Choose who can connect to your node. Public nodes help support the Monero network, while private nodes are intended for your own wallets and services."
      >
        <Stack gap="xs" mt="xs">
          <SelectableOptionCard
            value="private"
            title="Private"
            badge="Personal use"
            description="Use the node with your own wallets and services without offering public RPC access. Best for a personal wallet or home setup."
            selected={!isMoneroPublicNode}
          />
          <SelectableOptionCard
            value="public"
            title="Public"
            badge="Supports network"
            description="Allow inbound peer connections and let other wallets use your node. Choose this only when you want to operate a reachable public node."
            selected={isMoneroPublicNode}
          />
        </Stack>
      </Radio.Group>

      <Radio.Group
        value={isPrunedNode ? "pruned" : "full"}
        onChange={(value) => setIsPrunedNode(value === "pruned")}
        label="Storage mode"
        description="Both options validate transactions and blocks. Choose how much blockchain history you want to store and serve."
      >
        <Stack gap="xs" mt="xs">
          <SelectableOptionCard
            value="full"
            title="Full node"
            badge="Complete history"
            description="Store the complete blockchain and serve all historical blocks. Needs about 285 GB of disk today, growing by roughly 30 GB a year."
            selected={!isPrunedNode}
          />
          <SelectableOptionCard
            value="pruned"
            title="Pruned node"
            description="Stay a fully validating node on about 113 GB of disk today, growing by roughly 7 GB a year. Choose this when disk space is limited."
            selected={isPrunedNode}
          />
        </Stack>
      </Radio.Group>

      <Group mt="md">
        <Button
          onClick={toggleAdvanced}
          variant="outline"
          aria-expanded={advancedOpened}
          aria-controls={ADVANCED_CONFIG_ID}
          styles={{
            root: {
              height: "auto",
              minHeight: "var(--button-height)",
              maxWidth: "100%",
            },
            label: { whiteSpace: "normal" },
          }}
        >
          {advancedOpened
            ? "Close Advanced Configuration"
            : "Advanced Configuration"}
        </Button>
      </Group>
    </AccordionItemComponent>
  );
};

export default MoneroNodeSection;
