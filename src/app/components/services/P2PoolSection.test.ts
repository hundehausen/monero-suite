// @vitest-environment jsdom
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { ServiceEditorProvider } from "./ServiceCard";
import P2PoolSection from "./P2PoolSection";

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

const p2poolState = {
  p2PoolMode: "none",
  setP2PoolMode: vi.fn(),
  p2PoolPayoutAddress: "",
  setP2PoolPayoutAddress: () => {},
  p2PoolMiningThreads: 1,
  setP2PoolMiningThreads: () => {},
  isP2PoolStratumPublic: false,
  setIsP2PoolStratumPublic: () => {},
};

const networkModeState = {
  networkMode: "local",
  setNetworkMode: () => {},
};

vi.mock("@/hooks/services-context", () => ({
  useServicesContext: () => ({
    services: {
      p2pool: {
        description: "Decentralized mining pool.",
      },
    },
  }),
  useP2PoolState: () => p2poolState,
  useXmrigState: () => ({
    miningMode: "none",
    setMiningMode: () => {},
  }),
  useArchitectureState: () => ({
    architecture: "linux/amd64",
  }),
  useNetworkModeState: () => networkModeState,
}));

const renderSection = () =>
  render(
    createElement(
      MantineProvider,
      { env: "test" },
      createElement(
        ServiceEditorProvider,
        null,
        createElement(P2PoolSection)
      )
    )
  );

describe("P2PoolSection", () => {
  afterEach(() => {
    cleanup();
    p2poolState.p2PoolMode = "none";
    p2poolState.isP2PoolStratumPublic = false;
    p2poolState.setP2PoolMode.mockClear();
    networkModeState.networkMode = "local";
  });

  it("lists the P2Pool networks as radios once P2Pool is on", () => {
    p2poolState.p2PoolMode = "mini";
    renderSection();
    fireEvent.click(screen.getByRole("button", { name: "P2Pool" }));

    expect(screen.getByRole("radio", { name: /P2Pool nano/i })).toBeTruthy();
    expect(screen.getByRole("radio", { name: /P2Pool mini/i })).toBeTruthy();
    expect(screen.getByRole("radio", { name: /P2Pool full/i })).toBeTruthy();
  });

  it("hides the network choice while P2Pool is off", () => {
    renderSection();

    expect(screen.queryByRole("radio", { name: /P2Pool mini/i })).toBeNull();
    expect(screen.getByRole("switch", { name: "Enable P2Pool" })).toHaveProperty("checked", false);
  });

  it("hides the public-stratum toggle on a local/NAT host", () => {
    p2poolState.p2PoolMode = "mini";
    networkModeState.networkMode = "local";
    renderSection();
    fireEvent.click(screen.getByRole("button", { name: "P2Pool" }));

    expect(
      screen.queryByRole("checkbox", { name: /Allow external miners/i })
    ).toBeNull();
  });

  it("shows the public-stratum toggle only on a VPS/exposed host", () => {
    p2poolState.p2PoolMode = "mini";
    networkModeState.networkMode = "exposed";
    renderSection();
    fireEvent.click(screen.getByRole("button", { name: "P2Pool" }));

    expect(
      screen.getByRole("checkbox", { name: /Allow external miners/i })
    ).toBeTruthy();
  });

  it("switches back on with the last network after the section unmounted", () => {
    p2poolState.p2PoolMode = "nano";
    const { unmount } = renderSection();
    unmount();

    p2poolState.p2PoolMode = "none";
    renderSection();
    fireEvent.click(screen.getByRole("switch", { name: "Enable P2Pool" }));

    expect(p2poolState.setP2PoolMode).toHaveBeenCalledWith("nano");
  });
});
