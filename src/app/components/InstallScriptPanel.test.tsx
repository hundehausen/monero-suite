// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { CodeHighlightAdapterProvider, plainTextAdapter } from "@mantine/code-highlight";
import InstallScriptPanel from "./InstallScriptPanel";
import type { InstallScriptPhase } from "@/lib/script-generator";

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

vi.mock("@/hooks/services-context", () => ({
  useUpgradeSystemPackagesState: () => ({
    upgradeSystemPackages: false,
    setUpgradeSystemPackages: vi.fn(),
  }),
}));

const phases: InstallScriptPhase[] = [
  { id: "helpers", title: "Helper functions", description: "Definitions", code: "run_cmd() { :; }\n" },
  {
    id: "system",
    title: "System checks and Docker install",
    description: "Checks",
    code: "# Main execution\ncheck_privileges\n",
  },
  {
    id: "compose",
    title: "Write docker-compose.yml",
    description: "Writes",
    code: "cat > docker-compose.yml << 'EOF'\nservices: {}\nEOF\n",
  },
];

const baseProps: React.ComponentProps<typeof InstallScriptPanel> = {
  fullScript: phases.map((phase) => phase.code).join(""),
  installPhases: phases,
  scriptSummary: ["Detect OS and package manager"],
  hasDefaultDomain: false,
  hasP2PoolInvalidAddress: false,
  hasMonerodPortCollision: false,
  defaultSecretWarnings: [],
  installationCommand: undefined,
  verboseInstallationCommand: undefined,
  currentConfigIsUploaded: false,
  isUploading: false,
  onGenerate: () => {},
};

const renderPanel = (overrides: Partial<typeof baseProps> = {}) =>
  render(
    <MantineProvider>
      <CodeHighlightAdapterProvider adapter={plainTextAdapter}>
        <InstallScriptPanel {...baseProps} {...overrides} />
      </CodeHighlightAdapterProvider>
    </MantineProvider>
  );

describe("InstallScriptPanel phases", () => {
  afterEach(() => cleanup());

  it("lists every phase collapsed, with its line count", () => {
    renderPanel();

    phases.forEach((phase) => {
      expect(screen.getByText(phase.title)).toBeTruthy();
    });
    expect(screen.getByText("Writes · 3 lines")).toBeTruthy();
    expect(screen.queryByRole("region", { name: /System checks/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Expand all" })).toBeTruthy();
  });

  it("shows a phase's code when it is opened", async () => {
    renderPanel();

    fireEvent.click(screen.getByText("System checks and Docker install"));

    expect(
      await screen.findByRole("region", { name: /System checks/ })
    ).toBeTruthy();
    expect(screen.getByText(/check_privileges/)).toBeTruthy();
    expect(screen.queryByRole("region", { name: /Write docker-compose/ })).toBeNull();
  });

  it("expands and collapses every phase at once", async () => {
    renderPanel();

    expect(screen.getByRole("button", { name: "Expand all" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Expand all" }));
    expect(
      await screen.findByRole("region", { name: /Write docker-compose/ })
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Collapse all" })).toBeTruthy();

    // Opened panels stay mounted, so assert on the control, not the code.
    fireEvent.click(screen.getByRole("button", { name: "Collapse all" }));
    expect(screen.getByRole("button", { name: "Expand all" })).toBeTruthy();
  });

  it("puts both install options before the generate action", () => {
    renderPanel();

    const generateButton = screen.getByRole("button", {
      name: "Generate Install Command",
    });
    const systemPackages = screen.getByRole("checkbox", {
      name: "Upgrade existing packages during install",
    });
    const verboseCheckbox = screen.getByRole("checkbox", {
      name: "Verbose command",
    });

    expect(
      systemPackages.compareDocumentPosition(generateButton) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      verboseCheckbox.compareDocumentPosition(generateButton) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(verboseCheckbox).toHaveProperty("disabled", false);

    fireEvent.click(verboseCheckbox);
    expect(verboseCheckbox).toHaveProperty("checked", true);
  });

  it("explains what blocks the installer before the action", () => {
    renderPanel({ hasDefaultDomain: true });

    const alert = screen.getByText("Fix this first");
    const generateButton = screen.getByRole("button", {
      name: "Generate Install Command",
    });
    expect(
      alert.compareDocumentPosition(generateButton) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(generateButton).toHaveProperty("disabled", true);
  });

  it("keeps the step summary collapsed until it is opened", async () => {
    renderPanel();

    fireEvent.click(screen.getByText("What this script does"));

    expect(
      await screen.findByText("Detect OS and package manager")
    ).toBeTruthy();
  });

  it("still downloads the complete script", () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    URL.createObjectURL = () => "blob:install.sh";
    URL.revokeObjectURL = () => {};

    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "Download install.sh" }));

    expect(click).toHaveBeenCalledOnce();
    click.mockRestore();
  });
});
