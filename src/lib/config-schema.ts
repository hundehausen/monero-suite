import { z } from "zod";
import { PRISM_TRAEFIK_DEFAULT_DOMAIN } from "@/lib/constants";
import { containerRuntimes } from "@/lib/service-types";
import {
  domainSchema,
  hostPortSchema,
  hostListStringSchema,
  commandValueSchema,
  moneroAddressSchema,
  p2PoolPayoutAddressSchema,
  pathSchema,
  portSchema,
  numericStringSchema,
  signedNumericStringSchema,
  rpcLoginSchema,
  envCredentialSchema,
  acmeEmailSchema,
} from "@/lib/schemas";
import {
  getMonerodP2pPortCollisions,
  getMonerodZmqPortCollisions,
  getMonerodCollisionRoleLabel,
} from "@/lib/service-generators/monerod";

const architectureSchema = z.enum(["linux/amd64", "linux/arm64"]);
const containerRuntimeSchema = z.enum([
  containerRuntimes.docker,
  containerRuntimes.podman,
]);
const networkModeSchema = z.enum(["exposed", "local"]);
const p2PoolModeSchema = z.enum(["none", "mini", "full", "nano"]);
const miningModeSchema = z.enum(["none", "xmrig", "p2pool"]);
const torProxyModeSchema = z.enum(["none", "tx-only", "full"]);
const dnsCheckpointsSchema = z.enum(["default", "skip", "enforce"]);
const watchtowerUpdateFrequencySchema = z.enum(["hourly", "daily", "weekly"]);
const watchtowerCooldownDelaySchema = z.enum(["none", "12h", "24h", "3d", "7d"]);

export const monerodConfigSchema = z.object({
  isMoneroPublicNode: z.boolean(),
  moneroNodeNoLogs: z.boolean(),
  moneroNodeDomain: domainSchema,
  isPrunedNode: z.boolean(),
  isSyncPrunedBlocks: z.boolean(),
  isMoneroMainnetVolume: z.boolean(),
  moneroMainnetBlockchainLocation: pathSchema,
  logLevel: numericStringSchema,
  maxLogFileSize: numericStringSchema,
  maxLogFiles: numericStringSchema,
  p2pBindPort: portSchema,
  outPeers: signedNumericStringSchema,
  inPeers: signedNumericStringSchema,
  limitRateUp: signedNumericStringSchema,
  limitRateDown: signedNumericStringSchema,
  hidePort: z.boolean(),
  allowLocalIp: z.boolean(),
  maxConnectionsPerIp: numericStringSchema,
  p2pExternalPort: portSchema,
  offlineMode: z.boolean(),
  padTransactions: z.boolean(),
  anonymousInbound: commandValueSchema,
  txProxyDisableNoise: z.boolean(),
  banList: commandValueSchema,
  enableDnsBlocklist: z.boolean(),
  dnsCheckpoints: dnsCheckpointsSchema,
  seedNode: hostPortSchema,
  addPeer: hostListStringSchema,
  addPriorityNode: hostListStringSchema,
  addExclusiveNode: hostListStringSchema,
  dbSyncMode: commandValueSchema,
  blockSyncSize: numericStringSchema,
  fastBlockSync: z.boolean(),
  preparationThreads: numericStringSchema,
  maxConcurrency: numericStringSchema,
  bootstrapDaemonAddress: hostPortSchema,
  bootstrapDaemonLogin: rpcLoginSchema,
  zmqPubEnabled: z.boolean(),
  zmqPubBindPort: portSchema,
  rpcLogin: rpcLoginSchema,
  disableRpcBan: z.boolean(),
  maxTxpoolWeight: numericStringSchema,
  startMining: moneroAddressSchema,
  miningThreads: numericStringSchema,
  bgMiningEnable: z.boolean(),
  bgMiningIgnoreBattery: z.boolean(),
  blockNotify: commandValueSchema,
  reorgNotify: commandValueSchema,
  blockRateNotify: commandValueSchema,
});

export const stagenetConfigSchema = z.object({
  isStagenetNode: z.boolean(),
  isStagenetNodePublic: z.boolean(),
  isMoneroStagenetCustomLocation: z.boolean(),
  moneroStagenetBlockchainLocation: pathSchema,
  stagenetNodeDomain: domainSchema,
});

export const p2poolConfigSchema = z.object({
  p2PoolMode: p2PoolModeSchema,
  p2PoolPayoutAddress: p2PoolPayoutAddressSchema,
  p2PoolMiningThreads: z.number().int().min(1).max(256),
  isP2PoolStratumPublic: z.boolean(),
});

export const miningConfigSchema = z.object({
  miningMode: miningModeSchema,
  xmrigDonateLevel: z.number().int().min(0).max(100),
});

