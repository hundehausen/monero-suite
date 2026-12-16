import { Service, architectures, containerRuntimes } from "@/lib/service-types";
import {
  COMPOSE_PROJECT_NAME,
  DEFAULT_COMPOSE_NETWORK_NAME,
  CONTAINER_IMAGES,
  PROJECT_LABEL_KEY,
} from "@/lib/constants";
import { getTorClientNetworkConfig, runtimeSocketBind } from "@/lib/container-helpers";
import { acmeEmailSchema, safeParse } from "@/lib/schemas";
import type { FullConfig } from "@/lib/config-schema";

export const CERT_RESOLVER_NAME = "monerosuite";

export const createTraefikService = (
  config: FullConfig
): Service => {
  const acmeEmail = safeParse(acmeEmailSchema, config.services.acmeEmail, "");
  return ({
    name: "Traefik",
    description:
      "A reverse proxy that automatically handles HTTPS certificates and routes traffic to your services. Required for exposing services on custom domains.",
    checked: config.services.isTraefik,
    required: false,
    architecture: [architectures.linuxAmd, architectures.linuxArm],
    volumes: {
      letsencrypt: {},
    },
    // Name the default network explicitly so Traefik can be told which one to
    // route over. The value matches what Compose generates from the project
    // name, so existing stacks keep the same network.
    networks: {
      default: { name: DEFAULT_COMPOSE_NETWORK_NAME },
    },
    code: {
      traefik: {
        image: CONTAINER_IMAGES.traefik,
        container_name: "traefik",
        restart: "unless-stopped",
        security_opt: [
          "no-new-privileges:true",
          ...(config.containerRuntime === containerRuntimes.podman
            ? ["label=disable"]
            : []),
        ],
        // Traefik only writes to /letsencrypt (a volume) and /tmp.
        read_only: true,
        tmpfs: ["/tmp"],
        command: [
          "--providers.docker=true",
          "--providers.docker.exposedbydefault=false",
          // Backends dual-homed on tor-proxy would otherwise get a randomly
          // chosen network address, which Traefik cannot always reach.
          `--providers.docker.network=${DEFAULT_COMPOSE_NETWORK_NAME}`,
          // Only publish containers of this Compose project, so another stack
          // on the same container runtime cannot be routed through this Traefik.
          `--providers.docker.constraints=Label(\`${PROJECT_LABEL_KEY}\`, \`${COMPOSE_PROJECT_NAME}\`)`,
          "--entrypoints.web.address=:80",
          "--entrypoints.websecure.address=:443",
          "--entrypoints.web.http.redirections.entrypoint.to=websecure",
          "--entrypoints.web.http.redirections.entrypoint.scheme=https",
          `--certificatesresolvers.${CERT_RESOLVER_NAME}.acme.tlschallenge=true`,
          `--certificatesresolvers.${CERT_RESOLVER_NAME}.acme.storage=/letsencrypt/acme.json`,
          // Let's Encrypt uses the address for expiry notices only.
          ...(acmeEmail
            ? [`--certificatesresolvers.${CERT_RESOLVER_NAME}.acme.email=${acmeEmail}`]
            : []),
          // Do not phone home for version checks. Anonymous usage stats are
          // already off by default.
          "--global.checknewversion=false",
        ],
        ports: ["80:80", "443:443"],
        volumes: [
          // Traefik only reads container metadata, so the socket is read-only.
          runtimeSocketBind("ro"),
          "letsencrypt:/letsencrypt",
        ],
        ...getTorClientNetworkConfig(config.tor.torProxyMode),
      },
    },
    ufw: ["443/tcp", "80/tcp"],
  });
};
