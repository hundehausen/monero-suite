import type { FullConfig } from "./config-schema";

export function shouldConfigureFirewall({ firewallMode, networkMode }: FullConfig) {
  return firewallMode === "auto" ? networkMode === "exposed" : firewallMode === "on";
}
