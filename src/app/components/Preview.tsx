"use client";

import { useState, type ComponentProps } from "react";
import { Box, Button, Card, Group, Tabs, Text, Tooltip } from "@mantine/core";
import { CodeHighlightTabs, Diff } from "@mantine/code-highlight";
import { FaDocker, FaLinux } from "react-icons/fa";
import { SiDotenv, SiGnubash } from "react-icons/si";
import { TbDownload, TbGitCompare, TbX } from "react-icons/tb";
import type { Compose } from "compose-spec-schema";
import { stringify } from "yaml";
import BashPreview from "./BashPreview";
import EnvPreview from "./EnvPreview";
import InstallScriptPanel from "./InstallScriptPanel";
import classes from "./Preview.module.css";

interface PreviewProps {
  dockerCompose: Compose;
  bashCommands: string;
  envString: string | null;
  hasDefaultDomain: boolean;
  install: ComponentProps<typeof InstallScriptPanel>;
  /** Fill the pane height on desktop instead of growing with the code. */
  fill: boolean;
  /** Short tab labels, for the narrow pane of the three-column layout. */
  compact?: boolean;
}

const download = (contents: string, type: string, fileName: string) => {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
};

const EmptyState = ({ children }: { children: React.ReactNode }) => (
  <Text size="sm" c="dimmed" p="md" maw={520}>
    {children}
  </Text>
);

/** Full label on a wide pane, short one on a phone. */
const TabLabel = ({
  full,
  short,
  compact,
}: {
  full: string;
  short: string;
  compact: boolean;
}) => {
  if (compact) return short;
  return (
    <>
      <Box component="span" visibleFrom="sm">
        {full}
      </Box>
      <Box component="span" hiddenFrom="sm">
        {short}
      </Box>
    </>
  );
};

/** Tab icons cost a phone a whole second row, so they are desktop-only. */
const TabIcon = ({ children }: { children: React.ReactNode }) => (
  <Box component="span" visibleFrom="sm" display="inline-flex">
    {children}
  </Box>
);

const Preview = ({
  dockerCompose,
  bashCommands,
  envString,
  hasDefaultDomain,
  install,
  fill,
  compact = false,
}: PreviewProps) => {
  const [activeTab, setActiveTab] = useState<string | null>("docker-compose");
  const [baseline, setBaseline] = useState<string | null>(null);
  const composeYaml = stringify(dockerCompose);

  return (
    <Card
      withBorder
      padding={0}
      radius="md"
      className={fill ? `${classes.card} ${classes.fill}` : classes.card}
    >
      <Tabs value={activeTab} onChange={setActiveTab} className={classes.tabs}>
        <Tabs.List className={classes.tabList}>
          <Tabs.Tab
            value="docker-compose"
            leftSection={
              <TabIcon>
                <FaDocker />
              </TabIcon>
            }
          >
            <TabLabel full="Docker Compose" short="Compose" compact={compact} />
          </Tabs.Tab>
          <Tabs.Tab
            value="bash-script"
            leftSection={
              <TabIcon>
                <SiGnubash />
              </TabIcon>
            }
          >
            <TabLabel full="Bash Commands" short="Bash" compact={compact} />
          </Tabs.Tab>
          <Tabs.Tab
            value="env"
            leftSection={
              <TabIcon>
                <SiDotenv />
              </TabIcon>
            }
          >
            <TabLabel
              full="Environment Variables"
              short="Env"
              compact={compact}
            />
          </Tabs.Tab>
          <Tabs.Tab
            value="install-script"
            leftSection={
              <TabIcon>
                <FaLinux />
              </TabIcon>
            }
          >
            <TabLabel full="Install Script" short="Install" compact={compact} />
          </Tabs.Tab>

          <div className={classes.toolbar}>
            {activeTab === "docker-compose" && (
              <Group gap="xs" wrap="nowrap">
                {baseline === null ? (
                  <Button
                    variant="subtle"
                    color="gray"
                    size="compact-sm"
                    leftSection={<TbGitCompare />}
                    onClick={() => setBaseline(composeYaml)}
                  >
                    Compare changes
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="subtle"
                      color="gray"
                      size="compact-sm"
                      leftSection={<TbGitCompare />}
                      onClick={() => setBaseline(composeYaml)}
                    >
                      Reset baseline
                    </Button>
                    <Button
                      variant="subtle"
                      color="gray"
                      size="compact-sm"
                      leftSection={<TbX />}
                      onClick={() => setBaseline(null)}
                    >
                      Stop comparing
                    </Button>
                  </>
                )}
                <Button
                  variant="light"
                  size="compact-sm"
                  leftSection={<TbDownload />}
                  aria-label="Download docker-compose.yml"
                  onClick={() =>
                    download(composeYaml, "text/yaml", "docker-compose.yml")
                  }
                >
                  Download
                </Button>
              </Group>
            )}
            {activeTab === "env" && envString && (
              <Tooltip
                label="Replace all example.com domains in the Traefik section first"
                disabled={!hasDefaultDomain}
              >
                <Button
                  variant="light"
                  size="compact-sm"
                  leftSection={<TbDownload />}
                  aria-label="Download .env"
                  disabled={hasDefaultDomain}
                  onClick={() => download(envString, "text/plain", ".env")}
                >
                  Download
                </Button>
              </Tooltip>
            )}
          </div>
        </Tabs.List>

        <Tabs.Panel value="docker-compose" className={classes.panel}>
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
              withLineNumbers
              radius={0}
              classNames={{ root: classes.code }}
            />
          ) : (
            <Diff
              previousValue={baseline}
              currentValue={composeYaml}
              diffMethod="lines"
              contextLines={3}
              classNames={{ root: classes.code }}
            />
          )}
        </Tabs.Panel>

        <Tabs.Panel value="bash-script" className={classes.panel}>
          {bashCommands ? (
            <BashPreview bashCommands={bashCommands} />
          ) : (
            <EmptyState>
              Nothing to run on the host yet. Monitoring and Cuprate add
              commands here when you switch them on.
            </EmptyState>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="env" className={classes.panel}>
          {envString ? (
            <EnvPreview env={envString} />
          ) : (
            <EmptyState>
              No environment variables yet. Monero Wallet RPC and Monitoring
              write credentials here when you switch them on.
            </EmptyState>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="install-script" className={classes.panel}>
          <InstallScriptPanel {...install} />
        </Tabs.Panel>
      </Tabs>
    </Card>
  );
};

export default Preview;
