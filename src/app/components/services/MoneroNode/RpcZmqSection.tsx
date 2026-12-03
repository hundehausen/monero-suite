"use client";

import { useMemo } from "react";
import { NumberInput, SimpleGrid, Switch, TextInput, Title } from "@mantine/core";
import { useMonerodState, useServicesContext } from "@/hooks/services-context";
import {
  getMonerodCollisionRoleLabel,
  getMonerodZmqPortCollisions,
} from "@/lib/service-generators/monerod";
import { stackNeedsZmq } from "@/lib/stack-needs-zmq";
import {
  joinRpcLogin,
  rpcPasswordError,
  rpcUserError,
  splitRpcLogin,
} from "@/lib/schemas";
import ExplainingLabel from "../../ExplainingLabel";
import SecretInput from "../../SecretInput";
import AccordionItemComponent from "../AccordionItemComponent";

const RpcZmqSection = () => {
  const {
    rpcLogin,
    setRpcLogin,
    disableRpcBan,
    setDisableRpcBan,
    zmqPubEnabled,
    setZmqPubEnabled,
    zmqPubBindPort,
    setZmqPubBindPort,
  } = useMonerodState();

  // The login is saved as one `user:password` secret; the form shows it as two fields.
  const { user: rpcUser, password: rpcPassword } = splitRpcLogin(rpcLogin);

  const { stateFunctions: s } = useServicesContext();

  // P2Pool, Monitoring, and Light Wallet Server require the ZMQ feed, so the
  // switch is forced on while any is enabled. Display is derived; zmqPubEnabled stays user-set.
  const needsZmq = stackNeedsZmq(s.p2PoolMode, s.isMonitoring, s.isMoneroLws);
  const zmqEffectivelyOn = zmqPubEnabled || needsZmq;

  const zmqPortCollisions = useMemo(
    () =>
      getMonerodZmqPortCollisions(
        zmqPubEnabled,
        zmqPubBindPort,
        s.p2PoolMode,
        s.isMonitoring,
        s.p2pBindPort,
        s.isMoneroLws
      ),
    [zmqPubEnabled, zmqPubBindPort, s.p2PoolMode, s.isMonitoring, s.p2pBindPort, s.isMoneroLws]
  );

  const zmqPortCollisionError =
    zmqPortCollisions.length > 0
      ? `This ZMQ publisher port is used by monerod's ${zmqPortCollisions
          .map((port) => getMonerodCollisionRoleLabel("zmq", port))
          .join(" and ")} port inside the container. Choose a different port.`
      : undefined;

  return (
    <AccordionItemComponent
      value="rpc_zmq"
      title={<Title order={4}>RPC/ZMQ</Title>}
    >
      <SimpleGrid cols={1} spacing="md">
        <TextInput
          label={
            <ExplainingLabel
              label="RPC user"
              explanation="Username for RPC authentication. Leave both fields empty to run the RPC server without a login."
            />
          }
          value={rpcUser}
          onChange={(event) =>
            setRpcLogin(joinRpcLogin(event.currentTarget.value, rpcPassword))
          }
          autoComplete="off"
          error={rpcUserError(rpcUser, rpcPassword) ?? undefined}
        />
        <SecretInput
          label="RPC password"
          explanation="Password for RPC authentication. Every RPC client must send it. Stored in this browser only, not in the shareable URL."
          value={rpcPassword}
          onChange={(password) => setRpcLogin(joinRpcLogin(rpcUser, password))}
          error={rpcPasswordError(rpcUser, rpcPassword)}
        />
        <Switch
          label={
            <ExplainingLabel
              label="Disable RPC Ban"
              explanation="Don't automatically ban hosts that trigger RPC errors. Recommended when using Tor, since Tor exit nodes may share IPs and an unfair ban could block legitimate wallets."
            />
          }
          checked={disableRpcBan}
          onChange={(event) => setDisableRpcBan(event.currentTarget.checked)}
        />
        <Switch
          label={
            <ExplainingLabel
              label="Enable ZMQ Publisher"
              explanation={
                needsZmq
                  ? "Required by P2Pool / Monitoring / Light Wallet Server — cannot be disabled while any of these is enabled."
                  : "ZMQ interface enables applications to subscribe to node events like new blocks or transactions."
              }
            />
          }
          checked={zmqEffectivelyOn}
          disabled={needsZmq}
          onChange={(event) => setZmqPubEnabled(event.currentTarget.checked)}
        />
        {zmqEffectivelyOn && (
          <NumberInput
            label={
              <ExplainingLabel
                label="ZMQ Publisher Port"
                explanation="Port for the ZMQ publisher. Default is 18083."
              />
            }
            value={parseInt(zmqPubBindPort)}
            onChange={(value) => setZmqPubBindPort(String(value))}
            min={1025}
            max={65535}
            error={zmqPortCollisionError}
          />
        )}
      </SimpleGrid>
    </AccordionItemComponent>
  );
};

export default RpcZmqSection;
