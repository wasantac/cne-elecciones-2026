import { ProviderError, type ResultsProvider } from "../types";

/**
 * Contract of the official CNE results site (elecciones2027.cne.gob.ec), as
 * observed in its page scripts on 2026-11-29. It is NOT a public API:
 *
 *  - The site sits behind an Azure WAF JavaScript bot challenge (non-browser
 *    clients get 403).
 *  - Every call needs an ASP.NET antiforgery token bound to a session cookie
 *    (`RequestVerificationToken` header) and is same-origin only (no CORS).
 *  - On election night every endpoint returned HTTP 500, so the response shape
 *    could not be verified.
 *
 * Endpoints (relative to the site root):
 *   GET  api/Resultados/GetTotales?codDignidad&codProvincia&codCircunscripcion&codCanton&codParroquia&codPregunta
 *   POST api/Resultados/GetElectores              form: dignidad, provincia, circunscripcion, canton, parroquia
 *   POST api/Resultados/GetProcesadasReferendum   form: dignidad, provincia, circunscripcion, canton, parroquia
 *   POST api/Resultados/GetPregunta
 *
 * This provider stays disabled until CNE publishes an open endpoint or an
 * authorized data feed. Do not implement WAF/antiforgery workarounds.
 */
export const CNE_DIGNIDADES = [
  { code: 17, name: "Prefecto y Viceprefecto", needs: ["provincia"] },
  { code: 18, name: "Alcalde", needs: ["provincia", "canton"] },
  { code: 19, name: "Concejales urbanos", needs: ["provincia", "canton"] },
  { code: 20, name: "Concejales rurales", needs: ["provincia", "canton"] },
  { code: 21, name: "Concejales urbanos por circunscripción", needs: ["provincia", "canton"] },
  { code: 22, name: "Vocales de junta parroquial rural", needs: ["provincia", "canton"] },
  { code: 23, name: "CPCCS – Mujeres", needs: [] },
  { code: 24, name: "CPCCS – Hombres", needs: [] },
  { code: 25, name: "CPCCS – Pueblos/Nacionalidades/Exterior", needs: [] },
] as const;

export function cneProvider(baseUrl?: string): ResultsProvider {
  return {
    id: "cne",
    async fetchSnapshot() {
      throw new ProviderError(
        baseUrl
          ? "El proveedor CNE no está habilitado: el sitio oficial no ofrece una API pública."
          : "CNE_BASE_URL no configurado y el sitio oficial no ofrece una API pública.",
        501,
      );
    },
  };
}
