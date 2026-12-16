import { describe, expect, it } from "vitest";
import { generateAllServices } from "@/lib/service-generators";
import { generateComposeFile } from "@/app/utils";
import type { FullConfig } from "@/lib/config-schema";
import type { Service } from "@/lib/service-types";
import { makeFullConfig, type DeepPartial } from "@/lib/make-full-config";
import {
  COMPOSE_PROJECT_NAME,
  DEFAULT_COMPOSE_NETWORK_NAME,
  CONTAINER_IMAGES,
  TOR_PROXY_NETWORK,
  CONTAINER_SOCKET_ENV,
  MONEROD_PORTS,
  MONEROD_STAGENET_PORTS,
  P2POOL_PORTS,
  PROJECT_LABEL_KEY,
  SERVICE_IPS,
  SERVICE_PORTS,
} from "@/lib/constants";
import { p2poolModes } from "@/lib/service-types";
import { getP2PoolContainerName } from "@/lib/service-generators/p2pool";
import { CERT_RESOLVER_NAME } from "@/lib/service-generators/traefik";

/**
 * These tests map the *connections between services*: every place one
 * container talks to another (RPC ports, ZMQ, stratum, scrape targets,
 * hidden service forwards, Traefik backends, static IPs), the two ends
 * must agree. If you change a port, container name, or network on one
 * side, these tests should fail.
 */

const VALID_ADDRESS = `4${"1".repeat(94)}`;

const hotStack: DeepPartial<FullConfig> = {
  monerod: { moneroNodeDomain: "node.mydomain.com" },
  stagenet: {
    isStagenetNode: true,
    stagenetNodeDomain: "stagenet.mydomain.com",
  },
  p2pool: {
    p2PoolMode: p2poolModes.full,
    p2PoolPayoutAddress: VALID_ADDRESS,
    p2PoolMiningThreads: 4,
  },
  mining: { miningMode: "xmrig" },
  tor: {
    hsMonerod: true,
    hsMonerodP2P: true,
    hsStagenet: true,
    hsP2Pool: true,
    hsGrafana: true,
  },
  services: {
    isMoneroWalletRpc: true,
    isWatchtower: true,
    isMonitoring: true,
    grafanaDomain: "grafana.mydomain.com",
    isTraefik: true,
    isTraefikMonerod: true,
    isTraefikStagenet: true,
    isTraefikGrafana: true,
    isTraefikPortainer: true,
    isPortainer: true,
    portainerDomain: "portainer.mydomain.com",
    isCuprateEnabled: true,
    isFcmpStressnet: true,
  },
};

/** A config with every optional service enabled. */
const makeConfig = (overrides: DeepPartial<FullConfig> = {}): FullConfig =>
  makeFullConfig(hotStack, overrides);

const checkedServicesOf = (config: FullConfig): Service[] =>
  Object.values(generateAllServices(config)).filter(
    (s) => s.checked !== false && s.checked !== "none"
  );

type ContainerSpec = {
  container_name?: string;
  command?: string[] | string;
  ports?: Array<string | number>;
  environment?: Record<string, string | number | boolean>;
  depends_on?: Record<string, unknown>;
  networks?: Record<string, unknown>;
  labels?: Record<string, string>;
  healthcheck?: { test?: string | string[] };
  volumes?: string[];
  image?: string;
  security_opt?: string[];
  read_only?: boolean;
  tmpfs?: string[];
  privileged?: boolean;
};

const cmd = (c: ContainerSpec): string[] =>
  Array.isArray(c.command) ? c.command : [c.command ?? ""];

/** Find the value following a flag in a command array, e.g. flagValue(cmd, "--rpc-port") */
const flagValue = (command: string[], flag: string): string | undefined =>
  command[command.indexOf(flag) + 1];

function ipv4ToInt(ip: string): number {
  return ip.split(".").reduce((acc, octet) => acc * 256 + Number(octet), 0);
}

function cidrContains(cidr: string, ip: string): boolean {
  const [base, prefix] = cidr.split("/");
  const bits = Number(prefix);
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return (ipv4ToInt(ip) & mask) === (ipv4ToInt(base) & mask);
}

const torIpv4 = (spec: ContainerSpec): string | undefined => {
  const nets = spec.networks as
    | Record<string, { ipv4_address?: string }>
    | undefined;
  return nets?.[TOR_PROXY_NETWORK.name]?.ipv4_address;
};

