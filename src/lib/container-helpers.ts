import { networkModes, NetworkMode, torProxyModes, TorProxyMode } from "@/lib/service-types";
import { safeParse, domainSchema } from "@/lib/schemas";
import { CONTAINER_SOCKET_ENV, TOR_PROXY_NETWORK } from "@/lib/constants";

/**
 * Domains that must not receive Traefik labels / ACME attempts:
 * empty, localhost, loopback, example.com and its subdomains.
 * Port suffixes (host:port) are stripped before the check.
 */
export function isPlaceholderDomain(domain: string): boolean {
  const host = domain.trim().toLowerCase().split(":")[0] ?? "";
  if (!host || host === "localhost" || host === "127.0.0.1") return true;
  return host === "example.com" || host.endsWith(".example.com");
}

/**
 * Generate Traefik router labels for a service.
 * Returns undefined when Traefik is disabled or domain is a placeholder.
 */
export function getTraefikLabels(
  isTraefik: boolean,
  serviceName: string,
  domain: string,
  port: string,
  certResolverName: string
): Record<string, string> | undefined {
  if (!isTraefik || isPlaceholderDomain(domain)) return undefined;
  return {
    "traefik.enable": "true",
    [`traefik.http.routers.${serviceName}.rule`]: `Host(\`${domain}\`)`,
    [`traefik.http.routers.${serviceName}.entrypoints`]: "websecure",
    [`traefik.http.routers.${serviceName}.tls.certresolver`]: certResolverName,
    [`traefik.http.services.${serviceName}.loadbalancer.server.port`]: port,
  };
}

/**
 * Sanitize a raw domain and generate Traefik labels in one step.
 * Returns the sanitized domain (for use in URLs/descriptions) and the labels.
 */
export function getTraefikConfig(
  isTraefik: boolean,
  serviceName: string,
  rawDomain: string,
  port: string,
  certResolverName: string,
  fallbackDomain: string = ""
) {
  const domain = safeParse(domainSchema, rawDomain, fallbackDomain);
  return {
    domain,
    labels: getTraefikLabels(isTraefik, serviceName, domain, port, certResolverName),
  };
}

/**
 * Explicit healthcheck for the sethforprivacy monerod and monero-wallet-rpc
 * images. Both ship /healthcheck.sh, but Podman does not always surface the
 * image HEALTHCHECK in the container config (observed with Podman 6.2.1), and
 * Compose providers that honour `depends_on: condition: service_healthy` will
 * then wait forever. Declaring it in Compose works on Docker and Podman alike.
 */
export function moneroHealthcheck() {
  return {
    test: "/healthcheck.sh || exit 1",
    interval: "30s",
    timeout: "10s",
    start_period: "60s",
  };
}

/**
 * Mount the container runtime socket on the host at the Docker-compatible
 * path inside the container. The host path comes from .env so both Docker and
 * rootful/rootless Podman can use the same generated Compose file.
 */
export function runtimeSocketBind(mode?: "ro" | "rw"): string {
  const target = "/var/run/docker.sock";
  return `\${${CONTAINER_SOCKET_ENV}:-/var/run/docker.sock}:${target}${mode ? `:${mode}` : ""}`;
}

/**
 * Host bind mount (`source:target` or `source:target:ro`).
 * SELinux `:z` is applied by the install script on enforcing hosts, not here,
 * so the compose preview stays the same for every distro.
 */
export function hostBind(
  source: string,
  target: string,
  mode?: "ro" | "rw"
): string {
  return mode ? `${source}:${target}:${mode}` : `${source}:${target}`;
}

/**
 * Generate a port binding string that binds to localhost in exposed mode
 * and all interfaces in local mode.
 */
export function getPortBinding(
  networkMode: NetworkMode,
  port: string | number,
  internalPort?: string | number
): string {
  const internal = internalPort ?? port;
  return networkMode === networkModes.local
    ? `${port}:${internal}`
    : `127.0.0.1:${port}:${internal}`;
}

/**
 * Host publish for monerod P2P. Empty when a private VPS node should not
 * map the port at all: 127.0.0.1:p2p is not a useful P2P bind, and other
 * Compose services already reach the container on the Docker network.
 * Public nodes and local/NAT hosts publish on all interfaces so inbound
 * peers, UPnP, and port-forwarding can work.
 */
export function getP2pPortBinding(
  isPublicNode: boolean,
  networkMode: NetworkMode,
  port: string | number
): string[] {
  if (isPublicNode || networkMode === networkModes.local) {
    return [`${port}:${port}`];
  }
  return [];
}

/**
 * Dual-home a service on the default Compose network and tor-proxy
 * with a static IP. Listing only the Tor net would drop the default network
 * and break peers that stay on default (monitoring, wallet-rpc, Traefik, etc.).
 * Attach when the SOCKS proxy is on, or when this container is a hidden-service
 * target: current Tor rejects hostnames in HiddenServicePort.
 * Returns empty object when `attach` is false.
 */
export function getTorNetworkConfig(
  attach: boolean,
  ipv4Address: string,
  aliases?: string[]
): Record<string, unknown> {
  if (!attach) return {};
  return {
    networks: {
      default: {},
      [TOR_PROXY_NETWORK.name]: {
        ipv4_address: ipv4Address,
        ...(aliases ? { aliases } : {}),
      },
    },
  };
}

/**
 * Dual-home a client service so it can reach monerod/p2pool on the Tor net
 * without leaving the default network (prometheus↔grafana, Traefik backends).
 * Returns empty object when Tor proxy is disabled.
 */
export function getTorClientNetworkConfig(
  torProxyMode: TorProxyMode,
  aliases?: string[]
): Record<string, unknown> {
  if (torProxyMode === torProxyModes.none) return {};
  return {
    networks: {
      default: {},
      [TOR_PROXY_NETWORK.name]: aliases ? { aliases } : {},
    },
  };
}
