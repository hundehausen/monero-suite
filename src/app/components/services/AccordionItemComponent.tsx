import { Accordion } from "@mantine/core";
import type { ReactNode } from "react";
import { panelStyles } from "./types";

export default function AccordionItemComponent({
  value, title, children,
}: { value: string; title: ReactNode; children: ReactNode }) {
  return (
    <Accordion.Item value={value}>
      <Accordion.Control>{title}</Accordion.Control>
      <Accordion.Panel styles={panelStyles}>{children}</Accordion.Panel>
    </Accordion.Item>
  );
}
