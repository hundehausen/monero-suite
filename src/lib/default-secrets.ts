import type { FullConfig } from "@/lib/config-schema";
import {
  DEFAULT_GRAFANA_ADMIN_PASSWORD,
  DEFAULT_WALLET_RPC_PASSWORD,
} from "@/lib/constants";
import { isPlaceholderDomain } from "@/lib/container-helpers";

export type DefaultSecretWarning = {
  path: "services.grafanaAdminPassword" | "services.walletRpcPassword";
  section: "monitoring" | "monero-wallet-rpc";
  message: string;
};

export function getDefaultSecretWarnings(
  config: FullConfig
): DefaultSecretWarning[] {
  const warnings: DefaultSecretWarning[] = [];
  const grafanaExposed =
    config.services.isTraefik &&
    config.services.isTraefikGrafana &&
    !isPlaceholderDomain(config.services.grafanaDomain);
  if (
    config.services.isMonitoring &&
    config.services.grafanaAdminPassword === DEFAULT_GRAFANA_ADMIN_PASSWORD
  ) {
    warnings.push({
      path: "services.grafanaAdminPassword",
      section: "monitoring",
      message: grafanaExposed
        ? "Grafana is published through Traefik and requires a login, but the admin password is still admin. Change it in the Monitoring section before deploying."
        : "Grafana still uses the shipped admin password. Change it in the Monitoring section before deploying.",
    });
  }
  if (
    config.services.isMoneroWalletRpc &&
    config.services.walletRpcPassword === DEFAULT_WALLET_RPC_PASSWORD
  ) {
    warnings.push({
      path: "services.walletRpcPassword",
      section: "monero-wallet-rpc",
      message:
        "Wallet RPC still uses the shipped password changeme. Change it in the Monero Wallet RPC section before deploying.",
    });
  }
  return warnings;
}
