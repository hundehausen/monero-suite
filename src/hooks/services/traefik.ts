import { useQueryState, parseAsBoolean, parseAsString } from "nuqs";

export const useTraefikService = () => {
  const [isTraefik, setIsTraefik] = useQueryState(
    "isTraefik",
    parseAsBoolean.withDefault(false)
  );
  const [acmeEmail, setAcmeEmail] = useQueryState(
    "acmeEmail",
    parseAsString.withDefault("")
  );
  const [isTraefikMonerod, setIsTraefikMonerod] = useQueryState(
    "isTraefikMonerod",
    parseAsBoolean.withDefault(true)
  );
  const [isTraefikStagenet, setIsTraefikStagenet] = useQueryState(
    "isTraefikStagenet",
    parseAsBoolean.withDefault(true)
  );
  const [isTraefikGrafana, setIsTraefikGrafana] = useQueryState(
    "isTraefikGrafana",
    parseAsBoolean.withDefault(true)
  );
  const [isTraefikPortainer, setIsTraefikPortainer] = useQueryState(
    "isTraefikPortainer",
    parseAsBoolean.withDefault(true)
  );
  const [isTraefikPrism, setIsTraefikPrism] = useQueryState(
    "isTraefikPrism",
    parseAsBoolean.withDefault(false)
  );
  const [isTraefikLws, setIsTraefikLws] = useQueryState(
    "isTraefikLws",
    parseAsBoolean.withDefault(true)
  );
  const [isTraefikMoneroPay, setIsTraefikMoneroPay] = useQueryState(
    "isTraefikMoneroPay",
    parseAsBoolean.withDefault(true)
  );

  return {
    stateFunctions: {
      isTraefik,
      setIsTraefik,
      acmeEmail,
      setAcmeEmail,
      isTraefikMonerod,
      setIsTraefikMonerod,
      isTraefikStagenet,
      setIsTraefikStagenet,
      isTraefikGrafana,
      setIsTraefikGrafana,
      isTraefikPortainer,
      setIsTraefikPortainer,
      isTraefikLws,
      setIsTraefikLws,
      isTraefikPrism,
      setIsTraefikPrism,
      isTraefikMoneroPay,
      setIsTraefikMoneroPay,
    },
  };
};
