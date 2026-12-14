import { LuDatabase, LuGlobe, LuHardDrive, LuLockKeyhole } from "react-icons/lu";
import { useMonerodState } from "@/hooks/services-context";
import NodeChoice from "./SelectableOptionCard";

export const blockchainGB = { full: 285, pruned: 113 };

export default function MoneroNodeSection() {
  const { isMoneroPublicNode, setIsMoneroPublicNode, isPrunedNode, setIsPrunedNode } = useMonerodState();
  return (
    <>
      <NodeChoice
        label="Node visibility"
        value={isMoneroPublicNode ? "public" : "private"}
        onChange={(value) => setIsMoneroPublicNode(value === "public")}
        options={[
          { value: "public", label: "Public", icon: LuGlobe, description: "Accept incoming peer connections and let other wallets discover and use your node." },
          { value: "private", label: "Private", icon: LuLockKeyhole, description: "Use the node with your own wallets and services without offering public RPC access." },
        ]}
      />
      <NodeChoice
        label="Storage mode"
        hint="Both modes validate every block and transaction."
        value={isPrunedNode ? "pruned" : "full"}
        onChange={(value) => setIsPrunedNode(value === "pruned")}
        options={[
          { value: "pruned", label: "Pruned", icon: LuHardDrive, description: `Store less history on about ${blockchainGB.pruned} GB of disk, growing by roughly 7 GB a year.` },
          { value: "full", label: "Full node", icon: LuDatabase, description: `Serve the complete history on about ${blockchainGB.full} GB of disk, growing by roughly 30 GB a year.` },
        ]}
      />
    </>
  );
}