describe("monerod <-> p2pool connection", () => {
  it.each([p2poolModes.full, p2poolModes.mini, p2poolModes.nano])(
    "p2pool (%s) reaches monerod's restricted RPC and ZMQ pub ports that monerod actually binds",
    (mode) => {
      const services = generateAllServices(
        makeConfig({ p2pool: { p2PoolMode: mode, p2PoolPayoutAddress: VALID_ADDRESS, p2PoolMiningThreads: 4, isP2PoolStratumPublic: false } })
      );
      const monerod = services.monerod.code.monerod as ContainerSpec;
      const p2pool = services.p2pool.code[getP2PoolContainerName(mode)] as ContainerSpec;
      const monerodCmd = cmd(monerod);
      const p2poolCmd = cmd(p2pool);

      // monerod binds restricted RPC and ZMQ pub...
      expect(monerodCmd).toContain(`--rpc-restricted-bind-port=${MONEROD_PORTS.rpcRestricted}`);
      expect(monerodCmd).toContain(`--zmq-pub=tcp://0.0.0.0:${MONEROD_PORTS.zmqPub}`);
      expect(monerodCmd).not.toContain("--no-zmq");
      // ...and p2pool points at exactly those ports
      expect(flagValue(p2poolCmd, "--rpc-port")).toBe(String(MONEROD_PORTS.rpcRestricted));
      expect(flagValue(p2poolCmd, "--zmq-port")).toBe(String(MONEROD_PORTS.zmqPub));
      // p2pool targets the monerod container by name and waits for it
      expect(flagValue(p2poolCmd, "--host")).toBe(monerod.container_name);
      expect(p2pool.depends_on).toHaveProperty("monerod");
    }
  );

  it("keeps the ZMQ feed off the host when p2pool is enabled (Docker-network only)", () => {
    const services = generateAllServices(makeConfig());
    const monerod = services.monerod.code.monerod as ContainerSpec;
    const monerodCmd = cmd(monerod);
    // monerod still enables ZMQ for p2pool...
    expect(monerodCmd).toContain(`--zmq-pub=tcp://0.0.0.0:${MONEROD_PORTS.zmqPub}`);
    // ...but the port is reachable only inside the Docker network
    expect(monerod.ports).not.toContain(`${MONEROD_PORTS.zmqPub}:${MONEROD_PORTS.zmqPub}`);
    expect(monerod.ports).not.toContain(`127.0.0.1:${MONEROD_PORTS.zmqPub}:${MONEROD_PORTS.zmqPub}`);
  });

  it("propagates a custom ZMQ pub port from monerod to p2pool, and never publishes it on the host", () => {
    const customPort = "18090";
    const services = generateAllServices(
      makeConfig({ monerod: { zmqPubEnabled: true, zmqPubBindPort: customPort } })
    );
    const monerod = services.monerod.code.monerod as ContainerSpec;
    const p2pool = services.p2pool.code.p2pool as ContainerSpec;

    // monerod binds ZMQ on the custom port...
    expect(cmd(monerod)).toContain(`--zmq-pub=tcp://0.0.0.0:${customPort}`);
    // ...p2pool points at exactly that port...
    expect(flagValue(cmd(p2pool), "--zmq-port")).toBe(customPort);
    // monitoring env keeps only GF_* keys — no unused monerod port vars
    expect(services.monitoring.env).not.toHaveProperty("ZMQ_PORT");
    expect(services.monitoring.env).not.toHaveProperty("P2P_PORT");
    expect(services.monitoring.env).not.toHaveProperty("RESTRICTED_PORT");
    expect(services.monitoring.env).not.toHaveProperty("UNRESTRICTED_PORT");
    expect(services.monitoring.env?.GF_SECURITY_ADMIN_USER).toBe("admin");
    // ...and no host port is published for it
    for (const p of monerod.ports ?? []) {
      expect(String(p)).not.toContain(customPort);
    }
  });

  it("monerod uses --no-zmq when neither p2pool nor monitoring need ZMQ", () => {
    const services = generateAllServices(
      makeConfig({
        p2pool: { p2PoolMode: "none", p2PoolPayoutAddress: "", p2PoolMiningThreads: 1, isP2PoolStratumPublic: false },
        services: { ...makeConfig().services, isMonitoring: false },
      })
    );
    const monerodCmd = cmd(services.monerod.code.monerod as ContainerSpec);
    expect(monerodCmd).toContain("--no-zmq");
  });
});

