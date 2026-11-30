import { useCallback, useEffect, useState } from "react";

/**
 * Small URL-search-param state: every filter lives in the query string so any
 * view can be shared as a link, and back/forward work.
 */
export function useUrlState<T extends Record<string, string>>(defaults: T, initial?: Partial<T>) {
  const read = useCallback((): T => {
    if (typeof window === "undefined") return defaults;
    const sp = new URLSearchParams(window.location.search);
    const out = { ...defaults };
    for (const k of Object.keys(defaults) as (keyof T)[]) {
      const v = sp.get(k as string);
      if (v !== null) out[k] = v as T[keyof T];
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Start from the server-provided query so SSR and hydration render the same thing.
  const [state, setState] = useState<T>(() => ({ ...defaults, ...initial }));

  useEffect(() => {
    const onPop = () => setState(read());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [read]);

  const update = useCallback(
    (patch: Partial<T>, mode: "push" | "replace" = "replace") => {
      setState((prev) => {
        const next = { ...prev, ...patch };
        const sp = new URLSearchParams();
        for (const [k, v] of Object.entries(next)) {
          if (v && v !== defaults[k]) sp.set(k, v);
        }
        const qs = sp.toString();
        const url = `${window.location.pathname}${qs ? `?${qs}` : ""}`;
        window.history[mode === "push" ? "pushState" : "replaceState"](null, "", url);
        return next;
      });
    },
    [defaults],
  );

  return [state, update] as const;
}
