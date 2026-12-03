"use client";

import { useState } from "react";
import {
  ActionIcon,
  Box,
  Button,
  Group,
  Modal,
  Text,
  Tooltip,
} from "@mantine/core";
import { TbReload } from "react-icons/tb";
import { useResetConfig } from "@/hooks/use-reset-config";

const ResetConfigButton = () => {
  const [opened, setOpened] = useState(false);
  const resetConfig = useResetConfig();

  const handleConfirm = () => {
    setOpened(false);
    resetConfig();
  };

  return (
    <>
      <Box visibleFrom="md">
        <Button
          variant="subtle"
          color="gray"
          size="compact-md"
          leftSection={<TbReload size={16} />}
          onClick={() => setOpened(true)}
        >
          Reset to defaults
        </Button>
      </Box>
      <Box hiddenFrom="md">
        <Tooltip label="Reset to defaults" position="bottom-end" withArrow>
          <ActionIcon
            variant="subtle"
            color="gray"
            size="lg"
            aria-label="Reset to defaults"
            onClick={() => setOpened(true)}
          >
            <TbReload size={20} />
          </ActionIcon>
        </Tooltip>
      </Box>
      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        title="Reset to defaults?"
        centered
      >
        <Text size="sm">
          This restores every setting in this configuration to its default and
          removes the passwords saved in this browser (RPC login, wallet RPC,
          Grafana). It cannot be undone.
        </Text>
        <Group justify="flex-end" mt="md">
          <Button variant="default" onClick={() => setOpened(false)}>
            Cancel
          </Button>
          <Button color="red" onClick={handleConfirm}>
            Reset
          </Button>
        </Group>
      </Modal>
    </>
  );
};

export default ResetConfigButton;
