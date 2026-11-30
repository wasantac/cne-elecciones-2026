import type { Candidate, Office, ResultsProvider, ResultsSnapshot } from "../types";
import { PROVINCES } from "../geo";

/**
 * Deterministic demo data. Candidate and party names are deliberately generic so
 * this can never be mistaken for real results. The UI shows a persistent
 * "Datos de demostración" banner whenever this provider is active.
 */
const PARTIES = [
  { party: "Movimiento Alfa", lists: "1", color: "#2a78d6" },
  { party: "Partido Beta", lists: "2", color: "#e3502f" },
  { party: "Alianza Gamma", lists: "3-4", color: "#2f9e6b" },
  { party: "Movimiento Delta", lists: "5", color: "#8a4fc4" },
  { party: "Partido Épsilon", lists: "6", color: "#d69b1f" },
  { party: "Frente Zeta", lists: "7", color: "#4b5563" },
];

const CITIES: [number, string][] = [
  [1, "Cuenca"], [2, "Guaranda"], [3, "Azogues"], [4, "Tulcán"], [5, "Latacunga"],
  [6, "Riobamba"], [7, "Machala"], [8, "Esmeraldas"], [9, "Guayaquil"], [9, "Durán"],
  [10, "Ibarra"], [11, "Loja"], [12, "Babahoyo"], [13, "Portoviejo"], [13, "Manta"],
  [14, "Morona"], [15, "Tena"], [16, "Pastaza"], [17, "Quito"], [18, "Ambato"],
  [19, "Zamora"], [20, "San Cristóbal"], [21, "Lago Agrio"], [22, "Francisco de Orellana"],
  [23, "Santo Domingo"], [24, "Santa Elena"],
];

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function candidates(seed: number, tick: number): Candidate[] {
  const r = rng(seed);
  const n = 3 + Math.floor(r() * 4);
  const weights = PARTIES.slice(0, n).map((_, i) => r() * 10 + 2 + Math.sin(tick / 3 + i + seed) * 0.6);
  const total = weights.reduce((a, b) => a + b, 0);
  return PARTIES.slice(0, n)
    .map((p, i) => ({
      code: `${seed}-${i}`,
      name: `Candidato ${String.fromCharCode(65 + i)}`,
      fullName: `Candidato ${String.fromCharCode(65 + i)} (demo)`,
      party: p.party,
      lists: p.lists,
      color: p.color,
      percent: Math.round((weights[i] / total) * 10000) / 100,
    }))
    .sort((a, b) => b.percent - a.percent);
}

export function buildMockSnapshot(now = new Date()): ResultsSnapshot {
  const tick = Math.floor(now.getTime() / 30000);
  const progress = (seed: number) => Math.min(100, 8 + ((tick * 0.7 + seed * 13) % 85));
  const prefectos: Office = {
    id: "prefectos",
    title: "Prefecturas",
    places: Object.entries(PROVINCES)
      .filter(([code]) => Number(code) !== 20)
      .map(([code, name]) => ({
        id: `2-${code}-0`,
        name,
        provinceCode: Number(code),
        provinceName: name,
        hasData: true,
        counted: Math.round(progress(Number(code)) * 100) / 100,
        updatedAt: now.toISOString(),
        source: "DEMO",
        candidates: candidates(Number(code) * 7, tick),
      })),
  };
  const alcaldes: Office = {
    id: "alcaldes",
    title: "Alcaldías",
    places: CITIES.map(([code, name], i) => ({
      id: `4-${code}-${i}`,
      name,
      provinceCode: code,
      provinceName: PROVINCES[code],
      hasData: i % 9 !== 4,
      counted: i % 9 === 4 ? 0 : Math.round(progress(i + 40) * 100) / 100,
      updatedAt: now.toISOString(),
      source: "DEMO",
      candidates: i % 9 === 4 ? [] : candidates(100 + i * 11, tick),
    })),
  };
  return {
    title: "Elecciones Seccionales (demo)",
    generatedAt: now.toISOString(),
    refreshSeconds: 30,
    source: { id: "mock", label: "Datos de demostración", demo: true },
    offices: [prefectos, alcaldes],
  };
}

export const mockProvider: ResultsProvider = {
  id: "mock",
  async fetchSnapshot() {
    return buildMockSnapshot();
  },
};
