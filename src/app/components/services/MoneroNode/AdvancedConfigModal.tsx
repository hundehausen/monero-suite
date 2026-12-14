"use client";

import {
  Accordion,
  Anchor,
  Button,
  Group,
  Modal,
  ScrollArea,
  Text,
} from "@mantine/core";
import { TbExternalLink } from "react-icons/tb";
import LoggingSection from "./LoggingSection";
import StorageSection from "./StorageSection";
import NetworkSecuritySection from "./NetworkSecuritySection";
import NodeConnectionsSection from "./NodeConnectionsSection";
import P2PNetworkSection from "./P2PNetworkSection";
import TorI2PSection from "./TorI2PSection";
import PerformanceSection from "./PerformanceSection";
import BootstrapNodeSection from "./BootstrapNodeSection";
import RpcZmqSection from "./RpcZmqSection";
import NotificationsSection from "./NotificationsSection";
import MiningSection from "./MiningSection";

export default function AdvancedConfigModal({
  opened,
  onClose,
}: {
  opened: boolean;
  onClose: () => void;
}) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Advanced node settings"
      size="xl"
      radius="lg"
      scrollAreaComponent={ScrollArea.Autosize}
      closeButtonProps={{ "aria-label": "Close" }}
    >
      <Group mb="md" justify="space-between">
        <Text size="sm" c="dimmed">Changes apply to your stack immediately.</Text>
        <Anchor
          href="https://docs.getmonero.org/interacting/monerod-reference/"
          target="_blank"
          rel="noopener noreferrer"
          fz="sm"
        >
          Monerod reference <TbExternalLink size={14} aria-hidden />
        </Anchor>
      </Group>

      {/* Collapsed sections unmount, so only the open one re-renders per keystroke. */}
      <Accordion multiple defaultValue={["logging"]} keepMounted={false}>
        <LoggingSection />
        <StorageSection />
        <NetworkSecuritySection />
        <NodeConnectionsSection />
        <P2PNetworkSection />
        <TorI2PSection />
        <PerformanceSection />
        <BootstrapNodeSection />
        <RpcZmqSection />
        <NotificationsSection />
        <MiningSection />
      </Accordion>

      <Group justify="flex-end" mt="xl" pr={20}>
        <Button onClick={onClose}>Done</Button>
      </Group>
    </Modal>
  );
}
