import { Service, architectures, containerRuntimes } from "@/lib/service-types";
import { CONTAINER_IMAGES, SERVICE_PORTS } from "@/lib/constants";
import { getTraefikConfig, getPortBinding, runtimeSocketBind } from "@/lib/container-helpers";
import type { FullConfig } from "@/lib/config-schema";
import { CERT_RESOLVER_NAME } from "./traefik";

export const createPortainerService = (
  config: FullConfig
): Service => {
  const isTraefik = config.services.isTraefik && config.services.isTraefikPortainer;
  const { domain, labels } = getTraefikConfig(
    isTraefik,
    "portainer",
    config.services.portainerDomain,
    SERVICE_PORTS.portainer.toString(),
    CERT_RESOLVER_NAME
  );
  return ({
    architecture: [architectures.linuxAmd, architectures.linuxArm],
    checked: config.services.isPortainer,
    name: "Portainer",
    required: false,
    description:
      "A user-friendly web interface to manage your containers. View logs, restart services, and monitor container health from your browser. Access at " + (isTraefik ? domain : "https://localhost:9443") + ".",
    volumes: {
      portainer_data: {},
    },
    code: {
      portainer: {
        image: CONTAINER_IMAGES.portainer,
        restart: "unless-stopped",
        container_name: "portainer",
        // Podman's officially supported Portainer deployment runs privileged
        // to access the Docker-compatible API socket.
        ...(config.containerRuntime === containerRuntimes.podman
          ? { privileged: true }
          : {}),
        ports: [getPortBinding(config.networkMode, 9443)],
        volumes: [
          "portainer_data:/data",
          runtimeSocketBind(),
        ],
        labels,
      },
    },
  });
};