describe("xmrig <-> p2pool connection", () => {
  it.each([p2poolModes.full, p2poolModes.mini, p2poolModes.nano])(
    "xmrig POOL_URL points at the right p2pool container and stratum port (%s)",
    (mode) => {
      const services = generateAllServices(
        makeConfig({ p2pool: { p2PoolMode: mode, p2PoolPayoutAddress: VALID_ADDRESS, p2PoolMiningThreads: 4, isP2PoolStratumPublic: false } })
      );
      const containerName = getP2PoolContainerName(mode);
      const p2pool = services.p2pool.code[containerName] as ContainerSpec;
      const xmrig = services.xmrig.code.xmrig as ContainerSpec;

      expect(xmrig.environment?.POOL_URL).toBe(`${containerName}:${P2POOL_PORTS.stratum}`);
      // p2pool actually binds and publishes that stratum port
      expect(flagValue(cmd(p2pool), "--stratum")).toBe(`0.0.0.0:${P2POOL_PORTS.stratum}`);
      expect(p2pool.ports).toContain(`${P2POOL_PORTS.stratum}:${P2POOL_PORTS.stratum}`);
    }
  );
});

describe("monitoring stack connections", () => {
  const services = generateAllServices(makeConfig());
  const monitoring = services.monitoring.code as Record<string, ContainerSpec>;
  const monerodCmd = cmd(services.monerod.code.monerod as ContainerSpec);

  it("exporter and nodemapper target monerod's unrestricted RPC port that monerod binds", () => {
    expect(monerodCmd).toContain(`--rpc-bind-port=${MONEROD_PORTS.rpcUnrestricted}`);
    expect(monitoring.exporter.command).toBe(
      `--monero-addr=http://monerod:${MONEROD_PORTS.rpcUnrestricted}`
    );
    expect(monitoring.nodemapper.environment?.NODE_HOST).toBe("monerod");
    expect(monitoring.nodemapper.environment?.NODE_PORT).toBe(String(MONEROD_PORTS.rpcUnrestricted));
  });

  it("uses the image names the downloaded upstream configs hardcode", () => {
    // The Prometheus config downloaded from lalanza808/docker-monero-node scrapes
    // "exporter:9000" and "nodemapper:5000", and the Grafana datasource points at
    // "http://prometheus:9090" — the compose service keys must stay exactly these.
    expect(Object.keys(monitoring)).toEqual(
      expect.arrayContaining(["prometheus", "exporter", "nodemapper", "grafana"])
    );
    expect(monitoring.exporter.image).toBe("docker.io/lalanza808/exporter:1.0.0");
    expect(monitoring.nodemapper.image).toBe("docker.io/lalanza808/nodemapper:1.0.4");
  });

  it("exporter/nodemapper wait for a healthy monerod with an explicit compose healthcheck", () => {
    expect(monitoring.exporter.depends_on?.monerod).toEqual({ condition: "service_healthy" });
    expect(monitoring.nodemapper.depends_on?.monerod).toEqual({ condition: "service_healthy" });
    // Declared explicitly because Podman does not always expose the image
    // HEALTHCHECK; Compose providers would otherwise wait for healthy forever.
    const monerod = services.monerod.code.monerod as ContainerSpec;
    expect(monerod.healthcheck).toEqual({
      test: "/healthcheck.sh || exit 1",
      interval: "30s",
      timeout: "10s",
      start_period: "60s",
    });
  });

  it("grafana is reachable on its service port and wired to the prometheus datasource name", () => {
    expect(monitoring.grafana.ports).toContain(`${SERVICE_PORTS.grafana}:${SERVICE_PORTS.grafana}`);
    // datasource all.yaml points at http://prometheus:9090 — service key must stay "prometheus"
    expect(monitoring.prometheus.container_name).toBe("prometheus");
  });
});

describe("monero-wallet-rpc <-> monerod connection", () => {
  it("points at monerod's restricted RPC port", () => {
    const services = generateAllServices(makeConfig());
    const walletRpc = services["monero-wallet-rpc"].code["monero-wallet-rpc"] as ContainerSpec;
    expect(cmd(walletRpc)).toContain(`--daemon-address=monerod:${MONEROD_PORTS.rpcRestricted}`);
  });

  it("passes every CLI argument as a single argv entry (no embedded spaces)", () => {
    const services = generateAllServices(makeConfig());
    const walletRpc = services["monero-wallet-rpc"].code["monero-wallet-rpc"] as ContainerSpec;
    for (const arg of cmd(walletRpc)) {
      expect(arg.trim()).not.toMatch(/\s/);
    }
  });
});

