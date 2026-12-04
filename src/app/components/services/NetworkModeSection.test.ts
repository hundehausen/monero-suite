// @vitest-environment jsdom
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Accordion, MantineProvider } from "@mantine/core";
import NetworkModeSection from "./NetworkModeSection";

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

const networkModeState = {
  networkMode: "local",
  setNetworkMode: vi.fn(),
};

vi.mock("@/hooks/services-context", () => ({
  useNetworkModeState: () => networkModeState,
}));

const renderSection = () =>
  render(
    createElement(
      MantineProvider,
      null,
      createElement(
        Accordion,
        { defaultValue: "exposed" },
        createElement(NetworkModeSection)
      )
    )
  );

describe("NetworkModeSection", () => {
  afterEach(() => {
    cleanup();
    networkModeState.networkMode = "local";
    networkModeState.setNetworkMode.mockReset();
  });

  it("shows NAT and VPS option cards with the current selection", () => {
    renderSection();

    const localCard = screen.getByRole("radio", {
      name: /Local network \(NAT\) Home setup/,
    });
    const exposedCard = screen.getByRole("radio", {
      name: /VPS \/ public server Directly exposed/,
    });

    expect(localCard.getAttribute("aria-checked")).toBe("true");
    expect(exposedCard.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByText(/Service ports stay on localhost/)).toBeTruthy();
    expect(screen.getByText(/Service ports can be reachable publicly/)).toBeTruthy();
  });

  it("forwards the VPS selection to setNetworkMode", () => {
    renderSection();

    fireEvent.click(
      screen.getByRole("radio", {
        name: /VPS \/ public server Directly exposed/,
      })
    );

    expect(networkModeState.setNetworkMode).toHaveBeenCalledWith("exposed");
  });

  it("allows a VPS configuration to switch back to NAT", () => {
    networkModeState.networkMode = "exposed";
    renderSection();

    fireEvent.click(
      screen.getByRole("radio", {
        name: /Local network \(NAT\) Home setup/,
      })
    );

    expect(networkModeState.setNetworkMode).toHaveBeenCalledWith("local");
  });
});
