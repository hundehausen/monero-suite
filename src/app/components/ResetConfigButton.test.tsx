// @vitest-environment jsdom
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import ResetConfigButton from "./ResetConfigButton";
import { SECRET_STORAGE_PREFIX } from "@/hooks/use-secret-state";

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

const replace = vi.fn();
const mocks = vi.hoisted(() => ({
  usePathname: vi.fn(() => "/"),
  useRouter: vi.fn(() => ({ replace })),
}));

vi.mock("next/navigation", () => ({
  usePathname: mocks.usePathname,
  useRouter: mocks.useRouter,
}));

const SECRET_KEYS = [
  "rpcLogin",
  "bootstrapDaemonLogin",
  "walletRpcUser",
  "walletRpcPassword",
  "grafanaAdminUser",
  "grafanaAdminPassword",
];

const storageKey = (name: string) => `${SECRET_STORAGE_PREFIX}${name}`;

const renderButton = () =>
  render(createElement(MantineProvider, null, createElement(ResetConfigButton)));

// jsdom does not apply the breakpoint CSS, so both the desktop button and the
// mobile icon are in the DOM. The modal mounts inside an animation frame, so
// wait for its title.
const clickTrigger = async () => {
  screen
    .getAllByRole("button", { name: "Reset to defaults" })
    .forEach(fireEvent.click);
  await screen.findByText("Reset to defaults?");
};

describe("ResetConfigButton", () => {
  beforeEach(() => {
    replace.mockClear();
    SECRET_KEYS.forEach((name) =>
      localStorage.setItem(storageKey(name), JSON.stringify(`saved-${name}`))
    );
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("asks for confirmation and resets nothing before it", async () => {
    renderButton();

    await clickTrigger();

    expect(replace).not.toHaveBeenCalled();
    SECRET_KEYS.forEach((name) =>
      expect(localStorage.getItem(storageKey(name))).toBe(
        JSON.stringify(`saved-${name}`)
      )
    );
  });

  it("keeps everything when cancelled", async () => {
    renderButton();

    await clickTrigger();
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));

    expect(replace).not.toHaveBeenCalled();
    SECRET_KEYS.forEach((name) =>
      expect(localStorage.getItem(storageKey(name))).not.toBeNull()
    );
  });

  it("clears the query string and removes every saved secret on confirm", async () => {
    renderButton();

    await clickTrigger();
    fireEvent.click(await screen.findByRole("button", { name: "Reset" }));

    expect(replace).toHaveBeenCalledWith("/", { scroll: false });
    SECRET_KEYS.forEach((name) =>
      expect(localStorage.getItem(storageKey(name))).toBeNull()
    );
  });
});