describe("tor connections", () => {
  it("hidden service forwards use the static IP of the container Tor shares a network with", () => {
    const config = makeConfig();
    expect(config.tor.torProxyMode).toBe("none");
    const services = generateAllServices(config);
    const tor = services.tor.code.tor as ContainerSpec;
    const env = tor.environment ?? {};
    const monerod = services.monerod.code.monerod as ContainerSpec;
    const stagenet = services["monerod-stagenet"].code["monerod-stagenet"] as ContainerSpec;
    const p2pool = services.p2pool.code.p2pool as ContainerSpec;
    const grafana = services.monitoring.code.grafana as ContainerSpec;

    expect(env.HS_MONEROD_MAINNET_RESTRICTED_RPC).toBe(
      `${SERVICE_IPS.monerod}:${MONEROD_PORTS.rpcRestricted}:${MONEROD_PORTS.rpcRestricted}`
    );
    expect(env.HS_MONEROD_MAINNET_P2P).toBe(
      `${SERVICE_IPS.monerod}:${MONEROD_PORTS.torP2p}:${MONEROD_PORTS.torP2p}`
    );
    expect(env.HS_P2POOL_FULL_STRATUM).toBe(
      `${SERVICE_IPS.p2pool}:${P2POOL_PORTS.stratum}:${P2POOL_PORTS.stratum}`
    );
    expect(env.HS_GRAFANA).toBe(`${SERVICE_IPS.grafana}:${SERVICE_PORTS.grafana}:80`);
    expect(env.HS_MONEROD_STAGENET_RESTRICTED_RPC).toBe(
      `${SERVICE_IPS.monerodStagenet}:${MONEROD_STAGENET_PORTS.rpcRestricted}:${MONEROD_STAGENET_PORTS.rpcRestricted}`
    );
    expect(torIpv4(monerod)).toBe(SERVICE_IPS.monerod);
    expect(torIpv4(stagenet)).toBe(SERVICE_IPS.monerodStagenet);
    expect(torIpv4(p2pool)).toBe(SERVICE_IPS.p2pool);
    expect(torIpv4(grafana)).toBe(SERVICE_IPS.grafana);
    expect(torIpv4(tor)).toBe(SERVICE_IPS.tor);
    expect(torIpv4(services.monitoring.code.prometheus as ContainerSpec)).toBeUndefined();

    const compose = generateComposeFile(checkedServicesOf(config));
    const networks = compose.networks as Record<string, { ipam?: { config?: Array<{ subnet?: string; ip_range?: string }> } }>;
    expect(networks[TOR_PROXY_NETWORK.name]?.ipam?.config?.[0]?.subnet).toBe(TOR_PROXY_NETWORK.subnet);
    expect(networks[TOR_PROXY_NETWORK.name]?.ipam?.config?.[0]?.ip_range).toBe(TOR_PROXY_NETWORK.ipRange);
    expect(torIpv4(compose.services?.monerod as ContainerSpec)).toBe(SERVICE_IPS.monerod);
  });

  it("p2pool hidden service names identify the selected mode and Stratum endpoint", () => {
    for (const mode of [p2poolModes.full, p2poolModes.mini, p2poolModes.nano]) {
      const services = generateAllServices(
        makeConfig({
          p2pool: {
            p2PoolMode: mode,
            p2PoolPayoutAddress: VALID_ADDRESS,
            p2PoolMiningThreads: 4,
            isP2PoolStratumPublic: false,
          },
        })
      );
      const env = (services.tor.code.tor as ContainerSpec).environment ?? {};
      const key = `HS_P2POOL_${mode.toUpperCase()}_STRATUM`;
      expect(env[key]).toBe(
        `${SERVICE_IPS.p2pool}:${P2POOL_PORTS.stratum}:${P2POOL_PORTS.stratum}`
      );
      expect(Object.keys(env).filter((name) => name.startsWith("HS_P2POOL"))).toEqual([key]);
      const container = services.p2pool.code[getP2PoolContainerName(mode)] as ContainerSpec;
      expect(torIpv4(container)).toBe(SERVICE_IPS.p2pool);
    }
  });

  it("pins grafana only when its hidden service is on", () => {
    const proxyOnly = generateAllServices(
      makeConfig({
        tor: { ...makeConfig().tor, torProxyMode: "full", hsGrafana: false },
      })
    );
    const proxyGrafana = proxyOnly.monitoring.code.grafana as ContainerSpec;
    const proxyNets = proxyGrafana.networks as Record<string, { ipv4_address?: string }>;
    expect(proxyNets[TOR_PROXY_NETWORK.name]).toEqual({ aliases: ["grafana"] });

    const both = generateAllServices(
      makeConfig({
        tor: { ...makeConfig().tor, torProxyMode: "full", hsGrafana: true },
      })
    );
    expect(torIpv4(both.monitoring.code.grafana as ContainerSpec)).toBe(SERVICE_IPS.grafana);
    expect((both.tor.code.tor as ContainerSpec).environment?.HS_GRAFANA).toBe(
      `${SERVICE_IPS.grafana}:${SERVICE_PORTS.grafana}:80`
    );
  });

  it("monerod routes through the tor container's static IP on the tor-proxy network", () => {
    const services = generateAllServices(
      makeConfig({ tor: { ...makeConfig().tor, torProxyMode: "full" } })
    );
    const monerodCmd = cmd(services.monerod.code.monerod as ContainerSpec);
    const tor = services.tor.code.tor as ContainerSpec;
    const torNetworks = tor.networks as Record<string, { ipv4_address?: string }>;

    expect(torNetworks[TOR_PROXY_NETWORK.name].ipv4_address).toBe(SERVICE_IPS.tor);
    expect(monerodCmd).toContain(`--proxy=${SERVICE_IPS.tor}:${SERVICE_PORTS.torSocks}`);
    expect(monerodCmd.some((a) => a.startsWith(`--tx-proxy=tor,${SERVICE_IPS.tor}:${SERVICE_PORTS.torSocks}`))).toBe(true);
  });

  it("p2pool reaches monerod via its static tor-net IP with DNS disabled", () => {
    const services = generateAllServices(
      makeConfig({ tor: { ...makeConfig().tor, torProxyMode: "tx-only" } })
    );
    const p2poolCmd = cmd(services.p2pool.code.p2pool as ContainerSpec);
    expect(flagValue(p2poolCmd, "--host")).toBe(SERVICE_IPS.monerod);
    expect(p2poolCmd).toContain("--no-dns");
  });

  it("all static service IPs sit inside the subnet and outside the dynamic pool", () => {
    expect(cidrContains(TOR_PROXY_NETWORK.ipRange, "172.28.1.64")).toBe(true);
    expect(cidrContains(TOR_PROXY_NETWORK.ipRange, "172.28.1.127")).toBe(true);
    expect(cidrContains(TOR_PROXY_NETWORK.ipRange, "172.28.1.128")).toBe(false);
    for (const ip of Object.values(SERVICE_IPS)) {
      expect(cidrContains(TOR_PROXY_NETWORK.subnet, ip)).toBe(true);
      expect(cidrContains(TOR_PROXY_NETWORK.ipRange, ip)).toBe(false);
    }
  });

  it("LWS hidden service forwards the REST port monero-lws actually binds", () => {
    const config = makeConfig({
      services: { ...makeConfig().services, isMoneroLws: true },
      tor: { ...makeConfig().tor, hsLws: true },
    });
    const services = generateAllServices(config);
    const lws = services["monero-lws"].code["monero-lws"] as ContainerSpec;
    const tor = services.tor.code.tor as ContainerSpec;
    expect(lws.command).toContain(`--rest-server=http://0.0.0.0:${SERVICE_PORTS.moneroLws}`);
    expect(tor.environment?.HS_MONERO_LWS_REST_API).toBe(
      `${SERVICE_IPS.moneroLws}:${SERVICE_PORTS.moneroLws}:${SERVICE_PORTS.moneroLws}`
    );
    expect(torIpv4(lws)).toBe(SERVICE_IPS.moneroLws);
    expect(config.tor.torProxyMode).toBe("none");
  });

  it("MoneroPay hidden service forwards the API port moneropay actually binds", () => {
    const config = makeConfig({
      services: { ...makeConfig().services, isMoneroPay: true },
      tor: { ...makeConfig().tor, hsMoneroPay: true },
    });
    const services = generateAllServices(config);
    const pay = services.moneropay.code.moneropay as ContainerSpec;
    const tor = services.tor.code.tor as ContainerSpec;
    expect(pay.environment?.BIND).toBe(`0.0.0.0:${SERVICE_PORTS.moneroPay}`);
    expect(tor.environment?.HS_MONEROPAY_API).toBe(
      `${SERVICE_IPS.moneropay}:${SERVICE_PORTS.moneroPay}:${SERVICE_PORTS.moneroPay}`
    );
    expect(torIpv4(pay)).toBe(SERVICE_IPS.moneropay);
    expect(config.tor.torProxyMode).toBe("none");
  });
});

