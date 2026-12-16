// @vitest-environment jsdom
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import ContainerRuntimeSection from "./ContainerRuntimeSection";

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
Object.defineProperty(window, "ResizeObserver", {
  writable: true,
  value: ResizeObserverStub,
});

const runtimeState = {
  containerRuntime: "docker",
  setContainerRuntime: vi.fn(),
};

vi.mock("@/hooks/services-context", () => ({
  useContainerRuntimeState: () => runtimeState,
}));

const renderSection = () =>
  render(
    createElement(
      MantineProvider,
      null,
      createElement(ContainerRuntimeSection)
    )
  );

describe("ContainerRuntimeSection", () => {
  afterEach(() => {
    cleanup();
    runtimeState.containerRuntime = "docker";
    runtimeState.setContainerRuntime.mockReset();
  });

  it("selects Docker by default and offers Podman", () => {
    renderSection();

    const docker = screen.getByRole("radio", { name: /Docker/ });
    const podman = screen.getByRole("radio", { name: /Podman/ });
    expect(docker.getAttribute("aria-checked")).toBe("true");
    expect(podman.getAttribute("aria-checked")).toBe("false");
  });

  it("forwards the Podman selection", () => {
    renderSection();
    fireEvent.click(screen.getByRole("radio", { name: /Podman/ }));
    expect(runtimeState.setContainerRuntime).toHaveBeenCalledWith("podman");
  });

  it("allows a Podman configuration to switch back to Docker", () => {
    runtimeState.containerRuntime = "podman";
    renderSection();
    fireEvent.click(screen.getByRole("radio", { name: /Docker/ }));
    expect(runtimeState.setContainerRuntime).toHaveBeenCalledWith("docker");
  });
});
