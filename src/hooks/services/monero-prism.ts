import { parseAsBoolean, parseAsString, useQueryState } from "nuqs";
import { PRISM_TRAEFIK_DEFAULT_DOMAIN } from "@/lib/constants";

export function useMoneroPrismService() {
  const [isMoneroPrism, setIsMoneroPrism] = useQueryState("isMoneroPrism", parseAsBoolean.withDefault(false));
  const [prismUnrestrictedRpc, setPrismUnrestrictedRpc] = useQueryState("prismUnrestrictedRpc", parseAsBoolean.withDefault(false));
  const [prismDisableTools, setPrismDisableTools] = useQueryState("prismDisableTools", parseAsBoolean.withDefault(false));
  const [prismPublicMode, setPrismPublicMode] = useQueryState("prismPublicMode", parseAsBoolean.withDefault(false));
  const [prismHideMempoolTimes, setPrismHideMempoolTimes] = useQueryState("prismHideMempoolTimes", parseAsBoolean.withDefault(false));
  const [prismDomain, setPrismDomain] = useQueryState("prismDomain", parseAsString.withDefault(PRISM_TRAEFIK_DEFAULT_DOMAIN));

  return {
    stateFunctions: {
      isMoneroPrism, setIsMoneroPrism,
      prismUnrestrictedRpc, setPrismUnrestrictedRpc,
      prismDisableTools, setPrismDisableTools,
      prismPublicMode, setPrismPublicMode,
      prismHideMempoolTimes, setPrismHideMempoolTimes,
      prismDomain, setPrismDomain,
    },
  };
}
