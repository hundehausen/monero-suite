"use client";

import { Anchor, Text, Badge } from "@mantine/core";
import { useServicesContext, useCuprateState } from "@/hooks/services-context";
import AccordionItemComponent from "./AccordionItemComponent";

const CuprateSection = () => {
  const { services } = useServicesContext();
  const {
    isCuprateEnabled,
    setIsCuprateEnabled,
  } = useCuprateState();

  return (
    <AccordionItemComponent
      value="cuprate-node"
      checked={isCuprateEnabled}
      onToggle={setIsCuprateEnabled}
      toggleLabel="Enable Cuprate Node"
      title={
        <>
          Cuprate Node
          <Badge color="red" size="sm" ml={8} tt="none">
            Experimental
          </Badge>
        </>
      }
    >
      <Text size="sm">{services["cuprate"].description}</Text>
      <Anchor href="https://github.com/Cuprate/cuprate" target="_blank">
        Learn more about Cuprate.
      </Anchor>

      {isCuprateEnabled && (
        <Text size="sm">
          The port mapping on the host is on port 18090, the internal port is
          18089. This is to avoid overlapping port conflicts with monerod and
          monero-wallet-rpc.
        </Text>
      )}
    </AccordionItemComponent>
  );
};

export default CuprateSection;
