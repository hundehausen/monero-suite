"use client";

import { Card, Checkbox, Stack, Text } from "@mantine/core";
import { useUpgradeSystemPackagesState } from "@/hooks/services-context";

const SystemPackagesSection = () => {
  const { upgradeSystemPackages, setUpgradeSystemPackages } =
    useUpgradeSystemPackagesState();

  return (
    <Card withBorder padding="md" radius="md">
      <Stack gap="sm">
        <Text fw={500}>System packages</Text>
        <Text size="sm" c="dimmed">
          Package indexes are always refreshed so Docker can be installed. A
          full apt/dnf upgrade is optional. It can take a long time or restart
          services.
        </Text>
        <Checkbox
          checked={upgradeSystemPackages}
          label="Upgrade existing packages during install"
          labelPosition="left"
          size="lg"
          onChange={(event) =>
            setUpgradeSystemPackages(event.currentTarget.checked)
          }
        />
      </Stack>
    </Card>
  );
};

export default SystemPackagesSection;
