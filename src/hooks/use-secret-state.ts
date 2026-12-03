"use client";

import { useCallback, useEffect } from "react";
import { useLocalStorage } from "@mantine/hooks";
import { parseAsString, useQueryState } from "nuqs";
import {
  DEFAULT_GRAFANA_ADMIN_PASSWORD,
  DEFAULT_GRAFANA_ADMIN_USER,
  DEFAULT_WALLET_RPC_PASSWORD,
  DEFAULT_WALLET_RPC_USER,
} from "@/lib/constants";

export const SECRET_STORAGE_PREFIX = "monero-suite.";

/** Every secret kept in localStorage, with the value it falls back to. */
const SECRET_DEFAULTS: Record<SecretName, string> = {
  rpcLogin: "",
  bootstrapDaemonLogin: "",
  walletRpcUser: DEFAULT_WALLET_RPC_USER,
  walletRpcPassword: DEFAULT_WALLET_RPC_PASSWORD,
  grafanaAdminUser: DEFAULT_GRAFANA_ADMIN_USER,
  grafanaAdminPassword: DEFAULT_GRAFANA_ADMIN_PASSWORD,
};

export type SecretName =
  | "rpcLogin"
  | "bootstrapDaemonLogin"
  | "walletRpcUser"
  | "walletRpcPassword"
  | "grafanaAdminUser"
  | "grafanaAdminPassword";

export function secretStorageKey(name: SecretName): string {
  return `${SECRET_STORAGE_PREFIX}${name}`;
}

export function useSecretState(name: SecretName) {
  return useLocalStorage({
    key: secretStorageKey(name),
    defaultValue: SECRET_DEFAULTS[name],
  });
}

/** Removes every saved secret, in this tab and in the hooks that use them. */
export function useResetSecrets() {
  const [, , removeRpcLogin] = useSecretState("rpcLogin");
  const [, , removeBootstrapDaemonLogin] = useSecretState("bootstrapDaemonLogin");
  const [, , removeWalletRpcUser] = useSecretState("walletRpcUser");
  const [, , removeWalletRpcPassword] = useSecretState("walletRpcPassword");
  const [, , removeGrafanaAdminUser] = useSecretState("grafanaAdminUser");
  const [, , removeGrafanaAdminPassword] = useSecretState(
    "grafanaAdminPassword"
  );

  return useCallback(() => {
    removeRpcLogin();
    removeBootstrapDaemonLogin();
    removeWalletRpcUser();
    removeWalletRpcPassword();
    removeGrafanaAdminUser();
    removeGrafanaAdminPassword();
  }, [
    removeRpcLogin,
    removeBootstrapDaemonLogin,
    removeWalletRpcUser,
    removeWalletRpcPassword,
    removeGrafanaAdminUser,
    removeGrafanaAdminPassword,
  ]);
}

function useStripQueryKey(key: string) {
  const [value, setValue] = useQueryState(key, parseAsString);
  useEffect(() => {
    if (value !== null) {
      void setValue(null);
    }
  }, [value, setValue]);
}

export function useStripSecretQueryParams() {
  useStripQueryKey("rpcLogin");
  useStripQueryKey("bootstrapDaemonLogin");
}
