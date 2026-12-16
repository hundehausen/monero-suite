import {
  Service,
  architectures,
  p2poolModes,
  P2PoolMode,
  minigModes,
  torProxyModes,
} from "@/lib/service-types";
import { safeParse, moneroAddressSchema } from "@/lib/schemas";
import { CONTAINER_IMAGES, P2POOL_PORTS, MONEROD_PORTS, SERVICE_IPS } from "@/lib/constants";
import { getPortBinding, getTorNetworkConfig } from "@/lib/container-helpers";
import type { FullConfig } from "@/lib/config-schema";
import { shouldConfigureFirewall } from "@/lib/firewall";
import type { GenerationCtx } from "./ctx";

export function getP2PoolContainerName(p2PoolMode: P2PoolMode): string {
  if (p2PoolMode === p2poolModes.mini) return "p2pool-mini";
  if (p2PoolMode === p2poolModes.nano) return "p2pool-nano";
  return "p2pool";
}

export const createP2PoolService = (
  config: FullConfig,
  ctx: GenerationCtx
): Service => {
  const { p2PoolMode, p2PoolPayoutAddress, p2PoolMiningThreads, isP2PoolStratumPublic } = config.p2pool;
  const miningMode = config.mining.miningMode;
  const torProxyMode = config.tor.torProxyMode;
  const attachTorNet =
    torProxyMode !== torProxyModes.none ||
    (config.tor.hsP2Pool && p2PoolMode !== p2poolModes.none);
  const networkMode = config.networkMode;
  const zmqPubPort = ctx.zmqPubPort ?? MONEROD_PORTS.zmqPub;
  const sPayoutAddress = safeParse(moneroAddressSchema, p2PoolPayoutAddress, "");
  const p2PoolContainerName = getP2PoolContainerName(p2PoolMode);
  const p2pPort =
    p2PoolMode === p2poolModes.mini
      ? P2POOL_PORTS.p2pMini
      : p2PoolMode === p2poolModes.nano
        ? P2POOL_PORTS.p2pNano
        : P2POOL_PORTS.p2pFull;

  return ({
    name: "P2Pool",
    description:
      "Mine Monero without trusting a centralized pool. P2Pool connects miners directly to each other, keeping the network decentralized. You keep full control of your mining rewards.",
    checked: p2PoolMode,
    required: false,
    architecture: [architectures.linuxAmd, architectures.linuxArm],
    volumes: {
      "p2pool-data": {},
    },
    ufw:
      shouldConfigureFirewall(config) && p2PoolMode !== p2poolModes.none
        ? [
            `${p2pPort}/tcp`,
            ...(isP2PoolStratumPublic ? [`${P2POOL_PORTS.stratum}/tcp`] : []),
          ]
        : undefined,
    code: {
      [p2PoolContainerName]: {
        image: CONTAINER_IMAGES.p2pool,
        restart: "unless-stopped",
        container_name: p2PoolContainerName,
        tty: true,
        stdin_open: true,
        volumes: [
          "p2pool-data:/home/p2pool",
          "/dev/hugepages:/dev/hugepages:rw",
        ],
        ports: [
          isP2PoolStratumPublic
            ? `${P2POOL_PORTS.stratum}:${P2POOL_PORTS.stratum}`
            : getPortBinding(networkMode, P2POOL_PORTS.stratum),
          `${p2pPort}:${p2pPort}`,
        ],
        ...getTorNetworkConfig(attachTorNet, SERVICE_IPS.p2pool, [p2PoolContainerName]),
        depends_on: {
          monerod: {
            condition: "service_started",
          },
        },
        command: [
          "--wallet",
          sPayoutAddress,
          "--stratum",
          `0.0.0.0:${P2POOL_PORTS.stratum}`,
          "--p2p",
          `0.0.0.0:${p2pPort}`,
          "--rpc-port",
          `${MONEROD_PORTS.rpcRestricted}`,
          "--zmq-port",
          `${zmqPubPort}`,
          ...(torProxyMode !== torProxyModes.none
            ? ["--host", `${SERVICE_IPS.monerod}`, "--no-dns"]
            : ["--host", "monerod"]),
          ...(miningMode === minigModes.p2pool
            ? ["--start-mining", `${p2PoolMiningThreads}`]
            : []),
          ...(p2PoolMode === p2poolModes.mini ? ["--mini"] : []),
          ...(p2PoolMode === p2poolModes.nano ? ["--nano"] : []),
          // /home/p2pool is writable, so p2pool v4.18 writes ./p2pool.log there.
          "--no-log-file",
        ],
      },
    },
  });
};
