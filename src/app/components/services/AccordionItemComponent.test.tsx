// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Accordion, MantineProvider } from "@mantine/core";
import AccordionItemComponent from "./AccordionItemComponent";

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

const renderItem = (props: {
  checked?: boolean;
  alwaysOn?: boolean;
  onToggle?: (checked: boolean) => void;
}) =>
  render(
    <MantineProvider>
      <Accordion defaultValue="mainnet-node">
        <AccordionItemComponent
          value="mainnet-node"
          title="Monero Node"
          checked={props.checked}
          alwaysOn={props.alwaysOn}
          onToggle={props.onToggle}
          toggleLabel="Enable Monero Node"
        >
          body
        </AccordionItemComponent>
      </Accordion>
    </MantineProvider>
  );

describe("AccordionItemComponent", () => {
  afterEach(() => {
    cleanup();
  });

  it("flags an enabled service on the item", () => {
    const { container } = renderItem({ checked: true });
    const item = container.querySelector("#section-mainnet-node");
    expect(item).toBeTruthy();
    expect(item?.getAttribute("data-enabled")).toBe("true");
  });

  it("marks always-on sections with a badge and no enabled flag", () => {
    const { container } = renderItem({ alwaysOn: true });
    expect(screen.getByText("Always on")).toBeTruthy();
    const item = container.querySelector("#section-mainnet-node");
    expect(item?.hasAttribute("data-enabled")).toBe(false);
  });

  it("keeps the control name on the title, not the description", () => {
    renderItem({ checked: true });
    expect(screen.getByRole("button", { name: "Monero Node" })).toBeTruthy();
  });

  it("has no switch unless the section can be toggled", () => {
    renderItem({ checked: true });
    expect(screen.queryByRole("switch")).toBeNull();
  });

  it("forwards the row switch to onToggle", () => {
    const onToggle = vi.fn();
    renderItem({ checked: false, onToggle });

    fireEvent.click(screen.getByRole("switch", { name: "Enable Monero Node" }));

    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it("tells the user how to switch a disabled section on", () => {
    renderItem({ checked: false, onToggle: vi.fn() });
    expect(screen.getByText(/use the switch above/i)).toBeTruthy();
  });
});
