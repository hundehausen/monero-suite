import { describe, expect, it } from "vitest";
import { installScriptHintsFromConfig } from "@/lib/install-next-steps";
import { makeFullConfig } from "@/lib/make-full-config";
import { generateAllServices } from "./index";

describe("Monero Prism", () => {
  it("ignores a stale onion selection when the explorer is off", () => {
    const config = makeFullConfig({ tor: { hsPrism: true } });
    const services = generateAllServices(config);
    expect(services["monero-prism"].checked).toBe(false);
    expect(services.tor.checked).toBe(false);
    expect(installScriptHintsFromConfig(config).hasHiddenServices).toBe(false);
  });

  it("uses only restricted RPC and binds to loopback on a VPS", () => {
    const config = makeFullConfig({
      networkMode: "exposed",
      services: { isMoneroPrism: true },
    });
    const prism = generateAllServices(config)["monero-prism"].code["monero-prism"];
    expect(prism.environment).toEqual({ MONEROD_RESTRICTED_URL: "http://monerod:18089" });
    expect(prism.ports).toEqual(["127.0.0.1:8082:8082"]);
    expect(installScriptHintsFromConfig(config).accessLines).toContainEqual({
      label: "Monero Prism", url: "http://127.0.0.1:8082",
    });
  });

  it("uses the daemon login for both endpoints and honors the tools setting", () => {
    const config = makeFullConfig({
      monerod: { rpcLogin: "reader:abc123" },
      services: { isMoneroPrism: true, prismUnrestrictedRpc: true, prismDisableTools: true },
    });
    expect(generateAllServices(config)["monero-prism"].code["monero-prism"].environment).toEqual({
      MONEROD_RESTRICTED_URL: "http://monerod:18089",
      MONEROD_UNRESTRICTED_URL: "http://monerod:18081",
      MONEROD_RPC_USER: "reader",
      MONEROD_RPC_PASSWORD: "abc123",
      MONERO_PRISM_DISABLE_TOOLS: "1",
    });
  });

  it("passes the public mode and mempool time privacy settings", () => {
    const hideTimes = makeFullConfig({
      services: { isMoneroPrism: true, prismHideMempoolTimes: true },
    });
    expect(generateAllServices(hideTimes)["monero-prism"].code["monero-prism"].environment).toEqual({
      MONEROD_RESTRICTED_URL: "http://monerod:18089",
      MONERO_PRISM_HIDE_MEMPOOL_TIMES: "1",
    });

    const publicMode = makeFullConfig({
      services: { isMoneroPrism: true, prismPublicMode: true },
    });
    expect(generateAllServices(publicMode)["monero-prism"].code["monero-prism"].environment).toEqual({
      MONEROD_RESTRICTED_URL: "http://monerod:18089",
      MONERO_PRISM_PUBLIC_MODE: "1",
      MONERO_PRISM_HIDE_MEMPOOL_TIMES: "1",
    });
  });

  it("routes HTTPS and onion traffic to the explorer on port 8082", () => {
    const config = makeFullConfig({
      tor: { hsPrism: true },
      services: {
        isMoneroPrism: true, isTraefik: true,
        isTraefikPrism: true, prismDomain: "prism.example.org",
      },
    });
    const services = generateAllServices(config);
    const prism = services["monero-prism"].code["monero-prism"];
    expect(prism.labels).toMatchObject({
      "traefik.http.routers.monero-prism.rule": "Host(`prism.example.org`)",
      "traefik.http.services.monero-prism.loadbalancer.server.port": "8082",
    });
    expect(prism.networks).toMatchObject({ "tor-proxy": { ipv4_address: "172.28.1.253" } });
    expect(services.tor.code.tor.environment).toMatchObject({ HS_MONERO_PRISM: "172.28.1.253:8082:80" });
    expect(installScriptHintsFromConfig(config).accessLines).toContainEqual({
      label: "Monero Prism", url: "https://prism.example.org",
    });
  });
});
