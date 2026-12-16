// Centralized constants for the Monero Suite configuration generator.
// All network IPs, ports, and image references live here to avoid
// scattered magic values across service hooks.

// Label added to every generated service so orchestration tools (Traefik and
// the installer's Podman status check) can identify this stack regardless of
// which Compose provider or container runtime created it.
export const PROJECT_LABEL_KEY = "org.monerosuite.project" as const;

// Environment variable consumed by Compose to locate the runtime socket on the
// host. The container always sees it at /var/run/docker.sock.
export const CONTAINER_SOCKET_ENV = "MONERO_SUITE_CONTAINER_SOCKET" as const;

export const CONTAINER_RUNTIME_SOCKETS = {
  docker: "/var/run/docker.sock",
  podman: "/run/podman/podman.sock",
} as const;

// Compose project name. The generated compose file declares it as `name:`,
// which is what `docker compose` uses unless COMPOSE_PROJECT_NAME overrides it.
export const COMPOSE_PROJECT_NAME = "monero-suite" as const;

// Actual name of the Compose `default` network. Compose derives it from the
// project name unless the network declares its own `name`, so pinning it here
// keeps the two in sync. Traefik needs the real Docker network name to pick a
// backend address: without it, a container on several networks gets a
// randomly chosen one.
export const DEFAULT_COMPOSE_NETWORK_NAME =
  `${COMPOSE_PROJECT_NAME}_default` as const;

// Compose network configuration for Tor proxy mode
export const TOR_PROXY_NETWORK = {
  name: "tor-proxy",
  subnet: "172.28.1.0/24",
  // Dynamic clients draw from .64-.127. Static pins stay at .2-.5 and
  // .250-.252, outside this range. An existing network already handed the
  // low addresses to proxy clients, and compose does not rebuild IPAM.
  ipRange: "172.28.1.64/26",
  driver: "bridge",
} as const;

// Static IP addresses assigned to services within the Tor Docker network
export const SERVICE_IPS = {
  tor: "172.28.1.2",
  monerod: "172.28.1.3",
  monerodStagenet: "172.28.1.4",
  p2pool: "172.28.1.5",
  // High addresses: .6-.8 are the first free addresses on a network created
  // before ip_range existed, so proxy clients already hold them.
  grafana: "172.28.1.250",
  moneroLws: "172.28.1.251",
  moneropay: "172.28.1.252",
  moneroPrism: "172.28.1.253",
} as const;

// Monero daemon ports
export const MONEROD_PORTS = {
  p2p: 18080,
  rpcUnrestricted: 18081,
  zmqRpc: 18082,
  zmqPub: 18083,
  torP2p: 18084,
  rpcRestricted: 18089,
} as const;

// Monero stagenet daemon ports
export const MONEROD_STAGENET_PORTS = {
  p2p: 38080,
  rpcUnrestricted: 38081,
  rpcRestricted: 38089,
} as const;

// P2Pool ports
export const P2POOL_PORTS = {
  stratum: 3333,
  p2pMini: 37888,
  p2pFull: 37889,
  p2pNano: 37890,
} as const;

// FCMP++ & Carrot beta stressnet daemon ports (testnet network)
export const MONEROD_FCMP_STRESSNET_PORTS = {
  p2p: 28080,
  rpcRestricted: 28089,
} as const;

// Other service ports
export const SERVICE_PORTS = {
  grafana: 3000,
  moneroWalletRpc: 18082,
  moneroLws: 8443,
  moneroLwsAdmin: 8081,
  moneroPrism: 8082,
  moneroPay: 5000,
  portainer: 9000,
  portainerSsl: 9443,
  traefikHttp: 80,
  traefikHttps: 443,
  torSocks: 9050,
  cuprateRpc: 18090,
} as const;

export const GRAFANA_LOCAL_DOMAIN = `localhost:${SERVICE_PORTS.grafana}` as const;
export const GRAFANA_TRAEFIK_DEFAULT_DOMAIN = "monitor.example.com" as const;

export const DEFAULT_GRAFANA_ADMIN_USER = "admin";
export const DEFAULT_GRAFANA_ADMIN_PASSWORD = "admin";
export const DEFAULT_WALLET_RPC_USER = "monero";
export const DEFAULT_WALLET_RPC_PASSWORD = "changeme";

// Path the sethforprivacy simple-monerod image copies Boog900's list to
// (WORKDIR /home/monero, COPY .../ban_list.txt ./ban_list.txt). Compose
// `command` replaces the image CMD, so generators must pass this path
// explicitly or the baked-in list is unused.
export const MONEROD_BAN_LIST_PATH = "/home/monero/ban_list.txt" as const;

// Container image references. Images are fully qualified so Linux runtimes
// such as Podman do not prompt for a registry short-name resolution.
// Using :latest tags is intentional — users often run Watchtower for
// automatic updates, and pinned versions would require manual bumps.
// Traefik is the exception: it is pinned to the v3 major because a major
// upgrade changes the configuration format and would break a generated
// stack on the next Watchtower pull. Minor updates still flow.
export const CONTAINER_IMAGES = {
  monerod: "ghcr.io/sethforprivacy/simple-monerod:latest",
  moneroWalletRpc: "ghcr.io/sethforprivacy/simple-monero-wallet-rpc:latest",
  p2pool: "ghcr.io/sethforprivacy/p2pool:latest",
  tor: "ghcr.io/hundehausen/tor-hidden-service:latest",
  traefik: "docker.io/library/traefik:v3",
  grafana: "docker.io/grafana/grafana:latest",
  prometheus: "docker.io/prom/prometheus:latest",
  monerodExporter: "docker.io/lalanza808/exporter:1.0.0",
  nodemapper: "docker.io/lalanza808/nodemapper:1.0.4",
  watchtower: "ghcr.io/nicholas-fedor/watchtower:latest",
  xmrig: "ghcr.io/metal3d/xmrig:latest",
  portainer: "docker.io/portainer/portainer-ce:latest",
  cuprate: "ghcr.io/hundehausen/cuprate-docker:latest",
  monerodFcmpStressnet: "ghcr.io/hundehausen/monero-fcmp-docker:latest",
  moneroLws: "ghcr.io/vtnerd/monero-lws:latest",
  moneroPrism: "ghcr.io/hundehausen/monero-prism:latest",
  moneroPay: "registry.gitlab.com/moneropay/moneropay:v2",
} as const;

export const LWS_TRAEFIK_DEFAULT_DOMAIN = "lws.example.com" as const;
export const PRISM_TRAEFIK_DEFAULT_DOMAIN = "prism.example.com";
export const MONEROPAY_TRAEFIK_DEFAULT_DOMAIN = "pay.example.com" as const;
