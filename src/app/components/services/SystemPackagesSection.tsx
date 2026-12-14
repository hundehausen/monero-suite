"use client";

import { Checkbox } from "@mantine/core";
import { useUpgradeSystemPackagesState } from "@/hooks/services-context";

const SystemPackagesSection = () => {
  const { upgradeSystemPackages, setUpgradeSystemPackages } =
    useUpgradeSystemPackagesState();

  return (
    <Checkbox
      checked={upgradeSystemPackages}
      label="Upgrade existing packages during install"
      description="The installer always refreshes package indexes. A full upgrade can take a while and restart services."
      size="sm"
      onChange={(event) => setUpgradeSystemPackages(event.currentTarget.checked)}
    />
  );
};

export default SystemPackagesSection;
