"use client";

import { useState } from "react";
import { stringify } from "yaml";
import { CodeHighlightTabs, Diff } from "@mantine/code-highlight";
import { FaDocker } from "react-icons/fa";
import { Compose } from "compose-spec-schema";
import { Button, Group } from "@mantine/core";
import { TbDownload, TbGitCompare, TbX } from "react-icons/tb";

interface ComposePreviewProps {
  dockerCompose: Compose;
}

const ComposePreview = ({ dockerCompose }: ComposePreviewProps) => {
  const composeYaml = stringify(dockerCompose);
  const [baseline, setBaseline] = useState<string | null>(null);

  const handleDownload = () => {
    const blob = new Blob([composeYaml], { type: "text/yaml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "docker-compose.yml";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      {baseline === null ? (
        <CodeHighlightTabs
          code={[
            {
              code: composeYaml,
              language: "yaml",
              fileName: "docker-compose.yml",
              icon: <FaDocker />,
            },
          ]}
          styles={{
            root: {
              overflow: "auto",
              borderRadius: "4px",
            },
          }}
        />
      ) : (
        <Diff
          previousValue={baseline}
          currentValue={composeYaml}
          diffMethod="lines"
          contextLines={3}
          styles={{ root: { overflow: "auto", borderRadius: "4px" } }}
        />
      )}
      <Group mt="sm" gap="sm">
        <Button
          variant="light"
          leftSection={<TbDownload />}
          onClick={handleDownload}
        >
          Download docker-compose.yml
        </Button>
        {baseline === null ? (
          <Button
            variant="default"
            leftSection={<TbGitCompare />}
            onClick={() => setBaseline(composeYaml)}
          >
            Compare changes
          </Button>
        ) : (
          <>
            <Button
              variant="default"
              leftSection={<TbGitCompare />}
              onClick={() => setBaseline(composeYaml)}
            >
              Reset baseline
            </Button>
            <Button
              variant="subtle"
              color="gray"
              leftSection={<TbX />}
              onClick={() => setBaseline(null)}
            >
              Stop comparing
            </Button>
          </>
        )}
      </Group>
    </>
  );
};

export default ComposePreview;
