// @vitest-environment jsdom
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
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
      createElement(NetworkModeSection)
    )
  );

describe("NetworkModeSection", () => {
  afterEach(() => {
    cleanup();
    networkModeState.networkMode = "local";
    networkModeState.setNetworkMode.mockReset();
  });

  it("shows the current selection and explains network exposure", async () => {
    renderSection();

    const localCard = screen.getByRole("radio", {
      name: /Local network/,
    });
    const exposedCard = screen.getByRole("radio", {
      name: /VPS/,
    });

    expect(localCard.getAttribute("aria-checked")).toBe("true");
    expect(exposedCard.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: /About host location/ }));
    expect(await screen.findByText(/Service ports stay on localhost/)).toBeTruthy();
    expect(screen.getByText(/Service ports can be reachable publicly/)).toBeTruthy();
  });

  it("forwards the VPS selection to setNetworkMode", () => {
    renderSection();

    fireEvent.click(
      screen.getByRole("radio", {
        name: /VPS/,
      })
    );

    expect(networkModeState.setNetworkMode).toHaveBeenCalledWith("exposed");
  });

  it("allows a VPS configuration to switch back to NAT", () => {
    networkModeState.networkMode = "exposed";
    renderSection();

    fireEvent.click(
      screen.getByRole("radio", {
        name: /Local network/,
      })
    );

    expect(networkModeState.setNetworkMode).toHaveBeenCalledWith("local");
  });
});
