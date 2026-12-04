import { ReactNode } from "react";
import { Accordion, Badge, Switch, Text } from "@mantine/core";
import { panelStyles } from "./types";
import { sectionByValue, sectionElementId } from "./sections";
import classes from "./AccordionItemComponent.module.css";

interface AccordionItemComponentProps {
  value: string;
  title: string | ReactNode;
  children: ReactNode;
  checked?: boolean;
  alwaysOn?: boolean;
  /** Adds the row switch. Called with the state the user asked for. */
  onToggle?: (checked: boolean) => void;
  /** Accessible name of the row switch, e.g. "Enable Monitoring". */
  toggleLabel?: string;
  /** Short mode summary next to the switch, e.g. "Mini". */
  stateLabel?: string;
}

const controlStyles = {
  control: { paddingInline: "var(--mantine-spacing-sm)" },
  label: { paddingBlock: "var(--mantine-spacing-xs)" },
};

const AccordionItemComponent = ({
  value,
  title,
  children,
  checked,
  alwaysOn,
  onToggle,
  toggleLabel,
  stateLabel,
}: AccordionItemComponentProps) => {
  const section = sectionByValue(value);
  // The control also shows the description, so pin the accessible name to the
  // title: "Monitoring", not "Monitoring Prometheus and Grafana".
  const controlLabel = typeof title === "string" ? title : section?.label ?? value;

  return (
    <Accordion.Item
      id={sectionElementId(value)}
      value={value}
      data-enabled={checked ? "true" : undefined}
      className={classes.item}
    >
      <div className={classes.row}>
        <Accordion.Control
          className={classes.control}
          styles={controlStyles}
          aria-label={controlLabel}
        >
          <span className={classes.titleGroup}>
            <span className={classes.title}>
              {typeof title === "string" ? (
                <Text span fw={600} size="sm">
                  {title}
                </Text>
              ) : (
                title
              )}
              {alwaysOn ? (
                <Badge size="sm" variant="light" color="gray" tt="none">
                  Always on
                </Badge>
              ) : null}
            </span>
            {section?.description ? (
              <Text span size="xs" c="dimmed" className={classes.description}>
                {section.description}
              </Text>
            ) : null}
          </span>
        </Accordion.Control>
        {onToggle ? (
          <div className={classes.toggle}>
            {stateLabel ? (
              <Text size="xs" c="dimmed">
                {stateLabel}
              </Text>
            ) : null}
            <Switch
              checked={checked === true}
              onChange={(event) => onToggle(event.currentTarget.checked)}
              aria-label={toggleLabel}
              size="sm"
              // Mantine hides the input under the track, so the track is the hit
              // target and the input itself cannot be clicked. Lift the input
              // above it so the whole control is one click target.
              styles={{ input: { zIndex: 1, cursor: "pointer" } }}
            />
          </div>
        ) : null}
      </div>
      <Accordion.Panel styles={panelStyles}>
        {onToggle && checked !== true ? (
          <Text size="xs" c="dimmed">
            Off — use the switch above to add it to your stack.
          </Text>
        ) : null}
        {children}
      </Accordion.Panel>
    </Accordion.Item>
  );
};

export default AccordionItemComponent;