export const torConfigSchema = z.object({
  torProxyMode: torProxyModeSchema,
  hsMonerod: z.boolean(),
  hsMonerodP2P: z.boolean(),
  hsStagenet: z.boolean(),
  hsP2Pool: z.boolean(),
  hsGrafana: z.boolean(),
  hsLws: z.boolean(),
  hsPrism: z.boolean().default(false),
  hsMoneroPay: z.boolean(),
  isGlobalTorProxy: z.boolean(),
});

export const serviceToggleSchema = z.object({
  isMoneroWalletRpc: z.boolean(),
  walletRpcUser: envCredentialSchema,
  walletRpcPassword: envCredentialSchema,
  isWatchtower: z.boolean(),
  watchtowerUpdateFrequency: watchtowerUpdateFrequencySchema,
  watchtowerCooldownDelay: watchtowerCooldownDelaySchema,
  isMonitoring: z.boolean(),
  grafanaDomain: domainSchema,
  grafanaAdminUser: envCredentialSchema,
  grafanaAdminPassword: envCredentialSchema,
  isTraefik: z.boolean(),
  acmeEmail: acmeEmailSchema,
  isTraefikMonerod: z.boolean(),
  isTraefikStagenet: z.boolean(),
  isTraefikGrafana: z.boolean(),
  isTraefikPortainer: z.boolean(),
  isPortainer: z.boolean(),
  portainerDomain: domainSchema,
  isCuprateEnabled: z.boolean(),
  isFcmpStressnet: z.boolean(),
  isFcmpStressnetPublic: z.boolean(),
  isFcmpStressnetPruned: z.boolean(),
  isMoneroLws: z.boolean(),
  isMoneroPrism: z.boolean().default(false),
  prismUnrestrictedRpc: z.boolean().default(false),
  prismDisableTools: z.boolean().default(false),
  prismPublicMode: z.boolean().default(false),
  prismHideMempoolTimes: z.boolean().default(false),
  isTraefikPrism: z.boolean().default(false),
  prismDomain: domainSchema.default(PRISM_TRAEFIK_DEFAULT_DOMAIN),
  isMoneroPay: z.boolean(),
  isTraefikLws: z.boolean(),
  isTraefikMoneroPay: z.boolean(),
  lwsDomain: domainSchema,
  moneroPayDomain: domainSchema,
});

export const fullConfigSchema = z
  .object({
    architecture: architectureSchema,
    containerRuntime: containerRuntimeSchema.default(containerRuntimes.docker),
    networkMode: networkModeSchema,
    firewallMode: z.enum(["auto", "on", "off"]),
    upgradeSystemPackages: z.boolean(),
    monerod: monerodConfigSchema,
    stagenet: stagenetConfigSchema,
    p2pool: p2poolConfigSchema,
    mining: miningConfigSchema,
    tor: torConfigSchema,
    services: serviceToggleSchema,
  })
  .superRefine((config, ctx) => {
    // The P2P bind port must not collide with the ports monerod binds inside
    // the container (RPC + active ZMQ). Kept in lockstep with the client-side
    // gating via getMonerodP2pPortCollisions.
    const p2pCollisions = getMonerodP2pPortCollisions(
      config.monerod.p2pBindPort,
      config.monerod.zmqPubEnabled,
      config.monerod.zmqPubBindPort,
      config.p2pool.p2PoolMode,
      config.services.isMonitoring,
      config.services.isMoneroLws
    );
    if (p2pCollisions.length > 0) {
      const roles = p2pCollisions
        .map((port) => getMonerodCollisionRoleLabel("p2p", port))
        .join(" and ");
      ctx.addIssue({
        code: "custom",
        path: ["monerod", "p2pBindPort"],
        message: `P2P bind port ${config.monerod.p2pBindPort} collides with monerod's ${roles} port inside the container — monerod would fail to start. Choose a different port.`,
      });
    }

    // The active ZMQ pub port must likewise not collide with the RPC ports or
    // the P2P bind port monerod binds inside the container.
    const zmqCollisions = getMonerodZmqPortCollisions(
      config.monerod.zmqPubEnabled,
      config.monerod.zmqPubBindPort,
      config.p2pool.p2PoolMode,
      config.services.isMonitoring,
      config.monerod.p2pBindPort,
      config.services.isMoneroLws
    );
    if (zmqCollisions.length > 0) {
      const roles = zmqCollisions
        .map((port) => getMonerodCollisionRoleLabel("zmq", port))
        .join(" and ");
      ctx.addIssue({
        code: "custom",
        path: ["monerod", "zmqPubBindPort"],
        message: `ZMQ publisher port ${config.monerod.zmqPubBindPort} collides with monerod's ${roles} port inside the container — monerod would fail to start. Choose a different port.`,
      });
    }
  });

export type FullConfig = z.infer<typeof fullConfigSchema>;
