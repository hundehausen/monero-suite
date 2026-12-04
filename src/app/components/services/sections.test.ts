import { describe, expect, it } from "vitest";
import {
  DEFAULT_OPEN_SECTIONS,
  SECTIONS,
  SECTION_GROUPS,
  ensureSectionOpen,
  isSectionAvailable,
  isSectionEnabled,
  sectionElementId,
  sectionsInGroup,
} from "./sections";
import type { ServiceMap } from "@/lib/service-types";

describe("SECTIONS", () => {
  it("has 15 unique accordion values", () => {
    const values = SECTIONS.map((section) => section.value);
    expect(values).toHaveLength(15);
    expect(new Set(values).size).toBe(15);
    expect(values).not.toContain("system-packages");
  });

  it("splits every section into exactly one known group", () => {
    const groupIds = SECTION_GROUPS.map((group) => group.id);
    const grouped = groupIds.flatMap((id) =>
      sectionsInGroup(id).map((section) => section.value)
    );

    expect(new Set(grouped).size).toBe(SECTIONS.length);
    expect(grouped.sort()).toEqual(SECTIONS.map((s) => s.value).sort());
  });

  it("default-opens architecture, network mode, and mainnet node", () => {
    expect(DEFAULT_OPEN_SECTIONS).toEqual([
      "architecture",
      "exposed",
      "mainnet-node",
    ]);
    for (const value of DEFAULT_OPEN_SECTIONS) {
      expect(SECTIONS.some((section) => section.value === value)).toBe(true);
    }
  });

  it("indexes Traefik by example.com so leftover domains are searchable", () => {
    const traefik = SECTIONS.find((section) => section.value === "traefik");
    expect(traefik?.description).toMatch(/example\.com/);
    expect(traefik && "keywords" in traefik && traefik.keywords).toContain(
      "example.com"
    );
  });
});

describe("isSectionEnabled", () => {
  const service = (checked: boolean | string) =>
    ({ checked }) as ServiceMap[string];

  it("counts a service that is on", () => {
    const services = { monitoring: service(true) } as ServiceMap;
    expect(isSectionEnabled(services, "monitoring")).toBe(true);
  });

  it("treats an off flag and the p2pool none mode as disabled", () => {
    expect(
      isSectionEnabled({ monitoring: service(false) } as ServiceMap, "monitoring")
    ).toBe(false);
    expect(
      isSectionEnabled({ p2pool: service("none") } as ServiceMap, "p2pool")
    ).toBe(false);
    expect(
      isSectionEnabled({ p2pool: service("mini") } as ServiceMap, "p2pool")
    ).toBe(true);
  });

  it("reports sections with no service of their own as disabled", () => {
    expect(isSectionEnabled({} as ServiceMap, "architecture")).toBe(false);
  });

  it("knows when the architecture filter dropped a service", () => {
    expect(isSectionAvailable({} as ServiceMap, "monero-lws")).toBe(false);
    expect(
      isSectionAvailable({ monitoring: service(true) } as ServiceMap, "monitoring")
    ).toBe(true);
    // Host and node sections have no service of their own to filter.
    expect(isSectionAvailable({} as ServiceMap, "architecture")).toBe(true);
  });
});

describe("ensureSectionOpen", () => {
  it("appends a collapsed section", () => {
    expect(ensureSectionOpen(["architecture"], "traefik")).toEqual([
      "architecture",
      "traefik",
    ]);
  });

  it("leaves an already-open section in place", () => {
    const open = ["architecture", "traefik"];
    expect(ensureSectionOpen(open, "traefik")).toEqual(open);
    expect(ensureSectionOpen(open, "traefik")).not.toBe(open);
  });
});

describe("sectionElementId", () => {
  it("prefixes accordion values", () => {
    expect(sectionElementId("traefik")).toBe("section-traefik");
  });
});
