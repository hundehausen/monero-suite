import { Service, architectures } from "@/lib/service-types";
import { CONTAINER_IMAGES, SERVICE_IPS, SERVICE_PORTS, MONEROD_PORTS } from "@/lib/constants";
import { getTraefikConfig, getPortBinding, getTorClientNetworkConfig, getTorNetworkConfig, hostBind } from "@/lib/container-helpers";
import { MONITORING_BASH_COMMANDS } from "@/lib/script-generator";
import type { FullConfig } from "@/lib/config-schema";
import { CERT_RESOLVER_NAME } from "./traefik";

export const createMonitoringService = (
  config: FullConfig
): Service => {
  const isMonitoring = config.services.isMonitoring;
  const grafanaDomain = config.services.grafanaDomain;
  const networkMode = config.networkMode;
  const isTraefik = config.services.isTraefik && config.services.isTraefikGrafana;
  const torProxyMode = config.tor.torProxyMode;
  const { domain, labels } = getTraefikConfig(isTraefik, "monitoring", grafanaDomain, SERVICE_PORTS.grafana.toString(), CERT_RESOLVER_NAME, `localhost:${SERVICE_PORTS.grafana}`);
  // Behind Traefik the dashboards are reachable from the internet, so
  // anonymous access is turned off and the login form comes back. Local
  // access keeps the frictionless read-only dashboards.
  const grafanaAuthDefaults = {
    GF_AUTH_ANONYMOUS_ENABLED: !isTraefik,
    GF_AUTH_BASIC_ENABLED: isTraefik,
    GF_AUTH_DISABLE_LOGIN_FORM: !isTraefik,
  } as const;
  const grafanaAuthEnv = {
    GF_AUTH_ANONYMOUS_ENABLED: `\${GF_AUTH_ANONYMOUS_ENABLED:-${grafanaAuthDefaults.GF_AUTH_ANONYMOUS_ENABLED}}`,
    GF_AUTH_BASIC_ENABLED: `\${GF_AUTH_BASIC_ENABLED:-${grafanaAuthDefaults.GF_AUTH_BASIC_ENABLED}}`,
    GF_AUTH_DISABLE_LOGIN_FORM: `\${GF_AUTH_DISABLE_LOGIN_FORM:-${grafanaAuthDefaults.GF_AUTH_DISABLE_LOGIN_FORM}}`,
  } as const;
  const torClientNet = getTorClientNetworkConfig(torProxyMode);
  const grafanaHiddenService = config.tor.hsGrafana && isMonitoring;
  const grafanaTorNet = grafanaHiddenService
    ? getTorNetworkConfig(true, SERVICE_IPS.grafana, ["grafana"])
    : getTorClientNetworkConfig(torProxyMode, ["grafana"]);
  return ({
    name: "Monitoring",
    description:
      "Visualize your node's performance with Grafana dashboards. View blockchain stats, network peers on a world map, and system metrics in real-time.",
    checked: isMonitoring,
    required: false,
    architecture: [architectures.linuxAmd, architectures.linuxArm],
    volumes: {
      grafana: {},
      prometheus: {},
    },
    env: {
      GF_USERS_ALLOW_SIGN_UP: false,
      GF_USERS_ALLOW_ORG_CREATE: false,
      ...grafanaAuthDefaults,
      GF_SECURITY_ADMIN_PASSWORD: config.services.grafanaAdminPassword,
      GF_SECURITY_ADMIN_USER: config.services.grafanaAdminUser,
    },
    bash: MONITORING_BASH_COMMANDS,
    code: {
      prometheus: {
        image: CONTAINER_IMAGES.prometheus,
        container_name: "prometheus",
        restart: "unless-stopped",
        command: [
          "--config.file=/etc/prometheus/config.yaml",
          "--storage.tsdb.path=/prometheus",
          "--storage.tsdb.retention.time=${PROM_RETENTION:-360d}",
        ],
        volumes: [
          "prometheus:/prometheus",
          hostBind("./monitoring/prometheus/config.yaml", "/etc/prometheus/config.yaml", "ro"),
        ],
        depends_on: {
          exporter: {
            condition: "service_started"
          }
        },
        ...torClientNet,
      },
      exporter: {
        image: CONTAINER_IMAGES.monerodExporter,
        container_name: "monerod_exporter",
        restart: "unless-stopped",
        command: `--monero-addr=http://monerod:${MONEROD_PORTS.rpcUnrestricted}`,
        depends_on: {
          monerod: {
            condition: "service_healthy"
          }
        },
        ...torClientNet,
      },
      nodemapper: {
        image: CONTAINER_IMAGES.nodemapper,
        container_name: "nodemapper",
        restart: "unless-stopped",
        environment: {
          NODE_HOST: "monerod",
          NODE_PORT: MONEROD_PORTS.rpcUnrestricted.toString(),
        },
        depends_on: {
          monerod: {
            condition: "service_healthy"
          }
        },
        ...torClientNet,
      },
      grafana: {
        image: CONTAINER_IMAGES.grafana,
        container_name: "grafana",
        command: "-config=/etc/grafana/grafana.ini",
        restart: "unless-stopped",
        ports: [getPortBinding(networkMode, 3000)],
        volumes: [
          "grafana:/var/lib/grafana",
          hostBind("./monitoring/grafana/grafana.ini", "/etc/grafana/grafana.ini", "ro"),
          hostBind("./monitoring/grafana/provisioning", "/etc/grafana/provisioning", "ro"),
          hostBind("./monitoring/grafana/dashboards", "/var/lib/grafana/dashboards", "ro"),
        ],
        labels,
        environment: {
          HOSTNAME: "grafana",
          GF_SERVER_ROOT_URL: isTraefik
            ? `https://${domain}`
            : `http://${domain}`,
          GF_ANALYTICS_REPORTING_ENABLED: "false",
          GF_ANALYTICS_CHECK_FOR_UPDATES: "false",
          GF_LOG_LEVEL: "${GF_LOG_LEVEL:-error}",
          GF_USERS_ALLOW_SIGN_UP: "${GF_USERS_ALLOW_SIGN_UP:-false}",
          GF_USERS_ALLOW_ORG_CREATE: "${GF_USERS_ALLOW_ORG_CREATE:-false}",
          ...grafanaAuthEnv,
          GF_SECURITY_ADMIN_PASSWORD: "${GF_SECURITY_ADMIN_PASSWORD:-admin}",
          GF_SECURITY_ADMIN_USER: "${GF_SECURITY_ADMIN_USER:-admin}",
        },
        depends_on: {
          monerod: {
            condition: "service_started",
          },
        },
        ...grafanaTorNet,
      },
    },
  });
};
