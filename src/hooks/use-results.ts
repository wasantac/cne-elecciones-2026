import { useCallback, useEffect, useRef, useState } from "react";
import type { SnapshotResult } from "@/lib/providers";

export interface ResultsState extends SnapshotResult {
  loading: boolean;
  /** When the browser last received a response (ms epoch). */
  receivedAt: number;
  /** Seconds until the next automatic refresh. */
  nextIn: number;
  refresh: () => void;
}

/**
 * Polls /api/resultados.json at the interval the feed suggests. Pauses while the
 * tab is hidden and refreshes immediately when it becomes visible again.
 * Keeps showing the last good data if a refresh fails.
 */
export function useResults(initial: SnapshotResult): ResultsState {
  const [state, setState] = useState<SnapshotResult>(initial);
  const [loading, setLoading] = useState(false);
  const [receivedAt, setReceivedAt] = useState(() => Date.now());
  const [nextIn, setNextIn] = useState(initial.data?.refreshSeconds ?? 30);
  const ctrl = useRef<AbortController | null>(null);
  const interval = state.data?.refreshSeconds ?? 30;

  const refresh = useCallback(async () => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setLoading(true);
    try {
      const res = await fetch("/api/resultados.json", { signal: c.signal, cache: "no-store" });
      const json = (await res.json()) as SnapshotResult;
      setState((prev) => ({
        data: json.data ?? prev.data,
        stale: json.stale || (!json.data && Boolean(prev.data)),
        error: json.error,
      }));
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setState((prev) => ({ ...prev, stale: Boolean(prev.data), error: "Sin conexión con el servidor" }));
    } finally {
      if (ctrl.current === c) {
        setLoading(false);
        setReceivedAt(Date.now());
        setNextIn(interval);
      }
    }
  }, [interval]);

  useEffect(() => {
    const tick = setInterval(() => {
      if (document.hidden) return;
      setNextIn((n) => {
        if (n <= 1) {
          void refresh();
          return interval;
        }
        return n - 1;
      });
    }, 1000);
    const onVis = () => {
      if (!document.hidden && Date.now() - receivedAt > interval * 1000) void refresh();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(tick);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [refresh, interval, receivedAt]);

  return { ...state, loading, receivedAt, nextIn, refresh };
}
