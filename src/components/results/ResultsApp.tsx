import { useMemo } from "react";
import { AlertTriangle, FlaskConical, MapPin, RefreshCw, Search, X } from "lucide-react";
import type { SnapshotResult } from "@/lib/providers";
import type { OfficeId } from "@/lib/types";
import { useResults } from "@/hooks/use-results";
import { useUrlState } from "@/hooks/use-url-state";
import {
  avgCounted,
  closestRace,
  margin,
  partyAcronym,
  partyLeads,
  sortPlaces,
  type SortKey,
} from "@/lib/analysis";
import { fmtDateTime, fmtPct1, fmtPp, fmtTime } from "@/lib/format";
import { normalizeName } from "@/lib/geo";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { EcuadorMap } from "./EcuadorMap";
import { PlaceCard } from "./PlaceCard";
import { PlaceDetail } from "./PlaceDetail";
import { PartyLegend } from "./PartyLegend";
import { ThemeToggle } from "./ThemeToggle";
import { MyZone } from "./MyZone";

const DEFAULTS = { d: "prefectos", p: "", q: "", o: "nombre", lugar: "" };
const SINGULAR: Record<OfficeId, string> = { prefectos: "Prefectura", alcaldes: "Alcaldía" };

export default function ResultsApp({
  initial,
  initialQuery,
}: {
  initial: SnapshotResult;
  initialQuery: Partial<typeof DEFAULTS>;
}) {
  const r = useResults(initial);
  const [f, setF] = useUrlState(DEFAULTS, initialQuery);
  const data = r.data;

  const office = data?.offices.find((o) => o.id === f.d) ?? data?.offices[0];
  const provCode = f.p ? Number(f.p) : null;

  const provinces = useMemo(() => {
    const m = new Map<number, string>();
    for (const o of data?.offices ?? []) for (const p of o.places) m.set(p.provinceCode, p.provinceName);
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1], "es"));
  }, [data]);

  const visible = useMemo(() => {
    if (!office) return [];
    const q = normalizeName(f.q);
    const list = office.places.filter(
      (p) =>
        (provCode === null || p.provinceCode === provCode) &&
        (!q ||
          normalizeName(p.name).includes(q) ||
          normalizeName(p.provinceName).includes(q) ||
          p.candidates.some((c) => normalizeName(c.fullName).includes(q) || normalizeName(c.party).includes(q))),
    );
    return sortPlaces(list, f.o as SortKey);
  }, [office, f.q, f.o, provCode]);

  const allPlaces = office?.places ?? [];
  const tallies = useMemo(() => partyLeads(allPlaces), [allPlaces]);
  const withData = allPlaces.filter((p) => p.hasData).length;
  const closest = closestRace(allPlaces);
  const selected = allPlaces.find((p) => p.id === f.lugar);

  if (!data || !office) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <AlertTriangle className="mx-auto mb-4 size-10 text-destructive" />
        <h1 className="text-xl font-semibold">No pudimos cargar los resultados</h1>
        <p className="mt-2 text-sm text-muted-foreground">{r.error ?? "La fuente de datos no respondió."}</p>
        <Button className="mt-6" onClick={r.refresh} disabled={r.loading}>
          <RefreshCw className={r.loading ? "animate-spin" : ""} /> Reintentar
        </Button>
      </div>
    );
  }

  const leaderTally = tallies[0];
  const filtersActive = Boolean(f.p || f.q);

  return (
    <div className="min-h-dvh">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
          <div className="flex h-8 w-1.5 shrink-0 flex-col overflow-hidden rounded-full" aria-hidden>
            <span className="flex-[2] bg-[#ffd100]" />
            <span className="flex-1 bg-[#034ea2]" />
            <span className="flex-1 bg-[#ed1c24]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              {data.source.demo ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">
                  <FlaskConical className="size-3" /> Demo
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-red-600 dark:text-red-400">
                  <span className="relative flex size-1.5">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-500 opacity-75 motion-reduce:hidden" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-red-500" />
                  </span>
                  En vivo
                </span>
              )}
              <span className="truncate text-xs text-muted-foreground">29 de noviembre de 2026</span>
            </div>
            <h1 className="truncate text-lg font-semibold leading-tight sm:text-xl">
              Prefecturas y alcaldías<span className="hidden sm:inline"> · Seccionales 2026</span>
            </h1>
          </div>
          <div className="hidden text-right text-xs text-muted-foreground sm:block" aria-live="polite">
            <div>
              Actualizado <span className="font-medium text-foreground tabular-nums">{fmtTime(data.generatedAt)}</span>
            </div>
            <div className="tabular-nums">{r.loading ? "Actualizando…" : `Próxima en ${r.nextIn}s`}</div>
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={r.refresh}
            disabled={r.loading}
            aria-label="Actualizar ahora"
          >
            <RefreshCw className={r.loading ? "animate-spin" : ""} />
          </Button>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5">
        {data.source.demo && (
          <Alert className="border-amber-500/40 bg-amber-500/5">
            <FlaskConical className="text-amber-600" />
            <AlertTitle>Datos de demostración</AlertTitle>
            <AlertDescription>
              Estos resultados son ficticios y sirven solo para probar la interfaz. No representan votos reales.
            </AlertDescription>
          </Alert>
        )}
        {(r.stale || r.error) && data && (
          <Alert variant="destructive">
            <AlertTriangle />
            <AlertTitle>Mostrando el último corte disponible</AlertTitle>
            <AlertDescription>
              No se pudo actualizar ({r.error ?? "error desconocido"}). Reintentaremos automáticamente.
            </AlertDescription>
          </Alert>
        )}

        <MyZone offices={data.offices} onOpen={(d, id) => setF({ d, lugar: id }, "push")} />

        {/* Dignidad tabs + KPIs */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <Tabs value={office.id} onValueChange={(v) => setF({ d: v, lugar: "" }, "push")}>
            <TabsList className="h-10">
              {data.offices.map((o) => (
                <TabsTrigger key={o.id} value={o.id} className="px-4">
                  {o.title}
                  <span className="ml-1.5 rounded-full bg-foreground/10 px-1.5 text-[11px] tabular-nums">
                    {o.places.length}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <p className="text-xs text-muted-foreground">
            Fuente:{" "}
            {data.source.url ? (
              <a className="underline underline-offset-2" href={data.source.url} target="_blank" rel="noreferrer">
                {data.source.label}
              </a>
            ) : (
              data.source.label
            )}{" "}
            · Corte {fmtDateTime(data.generatedAt)}
          </p>
        </div>

        <section aria-label="Resumen" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi label="Con resultados" value={`${withData} de ${allPlaces.length}`} hint={office.title.toLowerCase()} />
          <Kpi
            label="Actas escrutadas"
            value={fmtPct1(avgCounted(allPlaces))}
            hint="promedio simple por circunscripción"
            progress={avgCounted(allPlaces)}
          />
          <Kpi
            label="Más lugares liderados"
            value={leaderTally ? partyAcronym(leaderTally.party) : "—"}
            hint={leaderTally ? `lidera en ${leaderTally.leads} de ${withData}` : ""}
            swatch={leaderTally?.color}
          />
          <Kpi
            label="Contienda más reñida"
            value={closest ? closest.name : "—"}
            hint={closest ? `${fmtPp(margin(closest) ?? 0)} entre 1.º y 2.º` : ""}
            onClick={closest ? () => setF({ lugar: closest.id }, "push") : undefined}
          />
        </section>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {/* Map column */}
          <aside className="min-w-0 space-y-4 lg:sticky lg:top-[76px] lg:self-start">
            <div className="rounded-xl border bg-card p-3 sm:p-4">
              <div className="mb-1 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">
                  {office.id === "prefectos" ? "Quién lidera cada provincia" : "Quién lidera cada alcaldía"}
                </h2>
                {provCode !== null && (
                  <Button variant="ghost" size="sm" className="h-7" onClick={() => setF({ p: "" })}>
                    <X /> Quitar filtro
                  </Button>
                )}
              </div>
              <p className="mb-2 text-xs text-muted-foreground">
                {office.id === "prefectos"
                  ? "Color = organización que va primera. Toque una provincia para acercar y filtrar."
                  : "Cada punto es una alcaldía; color = organización que va primera. Toque una provincia para acercar."}
              </p>
              <EcuadorMap
                office={office.id}
                places={allPlaces}
                selectedProvince={provCode}
                selectedPlaceId={f.lugar || null}
                onSelectProvince={(c) => setF({ p: c === null ? "" : String(c) })}
                onSelectPlace={(id) => setF({ lugar: id }, "push")}
              />
            </div>
            <div className="rounded-xl border bg-card p-4">
              <h2 className="mb-3 text-sm font-semibold">
                {office.title} lideradas por organización
              </h2>
              <PartyLegend tallies={tallies} total={withData} unit={office.title} />
            </div>
          </aside>

          {/* List column */}
          <section aria-label={`Resultados de ${office.title}`} className="min-w-0 space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={f.q}
                  onChange={(e) => setF({ q: e.target.value })}
                  placeholder="Buscar lugar, candidato u organización"
                  className="h-9 pl-8"
                  aria-label="Buscar"
                />
              </div>
              <Select value={f.p || "all"} onValueChange={(v) => setF({ p: v === "all" ? "" : v })}>
                <SelectTrigger className="h-9 w-full sm:w-52" aria-label="Provincia">
                  <MapPin className="text-muted-foreground" />
                  <SelectValue placeholder="Todas las provincias" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las provincias</SelectItem>
                  {provinces.map(([code, name]) => (
                    <SelectItem key={code} value={String(code)}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {visible.length} {visible.length === 1 ? "resultado" : "resultados"}
                {filtersActive && (
                  <button
                    type="button"
                    className="ml-2 text-foreground underline underline-offset-2"
                    onClick={() => setF({ p: "", q: "" })}
                  >
                    limpiar filtros
                  </button>
                )}
              </p>
              <ToggleGroup
                type="single"
                size="sm"
                variant="outline"
                value={f.o}
                onValueChange={(v) => v && setF({ o: v })}
                aria-label="Ordenar por"
              >
                <ToggleGroupItem value="nombre">A–Z</ToggleGroupItem>
                <ToggleGroupItem value="renido">Más reñidas</ToggleGroupItem>
                <ToggleGroupItem value="avance">Más avance</ToggleGroupItem>
              </ToggleGroup>
            </div>

            {visible.length ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {visible.map((p) => (
                  <PlaceCard
                    key={p.id}
                    place={p}
                    showProvince={office.id !== "prefectos"}
                    onOpen={() => setF({ lugar: p.id }, "push")}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
                Ningún resultado coincide con la búsqueda.
              </div>
            )}
          </section>
        </div>

        <footer className="border-t pt-5 pb-10 text-xs leading-relaxed text-muted-foreground">
          <p>
            Resultados provisionales con fines informativos. Los únicos resultados oficiales son los proclamados por
            el Consejo Nacional Electoral (CNE). Porcentajes calculados sobre votos válidos.
          </p>
          <p className="mt-1">
            Fuente de datos: {data.source.label}. Límites provinciales: geoBoundaries (CC0). Límites cantonales:
            INEC / OCHA ROLAC vía geoBoundaries (CC BY 3.0 IGO). Tu ubicación se procesa solo en tu navegador.
          </p>
        </footer>
      </main>

      <PlaceDetail
        place={selected}
        officeLabel={SINGULAR[office.id]}
        onClose={() => setF({ lugar: "" }, "push")}
      />
    </div>
  );
}

function Kpi({
  label,
  value,
  hint,
  progress,
  swatch,
  onClick,
}: {
  label: string;
  value: string;
  hint?: string;
  progress?: number;
  swatch?: string;
  onClick?: () => void;
}) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className="flex min-w-0 flex-col rounded-xl border bg-card p-3 text-left sm:p-4 enabled:hover:border-foreground/20"
    >
      <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="mt-1 flex min-w-0 items-center gap-2 text-lg font-semibold leading-tight sm:text-2xl">
        {swatch && <span className="size-3 shrink-0 rounded-[3px]" style={{ background: swatch }} aria-hidden />}
        <span className="truncate">{value}</span>
      </span>
      {progress !== undefined && (
        <span className="mt-2 h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
          <span className="block h-full rounded-full bg-foreground/70" style={{ width: `${progress}%` }} />
        </span>
      )}
      {hint && <span className="mt-1 truncate text-xs text-muted-foreground">{hint}</span>}
    </Comp>
  );
}
