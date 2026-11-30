import type { ResultsProvider, ResultsSnapshot, SourceId } from "../types";
import { teleamazonasProvider } from "./teleamazonas";
import { mockProvider } from "./mock";
import { cneProvider } from "./cne";

function pickProvider(): ResultsProvider {
  const id = (import.meta.env.RESULTS_SOURCE ?? process.env.RESULTS_SOURCE ?? "teleamazonas") as SourceId;
  switch (id) {
    case "mock":
      return mockProvider;
    case "cne":
      return cneProvider(import.meta.env.CNE_BASE_URL ?? process.env.CNE_BASE_URL);
    default:
      return teleamazonasProvider(import.meta.env.TELEAMAZONAS_BASE ?? process.env.TELEAMAZONAS_BASE);
  }
}

/**
 * Server-side cache so N visitors produce at most one upstream request per TTL.
 * Concurrent misses share the same in-flight promise. On upstream failure the
 * last good snapshot is served (flagged stale) instead of an error.
 */
let cached: { at: number; data: ResultsSnapshot } | null = null;
let inflight: Promise<ResultsSnapshot> | null = null;

export interface SnapshotResult {
  data: ResultsSnapshot | null;
  stale: boolean;
  error?: string;
}

export async function getSnapshot(): Promise<SnapshotResult> {
  const provider = pickProvider();
  const ttl = Math.max(15, cached?.data.refreshSeconds ?? 30) * 1000;
  if (cached && Date.now() - cached.at < ttl) return { data: cached.data, stale: false };

  inflight ??= (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10_000);
    try {
      return await provider.fetchSnapshot(ctrl.signal);
    } finally {
      clearTimeout(timer);
    }
  })().finally(() => {
    inflight = null;
  });

  try {
    const data = await inflight;
    cached = { at: Date.now(), data };
    return { data, stale: false };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { data: cached?.data ?? null, stale: Boolean(cached), error: msg };
  }
}
