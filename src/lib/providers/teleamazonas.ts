import {
  ProviderError,
  type Office,
  type OfficeId,
  type ResultsProvider,
  type ResultsSnapshot,
} from "../types";

/**
 * Public static JSON feed behind Teleamazonas' results embed
 * (https://origin.teleamazonas.com/Elecciones2027/). Each place reports
 * "fuente": "CNE". It has no CORS headers, so it must be fetched server-side.
 *
 * NOTE: this feed belongs to Teleamazonas. Check their terms of use before
 * publishing a site that depends on it, and always credit the source.
 */
const DEFAULT_BASE = "https://origin.teleamazonas.com/Elecciones2027/data";

interface RawCandidate {
  codigo: string;
  nombre: string;
  nombreCompleto?: string;
  partido: string;
  listas: string;
  porcentaje: number;
  votos?: number;
  color?: string;
}
interface RawPlace {
  id: string;
  nombre: string;
  provincia: string;
  provinciaNombre: string;
  conDatos: boolean;
  escrutado: number;
  fuente?: string;
  actualizado?: string;
  candidatos: RawCandidate[];
}
interface RawFeed {
  generado: string;
  titulo?: string;
  dignidades: { id: string; titulo: string; lugares: RawPlace[] }[];
}

const KNOWN: OfficeId[] = ["prefectos", "alcaldes"];

/** Feed names come in mixed case/abbreviations ("Tulcan", "Fco.de Orellana"); tidy the obvious ones. */
const NAME_FIXES: Record<string, string> = {
  Tulcan: "Tulcán",
  Duran: "Durán",
  Samborondon: "Samborondón",
  "San Cristobal": "San Cristóbal",
  "Fco.de Orellana": "Francisco de Orellana",
  "Sto Dgo Tsáchilas": "Santo Domingo de los Tsáchilas",
};
const fixName = (n: string) => NAME_FIXES[n] ?? n;

export function normalizeTeleamazonas(raw: RawFeed, refreshSeconds: number): ResultsSnapshot {
  if (!raw || !Array.isArray(raw.dignidades)) {
    throw new ProviderError("Formato inesperado en el feed de resultados");
  }
  const offices: Office[] = raw.dignidades
    .filter((d): d is RawFeed["dignidades"][number] & { id: OfficeId } =>
      KNOWN.includes(d.id as OfficeId),
    )
    .map((d) => ({
      id: d.id,
      title: d.titulo,
      places: d.lugares.map((l) => ({
        id: l.id,
        name: fixName(l.nombre),
        provinceCode: Number(l.provincia),
        provinceName: fixName(l.provinciaNombre),
        hasData: Boolean(l.conDatos),
        counted: Number(l.escrutado) || 0,
        updatedAt: l.actualizado ?? null,
        source: l.fuente ?? "CNE",
        candidates: [...(l.candidatos ?? [])]
          .map((c) => ({
            code: String(c.codigo),
            name: c.nombre,
            fullName: c.nombreCompleto ?? c.nombre,
            party: c.partido,
            lists: c.listas,
            percent: Number(c.porcentaje) || 0,
            votes: typeof c.votos === "number" ? c.votos : undefined,
            color: c.color ?? "#888888",
          }))
          .sort((a, b) => b.percent - a.percent),
      })),
    }));

  return {
    title: raw.titulo ?? "Elecciones Seccionales",
    generatedAt: raw.generado,
    refreshSeconds,
    source: {
      id: "teleamazonas",
      label: "CNE vía Teleamazonas",
      url: "https://www.teleamazonas.com/",
      demo: false,
    },
    offices,
  };
}

export function teleamazonasProvider(base = DEFAULT_BASE): ResultsProvider {
  return {
    id: "teleamazonas",
    async fetchSnapshot(signal) {
      const get = async (path: string) => {
        const res = await fetch(`${base}/${path}`, {
          signal,
          headers: { accept: "application/json" },
        });
        if (!res.ok) throw new ProviderError(`Feed respondió ${res.status}`, res.status);
        return res.json();
      };
      const [estado, resultados] = await Promise.all([
        get("estado.json").catch(() => ({ cada: 30 })),
        get("resultados.json"),
      ]);
      const every = Number((estado as { cada?: number }).cada);
      return normalizeTeleamazonas(resultados as RawFeed, every > 0 ? every : 30);
    },
  };
}
