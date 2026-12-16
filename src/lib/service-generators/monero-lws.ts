import {
  Service,
  architectures,
} from "@/lib/service-types";
import { CONTAINER_IMAGES, SERVICE_IPS, SERVICE_PORTS, MONEROD_PORTS } from "@/lib/constants";
import {
  getTraefikConfig,
  getPortBinding,
  getTorClientNetworkConfig,
  getTorNetworkConfig,
} from "@/lib/container-helpers";
import type { FullConfig } from "@/lib/config-schema";
import type { GenerationCtx } from "./ctx";
import { CERT_RESOLVER_NAME } from "./traefik";

export const createMoneroLwsService = (
  config: FullConfig,
  ctx: GenerationCtx
): Service => {
  const isTraefik = config.services.isTraefik && config.services.isTraefikLws;
  const zmqPubPort = ctx.zmqPubPort ?? MONEROD_PORTS.zmqPub;
  const { domain, labels } = getTraefikConfig(
    isTraefik,
    "monero-lws",
    config.services.lwsDomain,
    String(SERVICE_PORTS.moneroLws),
    CERT_RESOLVER_NAME
  );
  return {
    name: "Monero Light Wallet Server",
    description:
      "Scan view keys on your own node so mobile and light wallets (Cake, Skylight, MyMonero-compatible) do not need a third-party light-wallet server. New accounts must be approved via the admin API on port " +
      SERVICE_PORTS.moneroLwsAdmin +
      ". Access at " +
      (isTraefik ? domain : `http://localhost:${SERVICE_PORTS.moneroLws}`) +
      ".",
    checked: config.services.isMoneroLws,
    required: false,
    // ghcr.io/vtnerd/monero-lws:latest (v1.0.5) publishes an amd64-only
    // manifest. Only the alpha `master` tag and commit-pinned arm64 tags have
    // an arm64 build, so arm64 users must not be offered this service.
    architecture: [architectures.linuxAmd],
    volumes: { "monero-lws-data": {} },
    code: {
      "monero-lws": {
        image: CONTAINER_IMAGES.moneroLws,
        restart: "unless-stopped",
        container_name: "monero-lws",
        ports: [
          getPortBinding(config.networkMode, SERVICE_PORTS.moneroLws),
          getPortBinding(config.networkMode, SERVICE_PORTS.moneroLwsAdmin),
        ],
        volumes: [
          "monero-lws-data:/home/monero-lws/.bitmonero/light_wallet_server",
        ],
        depends_on: { monerod: { condition: "service_started" } },
        ...(config.tor.hsLws && config.services.isMoneroLws
          ? getTorNetworkConfig(true, SERVICE_IPS.moneroLws)
          : getTorClientNetworkConfig(config.tor.torProxyMode)),
        labels,
        command: [
          `--daemon=tcp://monerod:${MONEROD_PORTS.zmqRpc}`,
          `--sub=tcp://monerod:${zmqPubPort}`,
          `--rest-server=http://0.0.0.0:${SERVICE_PORTS.moneroLws}`,
          `--admin-rest-server=http://0.0.0.0:${SERVICE_PORTS.moneroLwsAdmin}`,
          "--confirm-external-bind",
          "--max-subaddresses=50",
          "--log-level=1",
        ],
      },
    },
  };
};