describe("moneropay <-> monero-wallet-rpc connection", () => {
  it("RPC_ADDRESS host/port equals wallet-rpc container_name and --rpc-bind-port", () => {
    const config = makeConfig({
      services: { ...makeConfig().services, isMoneroPay: true, isMoneroWalletRpc: true },
    });
    const services = generateAllServices(config);
    const pay = services.moneropay.code.moneropay as ContainerSpec;
    const walletRpc = services["monero-wallet-rpc"].code["monero-wallet-rpc"] as ContainerSpec;
    const rpcAddress = String(pay.environment?.RPC_ADDRESS ?? "");
    const url = new URL(rpcAddress);
    expect(url.hostname).toBe(walletRpc.container_name);
    const bindPort = cmd(walletRpc)
      .find((a) => a.startsWith("--rpc-bind-port="))
      ?.split("=")[1];
    expect(url.port).toBe(bindPort);
    expect(url.pathname).toBe("/json_rpc");
  });

  it("MoneroPay RPC_USERNAME/PASSWORD match wallet-rpc --rpc-login", () => {
    const config = makeConfig({
      services: { ...makeConfig().services, isMoneroPay: true, isMoneroWalletRpc: true },
    });
    const services = generateAllServices(config);
    const pay = services.moneropay.code.moneropay as ContainerSpec;
    const walletRpc = services["monero-wallet-rpc"].code["monero-wallet-rpc"] as ContainerSpec;
    const user = pay.environment?.RPC_USERNAME;
    const password = pay.environment?.RPC_PASSWORD;
    expect(user).toBeTruthy();
    expect(password).toBeTruthy();
    expect(cmd(walletRpc)).toContain(`--rpc-login=${user}:${password}`);
  });

  it("MoneroPay waits until wallet-rpc is healthy, and wallets live under the image home volume", () => {
    const config = makeConfig({
      services: { ...makeConfig().services, isMoneroPay: true, isMoneroWalletRpc: true },
    });
    const services = generateAllServices(config);
    const pay = services.moneropay.code.moneropay as ContainerSpec;
    const walletRpc = services["monero-wallet-rpc"].code["monero-wallet-rpc"] as ContainerSpec;

    expect(pay.depends_on?.["monero-wallet-rpc"]).toEqual({
      condition: "service_healthy",
    });
    expect(cmd(walletRpc)).toContain("--wallet-dir=/home/monero/wallet");
    expect(walletRpc.volumes).toContain("monero-wallet-rpc-data:/home/monero");
    expect(services["monero-wallet-rpc"].code["wallet-rpc-vol-chown"]).toBeUndefined();
  });
});

