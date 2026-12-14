import { createContext, useContext, useState, type ReactNode } from "react";
import { Button, Group, Modal, Stack, Switch, Text } from "@mantine/core";
import { LuChevronRight } from "react-icons/lu";
import { servicesList, type SectionValue } from "./sections";
import styles from "./ServiceCard.module.css";

type ServiceEditor = {
  active: SectionValue | null;
  edit: (value: SectionValue | null) => void;
};
const Editor = createContext<ServiceEditor | null>(null);

export function ServiceEditorProvider({ children }: { children: ReactNode }) {
  const [active, edit] = useState<SectionValue | null>(null);
  return <Editor.Provider value={{ active, edit }}>{children}</Editor.Provider>;
}

export function useServiceEditor() {
  const editor = useContext(Editor);
  if (!editor) throw new Error("Missing ServiceEditorProvider");
  return editor;
}

export function Sprite({ index, size = 42 }: { index: number; size?: number }) {
  return (
    <span aria-hidden className={styles.sprite}
      style={{ width: size, height: size, backgroundPositionY: -index * size }} />
  );
}

interface ServiceCardProps {
  value: SectionValue;
  title: ReactNode;
  children: ReactNode;
  checked: boolean;
  onToggle: (checked: boolean) => void;
  toggleLabel: string;
  stateLabel?: string;
  requiredBy?: string;
}

export default function ServiceCard({
  value, title, checked, onToggle, toggleLabel, stateLabel, requiredBy, children,
}: ServiceCardProps) {
  const { active, edit } = useServiceEditor();
  const info = servicesList.find((service) => service.value === value);
  if (!info) return null;
  const close = () => edit(null);
  const opened = active === value;
  const toggle = (on: boolean) => {
    onToggle(on);
    if (on && ["p2pool", "traefik", "moneropay", "monitoring", "monero-prism", "monero-wallet-rpc", "fcmp-stressnet-node"].includes(value)) {
      edit(value);
    }
  };
  return (
    <div className={styles.card} data-enabled={checked}>
      <button className={styles.about} aria-label={info.label} onClick={() => edit(value)} aria-haspopup="dialog">
        <Sprite index={info.sprite} />
        <span>
          <span className={styles.title}>
            {info.label} <LuChevronRight size={14} />
          </span>
          <span className={styles.description}>
            {requiredBy ? `Required by ${requiredBy}` : stateLabel || info.description}
          </span>
        </span>
      </button>
      <Switch
        aria-label={toggleLabel}
        checked={checked}
        onChange={(event) => toggle(event.currentTarget.checked)}
        disabled={!!requiredBy}
        className={styles.toggle}
        styles={{ input: { zIndex: 1, cursor: requiredBy ? "default" : "pointer" } }}
      />
      <Modal
        opened={opened}
        onClose={close}
        title={<Group gap="sm" wrap="nowrap"><Sprite index={info.sprite} size={36} /><span>{title}</span></Group>}
        size="lg"
        padding="lg"
        radius="lg"
        closeButtonProps={{ "aria-label": "Close" }}
      >
        <Stack gap="md">
          <Switch
            checked={checked}
            label={`Include ${info.label} in your stack`}
            onChange={(e) => onToggle(e.currentTarget.checked)}
            disabled={!!requiredBy}
          />
          {requiredBy && <Text size="sm">Remove {requiredBy} first to disable this service.</Text>}
          {children}
          <Group justify="flex-end">
            <Button onClick={close}>Done</Button>
          </Group>
        </Stack>
      </Modal>
    </div>
  );
}
