"use client";

import { useState } from "react";
import {
  Button,
  Group,
  Modal,
  Text,
} from "@mantine/core";
import { LuRotateCcw } from "react-icons/lu";
import { useResetConfig } from "@/hooks/use-reset-config";

const ResetConfigButton = ({ onReset }: { onReset?: () => void }) => {
  const [opened, setOpened] = useState(false);
  const resetConfig = useResetConfig();

  const handleConfirm = () => {
    setOpened(false);
    resetConfig();
    onReset?.();
  };

  return (
    <>
      <button className="text-action" aria-label="Reset to defaults" onClick={() => setOpened(true)}>
        <LuRotateCcw size={14} /> Reset
      </button>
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
          <Button color="red" variant="filled" onClick={handleConfirm}>
            Reset
          </Button>
        </Group>
      </Modal>
    </>
  );
};

export default ResetConfigButton;