describe("traefik connections", () => {
  const services = generateAllServices(makeConfig());

  it("traefik publishes the entrypoints its command configures", () => {
    const traefik = services.traefik.code.traefik as ContainerSpec;
    expect(traefik.ports).toEqual(expect.arrayContaining(["80:80", "443:443"]));
    expect(cmd(traefik)).toContain("--entrypoints.websecure.address=:443");
  });

  it("traefik routes over the network the compose file actually names", () => {
    const traefik = services.traefik.code.traefik as ContainerSpec;
    expect(cmd(traefik)).toContain(
      `--providers.docker.network=${DEFAULT_COMPOSE_NETWORK_NAME}`
    );
    const compose = generateComposeFile(checkedServicesOf(makeConfig()));
    expect(compose.networks?.default).toEqual({
      name: DEFAULT_COMPOSE_NETWORK_NAME,
    });
  });

  it("traefik hardens the container: read-only socket, no new privileges, no version check", () => {
    const traefik = services.traefik.code.traefik as ContainerSpec;
    expect(traefik.volumes).toContain(
      "${MONERO_SUITE_CONTAINER_SOCKET:-/var/run/docker.sock}:/var/run/docker.sock:ro"
    );
    expect(traefik.security_opt).toEqual(["no-new-privileges:true"]);
    expect(cmd(traefik)).toContain("--global.checknewversion=false");
  });

  it("traefik runs on a read-only root filesystem with a writable /tmp", () => {
    const traefik = services.traefik.code.traefik as ContainerSpec;
    expect(traefik.read_only).toBe(true);
    expect(traefik.tmpfs).toEqual(["/tmp"]);
  });

  it("traefik only publishes containers of this compose project", () => {
    const traefik = services.traefik.code.traefik as ContainerSpec;
    expect(cmd(traefik)).toContain(
      `--providers.docker.constraints=Label(\`${PROJECT_LABEL_KEY}\`, \`${COMPOSE_PROJECT_NAME}\`)`
    );
    const compose = generateComposeFile(checkedServicesOf(makeConfig()));
    expect(compose.name).toBe(COMPOSE_PROJECT_NAME);
    for (const service of Object.values(compose.services ?? {})) {
      expect((service as ContainerSpec).labels?.[PROJECT_LABEL_KEY]).toBe(
        COMPOSE_PROJECT_NAME
      );
    }
  });

  it("registers an ACME email only when one is configured", () => {
    const withoutEmail = generateAllServices(makeConfig()).traefik.code
      .traefik as ContainerSpec;
    expect(cmd(withoutEmail).some((f) => f.includes("acme.email"))).toBe(false);

    const withEmail = generateAllServices(
      makeConfig({ services: { acmeEmail: "ops@mydomain.com" } })
    ).traefik.code.traefik as ContainerSpec;
    expect(cmd(withEmail)).toContain(
      `--certificatesresolvers.${CERT_RESOLVER_NAME}.acme.email=ops@mydomain.com`
    );
  });

  it("drops an invalid ACME email instead of writing it into the command", () => {
    const traefik = generateAllServices(
      makeConfig({ services: { acmeEmail: "not an email" } })
    ).traefik.code.traefik as ContainerSpec;
    expect(cmd(traefik).some((f) => f.includes("acme.email"))).toBe(false);
  });

  it("traefik stays on the v3 major, whose configuration this generator emits", () => {
    const traefik = services.traefik.code.traefik as ContainerSpec;
    expect(traefik.image).toBe(CONTAINER_IMAGES.traefik);
    expect(CONTAINER_IMAGES.traefik).toMatch(/^docker\.io\/library\/traefik:v3$/);
  });

  it("every service's traefik loadbalancer port matches a port the service serves", () => {
    // container key -> traefik router name used in its labels
    const expected: Record<string, [string, string]> = {
      monerod: ["monerod", String(MONEROD_PORTS.rpcRestricted)],
      "monerod-stagenet": ["monerod-stagenet", String(MONEROD_STAGENET_PORTS.rpcRestricted)],
      grafana: ["monitoring", String(SERVICE_PORTS.grafana)],
      portainer: ["portainer", String(SERVICE_PORTS.portainer)],
    };
    const all = Object.values(services).reduce(
      (acc, s) => ({ ...acc, ...(s.code as Record<string, ContainerSpec>) }),
      {} as Record<string, ContainerSpec>
    );
    for (const [key, [router, port]] of Object.entries(expected)) {
      const container = all[key];
      const labelKey = `traefik.http.services.${router}.loadbalancer.server.port`;
      expect(container.labels?.[labelKey], `${key} loadbalancer port`).toBe(port);
    }
  });

  it("label certresolver matches the resolver traefik actually defines", () => {
    const traefik = services.traefik.code.traefik as ContainerSpec;
    expect(cmd(traefik)).toContain(
      `--certificatesresolvers.${CERT_RESOLVER_NAME}.acme.tlschallenge=true`
    );
    const grafana = services.monitoring.code.grafana as ContainerSpec;
    expect(grafana.labels?.["traefik.http.routers.monitoring.tls.certresolver"]).toBe(CERT_RESOLVER_NAME);
  });
});

