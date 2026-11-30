/** Normalized results model used by the whole UI, independent of the upstream source. */

export type OfficeId = "prefectos" | "alcaldes";

export interface Candidate {
  code: string;
  name: string;
  fullName: string;
  party: string;
  lists: string;
  /** Share of valid votes, 0–100. */
  percent: number;
  /** Absolute votes, when the source provides them. */
  votes?: number;
  /** Party colour as provided by the source (hex). */
  color: string;
}

export interface Place {
  id: string;
  name: string;
  provinceCode: number;
  provinceName: string;
  hasData: boolean;
  /** Percentage of actas counted (escrutadas), 0–100. */
  counted: number;
  updatedAt: string | null;
  source: string;
  /** Sorted by percent, descending. */
  candidates: Candidate[];
}

export interface Office {
  id: OfficeId;
  title: string;
  places: Place[];
}

export type SourceId = "teleamazonas" | "mock" | "cne";

export interface ResultsSnapshot {
  title: string;
  generatedAt: string;
  /** Upstream-suggested refresh interval, seconds. */
  refreshSeconds: number;
  source: { id: SourceId; label: string; url?: string; demo: boolean };
  offices: Office[];
}

export interface ResultsProvider {
  id: SourceId;
  fetchSnapshot(signal?: AbortSignal): Promise<ResultsSnapshot>;
}

export class ProviderError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}
