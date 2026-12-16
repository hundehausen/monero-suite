import type { ServiceMap } from "@/lib/service-types";

export const servicesList = [
  { value: "p2pool", key: "p2pool", label: "P2Pool", description: "Decentralized mining pool", sprite: 1, keywords: "xmrig cpu miner" },
  { value: "monitoring", key: "monitoring", label: "Monitoring", description: "Grafana and Prometheus", sprite: 2, keywords: "stats dashboards" },
  { value: "monero-prism", key: "monero-prism", label: "Monero Prism", description: "JavaScript-free block explorer", sprite: 13, keywords: "monero-prism monero block explorer blockchain transactions mempool JSON API payment verification ring members" },
  { value: "tor", key: "tor", label: "Tor", description: "Proxy and onion services", sprite: 3, keywords: "hidden privacy" },
  { value: "monero-wallet-rpc", key: "monero-wallet-rpc", label: "Monero Wallet RPC", description: "Control a wallet via API", sprite: 4, keywords: "wallet-rpc" },
  { value: "monero-lws", key: "monero-lws", label: "Light Wallet Server", description: "Scan for wallet transactions", sprite: 5, keywords: "lws" },
  { value: "moneropay", key: "moneropay", label: "MoneroPay", description: "Accept Monero payments", sprite: 6, keywords: "gateway wallet rpc" },
  { value: "traefik", key: "traefik", label: "Traefik", description: "Reverse proxy with TLS", sprite: 7, keywords: "domain example.com https" },
  { value: "portainer", key: "portainer", label: "Portainer", description: "Manage containers in a browser", sprite: 8, keywords: "containers" },
  { value: "watchtower", key: "watchtower", label: "Watchtower", description: "Automatic container updates", sprite: 9, keywords: "docker" },
  { value: "stagenet-node", key: "monerod-stagenet", label: "Stagenet node", description: "Test apps on Monero stagenet", sprite: 10, keywords: "development" },
  { value: "cuprate-node", key: "cuprate", label: "Cuprate", description: "Experimental Rust node", sprite: 11, keywords: "alternative" },
  { value: "fcmp-stressnet-node", key: "monerod-fcmp-stressnet", label: "FCMP++ Stressnet", description: "Experimental test network", sprite: 12, keywords: "carrot beta" },
] as const;

export type ServiceInfo = (typeof servicesList)[number];
export type SectionValue = ServiceInfo["value"];

export function availableServices(services: ServiceMap) {
  return servicesList.filter(({ key }) => services[key] !== undefined);
}

export function isEnabled(services: ServiceMap, key: string) {
  const service = services[key];
  return service !== undefined && service.checked !== false && service.checked !== "none";
}

export function matchesSearch(info: ServiceInfo, query: string) {
  return `${info.label} ${info.description} ${info.keywords}`.toLowerCase().includes(query.trim().toLowerCase());
}
