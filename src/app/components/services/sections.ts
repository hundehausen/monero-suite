import type { ServiceMap } from "@/lib/service-types";

export type SectionGroupId = "host" | "node" | "optional" | "experimental";

type SectionDef = {
  value: string;
  label: string;
  description: string;
  group: SectionGroupId;
  keywords?: readonly string[];
};

/**
 * Render order of the form pane. Each group renders as one bordered list with
 * a sticky heading, so the two host questions never look like services.
 */
export const SECTION_GROUPS = [
  {
    id: "host",
    label: "Host setup",
    description: "Two answers about the machine you deploy to.",
  },
  {
    id: "node",
    label: "Monero node",
    description: "Always part of the stack.",
  },
  {
    id: "optional",
    label: "Optional services",
    description: "Off until you switch one on.",
  },
  {
    id: "experimental",
    label: "Experimental",
    description: "Beta software — expect breaking changes.",
  },
] as const satisfies readonly {
  id: SectionGroupId;
  label: string;
  description: string;
}[];

export const SECTIONS = [
  {
    value: "architecture",
    label: "CPU Architecture",
    description: "Intel/AMD or ARM64",
    group: "host",
  },
  {
    value: "exposed",
    label: "Where is your Docker host located?",
    description: "Local network or VPS",
    group: "host",
  },
  {
    value: "mainnet-node",
    label: "Monero Node",
    description: "Always-on mainnet monerod",
    group: "node",
  },
  {
    value: "stagenet-node",
    label: "Monero Stagenet Node",
    description: "Test-network node for development",
    group: "optional",
  },
  {
    value: "monero-wallet-rpc",
    label: "Monero Wallet RPC",
    description: "Wallet RPC daemon",
    group: "optional",
  },
  {
    value: "monero-lws",
    label: "Light Wallet Server",
    description: "Remote view-only wallets",
    group: "optional",
  },
  {
    value: "moneropay",
    label: "MoneroPay",
    description: "Payment gateway, enables wallet RPC",
    group: "optional",
  },
  {
    value: "traefik",
    label: "Traefik Reverse Proxy",
    description: "TLS and domains — replace example.com before generate",
    group: "optional",
    keywords: ["domain", "example.com", "tls", "https"],
  },
  {
    value: "p2pool",
    label: "P2Pool",
    description: "Decentralized mining pool",
    group: "optional",
  },
  {
    value: "tor",
    label: "Tor Proxy & Tor Hidden Services",
    description: "Tor proxy and onion services",
    group: "optional",
  },
  {
    value: "monitoring",
    label: "Monitoring",
    description: "Prometheus and Grafana",
    group: "optional",
  },
  {
    value: "portainer",
    label: "Portainer",
    description: "Web UI for Docker",
    group: "optional",
  },
  {
    value: "watchtower",
    label: "Watchtower",
    description: "Auto-update containers",
    group: "optional",
  },
  {
    value: "cuprate-node",
    label: "Cuprate Node",
    description: "Experimental alternative node",
    group: "experimental",
  },
  {
    value: "fcmp-stressnet-node",
    label: "FCMP++ Stressnet Node",
    description: "Experimental FCMP++ & Carrot beta stressnet node",
    group: "experimental",
    keywords: ["fcmp", "carrot", "stressnet", "testnet", "beta"],
  },
] as const satisfies readonly SectionDef[];

export type SectionValue = (typeof SECTIONS)[number]["value"];

export const DEFAULT_OPEN_SECTIONS: SectionValue[] = [
  "architecture",
  "exposed",
  "mainnet-node",
];

/** Key of the generated service behind a section, when it has one. */
const SECTION_SERVICE_KEY: Partial<Record<SectionValue, string>> = {
  "stagenet-node": "monerod-stagenet",
  "monero-wallet-rpc": "monero-wallet-rpc",
  "monero-lws": "monero-lws",
  moneropay: "moneropay",
  traefik: "traefik",
  p2pool: "p2pool",
  tor: "tor",
  monitoring: "monitoring",
  portainer: "portainer",
  watchtower: "watchtower",
  "cuprate-node": "cuprate",
  "fcmp-stressnet-node": "monerod-fcmp-stressnet",
};

export function sectionElementId(value: string): string {
  return `section-${value}`;
}

export function sectionByValue(value: string): SectionDef | undefined {
  return SECTIONS.find((section) => section.value === value);
}

export function sectionsInGroup(
  group: SectionGroupId
): (typeof SECTIONS)[number][] {
  return SECTIONS.filter((section) => section.group === group);
}

/** True when the section's service is part of the generated stack. */
export function isSectionEnabled(
  services: ServiceMap,
  value: SectionValue
): boolean {
  const key = SECTION_SERVICE_KEY[value];
  if (!key) return false;
  const service = services[key];
  return (
    service !== undefined && service.checked !== false && service.checked !== "none"
  );
}

/** False when the architecture filter dropped the section's service (monero-lws on arm64). */
export function isSectionAvailable(
  services: ServiceMap,
  value: SectionValue
): boolean {
  const key = SECTION_SERVICE_KEY[value];
  if (!key) return true;
  return services[key] !== undefined;
}

export function ensureSectionOpen(
  open: readonly string[],
  value: string
): string[] {
  return open.includes(value) ? [...open] : [...open, value];
}
