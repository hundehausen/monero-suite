import type { FullConfig } from "./config-schema";
import {
  DEFAULT_GRAFANA_ADMIN_PASSWORD,
  DEFAULT_GRAFANA_ADMIN_USER,
  DEFAULT_WALLET_RPC_PASSWORD,
  DEFAULT_WALLET_RPC_USER,
  MONEROD_BAN_LIST_PATH,
  PRISM_TRAEFIK_DEFAULT_DOMAIN,
} from "./constants";

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object
    ? T[K] extends unknown[]
      ? T[K]
      : DeepPartial<T[K]>
    : T[K];
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function deepMerge<T>(base: T, override?: DeepPartial<T>): T {
  if (override === undefined) return base;
  if (!isPlainObject(base) || !isPlainObject(override)) {
    return override as T;
  }
  const result = { ...base } as T;
  for (const key of Object.keys(override) as (keyof T)[]) {
    const next = override[key];
    if (next === undefined) continue;
    const current = (base as Record<string, unknown>)[key as string];
    (result as Record<string, unknown>)[key as string] =
      isPlainObject(current) && isPlainObject(next)
        ? deepMerge(current, next)
        : next;
  }
  return result;
}

const defaultFullConfig = (): FullConfig => ({
  architecture: "linux/amd64",
  containerRuntime: "docker",
  networkMode: "local",
  firewallMode: "auto",
  upgradeSystemPackages: false,
  monerod: {
    isMoneroPublicNode: false,
    moneroNodeNoLogs: false,
    moneroNodeDomain: "node.example.com",
    isPrunedNode: false,
    isSyncPrunedBlocks: false,
    isMoneroMainnetVolume: true,
    moneroMainnetBlockchainLocation: "",
    logLevel: "0",
    maxLogFileSize: "104850000",
    maxLogFiles: "50",
    p2pBindPort: "18080",
    outPeers: "64",
    inPeers: "32",
    limitRateUp: "1048576",
    limitRateDown: "2048",
    hidePort: false,
    allowLocalIp: false,
    maxConnectionsPerIp: "1",
    p2pExternalPort: "0",
    offlineMode: false,
    padTransactions: false,
    anonymousInbound: "",
    txProxyDisableNoise: false,
    banList: MONEROD_BAN_LIST_PATH,
    enableDnsBlocklist: false,
    dnsCheckpoints: "default",
    seedNode: "",
    addPeer: "",
    addPriorityNode: "",
    addExclusiveNode: "",
    dbSyncMode: "",
    blockSyncSize: "0",
    fastBlockSync: true,
    preparationThreads: "4",
    maxConcurrency: "0",
    bootstrapDaemonAddress: "",
    bootstrapDaemonLogin: "",
    zmqPubEnabled: false,
    zmqPubBindPort: "18083",
    rpcLogin: "",
    disableRpcBan: false,
    maxTxpoolWeight: "0",
    startMining: "",
    miningThreads: "1",
    bgMiningEnable: false,
    bgMiningIgnoreBattery: false,
    blockNotify: "",
    reorgNotify: "",
    blockRateNotify: "",
  },
  stagenet: {
    isStagenetNode: false,
    isStagenetNodePublic: false,
    isMoneroStagenetCustomLocation: false,
    moneroStagenetBlockchainLocation: "",
    stagenetNodeDomain: "stagenet.example.com",
  },
  p2pool: {
    p2PoolMode: "none",
    p2PoolPayoutAddress: "",
    p2PoolMiningThreads: 1,
    isP2PoolStratumPublic: false,
  },
  mining: { miningMode: "none", xmrigDonateLevel: 1 },
  tor: {
    torProxyMode: "none",
    hsMonerod: false,
    hsMonerodP2P: false,
    hsStagenet: false,
    hsP2Pool: false,
    hsGrafana: false,
    hsLws: false,
    hsPrism: false,
    hsMoneroPay: false,
    isGlobalTorProxy: false,
  },
  services: {
    isMoneroWalletRpc: false,
    walletRpcUser: DEFAULT_WALLET_RPC_USER,
    walletRpcPassword: DEFAULT_WALLET_RPC_PASSWORD,
    isWatchtower: false,
    watchtowerUpdateFrequency: "hourly",
    watchtowerCooldownDelay: "24h",
    isMonitoring: false,
    grafanaDomain: "grafana.example.com",
    grafanaAdminUser: DEFAULT_GRAFANA_ADMIN_USER,
    grafanaAdminPassword: DEFAULT_GRAFANA_ADMIN_PASSWORD,
    isTraefik: false,
    acmeEmail: "",
    isTraefikMonerod: false,
    isTraefikStagenet: false,
    isTraefikGrafana: false,
    isTraefikPortainer: false,
    isPortainer: false,
    portainerDomain: "portainer.example.com",
    isCuprateEnabled: false,
    isFcmpStressnet: false,
    isFcmpStressnetPublic: false,
    isFcmpStressnetPruned: false,
    isMoneroLws: false,
    isMoneroPrism: false,
    prismUnrestrictedRpc: false,
    prismDisableTools: false,
    prismPublicMode: false,
    prismHideMempoolTimes: false,
    isTraefikPrism: false,
    prismDomain: PRISM_TRAEFIK_DEFAULT_DOMAIN,
    isMoneroPay: false,
    isTraefikLws: false,
    isTraefikMoneroPay: false,
    lwsDomain: "lws.example.com",
    moneroPayDomain: "pay.example.com",
  },
});

export function makeFullConfig(
  ...overrides: Array<DeepPartial<FullConfig> | undefined>
): FullConfig {
  return overrides.reduce<FullConfig>(
    (config, override) => deepMerge(config, override),
    defaultFullConfig()
  );
}