describe("cuprate service", () => {
  it("maps the host RPC port to cuprated's restricted RPC port (not the P2P port)", () => {
    const services = generateAllServices(makeConfig());
    const cuprate = services.cuprate.code.cuprate as ContainerSpec;
    expect(cuprate.ports).toContain(`${SERVICE_PORTS.cuprateRpc}:18089`);
  });

  it("persists data at cuprated's real data dir and mounts a config enabling RPC", () => {
    const services = generateAllServices(makeConfig());
    const cuprateService = services.cuprate;
    const cuprate = cuprateService.code.cuprate as ContainerSpec;

    expect(cuprate.volumes).toContain("cuprate-data:/home/cuprate/.local/share/cuprate");
    expect(cuprate.volumes).toContain(
      "./cuprate/Cuprated.toml:/home/cuprate/.config/cuprate/Cuprated.toml:ro"
    );
    // the install script must download that config from the image maintainer's repo
    expect(cuprateService.bash).toContain("Cuprated.toml");
    expect(cuprateService.bash).toContain("hundehausen/cuprate-docker");
  });
});

describe("compose-wide invariants (all services enabled)", () => {
  it.each(["local", "exposed"] as const)("no two containers publish the same host port (%s mode)", (networkMode) => {
    const config = makeConfig({ networkMode });
    const checked = checkedServicesOf(config);
    const compose = generateComposeFile(checked);
    const hostPorts = new Map<string, string>();

    for (const [name, spec] of Object.entries(compose.services ?? {})) {
      for (const p of (spec as ContainerSpec).ports ?? []) {
        const parts = String(p).split(":");
        const hostPort = parts.length === 1 ? parts[0] : parts[parts.length - 2];
        expect(
          hostPorts.has(hostPort),
          `host port ${hostPort} claimed by both ${hostPorts.get(hostPort)} and ${name}`
        ).toBe(false);
        hostPorts.set(hostPort, name);
      }
    }
  });

  it("every depends_on target exists as a compose service", () => {
    const compose = generateComposeFile(checkedServicesOf(makeConfig()));
    const names = Object.keys(compose.services ?? {});
    for (const [name, spec] of Object.entries(compose.services ?? {})) {
      for (const dep of Object.keys((spec as ContainerSpec).depends_on ?? {})) {
        expect(names, `${name} depends on missing service ${dep}`).toContain(dep);
      }
    }
  });

  it("container names are unique", () => {
    const compose = generateComposeFile(checkedServicesOf(makeConfig()));
    const names = Object.values(compose.services ?? {}).map(
      (s) => (s as ContainerSpec).container_name
    );
    expect(new Set(names).size).toBe(names.length);
  });

  it("all images come from the centralized CONTAINER_IMAGES registry", () => {
    const compose = generateComposeFile(checkedServicesOf(makeConfig()));
    const allowed = new Set<string>(Object.values(CONTAINER_IMAGES));
    for (const spec of Object.values(compose.services ?? {})) {
      expect(allowed.has((spec as ContainerSpec).image ?? "")).toBe(true);
    }
  });

  it("project-relative bind mounts omit SELinux :z so the compose preview is distro-neutral", () => {
    const compose = generateComposeFile(checkedServicesOf(makeConfig()));
    const binds: string[] = [];
    for (const spec of Object.values(compose.services ?? {})) {
      for (const vol of (spec as ContainerSpec).volumes ?? []) {
        if (vol.startsWith("./")) binds.push(vol);
      }
    }
    expect(binds.length).toBeGreaterThan(0);
    for (const vol of binds) {
      const options = vol.slice(vol.lastIndexOf(":") + 1);
      expect(options, vol).not.toMatch(/(?:^|,)[zZ](?:$|,)/);
    }
  });
});

