import { useState, type ComponentProps } from "react";
import { Alert, Button, Group, Stack, Tabs, Text } from "@mantine/core";
import { CodeHighlight, Diff } from "@mantine/code-highlight";
import { LuDownload, LuFileCode, LuGitCompare, LuKeyRound, LuTerminal, LuX } from "react-icons/lu";
import { FaDocker } from "react-icons/fa";
import { strToU8, zipSync } from "fflate";
import InstallScriptPanel from "./InstallScriptPanel";
import classes from "./Preview.module.css";

export type InstallMethod = "install-script" | "docker-compose";

interface PreviewProps {
  initialTab: InstallMethod;
  composeYaml: string;
  bashCommands: string;
  envString: string | null;
  install: ComponentProps<typeof InstallScriptPanel>;
  baseline: string | null;
  setBaseline: (value: string | null) => void;
}

function download(contents: BlobPart, fileName: string) {
  const url = URL.createObjectURL(new Blob([contents], {
    type: fileName.endsWith(".zip") ? "application/zip" : "application/octet-stream",
  }));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Preview({
  initialTab, composeYaml, bashCommands, envString, install, baseline, setBaseline,
}: PreviewProps) {
  const [tab, setTab] = useState<string | null>(initialTab);
  const blocked = install.hasDefaultDomain || install.hasMonerodPortCollision || install.hasP2PoolInvalidAddress;
  const files = [
    { id: "docker-compose", name: "docker-compose.yml", code: composeYaml, language: "yaml" },
    { id: "env", name: ".env", code: envString, language: "ini" },
    { id: "bash", name: "setup.sh", code: bashCommands, language: "bash" },
  ];

  const downloadBundle = () => {
    const entries = Object.fromEntries(
      files.flatMap(({ name, code }) => code ? [[name, strToU8(code)]] : [])
    );
    download(zipSync(entries).slice(), "monero-suite.zip");
  };

  return (
    <Tabs value={tab} onChange={setTab} keepMounted={false} className={classes.tabs}>
      <Tabs.List className={classes.list}>
        <Tabs.Tab value="install-script" leftSection={<LuTerminal />}>Install script</Tabs.Tab>
        <Tabs.Tab value="docker-compose" leftSection={<FaDocker />} aria-label="Docker Compose">Compose</Tabs.Tab>
        <Tabs.Tab value="env" leftSection={<LuKeyRound />}>.env</Tabs.Tab>
        <Tabs.Tab value="bash" leftSection={<LuFileCode />}>Bash</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="install-script">
        <InstallScriptPanel {...install} />
      </Tabs.Panel>
      {tab !== "install-script" && (
        <Stack gap="sm" py="md">
          <Text size="sm">
            Unzip the files on a host with Docker Compose, then run <code>bash setup.sh</code> in that folder.
            {envString && <> If you download the files separately, make sure the environment file is named <code>.env</code>.</>}
          </Text>
          {blocked && <Alert color="red" title="Fix this first">
            {install.hasDefaultDomain && "Replace example.com in Traefik. "}
            {install.hasMonerodPortCollision && "Resolve the node port conflict in Advanced. "}
            {install.hasP2PoolInvalidAddress && "Enter a valid P2Pool payout address."}
          </Alert>}
          {install.defaultSecretWarnings.map((warning) => <Alert key={warning} color="yellow">{warning}</Alert>)}
          <Group gap="xs">
            <Button leftSection={<LuDownload />} size="xs" disabled={blocked} onClick={downloadBundle}>
              Download ZIP
            </Button>
            {files.map(({ name, code }) => code && (
              <Button key={name} leftSection={<LuDownload />} variant="default" size="xs"
                aria-label={`Download ${name}`} disabled={blocked} onClick={() => download(code, name)}>
                {name}
              </Button>
            ))}
          </Group>
        </Stack>
      )}
      {files.map(({ id, name, code, language }) => (
        <Tabs.Panel value={id} key={id}>
          <Group justify="space-between" mb="xs" gap="xs">
            <Text size="sm" fw={600}>{name}</Text>
            {id === "docker-compose" && (
              <Group gap="xs">
                <Button size="compact-xs" variant="subtle" leftSection={<LuGitCompare />} onClick={() => setBaseline(composeYaml)}>
                  {baseline === null ? "Compare changes" : "Reset baseline"}
                </Button>
                {baseline !== null && (
                  <Button size="compact-xs" variant="subtle" color="gray" leftSection={<LuX />} onClick={() => setBaseline(null)}>
                    Stop comparing
                  </Button>
                )}
              </Group>
            )}
          </Group>
          {id === "docker-compose" && baseline !== null ? (
            <Stack gap="xs">
              <Text c="dimmed" size="sm">Close this window, change your stack and reopen Preview files to compare.</Text>
              <Diff previousValue={baseline} currentValue={composeYaml} diffMethod="lines" contextLines={3} />
            </Stack>
          ) : code ? (
            <CodeHighlight code={code} language={language} withLineNumbers />
          ) : (
            <Text size="sm" c="dimmed">This stack doesn&apos;t need an environment file.</Text>
          )}
        </Tabs.Panel>
      ))}
    </Tabs>
  );
}
