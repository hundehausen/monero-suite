"use client";

import { Text } from "@mantine/core";
import { useServicesContext, usePortainerState } from "@/hooks/services-context";
import AccordionItemComponent from "./AccordionItemComponent";

const PortainerSection = () => {
  const { services } = useServicesContext();
  const {
    isPortainer,
    setIsPortainer,
  } = usePortainerState();

  return (
    <AccordionItemComponent
      value="portainer"
      title="Portainer"
      checked={isPortainer}
      onToggle={setIsPortainer}
      toggleLabel="Portainer"
    >
      <Text size="sm">{services["portainer"].description}</Text>
    </AccordionItemComponent>
  );
};

export default PortainerSection;
