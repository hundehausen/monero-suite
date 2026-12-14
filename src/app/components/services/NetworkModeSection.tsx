import { LuCloud, LuHouse } from "react-icons/lu";
import { networkModes } from "@/hooks/use-services";
import { useNetworkModeState } from "@/hooks/services-context";
import NodeChoice from "./SelectableOptionCard";

export default function NetworkModeSection() {
  const { networkMode, setNetworkMode } = useNetworkModeState();
  return (
    <NodeChoice
      label="Host location"
      value={networkMode}
      onChange={(value) => setNetworkMode(value === networkModes.local ? networkModes.local : networkModes.exposed)}
      options={[
        { value: networkModes.local, label: "Local network", icon: LuHouse, description: "A machine behind a router (NAT). Service ports stay on localhost unless you explicitly share them." },
        { value: networkModes.exposed, label: "VPS", icon: LuCloud, description: "A server connected directly to the internet. Service ports can be reachable publicly." },
      ]}
    />
  );
}
