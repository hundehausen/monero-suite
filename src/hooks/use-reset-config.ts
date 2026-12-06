"use client";

import { useCallback } from "react";
import type { Route } from "next";
import { usePathname, useRouter } from "next/navigation";
import { useResetSecrets } from "./use-secret-state";

/**
 * Restores the default configuration. Every setting lives in the URL, so
 * dropping the query string resets all of them; the saved secrets live in
 * localStorage and are removed separately.
 */
export function useResetConfig() {
  const pathname = usePathname();
  const router = useRouter();
  const resetSecrets = useResetSecrets();

  return useCallback(() => {
    resetSecrets();
    // usePathname returns a plain string; typedRoutes needs the route type.
    router.replace(pathname as Route, { scroll: false });
  }, [pathname, router, resetSecrets]);
}
