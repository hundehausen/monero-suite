import { Popover, Radio } from "@mantine/core";
import type { IconType } from "react-icons";
import { LuInfo } from "react-icons/lu";
import classes from "./SelectableOptionCard.module.css";

type Option = { value: string; label: string; icon: IconType; description: string };

export default function NodeChoice({
  label, value, options, onChange, hint,
}: {
  label: string;
  value: string;
  options: [Option, Option];
  onChange: (choice: string) => void;
  hint?: string;
}) {
  return (
    <div>
      <div className={classes.label}>
        {label}
        <Popover width="min(340px, 90vw)" shadow="md" withArrow>
          <Popover.Target>
            <button className={classes.info} aria-label={`About ${label.toLowerCase()}`}>
              <LuInfo size={14} />
            </button>
          </Popover.Target>
          <Popover.Dropdown className={classes.help}>
            {hint && <p>{hint}</p>}
            {options.map((option) => (
              <p key={option.value}><strong>{option.label}:</strong> {option.description}</p>
            ))}
          </Popover.Dropdown>
        </Popover>
      </div>
      <Radio.Group aria-label={label} value={value} onChange={onChange}>
        <div className={classes.options}>
          {options.map(({ value: id, label: name, icon: Icon }) => (
            <Radio.Card key={id} value={id} checked={value === id} className={classes.card} withBorder={false}>
              <Icon size={17} aria-hidden />{name}
            </Radio.Card>
          ))}
        </div>
      </Radio.Group>
    </div>
  );
}
