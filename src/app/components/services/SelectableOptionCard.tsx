import { Badge, Group, Radio, Stack, Text } from "@mantine/core";
import classes from "./SelectableOptionCard.module.css";

interface SelectableOptionCardProps {
  value: string;
  title: string;
  description: string;
  badge?: string;
  selected: boolean;
}

const SelectableOptionCard = ({
  value,
  title,
  description,
  badge,
  selected,
}: SelectableOptionCardProps) => (
  <Radio.Card
    value={value}
    checked={selected}
    withBorder
    radius="md"
    p="sm"
    className={classes.card}
  >
    <Group wrap="nowrap" align="flex-start">
      <Radio.Indicator />
      <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
        <Group gap="xs" align="center">
          <Text fw={600} size="sm">
            {title}
          </Text>
          {badge && (
            <Badge
              size="sm"
              variant="light"
              tt="none"
              color={badge === "Recommended" ? "monero-orange" : "gray"}
            >
              {badge}
            </Badge>
          )}
        </Group>
        <Text size="sm" c="dimmed">
          {description}
        </Text>
      </Stack>
    </Group>
  </Radio.Card>
);

export default SelectableOptionCard;
