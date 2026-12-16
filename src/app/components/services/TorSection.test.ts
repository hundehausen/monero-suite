// @vitest-environment jsdom
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { ServiceEditorProvider } from "./ServiceCard";
import TorSection from "./TorSection";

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

const torState = {
  torProxyMode: "none",
  setTorProxyMode: vi.fn(),
  isHiddenServices: false,
  hsMonerod: false,
  setHsMonerod: vi.fn(),
  hsMonerodP2P: false,
  setHsMonerodP2P: vi.fn(),
  hsStagenet: false,
  setHsStagenet: vi.fn(),
  hsP2Pool: false,
  setHsP2Pool: vi.fn(),
  hsGrafana: false,
  setHsGrafana: vi.fn(),
  hsLws: false,
  hsPrism: false,
  setHsPrism: vi.fn(),
  setHsLws: vi.fn(),
  hsMoneroPay: false,
  setHsMoneroPay: vi.fn(),
  isGlobalTorProxy: false,
  setIsGlobalTorProxy: vi.fn(),
};

vi.mock("@/hooks/services-context", () => ({
  useServicesContext: () => ({
    services: {
      tor: { description: "Tor proxy and onion services." },
    },
  }),
  useContainerRuntimeState: () => ({ containerRuntime: "docker" }),
  useTorState: () => torState,
  useNetworkModeState: () => ({ networkMode: "local" }),
  useMonerodState: () => ({ anonymousInbound: "" }),
}));

const renderSection = () =>
  render(
    createElement(
      MantineProvider,
      null,
      createElement(ServiceEditorProvider, null, createElement(TorSection))
    )
  );

describe("TorSection", () => {
  afterEach(() => {
    cleanup();
    torState.torProxyMode = "none";
    torState.setTorProxyMode.mockClear();
  });

  it("switches back on with the last proxy mode after the section unmounted", () => {
    torState.torProxyMode = "full";
    const { unmount } = renderSection();
    unmount();

    torState.torProxyMode = "none";
    renderSection();
    fireEvent.click(screen.getByRole("switch", { name: "Enable Tor" }));

    expect(torState.setTorProxyMode).toHaveBeenCalledWith("full");
  });
});
