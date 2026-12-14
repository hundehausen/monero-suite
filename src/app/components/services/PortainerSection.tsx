"use client";

import { Text } from "@mantine/core";
import { useServicesContext, usePortainerState } from "@/hooks/services-context";
import ServiceCard from "./ServiceCard";

const PortainerSection = () => {
  const { services } = useServicesContext();
  const {
    isPortainer,
    setIsPortainer,
  } = usePortainerState();

  return (
    <ServiceCard
      value="portainer"
      title="Portainer"
      checked={isPortainer}
      onToggle={setIsPortainer}
      toggleLabel="Portainer"
    >
      <Text size="sm">{services["portainer"].description}</Text>
    </ServiceCard>
  );
};

export default PortainerSection;
