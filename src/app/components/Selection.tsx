import { useRef, useState, useSyncExternalStore } from "react";
import { useHotkeys } from "@mantine/hooks";
import { LuSearch, LuSlidersHorizontal, LuX } from "react-icons/lu";
import { useServicesContext } from "@/hooks/services-context";
import { shouldConfigureFirewall } from "@/lib/firewall";
import {
  ArchitectureSection,
  ContainerRuntimeSection,
  NetworkModeSection,
  MoneroNodeSection,
  StagenetNodeSection,
  MoneroWalletRpcSection,
  MoneroLwsSection,
  MoneroPrismSection,
  MoneroPaySection,
  P2PoolSection,
  TraefikSection,
  TorSection,
  MonitoringSection,
  PortainerSection,
  WatchtowerSection,
  CuprateSection,
  FcmpStressnetSection,
  availableServices,
  matchesSearch,
} from "./services";
import { Sprite, useServiceEditor } from "./services/ServiceCard";
import classes from "./Selection.module.css";

const sections = {
  "stagenet-node": StagenetNodeSection,
  "monero-wallet-rpc": MoneroWalletRpcSection,
  "monero-lws": MoneroLwsSection,
  "monero-prism": MoneroPrismSection,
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

const subscribe = () => () => {};
const shortcut = () => /Mac/i.test(navigator.platform) ? "⌘ K" : "Ctrl K";

function FirewallSettings({ ports }: { ports: string }) {
  const { config, stateFunctions } = useServicesContext();
  const enabled = shouldConfigureFirewall(config);
  return (
    <div className={classes.firewall}>
      <div>
        <label htmlFor="firewall-mode">Host firewall setup</label>
        <p id="firewall-details" aria-live="polite">
          {enabled
            ? `The install script adds rules for SSH${ports ? ` and ${ports}` : " only"}. It skips setup if it cannot confirm the SSH port.`
            : "The install script leaves your firewall unchanged. The container runtime still publishes the selected ports."}
        </p>
      </div>
      <select
        id="firewall-mode"
        aria-describedby="firewall-details"
        value={config.firewallMode}
        onChange={(event) => {
          const mode = event.currentTarget.value;
          if (mode === "auto" || mode === "on" || mode === "off") {
            stateFunctions.setFirewallMode(mode);
          }
        }}
      >
        <option value="auto">Auto ({config.networkMode === "exposed" ? "on for VPS" : "off for local"})</option>
        <option value="on">Enable setup</option>
        <option value="off">Skip setup</option>
      </select>
    </div>
  );
}

export default function Selection({ openAdvanced, firewallPorts }: { openAdvanced: () => void; firewallPorts: string }) {
  const { services } = useServicesContext();
  const { active } = useServiceEditor();
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const searchKeys = useSyncExternalStore(subscribe, shortcut, () => "Ctrl K");
  useHotkeys([["mod+K", () => input.current?.focus()]]);
  const available = availableServices(services);

  return (
    <div>
      <section id="node" className={`panel ${classes.node}`}>
        <div className={classes.row}>
          <div className={classes.heading}>
            <Sprite index={0} size={40} />
            <h2>Monero node</h2>
            <span className={classes.core}>Core</span>
          </div>
          <button className={classes.advanced} onClick={openAdvanced} aria-label="Advanced Configuration">
            <LuSlidersHorizontal size={16} /><span>Advanced</span>
          </button>
        </div>
        <div className={classes.choices}>
          <ArchitectureSection />
          <ContainerRuntimeSection />
          <NetworkModeSection />
          <MoneroNodeSection />
        </div>
        <FirewallSettings ports={firewallPorts} />
      </section>
      <section id="services" className={classes.services}>
        <div className={classes.row}>
          <h2>Add services</h2>
          <div className={classes.search}>
            <LuSearch size={16} />
            <input ref={input} placeholder="Search services" aria-label="Search services" value={query}
              onChange={(e) => setQuery(e.currentTarget.value)}
              onKeyDown={(e) => { if (e.key === "Escape") setQuery(""); }}
            />
            {query ? (
              <button onClick={() => { setQuery(""); input.current?.focus(); }} aria-label="Clear search"><LuX /></button>
            ) : <kbd>{searchKeys}</kbd>}
          </div>
        </div>
        <div className={classes.catalog}>
          {available.map((service) => {
            const Section = sections[service.value];
            if (service.value !== active && !matchesSearch(service, query)) return null;
            return <Section key={service.value} />;
          })}
        </div>
        {!available.some((service) => matchesSearch(service, query)) && (
          <p role="status" className={classes.empty}>No matching services. <button onClick={() => setQuery("")}>Show all services</button></p>
        )}
      </section>
    </div>
  );
}
