import { geoContains } from "d3-geo";
import type { FeatureCollection, MultiPolygon } from "geojson";
import provincesGeo from "@/data/ecuador-provincias.json";
import type { Office, Place } from "./types";
import { normalizeName } from "./geo";

/**
 * "Mi zona": resolve the visitor's coordinates to province + canton entirely in
 * the browser (the position is never sent to the server), then match them to
 * the places in the current snapshot.
 */

export interface Zone {
  provinceCode: number | null;
  canton: string | null;
  /** How the zone was obtained. */
  via: "gps" | "manual";
  /** GPS accuracy radius in metres, if known. */
  accuracy?: number;
}

const STORAGE_KEY = "mi-zona";

export function loadZone(): Zone | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Zone) : null;
  } catch {
    return null;
  }
}

export function saveZone(z: Zone | null) {
  try {
    if (z) localStorage.setItem(STORAGE_KEY, JSON.stringify(z));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable */
  }
}

export async function geolocationGranted(): Promise<boolean> {
  try {
    const s = await navigator.permissions?.query({ name: "geolocation" as PermissionName });
    return s?.state === "granted";
  } catch {
    return false;
  }
}

export function getPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("Este navegador no permite obtener la ubicación."));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 15_000,
      maximumAge: 5 * 60_000,
    });
  });
}

export function positionErrorMessage(e: unknown) {
  const code = (e as GeolocationPositionError)?.code;
  if (code === 1) return "Permiso de ubicación denegado. Puedes elegir tu ciudad manualmente.";
  if (code === 2) return "No se pudo determinar tu ubicación.";
  if (code === 3) return "La ubicación tardó demasiado. Intenta de nuevo.";
  return e instanceof Error ? e.message : "No se pudo obtener la ubicación.";
}

type Named = FeatureCollection<MultiPolygon, { name: string; code?: number }>;
let cantonsPromise: Promise<Named> | null = null;

/** Canton boundaries (~250 KB gzip) are only downloaded when someone asks for their zone. */
function loadCantons() {
  cantonsPromise ??= fetch("/geo/cantones.json").then((r) => {
    if (!r.ok) throw new Error("No se pudieron cargar los límites cantonales.");
    return r.json() as Promise<Named>;
  });
  return cantonsPromise;
}

export async function resolveZone(lon: number, lat: number, accuracy?: number): Promise<Zone> {
  const point: [number, number] = [lon, lat];
  const prov = (provincesGeo as unknown as Named).features.find((f) => geoContains(f, point));
  const cantons = await loadCantons();
  const canton = cantons.features.find((f) => geoContains(f, point));
  if (!prov && !canton) throw new Error("Tu ubicación parece estar fuera de Ecuador.");
  return {
    provinceCode: prov?.properties.code ?? null,
    canton: canton?.properties.name ?? null,
    via: "gps",
    accuracy,
  };
}

/** Canton names in the boundary file vs. place names in the feed. */
const ALIASES: Record<string, string> = {
  orellana: "francisco de orellana",
  "fco.de orellana": "francisco de orellana",
};
const canon = (s: string) => {
  const n = normalizeName(s);
  return ALIASES[n] ?? n;
};

export function matchZone(zone: Zone, offices: Office[]) {
  const pref = offices.find((o) => o.id === "prefectos");
  const alc = offices.find((o) => o.id === "alcaldes");
  const prefectura: Place | undefined = pref?.places.find((p) => p.provinceCode === zone.provinceCode);
  const alcaldia: Place | undefined = zone.canton
    ? alc?.places.find(
        (p) =>
          canon(p.name) === canon(zone.canton!) &&
          (zone.provinceCode === null || p.provinceCode === zone.provinceCode),
      )
    : undefined;
  return { prefectura, alcaldia };
}