const checkedServicesForArch = (architecture: FullConfig["architecture"]): Service[] =>
  Object.values(generateAllServices(makeConfig({ architecture }))).filter(
    (s) =>
      s.checked !== false &&
      s.checked !== "none" &&
      s.architecture?.includes(architecture)
  );

describe("architecture filtering", () => {
  it("keeps monitoring on linux/arm64 and still drops XMRig", () => {
    const names = checkedServicesForArch("linux/arm64").map((s) => s.name);
    expect(names).toContain("Monitoring");
    expect(names).not.toContain("XMRig");
  });

  it("keeps both monitoring and XMRig on linux/amd64", () => {
    const names = checkedServicesForArch("linux/amd64").map((s) => s.name);
    expect(names).toContain("Monitoring");
    expect(names).toContain("XMRig");
  });
});


describe("container runtime compatibility", () => {
  const socket = `\${${CONTAINER_SOCKET_ENV}:-/var/run/docker.sock}:/var/run/docker.sock`;

  it("Podman enables the socket service path and container compatibility settings", () => {
    const services = generateAllServices(makeConfig({ containerRuntime: "podman" }));
    const traefik = services.traefik.code.traefik as ContainerSpec;
    const watchtower = services.watchtower.code.watchtower as ContainerSpec;
    const portainer = services.portainer.code.portainer as ContainerSpec;

    expect(traefik.volumes).toContain(`${socket}:ro`);
    expect(traefik.security_opt).toEqual(["no-new-privileges:true", "label=disable"]);
    expect(watchtower.volumes).toContain(socket);
    expect(watchtower.security_opt).toEqual(["label=disable"]);
    expect(watchtower.environment).toMatchObject({
      WATCHTOWER_DISABLE_MEMORY_SWAPPINESS: true,
      WATCHTOWER_CPU_COPY_MODE: "auto",
    });
    expect(portainer.privileged).toBe(true);
    expect(portainer.volumes).toContain(socket);
  });

  it("Docker keeps its narrower security settings and does not add Podman-only flags", () => {
    const services = generateAllServices(makeConfig({ containerRuntime: "docker" }));
    const traefik = services.traefik.code.traefik as ContainerSpec;
    const watchtower = services.watchtower.code.watchtower as ContainerSpec;
    const portainer = services.portainer.code.portainer as ContainerSpec;

    expect(traefik.security_opt).toEqual(["no-new-privileges:true"]);
    expect(watchtower.security_opt).toBeUndefined();
    expect(watchtower.environment).not.toHaveProperty("WATCHTOWER_DISABLE_MEMORY_SWAPPINESS");
    expect(watchtower.environment).not.toHaveProperty("WATCHTOWER_CPU_COPY_MODE");
    expect(portainer.privileged).toBeUndefined();
  });

  it("fully qualifies every image for runtimes that do not default to Docker Hub", () => {
    const compose = generateComposeFile(checkedServicesOf(makeConfig()));
    for (const spec of Object.values(compose.services ?? {})) {
      expect((spec as ContainerSpec).image).toMatch(
        /^(docker\.io|ghcr\.io|registry\.gitlab\.com)\//
      );
    }
  });
});
