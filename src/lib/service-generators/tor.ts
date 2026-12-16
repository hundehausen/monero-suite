import { Service, architectures, torProxyModes, p2poolModes } from "@/lib/service-types";
import { TOR_PROXY_NETWORK, CONTAINER_IMAGES, SERVICE_PORTS, P2POOL_PORTS, MONEROD_PORTS, MONEROD_STAGENET_PORTS, SERVICE_IPS } from "@/lib/constants";
import { getPortBinding } from "@/lib/container-helpers";
import type { FullConfig } from "@/lib/config-schema";
import type { GenerationCtx } from "./ctx";

export const createTorService = (
  config: FullConfig,
  ctx: GenerationCtx
): Service => {
  const {
    torProxyMode,
    hsMonerod,
    hsMonerodP2P,
    hsStagenet,
    hsP2Pool,
    hsGrafana,
    hsLws,
    hsMoneroPay,
    isGlobalTorProxy,
  } = config.tor;
  const networkMode = config.networkMode;
  const isStagenetNode = config.stagenet.isStagenetNode;
  const p2PoolMode = config.p2pool.p2PoolMode;
  const isMonitoring = config.services.isMonitoring;
  const isMoneroLws = config.services.isMoneroLws;
  const isMoneroPay = config.services.isMoneroPay;

  const isHiddenServices = ctx.anyHiddenService;
  const isTorEnabled = torProxyMode !== torProxyModes.none || isHiddenServices;
  const isProxyEnabled = torProxyMode !== torProxyModes.none;

  const service: Service = {
    name: "Tor Service",
    description:
      "Route your Monero traffic through the Tor network for enhanced privacy. Includes both a proxy for anonymous transactions and hidden services for private access to your node.",
    checked: isTorEnabled,
    required: false,
    architecture: [architectures.linuxAmd, architectures.linuxArm],
    code: {
      tor: {
        image: CONTAINER_IMAGES.tor,
        container_name: "tor",
        restart: "unless-stopped",
      },
    },
  };

  if (isProxyEnabled || isHiddenServices) {
    // Stay on default so non-Tor peers can still resolve "tor" if needed.
    // HiddenServicePort targets are IPv4 addresses on tor-proxy, so this
    // network exists even when the SOCKS proxy is off.
    service.code.tor.networks = {
      default: {},
      [TOR_PROXY_NETWORK.name]: {
        ipv4_address: SERVICE_IPS.tor,
        aliases: ["tor"],
      },
    };

    service.networks = {
      [TOR_PROXY_NETWORK.name]: {
        driver: TOR_PROXY_NETWORK.driver,
        ipam: {
          config: [
            {
              subnet: TOR_PROXY_NETWORK.subnet,
              ip_range: TOR_PROXY_NETWORK.ipRange,
            },
          ],
        },
      },
    };
  }

  if (isProxyEnabled && isGlobalTorProxy) {
    service.code.tor.ports = [getPortBinding(networkMode, SERVICE_PORTS.torSocks)];
  }

  if (isHiddenServices) {
    service.volumes = {
      "tor-data": {},
    };

    service.code.tor.volumes = ["tor-data:/var/lib/tor/"];

    const target = (ip: string, port: number, virtualPort = port) =>
      `${ip}:${port}:${virtualPort}`;

    service.code.tor.environment = {
      ...(hsMonerod
        ? { HS_MONEROD_MAINNET_RESTRICTED_RPC: target(SERVICE_IPS.monerod, MONEROD_PORTS.rpcRestricted) }
        : {}),
      ...(hsMonerodP2P
        ? { HS_MONEROD_MAINNET_P2P: target(SERVICE_IPS.monerod, MONEROD_PORTS.torP2p) }
        : {}),
      ...(hsStagenet && isStagenetNode
        ? { HS_MONEROD_STAGENET_RESTRICTED_RPC: target(SERVICE_IPS.monerodStagenet, MONEROD_STAGENET_PORTS.rpcRestricted) }
        : {}),
      ...(hsP2Pool && p2PoolMode === p2poolModes.full
        ? { HS_P2POOL_FULL_STRATUM: target(SERVICE_IPS.p2pool, P2POOL_PORTS.stratum) }
        : {}),
      ...(hsP2Pool && p2PoolMode === p2poolModes.mini
        ? { HS_P2POOL_MINI_STRATUM: target(SERVICE_IPS.p2pool, P2POOL_PORTS.stratum) }
        : {}),
      ...(hsP2Pool && p2PoolMode === p2poolModes.nano
        ? { HS_P2POOL_NANO_STRATUM: target(SERVICE_IPS.p2pool, P2POOL_PORTS.stratum) }
        : {}),
      ...(hsGrafana && isMonitoring
        ? { HS_GRAFANA: target(SERVICE_IPS.grafana, SERVICE_PORTS.grafana, 80) }
        : {}),
      ...(config.tor.hsPrism && config.services.isMoneroPrism
        ? { HS_MONERO_PRISM: target(SERVICE_IPS.moneroPrism, SERVICE_PORTS.moneroPrism, 80) }
        : {}),
      ...(hsLws && isMoneroLws
        ? { HS_MONERO_LWS_REST_API: target(SERVICE_IPS.moneroLws, SERVICE_PORTS.moneroLws) }
        : {}),
      ...(hsMoneroPay && isMoneroPay
        ? { HS_MONEROPAY_API: target(SERVICE_IPS.moneropay, SERVICE_PORTS.moneroPay) }
        : {}),
    };
  }

  return service;
};
