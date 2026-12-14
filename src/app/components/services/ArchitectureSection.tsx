import { LuCpu, LuMicrochip } from "react-icons/lu";
import { architectures } from "@/hooks/use-services";
import { useArchitectureState } from "@/hooks/services-context";
import NodeChoice from "./SelectableOptionCard";

export default function ArchitectureSection() {
  const { architecture, setArchitecture } = useArchitectureState();
  return (
    <NodeChoice
      label="CPU architecture"
      hint="On Linux, run uname -m to check your server's processor."
      value={architecture}
      onChange={(value) => setArchitecture(value === architectures.linuxArm ? architectures.linuxArm : architectures.linuxAmd)}
      options={[
        { value: architectures.linuxAmd, label: "Intel / AMD", icon: LuCpu, description: "Most PCs and VPS hosts. Choose this if uname reports x86_64 or amd64." },
        { value: architectures.linuxArm, label: "ARM64", icon: LuMicrochip, description: "ARM servers and 64-bit Raspberry Pi systems. Choose this if uname reports aarch64 or arm64." },
      ]}
    />
  );
}
