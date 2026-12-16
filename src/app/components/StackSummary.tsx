import { useState } from "react";
import {
  LuArrowRight, LuBox, LuCheck, LuChevronRight, LuCodeXml, LuFiles,
  LuHardDrive, LuLayers, LuShieldCheck, LuTerminal,
} from "react-icons/lu";
import { useServicesContext } from "@/hooks/services-context";
import { MoneroMark } from "./Header";
import ResetConfigButton from "./ResetConfigButton";
import { Sprite, useServiceEditor } from "./services/ServiceCard";
import { blockchainGB } from "./services/MoneroNodeSection";
import { isEnabled, type ServiceInfo } from "./services/sections";
import type { InstallMethod } from "./Preview";
import classes from "./StackSummary.module.css";

type SummaryProps = {
  selected: ServiceInfo[];
  containerCount: number;
  review: (method: InstallMethod) => void;
  clearComparison: () => void;
  openAdvanced: () => void;
  hasPortCollision: boolean;
  missingAddress: boolean;
  missingDomain: boolean;
};

export default function StackSummary({
  selected, containerCount, review, clearComparison, openAdvanced, hasPortCollision, missingAddress, missingDomain,
}: SummaryProps) {
  const [method, setMethod] = useState<InstallMethod>("install-script");
  const { services, stateFunctions: { isPrunedNode, isMoneroPublicNode, containerRuntime } } = useServicesContext();
  const { edit } = useServiceEditor();
  const scripted = method === "install-script";
  const size = isPrunedNode ? blockchainGB.pruned : blockchainGB.full;
  const count = 1 + selected.length;
  const reviewButton = (
    <button className={classes.primary} onClick={() => review(method)}>
      {scripted ? "Review & install" : "Get manual files"} <LuArrowRight size={18} />
    </button>
  );

  return (
    <>
      <aside className={classes.summary} aria-label="Your stack" id="stack">
        <div className={`panel ${classes.contents}`}>
          <div className={classes.heading}>
            <h2><LuLayers size={22} />Your stack</h2>
            <ResetConfigButton onReset={() => {
              setMethod("install-script");
              clearComparison();
            }} />
          </div>
          <div className={classes.list}>
            <div className={classes.service}>
              <MoneroMark size={28} />
              <span>
                Monero node
                <small>{isPrunedNode ? "Pruned" : "Full"} · {isMoneroPublicNode ? "Public" : "Private"}</small>
              </span>
              <LuCheck className={classes.check} size={18} strokeWidth={2.5} />
            </div>
            {selected.map(({ label, value, sprite }) => (
              <button key={value} className={classes.service} onClick={() => edit(value)} aria-label={`Configure ${label}`}>
                <Sprite index={sprite} size={26} />
                {label}{value === "p2pool" && isEnabled(services, "xmrig") ? " + XMRig" : ""}
                <LuChevronRight size={16} />
              </button>
            ))}
          </div>
          {hasPortCollision && <button className={classes.fix} onClick={openAdvanced}>Resolve node port conflict →</button>}
          {missingAddress && <button className={classes.fix} onClick={() => edit("p2pool")}>Enter a P2Pool payout address →</button>}
          {missingDomain && <button className={classes.fix} onClick={() => edit("traefik")}>Set your Traefik domains →</button>}
          <dl className={classes.stats}>
            <dt><LuBox />Containers</dt><dd>{containerCount}</dd>
            <dt><LuHardDrive />Blockchain size</dt><dd>~{size} GB</dd>
          </dl>
          <h3>Install method</h3>
          <div className={classes.methods}>
            <button aria-pressed={scripted} onClick={() => setMethod("install-script")}><LuTerminal />Install script</button>
            <button aria-pressed={!scripted} onClick={() => setMethod("compose")}><LuFiles />Manual</button>
          </div>
          <p className={classes.note}>
            {scripted
              ? `One script sets up ${containerRuntime === "podman" ? "Podman" : "Docker"} and starts all your services.`
              : "Download your files together as a ZIP or save them individually."}
          </p>
          {reviewButton}
          <button className={classes.preview} onClick={() => review(scripted ? "compose" : "install-script")}>
            <LuCodeXml size={17} />{scripted ? "Preview files" : "Preview install script"}
          </button>
        </div>
        <div className={classes.local}><LuShieldCheck size={16} />Files generated in your browser</div>
      </aside>
      <div className={classes.mobile}>
        <button className={classes.jump} onClick={() => document.getElementById("stack")?.scrollIntoView()}>
          <LuLayers size={18} /> Your stack ({count})
        </button>
        {reviewButton}
      </div>
    </>
  );
}
