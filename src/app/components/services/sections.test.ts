import { describe, expect, it } from "vitest";
import { makeFullConfig } from "@/lib/make-full-config";
import { filterServicesByArchitecture, generateAllServices } from "@/lib/service-generators";
import { availableServices, isEnabled, matchesSearch, servicesList } from "./sections";

describe("service catalog", () => {
  it("offers every generated service except the core node and P2Pool's nested miner", () => {
    const services = generateAllServices(makeFullConfig());
    const keys = Object.keys(services).filter((key) => !["monerod", "xmrig"].includes(key));
    expect(availableServices(services).map(({ key }) => key).sort()).toEqual(keys.sort());
  });

  it("hides unavailable services and counts enabled modes on ARM", () => {
    const services = filterServicesByArchitecture(generateAllServices(makeFullConfig({
      architecture: "linux/arm64",
      p2pool: { p2PoolMode: "mini" },
      services: { isMonitoring: true },
    })), "linux/arm64");
    const available = availableServices(services);
    expect(available.map(({ key }) => key)).not.toContain("monero-lws");
    expect(available.filter(({ key }) => isEnabled(services, key)).map(({ key }) => key))
      .toEqual(["p2pool", "monitoring"]);
  });

  it.each([["example.com", "traefik"], ["XMRig", "p2pool"], [" Grafana ", "monitoring"]])(
    "finds the service that configures %s", (term, expected) => {
      expect(servicesList.filter((service) => matchesSearch(service, term)).map(({ key }) => key)).toEqual([expected]);
    }
  );
});
