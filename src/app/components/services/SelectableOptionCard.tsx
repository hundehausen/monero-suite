import { Badge, Group, Radio, Stack, Text } from "@mantine/core";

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
    p="md"
    styles={{
      card: {
        borderColor: selected
          ? "var(--mantine-primary-color-filled)"
          : undefined,
        backgroundColor: selected
          ? "var(--mantine-primary-color-light)"
          : undefined,
        transition: "border-color 120ms ease, background-color 120ms ease",
      },
    }}
  >
    <Group wrap="nowrap" align="flex-start">
      <Radio.Indicator />
      <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
        <Group gap="xs" align="center">
          <Text fw={600}>{title}</Text>
          {badge && (
            <Badge
              size="xs"
              variant="light"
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
