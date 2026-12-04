"use client";

import { CodeHighlightTabs } from "@mantine/code-highlight";
import { SiDotenv } from "react-icons/si";

interface EnvPreviewProps {
  env: string;
}

const EnvPreview = ({ env }: EnvPreviewProps) => {
  return (
    <CodeHighlightTabs
      code={[
        {
          code: env,
          language: "ini",
          fileName: ".env",
          icon: <SiDotenv />,
        },
      ]}
      withLineNumbers
      radius={0}
      styles={{
        root: {
          overflow: "auto",
        },
      }}
    />
  );
};

export default EnvPreview;
