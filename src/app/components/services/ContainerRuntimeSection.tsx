"use client";

import { FaDocker } from "react-icons/fa";
import { SiPodman } from "react-icons/si";
import { containerRuntimes } from "@/hooks/use-services";
import { useContainerRuntimeState } from "@/hooks/services-context";
import NodeChoice from "./SelectableOptionCard";

export default function ContainerRuntimeSection() {
  const { containerRuntime, setContainerRuntime } = useContainerRuntimeState();
  return (
    <NodeChoice
      label="Container runtime"
      hint="Choose the engine that runs your stack. The install script installs it if needed. Podman runs rootful through sudo and exposes its Docker-compatible API socket for Traefik, Watchtower, and Portainer."
      value={containerRuntime}
      onChange={(value) =>
        setContainerRuntime(
          value === containerRuntimes.podman
            ? containerRuntimes.podman
            : containerRuntimes.docker
        )
      }
      options={[
        {
          value: containerRuntimes.docker,
          label: "Docker",
          icon: FaDocker,
          description:
            "Installs Docker Engine and the Compose plugin from get.docker.com.",
        },
        {
          value: containerRuntimes.podman,
          label: "Podman",
          icon: SiPodman,
          description:
            "Installs Podman and podman-compose from your distribution packages and enables the rootful Podman socket.",
        },
      ]}
    />
  );
}
