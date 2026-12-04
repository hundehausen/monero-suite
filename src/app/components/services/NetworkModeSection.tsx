"use client";

import { networkModes } from "@/hooks/use-services";
import { Radio, Stack } from "@mantine/core";
import { useNetworkModeState } from "@/hooks/services-context";
import AccordionItemComponent from "./AccordionItemComponent";
import SelectableOptionCard from "./SelectableOptionCard";

const NetworkModeSection = () => {
  const { networkMode, setNetworkMode } = useNetworkModeState();

  return (
    <AccordionItemComponent
      value="exposed"
      title="Where is your Docker host located?"
    >
      <Radio.Group
        value={networkMode}
        onChange={(value) => {
          if (value === networkModes.local || value === networkModes.exposed) {
            setNetworkMode(value);
          }
        }}
        label="Server location"
        description="Choose the option that matches how your Docker host connects to the internet."
      >
        <Stack gap="xs" mt="xs">
          <SelectableOptionCard
            value={networkModes.local}
            title="Local network (NAT)"
            badge="Home setup"
            description="For a home machine or server behind a router. Service ports stay on localhost, and the Monero P2P port stays unpublished unless Node visibility is Public."
            selected={networkMode === networkModes.local}
          />
          <SelectableOptionCard
            value={networkModes.exposed}
            title="VPS / public server"
            badge="Directly exposed"
            description="For a cloud server or machine connected directly to the internet. Service ports can be reachable publicly, so expose only the services you intend to share."
            selected={networkMode === networkModes.exposed}
          />
        </Stack>
      </Radio.Group>
    </AccordionItemComponent>
  );
};

export default NetworkModeSection;
