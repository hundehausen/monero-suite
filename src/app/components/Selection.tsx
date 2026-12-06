"use client";

import { type ComponentType } from "react";
import { Accordion } from "@mantine/core";
import {
  ArchitectureSection,
  NetworkModeSection,
  MoneroNodeSection,
  StagenetNodeSection,
  MoneroWalletRpcSection,
  MoneroLwsSection,
  MoneroPaySection,
  P2PoolSection,
  TraefikSection,
  TorSection,
  MonitoringSection,
  PortainerSection,
  WatchtowerSection,
  CuprateSection,
  FcmpStressnetSection,
} from "./services";
import JumpToSection from "./JumpToSection";
import { useSectionFocus } from "./section-focus";
import { useServicesContext } from "@/hooks/services-context";
import {
  SECTION_GROUPS,
  isSectionAvailable,
  isSectionEnabled,
  sectionsInGroup,
  type SectionValue,
} from "./services/sections";
import classes from "./Selection.module.css";

const SECTION_COMPONENTS: Record<SectionValue, ComponentType> = {
  architecture: ArchitectureSection,
  exposed: NetworkModeSection,
  "mainnet-node": MoneroNodeSection,
  "stagenet-node": StagenetNodeSection,
  "monero-wallet-rpc": MoneroWalletRpcSection,
  "monero-lws": MoneroLwsSection,
  moneropay: MoneroPaySection,
  traefik: TraefikSection,
  p2pool: P2PoolSection,
  tor: TorSection,
  monitoring: MonitoringSection,
  portainer: PortainerSection,
  watchtower: WatchtowerSection,
  "cuprate-node": CuprateSection,
  "fcmp-stressnet-node": FcmpStressnetSection,
};

/** Groups that are a pick-list, so "3 of 12 on" is worth showing. */
const COUNTED_GROUPS = new Set(["optional", "experimental"]);

const Selection = () => {
  const { accordionItems, setAccordionItems } = useSectionFocus();
  const { services } = useServicesContext();

  return (
    <div className={classes.root}>
      <JumpToSection />
      {SECTION_GROUPS.map((group) => {
        const sections = sectionsInGroup(group.id);
        const values = sections.map((section) => section.value);
        const open = accordionItems.filter((value) =>
          values.includes(value as SectionValue)
        );
        const available = sections.filter((section) =>
          isSectionAvailable(services, section.value)
        );
        const enabledCount = available.filter((section) =>
          isSectionEnabled(services, section.value)
        ).length;

        return (
          <section key={group.id} className={classes.group}>
            <h2 className={classes.groupHeading}>
              <span>{group.label}</span>
              {COUNTED_GROUPS.has(group.id) ? (
                <span className={classes.groupCount}>
                  {enabledCount} of {available.length} on
                </span>
              ) : null}
            </h2>
            <Accordion
              multiple
              variant="contained"
              chevronPosition="left"
              // A collapsed section keeps no inputs mounted, so a keystroke in
              // one section does not re-render the bodies of the other twelve.
              keepMounted={false}
              value={open}
              onChange={(next) =>
                setAccordionItems((current) => [
                  ...current.filter((value) => !values.includes(value as SectionValue)),
                  ...next,
                ])
              }
            >
              {sections.map((section) => {
                const Section = SECTION_COMPONENTS[section.value];
                return <Section key={section.value} />;
              })}
            </Accordion>
          </section>
        );
      })}
    </div>
  );
};

export default Selection;
