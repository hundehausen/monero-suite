import type { FullConfig } from "@/lib/config-schema";
import { CONTAINER_IMAGES, MONEROD_PORTS, SERVICE_IPS, SERVICE_PORTS } from "@/lib/constants";
import {
  getPortBinding,
  getTorClientNetworkConfig,
  getTorNetworkConfig,
  getTraefikConfig,
} from "@/lib/container-helpers";
import { rpcLoginSchema, safeParse, splitRpcLogin } from "@/lib/schemas";
import { architectures, type Service } from "@/lib/service-types";
import { CERT_RESOLVER_NAME } from "./traefik";

export function createMoneroPrismService(config: FullConfig): Service {
  const { services, tor } = config;
  const port = SERVICE_PORTS.moneroPrism;
  const { domain, labels } = getTraefikConfig(
    services.isTraefik && services.isTraefikPrism,
    "monero-prism",
    services.prismDomain,
    String(port),
    CERT_RESOLVER_NAME
  );
  const url = labels ? `https://${domain}` : `http://localhost:${port}`;
  const { user, password } = splitRpcLogin(safeParse(rpcLoginSchema, config.monerod.rpcLogin, ""));

  return {
    name: "Monero Prism",
    description: `Explore Monero at ${url}. Prism looks up blocks and transactions on your own node, so you can check a payment without sending its transaction ID to a public explorer.`,
    checked: services.isMoneroPrism,
    required: false,
    architecture: [architectures.linuxAmd, architectures.linuxArm],
    code: {
      "monero-prism": {
        image: CONTAINER_IMAGES.moneroPrism,
        container_name: "monero-prism",
        restart: "unless-stopped",
        depends_on: { monerod: { condition: "service_started" } },
        ports: [getPortBinding(config.networkMode, port)],
        ...(tor.hsPrism && services.isMoneroPrism
          ? getTorNetworkConfig(true, SERVICE_IPS.moneroPrism)
          : getTorClientNetworkConfig(tor.torProxyMode)),
        labels,
        environment: {
          MONEROD_RESTRICTED_URL: `http://monerod:${MONEROD_PORTS.rpcRestricted}`,
          ...(services.prismUnrestrictedRpc && {
            MONEROD_UNRESTRICTED_URL: `http://monerod:${MONEROD_PORTS.rpcUnrestricted}`,
          }),
          ...(user && { MONEROD_RPC_USER: user, MONEROD_RPC_PASSWORD: password }),
          ...(services.prismDisableTools && { MONERO_PRISM_DISABLE_TOOLS: "1" }),
          ...(services.prismPublicMode && { MONERO_PRISM_PUBLIC_MODE: "1" }),
          ...((services.prismHideMempoolTimes || services.prismPublicMode) && {
            MONERO_PRISM_HIDE_MEMPOOL_TIMES: "1",
          }),
        },
        read_only: true,
        cap_drop: ["ALL"],
        security_opt: ["no-new-privileges:true"],
        mem_limit: "256m",
        pids_limit: 64,
      },
    },
  };
}
