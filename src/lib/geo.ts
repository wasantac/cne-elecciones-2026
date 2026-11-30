/** CNE province codes (from elecciones2027.cne.gob.ec catalog). 25 is unused; 26–28 are exterior. */
export const PROVINCES: Record<number, string> = {
  1: "Azuay",
  2: "Bolívar",
  3: "Cañar",
  4: "Carchi",
  5: "Cotopaxi",
  6: "Chimborazo",
  7: "El Oro",
  8: "Esmeraldas",
  9: "Guayas",
  10: "Imbabura",
  11: "Loja",
  12: "Los Ríos",
  13: "Manabí",
  14: "Morona Santiago",
  15: "Napo",
  16: "Pastaza",
  17: "Pichincha",
  18: "Tungurahua",
  19: "Zamora Chinchipe",
  20: "Galápagos",
  21: "Sucumbíos",
  22: "Orellana",
  23: "Santo Domingo de los Tsáchilas",
  24: "Santa Elena",
};

/**
 * Approximate city-centre coordinates [lon, lat] for the cantons covered by the
 * alcaldías feed, keyed by a normalized name. Used only to place map markers.
 */
export const CITY_COORDS: Record<string, [number, number]> = {
  cuenca: [-79.005, -2.9],
  guaranda: [-79.0, -1.59],
  azogues: [-78.85, -2.74],
  tulcan: [-77.72, 0.81],
  latacunga: [-78.615, -0.935],
  riobamba: [-78.65, -1.67],
  machala: [-79.96, -3.26],
  esmeraldas: [-79.65, 0.96],
  daule: [-79.98, -1.86],
  duran: [-79.83, -2.17],
  guayaquil: [-79.9, -2.19],
  samborondon: [-79.73, -1.96],
  ibarra: [-78.12, 0.35],
  loja: [-79.2, -4.0],
  babahoyo: [-79.53, -1.8],
  manta: [-80.72, -0.95],
  portoviejo: [-80.45, -1.05],
  morona: [-78.12, -2.31],
  tena: [-77.81, -0.99],
  pastaza: [-77.99, -1.49],
  quito: [-78.5, -0.18],
  ambato: [-78.62, -1.25],
  zamora: [-78.95, -4.07],
  "san cristobal": [-89.61, -0.9],
  "lago agrio": [-76.88, 0.09],
  "francisco de orellana": [-76.99, -0.46],
  "fco.de orellana": [-76.99, -0.46],
  "santo domingo": [-79.17, -0.25],
  "santa elena": [-80.86, -2.23],
};

export function normalizeName(s: string) {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}
