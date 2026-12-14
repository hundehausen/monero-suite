// @vitest-environment jsdom
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { ServiceEditorProvider } from "./ServiceCard";
import MonitoringSection from "./MonitoringSection";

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

const monitoringState = {
  isMonitoring: false,
  setIsMonitoring: () => {},
  grafanaDomain: "localhost:3000",
  setGrafanaDomain: () => {},
  grafanaAdminUser: "admin",
  setGrafanaAdminUser: () => {},
  grafanaAdminPassword: "admin",
  setGrafanaAdminPassword: () => {},
};

vi.mock("@/hooks/services-context", () => ({
  useServicesContext: () => ({
    services: {
      monitoring: {
        description:
          "Visualize your node's performance with Grafana dashboards.",
      },
    },
  }),
  useMonitoringState: () => monitoringState,
}));

const renderSection = () =>
  render(
    createElement(
      MantineProvider,
      { env: "test" },
      createElement(
        ServiceEditorProvider,
        null,
        createElement(MonitoringSection)
      )
    )
  );

describe("MonitoringSection", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows the enable switch and does not claim amd64-only", () => {
    monitoringState.isMonitoring = false;
    renderSection();

    expect(
      screen.getByRole("switch", { name: "Enable Monitoring" })
    ).toBeTruthy();
    expect(screen.queryByText(/only available on/i)).toBeNull();
    expect(document.querySelector('input[type="password"]')).toBeNull();
  });

  it("shows credential fields and a shipped-default warning when monitoring is on", () => {
    monitoringState.isMonitoring = true;
    monitoringState.grafanaAdminPassword = "admin";
    renderSection();
    fireEvent.click(screen.getByRole("button", { name: "Monitoring" }));

    const password = document.querySelector('input[type="password"]');
    expect(password).toBeInstanceOf(HTMLInputElement);
    if (password instanceof HTMLInputElement) {
      expect(password.value).toBe("admin");
    }
    expect(screen.getByText("Shipped default password")).toBeTruthy();
  });

  it("hides the shipped-default warning after the Grafana password is changed", () => {
    monitoringState.isMonitoring = true;
    monitoringState.grafanaAdminPassword = "not-admin";
    renderSection();
    fireEvent.click(screen.getByRole("button", { name: "Monitoring" }));

    expect(screen.queryByText("Shipped default password")).toBeNull();
  });
});
