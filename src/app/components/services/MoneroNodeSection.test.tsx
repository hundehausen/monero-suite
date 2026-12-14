// @vitest-environment jsdom
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import MoneroNodeSection from "./MoneroNodeSection";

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

const state = {
  isMoneroPublicNode: true,
  setIsMoneroPublicNode: vi.fn(),
  isPrunedNode: false,
  setIsPrunedNode: vi.fn(),
};

vi.mock("@/hooks/services-context", () => ({
  useMonerodState: () => state,
}));

const renderSection = () =>
  render(
    createElement(
      MantineProvider,
      null,
      createElement(MoneroNodeSection)
    )
  );

describe("MoneroNodeSection", () => {
  afterEach(() => {
    cleanup();
    state.isMoneroPublicNode = true;
    state.isPrunedNode = false;
    state.setIsMoneroPublicNode.mockReset();
    state.setIsPrunedNode.mockReset();
  });

  it("shows the selected options and their disk requirements", async () => {
    renderSection();

    expect(
      screen.getByRole("radio", { name: /Public/ }).getAttribute(
        "aria-checked"
      )
    ).toBe("true");
    expect(
      screen.getByRole("radio", { name: /Full node/ }).getAttribute(
        "aria-checked"
      )
    ).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: /About storage mode/ }));
    expect(await screen.findByText(/about 285 GB of disk/)).toBeTruthy();
    expect(screen.getByText(/about 113 GB of disk/)).toBeTruthy();
  });

  it("forwards private and pruned selections to their state setters", () => {
    renderSection();

    fireEvent.click(screen.getByRole("radio", { name: /Private/ }));
    fireEvent.click(screen.getByRole("radio", { name: /Pruned/ }));

    expect(state.setIsMoneroPublicNode).toHaveBeenCalledWith(false);
    expect(state.setIsPrunedNode).toHaveBeenCalledWith(true);
  });

  it("allows private and pruned nodes to switch back to public and full", () => {
    state.isMoneroPublicNode = false;
    state.isPrunedNode = true;
    renderSection();

    fireEvent.click(screen.getByRole("radio", { name: /Public/ }));
    fireEvent.click(
      screen.getByRole("radio", { name: /Full node/ })
    );

    expect(state.setIsMoneroPublicNode).toHaveBeenCalledWith(true);
    expect(state.setIsPrunedNode).toHaveBeenCalledWith(false);
  });
});
