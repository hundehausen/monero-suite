"use client";

import { SimpleGrid, TextInput, Title } from "@mantine/core";
import { useMonerodState } from "@/hooks/services-context";
import {
  joinRpcLogin,
  rpcPasswordError,
  rpcUserError,
  splitRpcLogin,
} from "@/lib/schemas";
import ExplainingLabel from "../../ExplainingLabel";
import SecretInput from "../../SecretInput";
import AccordionItemComponent from "../AccordionItemComponent";

const BootstrapNodeSection = () => {
  const {
    bootstrapDaemonAddress,
    setBootstrapDaemonAddress,
    bootstrapDaemonLogin,
    setBootstrapDaemonLogin,
  } = useMonerodState();

  // The login is saved as one `user:password` secret; the form shows it as two fields.
  const { user: bootstrapUser, password: bootstrapPassword } =
    splitRpcLogin(bootstrapDaemonLogin);

  const bootstrapAddressError = (): string | null => {
    if (!bootstrapDaemonAddress) return null;
    const portMatch = bootstrapDaemonAddress.match(/:(\d+)$/);
    if (!portMatch) return "Format: host:port (e.g. node.example.org:18089)";
    const port = parseInt(portMatch[1]);
    if (port < 1 || port > 65535) return "Port must be between 1 and 65535";
    return null;
  };

  return (
    <AccordionItemComponent
      value="bootstrap"
      title={<Title order={4}>Bootstrap Node</Title>}
    >
      <SimpleGrid cols={1} spacing="md">
        <TextInput
          label={
            <ExplainingLabel
              label="Bootstrap Daemon Address"
              explanation="Forward wallet RPC requests to a trusted remote node while your blockchain is still syncing. Wallets can connect and work immediately — even before sync completes. Format: host:port"
            />
          }
          value={bootstrapDaemonAddress}
          onChange={(e) => setBootstrapDaemonAddress(e.currentTarget.value)}
          placeholder="node.example.org:18089"
          error={bootstrapAddressError()}
        />
        {bootstrapDaemonAddress && (
          <>
          <TextInput
            label={
              <ExplainingLabel
                label="Bootstrap Daemon User"
                explanation="Username for accessing the bootstrap daemon if it requires authentication. Leave both fields empty if it does not."
              />
            }
            value={bootstrapUser}
            onChange={(event) =>
              setBootstrapDaemonLogin(
                joinRpcLogin(event.currentTarget.value, bootstrapPassword)
              )
            }
            autoComplete="off"
            error={rpcUserError(bootstrapUser, bootstrapPassword) ?? undefined}
          />
          <SecretInput
            label="Bootstrap Daemon Password"
            explanation="Password for accessing the bootstrap daemon. Stored in this browser only, not in the shareable URL."
            value={bootstrapPassword}
            onChange={(password) =>
              setBootstrapDaemonLogin(joinRpcLogin(bootstrapUser, password))
            }
            error={rpcPasswordError(bootstrapUser, bootstrapPassword)}
          />
          </>
        )}
      </SimpleGrid>
    </AccordionItemComponent>
  );
};

export default BootstrapNodeSection;
