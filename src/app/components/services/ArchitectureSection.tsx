"use client";

import { architectures } from "@/hooks/use-services";
import { Radio, Stack } from "@mantine/core";
import { useArchitectureState } from "@/hooks/services-context";
import AccordionItemComponent from "./AccordionItemComponent";
import SelectableOptionCard from "./SelectableOptionCard";

const ArchitectureSection = () => {
  const { architecture, setArchitecture } = useArchitectureState();

  return (
    <AccordionItemComponent
      value="architecture"
      title="CPU Architecture"
    >
      <Radio.Group
        value={architecture}
        onChange={(value) => {
          if (
            value === architectures.linuxAmd ||
            value === architectures.linuxArm
          ) {
            setArchitecture(value);
          }
        }}
        label="Server processor"
        description="Choose your Docker host's CPU architecture. On Linux, run uname -m to check which option you need."
      >
        <Stack gap="xs" mt="xs">
          <SelectableOptionCard
            value={architectures.linuxAmd}
            title="Intel / AMD"
            badge="AMD64"
            description="For most PCs and VPS instances. Choose this when uname -m reports x86_64 or amd64."
            selected={architecture === architectures.linuxAmd}
          />
          <SelectableOptionCard
            value={architectures.linuxArm}
            title="ARM64"
            badge="ARM devices"
            description="For ARM-based servers and devices such as a Raspberry Pi running a 64-bit OS. Choose this when uname -m reports aarch64 or arm64."
            selected={architecture === architectures.linuxArm}
          />
        </Stack>
      </Radio.Group>
    </AccordionItemComponent>
  );
};

export default ArchitectureSection;
