import { useEffect, useState } from "react";
import { ChevronRight, Loader2, LocateFixed, MapPinned, X } from "lucide-react";
import type { Office, Place } from "@/lib/types";
import {
  geolocationGranted,
  getPosition,
  loadZone,
  matchZone,
  positionErrorMessage,
  resolveZone,
  saveZone,
  type Zone,
} from "@/lib/locate";
import { PROVINCES } from "@/lib/geo";
import { margin } from "@/lib/analysis";
import { fmtPct1, fmtPp } from "@/lib/format";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CandidateBar } from "./CandidateBar";

type Status = "idle" | "locating" | "error";

export function MyZone({ offices, onOpen }: { offices: Office[]; onOpen: (office: string, id: string) => void }) {
  const [zone, setZone] = useState<Zone | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const locate = async () => {
    setStatus("locating");
    setError(null);
    try {
      const pos = await getPosition();
      const z = await resolveZone(pos.coords.longitude, pos.coords.latitude, pos.coords.accuracy);
      setZone(z);
      saveZone(z);
      setStatus("idle");
    } catch (e) {
      setError(positionErrorMessage(e));
      setStatus("error");
    }
  };

  // Remembered zone shows instantly; if the browser already granted location, refresh it silently.
  // We never trigger the permission prompt without a click.
  useEffect(() => {
    const saved = loadZone();
    if (saved) setZone(saved);
    setReady(true);
    void geolocationGranted().then((granted) => {
      if (granted && saved?.via !== "manual") void locate();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pickManual = (v: string) => {
    const [kind, ...rest] = v.split(":");
    let z: Zone;
    if (kind === "alc") {
      const p = offices.flatMap((o) => o.places).find((x) => x.id === rest.join(":"));
      if (!p) return;
      z = { provinceCode: p.provinceCode, canton: p.name, via: "manual" };
    } else {
      z = { provinceCode: Number(rest[0]), canton: null, via: "manual" };
    }
    setZone(z);
    saveZone(z);
    setStatus("idle");
    setError(null);
  };

  const clear = () => {
    setZone(null);
    saveZone(null);
  };

  if (!ready) return null;

  const alcaldes = offices.find((o) => o.id === "alcaldes")?.places ?? [];
  const manualPicker = (
    <Select onValueChange={pickManual}>
      <SelectTrigger className="h-9 w-full sm:w-56" aria-label="Elegir mi ciudad manualmente">
        <SelectValue placeholder="Elegir ciudad o provincia" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>Alcaldías</SelectLabel>
          {[...alcaldes]
            .sort((a, b) => a.name.localeCompare(b.name, "es"))
            .map((p) => (
              <SelectItem key={p.id} value={`alc:${p.id}`}>
                {p.name} · {p.provinceName}
              </SelectItem>
            ))}
        </SelectGroup>
        <SelectGroup>
          <SelectLabel>Solo provincia</SelectLabel>
          {Object.entries(PROVINCES).map(([code, name]) => (
            <SelectItem key={code} value={`prov:${code}`}>
              {name}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );

  if (!zone) {
    return (
      <section className="flex flex-col gap-3 rounded-xl border border-dashed bg-card/50 p-4 sm:flex-row sm:items-center">
        <MapPinned className="hidden size-8 shrink-0 text-muted-foreground sm:block" aria-hidden />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Ver primero los resultados de tu zona</h2>
          <p className="text-sm text-muted-foreground">
            {error ??
              "Usamos tu ubicación para mostrar tu alcaldía y prefectura. Se procesa en tu navegador y no se envía a ningún servidor."}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button onClick={locate} disabled={status === "locating"} className="h-9">
            {status === "locating" ? <Loader2 className="animate-spin" /> : <LocateFixed />}
            {status === "locating" ? "Ubicando…" : "Usar mi ubicación"}
          </Button>
          {manualPicker}
        </div>
      </section>
    );
  }

  const { prefectura, alcaldia } = matchZone(zone, offices);
  const provName = zone.provinceCode ? PROVINCES[zone.provinceCode] : null;
  const placeLabel = [alcaldia?.name ?? zone.canton, provName].filter(Boolean).join(", ");
  const approx = zone.accuracy !== undefined && zone.accuracy > 3000;

  return (
    <section aria-label="Resultados de tu zona" className="rounded-xl border bg-card p-4">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <LocateFixed className="size-4 text-primary" aria-hidden />
        <h2 className="min-w-0 flex-1 font-semibold">
          Tu zona: <span className="font-normal">{placeLabel || "sin identificar"}</span>
          {approx && <span className="ml-2 text-xs font-normal text-muted-foreground">(ubicación aproximada)</span>}
        </h2>
        <Button variant="ghost" size="sm" className="h-8" onClick={locate} disabled={status === "locating"}>
          {status === "locating" ? <Loader2 className="animate-spin" /> : <LocateFixed />}
          <span className="hidden sm:inline">Actualizar ubicación</span>
        </Button>
        <Button variant="ghost" size="sm" className="h-8" onClick={clear} aria-label="Quitar mi zona">
          <X />
        </Button>
      </div>
      {error && <p className="mb-3 text-sm text-destructive">{error}</p>}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <ZoneRace
          title="Alcaldía"
          place={alcaldia}
          missing={
            zone.canton
              ? `La alcaldía de ${zone.canton} no está en la cobertura de esta fuente (solo capitales y ciudades principales).`
              : "Elige una ciudad para ver su alcaldía."
          }
          onOpen={() => alcaldia && onOpen("alcaldes", alcaldia.id)}
        />
        <ZoneRace
          title="Prefectura"
          place={prefectura}
          missing={
            zone.provinceCode === 20
              ? "Galápagos no elige prefecto (tiene Consejo de Gobierno)."
              : "No hay datos de prefectura para tu provincia."
          }
          onOpen={() => prefectura && onOpen("prefectos", prefectura.id)}
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>¿No es tu zona?</span>
        {manualPicker}
      </div>
    </section>
  );
}

function ZoneRace({
  title,
  place,
  missing,
  onOpen,
}: {
  title: string;
  place: Place | undefined;
  missing: string;
  onOpen: () => void;
}) {
  if (!place) {
    return (
      <div className="rounded-lg bg-muted/50 p-3">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{missing}</p>
      </div>
    );
  }
  const m = margin(place);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex min-w-0 flex-col justify-start rounded-lg bg-muted/50 p-3 text-left transition hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
    >
      <div className="mb-2 flex items-baseline gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{title}</p>
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">{place.name}</p>
        <ChevronRight className="size-4 shrink-0 self-center text-muted-foreground transition group-hover:translate-x-0.5" />
      </div>
      {place.hasData ? (
        <>
          <ol className="space-y-2.5">
            {place.candidates.slice(0, 4).map((c, i) => (
              <CandidateBar key={c.code} c={c} rank={i + 1} leading={i === 0} compact />
            ))}
          </ol>
          <p className="mt-2 text-xs text-muted-foreground">
            {fmtPct1(place.counted)} actas escrutadas{m !== null && ` · ventaja ${fmtPp(m)}`}
            {place.candidates.length > 4 && ` · ver los ${place.candidates.length}`}
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Aún no hay actas procesadas.</p>
      )}
    </button>
  );
}
