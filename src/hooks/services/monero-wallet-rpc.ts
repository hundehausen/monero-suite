import { useQueryState, parseAsBoolean } from "nuqs";
import { useSecretState } from "@/hooks/use-secret-state";

export const useMoneroWalletRpcService = () => {
  const [isMoneroWalletRpc, setIsMoneroWalletRpc] = useQueryState(
    "isMoneroWalletRpc",
    parseAsBoolean.withDefault(false)
  );
  const [walletRpcUser, setWalletRpcUser] = useSecretState("walletRpcUser");
  const [walletRpcPassword, setWalletRpcPassword] = useSecretState(
    "walletRpcPassword"
  );

  return {
    stateFunctions: {
      isMoneroWalletRpc,
      setIsMoneroWalletRpc,
      walletRpcUser,
      setWalletRpcUser,
      walletRpcPassword,
      setWalletRpcPassword,
    },
  };
};
