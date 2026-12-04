"use client";

import { useState } from "react";
import { ActionIcon, useMantineColorScheme } from "@mantine/core";
import { FiSun, FiMoon } from "react-icons/fi";
import classes from "./DarkModeToggle.module.css";

const DarkModeToggle = () => {
  const { colorScheme, setColorScheme } = useMantineColorScheme();
  const [spinning, setSpinning] = useState(false);

  const handleToggle = () => {
    setSpinning(true);
    setColorScheme(colorScheme === "dark" ? "light" : "dark");
    setTimeout(() => setSpinning(false), 400);
  };

  return (
    <ActionIcon
      variant="subtle"
      color="gray"
      size="lg"
      onClick={handleToggle}
      aria-label="Toggle dark mode"
      title="Toggle dark mode"
    >
      {colorScheme === "dark" ? (
        <FiSun size={20} className={spinning ? classes.spin : undefined} />
      ) : (
        <FiMoon size={20} className={spinning ? classes.spin : undefined} />
      )}
    </ActionIcon>
  );
};

export default DarkModeToggle;
