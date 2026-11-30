import type { Candidate, Place } from "./types";

export const CLOSE_RACE_PP = 3;

export function leader(p: Place): Candidate | undefined {
  return p.hasData ? p.candidates[0] : undefined;
}

/** Margin between 1st and 2nd, in percentage points. */
export function margin(p: Place): number | null {
  if (!p.hasData || p.candidates.length < 2) return null;
  return p.candidates[0].percent - p.candidates[1].percent;
}

export function isClose(p: Place) {
  const m = margin(p);
  return m !== null && m < CLOSE_RACE_PP;
}

const SMALL = new Set(["de", "del", "la", "las", "los", "el", "y", "e", "por", "para", "en", "a"]);
const KEEP_UPPER = /^(ADN|RC|PSC|CREO|PSP|ID|PK|MUPP|SUMA|AMIGO|RETO|CD|PS|FE|UP)$/;

function titleCase(s: string) {
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) => {
      const up = w.toUpperCase();
      if (KEEP_UPPER.test(up)) return up;
      if (i > 0 && SMALL.has(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(" ");
}

/** Readable party label: title case, keep the trailing acronym if any ("…, ADN" → "… (ADN)"). */
export function shortParty(party: string) {
  const m = party.match(/^(.*?)\s*,\s*([A-ZÁÉÍÓÚÑ]{2,})$/);
  const base = m ? m[1] : party;
  const tc = titleCase(base.replace(/^(MOVIMIENTO|PARTIDO)\s+/i, "")).trim();
  return m ? `${tc} (${m[2]})` : tc;
}

/** Most compact label: the acronym when the feed provides one, otherwise the short name. */
export function partyAcronym(party: string) {
  const m = party.match(/,\s*([A-ZÁÉÍÓÚÑ]{2,})$/);
  return m ? m[1] : shortParty(party);
}

export interface PartyTally {
  party: string;
  color: string;
  leads: number;
  places: string[];
}

/** How many places each party is currently leading. Sorted by leads, then name. */
export function partyLeads(places: Place[]): PartyTally[] {
  const m = new Map<string, PartyTally>();
  for (const p of places) {
    const l = leader(p);
    if (!l) continue;
    const t = m.get(l.party) ?? { party: l.party, color: l.color, leads: 0, places: [] };
    t.leads += 1;
    t.places.push(p.name);
    m.set(l.party, t);
  }
  return [...m.values()].sort((a, b) => b.leads - a.leads || a.party.localeCompare(b.party));
}

export function avgCounted(places: Place[]) {
  const withData = places.filter((p) => p.hasData);
  if (!withData.length) return 0;
  return withData.reduce((a, p) => a + p.counted, 0) / withData.length;
}

export function closestRace(places: Place[]): Place | undefined {
  return places
    .filter((p) => margin(p) !== null)
    .sort((a, b) => (margin(a) ?? 0) - (margin(b) ?? 0))[0];
}

export type SortKey = "nombre" | "renido" | "avance";

export function sortPlaces(places: Place[], key: SortKey) {
  const arr = [...places];
  if (key === "nombre") arr.sort((a, b) => a.name.localeCompare(b.name, "es"));
  if (key === "avance") arr.sort((a, b) => b.counted - a.counted);
  if (key === "renido")
    arr.sort((a, b) => (margin(a) ?? Number.POSITIVE_INFINITY) - (margin(b) ?? Number.POSITIVE_INFINITY));
  return arr;
}
