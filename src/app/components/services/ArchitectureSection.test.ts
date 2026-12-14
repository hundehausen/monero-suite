// @vitest-environment jsdom
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import ArchitectureSection from "./ArchitectureSection";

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

const architectureState = {
  architecture: "linux/amd64",
  setArchitecture: vi.fn(),
};

vi.mock("@/hooks/services-context", () => ({
  useArchitectureState: () => architectureState,
}));

const renderSection = () =>
  render(
    createElement(
      MantineProvider,
      null,
      createElement(ArchitectureSection)
    )
  );

describe("ArchitectureSection", () => {
  afterEach(() => {
    cleanup();
    architectureState.architecture = "linux/amd64";
    architectureState.setArchitecture.mockReset();
  });

  it("shows the current selection and explains how to check the processor", async () => {
    renderSection();

    const amdCard = screen.getByRole("radio", {
      name: /Intel \/ AMD/,
    });
    const armCard = screen.getByRole("radio", {
      name: /ARM64/,
    });

    expect(amdCard.getAttribute("aria-checked")).toBe("true");
    expect(armCard.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: /About CPU architecture/i }));
    expect(await screen.findByText(/run uname -m to check/i)).toBeTruthy();
    expect(screen.getByText(/reports x86_64 or amd64/)).toBeTruthy();
    expect(screen.getByText(/reports aarch64 or arm64/)).toBeTruthy();
  });

  it("forwards the ARM64 selection to setArchitecture", () => {
    renderSection();

    fireEvent.click(
      screen.getByRole("radio", { name: /ARM64/ })
    );

    expect(architectureState.setArchitecture).toHaveBeenCalledWith(
      "linux/arm64"
    );
  });

  it("allows an ARM64 configuration to switch back to AMD64", () => {
    architectureState.architecture = "linux/arm64";
    renderSection();

    fireEvent.click(
      screen.getByRole("radio", { name: /Intel \/ AMD/ })
    );

    expect(architectureState.setArchitecture).toHaveBeenCalledWith(
      "linux/amd64"
    );
  });
});
