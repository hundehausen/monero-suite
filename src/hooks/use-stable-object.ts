import { useState } from "react";

function shallowEqual(a: object, b: object): boolean {
  const aRecord = a as Record<string, unknown>;
  const bRecord = b as Record<string, unknown>;
  const aKeys = Object.keys(aRecord);
  if (aKeys.length !== Object.keys(bRecord).length) return false;
  return aKeys.every((key) => Object.is(aRecord[key], bRecord[key]));
}

/**
 * Keeps the identity of an object that a hook rebuilds on every render.
 *
 * The service hooks return a fresh state object each time, and the config
 * groups are picked into fresh objects too. Consumers memoise the generated
 * compose file, the install script and the context value on those identities,
 * so without this every render regenerates all of them — including renders
 * caused by unrelated UI state such as opening an accordion.
 *
 * The object keeps its previous identity until one of its own properties
 * changes. nuqs setters are stable, so an unchanged state object compares
 * equal.
 */
export function useStableObject<T extends object>(value: T): T {
  const [stable, setStable] = useState(value);
  if (stable !== value && !shallowEqual(stable, value)) {
    // Adjusting state during render: React re-runs this hook before it
    // renders any children, so consumers only ever see the new object.
    setStable(value);
  }
  return stable;
}
