// @vitest-environment jsdom
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { ServiceEditorProvider } from "./ServiceCard";
import MoneroWalletRpcSection from "./MoneroWalletRpcSection";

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

const walletRpcState = {
  isMoneroWalletRpc: false,
  setIsMoneroWalletRpc: () => {},
  walletRpcUser: "monero",
  setWalletRpcUser: () => {},
  walletRpcPassword: "changeme",
  setWalletRpcPassword: () => {},
};

vi.mock("@/hooks/services-context", () => ({
  useServicesContext: () => ({
    services: {
      "monero-wallet-rpc": {
        description:
          "Connect external wallets and applications to your node via the Wallet RPC interface.",
      },
    },
  }),
  useMoneroWalletRpcState: () => walletRpcState,
}));

const renderSection = () =>
  render(
    createElement(
      MantineProvider,
      { env: "test" },
      createElement(
        ServiceEditorProvider,
        null,
        createElement(MoneroWalletRpcSection)
      )
    )
  );

describe("MoneroWalletRpcSection", () => {
  afterEach(() => {
    cleanup();
  });

  it("hides credential fields while wallet-rpc is off", () => {
    walletRpcState.isMoneroWalletRpc = false;
    renderSection();

    expect(
      screen.getByRole("switch", { name: "Monero Wallet RPC" })
    ).toBeTruthy();
    expect(document.querySelector('input[type="password"]')).toBeNull();
  });

  it("shows credential fields and a shipped-default warning when wallet-rpc is on", () => {
    walletRpcState.isMoneroWalletRpc = true;
    walletRpcState.walletRpcPassword = "changeme";
    renderSection();
    fireEvent.click(screen.getByRole("button", { name: "Monero Wallet RPC" }));

    const password = document.querySelector('input[type="password"]');
    expect(password).toBeInstanceOf(HTMLInputElement);
    if (password instanceof HTMLInputElement) {
      expect(password.value).toBe("changeme");
    }
    expect(screen.getByText("Shipped default password")).toBeTruthy();
  });
});
