import { useMemo, useRef, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import type { Feature, FeatureCollection, MultiPolygon } from "geojson";
import provincesGeo from "@/data/ecuador-provincias.json";
import type { OfficeId, Place } from "@/lib/types";
import { CITY_COORDS, normalizeName } from "@/lib/geo";
import { leader, margin, shortParty } from "@/lib/analysis";
import { fmtPct, fmtPct1, fmtPp } from "@/lib/format";
import { cn } from "@/lib/utils";

type ProvFeature = Feature<MultiPolygon, { code: number; name: string }>;
const geo = provincesGeo as unknown as FeatureCollection<MultiPolygon, { code: number; name: string }>;
const GALAPAGOS = 20;

const W = 560;
const H = 540;
const INSET = { x: 8, y: 8, w: 150, h: 110 };

interface Props {
  office: OfficeId;
  places: Place[];
  selectedProvince: number | null;
  selectedPlaceId: string | null;
  onSelectProvince: (code: number | null) => void;
  onSelectPlace: (id: string) => void;
}

interface Hover {
  x: number;
  y: number;
  place?: Place;
  provinceName: string;
}

export function EcuadorMap({
  office,
  places,
  selectedProvince,
  selectedPlaceId,
  onSelectProvince,
  onSelectPlace,
}: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<Hover | null>(null);

  const { mainPath, galPath, mainProj, galProj, mainland, galapagos } = useMemo(() => {
    const mainland = geo.features.filter((f) => f.properties.code !== GALAPAGOS) as ProvFeature[];
    const galapagos = geo.features.filter((f) => f.properties.code === GALAPAGOS) as ProvFeature[];
    const mainProj = geoMercator().fitExtent(
      [
        [20, 20],
        [W - 10, H - 10],
      ],
      { type: "FeatureCollection", features: mainland },
    );
    const galProj = geoMercator().fitExtent(
      [
        [INSET.x + 10, INSET.y + 22],
        [INSET.x + INSET.w - 10, INSET.y + INSET.h - 8],
      ],
      { type: "FeatureCollection", features: galapagos },
    );
    return {
      mainland,
      galapagos,
      mainProj,
      galProj,
      mainPath: geoPath(mainProj),
      galPath: geoPath(galProj),
    };
  }, []);

  /** prefectos: one place per province. alcaldes: may be several per province. */
  const byProvince = useMemo(() => {
    const m = new Map<number, Place[]>();
    for (const p of places) m.set(p.provinceCode, [...(m.get(p.provinceCode) ?? []), p]);
    return m;
  }, [places]);

  const provinceFill = (code: number) => {
    if (office !== "prefectos") return undefined;
    const p = byProvince.get(code)?.[0];
    return p ? leader(p)?.color : undefined;
  };

  const move = (e: React.PointerEvent, provinceName: string, place?: Place) => {
    // Touch never fires a reliable pointerleave; tapping filters/opens instead.
    if (e.pointerType === "touch") return;
    const r = wrap.current?.getBoundingClientRect();
    if (!r) return;
    setHover({ x: e.clientX - r.left, y: e.clientY - r.top, provinceName, place });
  };

  /** Zoom into the selected mainland province so nearby cities stop overlapping. */
  const zoom = useMemo(() => {
    const f = selectedProvince !== null ? mainland.find((m) => m.properties.code === selectedProvince) : undefined;
    if (!f) return { k: 1, tx: 0, ty: 0 };
    const [[x0, y0], [x1, y1]] = mainPath.bounds(f);
    const k = Math.min(6, 0.8 * Math.min(W / (x1 - x0), H / (y1 - y0)));
    return { k, tx: W / 2 - (k * (x0 + x1)) / 2, ty: H / 2 - (k * (y0 + y1)) / 2 };
  }, [selectedProvince, mainland, mainPath]);
  const zoomed = zoom.k > 1;

  const renderProvince = (f: ProvFeature, path: ReturnType<typeof geoPath>) => {
    const code = f.properties.code;
    const fill = provinceFill(code);
    const place = office === "prefectos" ? byProvince.get(code)?.[0] : undefined;
    const active = selectedProvince === code;
    const dim = selectedProvince !== null && !active;
    const label = place
      ? `${f.properties.name}: lidera ${leader(place)?.name ?? "sin datos"}`
      : `Provincia ${f.properties.name}`;
    return (
      <path
        key={code}
        d={path(f) ?? undefined}
        role="button"
        tabIndex={0}
        aria-label={label}
        aria-pressed={active}
        vectorEffect="non-scaling-stroke"
        className={cn(
          "cursor-pointer outline-none transition-[opacity,filter] duration-150",
          "hover:brightness-110 focus-visible:brightness-110",
          active ? "stroke-foreground" : "stroke-background",
          !fill && "fill-muted-foreground/20 hover:fill-muted-foreground/30",
          dim && "opacity-40",
        )}
        style={fill ? { fill } : undefined}
        strokeWidth={active ? 2 : 1}
        onPointerMove={(e) => move(e, f.properties.name, place)}
        onPointerLeave={() => setHover(null)}
        onClick={() => onSelectProvince(active ? null : code)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelectProvince(active ? null : code);
          }
        }}
      />
    );
  };

  const cityMarkers =
    office === "alcaldes"
      ? places
          .map((p) => {
            const c = CITY_COORDS[normalizeName(p.name)];
            if (!c) return null;
            const gal = p.provinceCode === GALAPAGOS;
            const xy = (gal ? galProj : mainProj)(c);
            return xy ? { p, xy, gal } : null;
          })
          .filter((x): x is { p: Place; xy: [number, number]; gal: boolean } => x !== null)
      : [];

  /** Put a label on the left when a neighbouring city sits just to its right (e.g. Guayaquil ↔ Durán). */
  const labelLeft = useMemo(() => {
    const set = new Set<string>();
    const pts = cityMarkers
      .filter((m) => !m.gal && selectedProvince === m.p.provinceCode)
      .map((m) => ({ id: m.p.id, x: m.xy[0] * zoom.k, y: m.xy[1] * zoom.k }));
    for (const a of pts) {
      if (pts.some((b) => b !== a && b.x > a.x && b.x - a.x < 80 && Math.abs(b.y - a.y) < 16 && !set.has(b.id))) {
        set.add(a.id);
      }
    }
    return set;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places, office, selectedProvince, zoom.k]);

  /** Markers keep a constant on-screen size: inside the zoom group everything is divided by k. */
  const renderMarker = ({ p, xy }: { p: Place; xy: [number, number] }, k: number) => {
    const l = leader(p);
    const active = selectedPlaceId === p.id;
    const inProvince = selectedProvince === null || selectedProvince === p.provinceCode;
    const showLabel = zoomed && inProvince;
    const r = (active ? 8 : inProvince ? 6.5 : 4.5) / k;
    return (
      <g
        key={p.id}
        transform={`translate(${xy[0]},${xy[1]})`}
        role="button"
        tabIndex={0}
        aria-label={`${p.name}: ${l ? `lidera ${l.name}` : "sin datos"}`}
        className={cn("cursor-pointer outline-none transition-opacity", !inProvince && "opacity-60")}
        onPointerMove={(e) => move(e, p.provinceName, p)}
        onPointerLeave={() => setHover(null)}
        onClick={() => onSelectPlace(p.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelectPlace(p.id);
          }
        }}
      >
        {/* larger invisible hit target */}
        <circle r={14 / k} className="fill-transparent" />
        {/* white ring keeps dark party colours visible on any background */}
        <circle
          r={r}
          className={cn(!l && "fill-muted-foreground")}
          stroke="white"
          strokeWidth={1.75}
          vectorEffect="non-scaling-stroke"
          style={l ? { fill: l.color } : undefined}
        />
        {active && (
          <circle r={r + 4 / k} className="fill-none stroke-foreground" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        )}
        {showLabel && (
          <text
            x={labelLeft.has(p.id) ? -(r + 4 / k) : r + 4 / k}
            y={0}
            textAnchor={labelLeft.has(p.id) ? "end" : "start"}
            dominantBaseline="middle"
            fontSize={12 / k}
            className="pointer-events-none fill-foreground font-medium [paint-order:stroke] stroke-card"
            strokeWidth={3 / k}
            strokeLinejoin="round"
          >
            {p.name}
          </text>
        )}
      </g>
    );
  };

  return (
    <div ref={wrap} className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full overflow-hidden select-none"
        role="group"
        aria-label="Mapa de Ecuador por provincias. Seleccione una provincia para acercar y filtrar."
      >
        <g
          style={{
            transform: `translate(${zoom.tx}px, ${zoom.ty}px) scale(${zoom.k})`,
            transformOrigin: "0 0",
            transition: "transform 450ms cubic-bezier(0.2, 0.7, 0.2, 1)",
          }}
        >
          {mainland.map((f) => renderProvince(f, mainPath))}
          {cityMarkers.filter((m) => !m.gal).map((m) => renderMarker(m, zoom.k))}
        </g>

        {/* Galápagos inset (hidden while zoomed into a mainland province) */}
        {(!zoomed || selectedProvince === GALAPAGOS) && (
          <g>
            <rect
              x={INSET.x}
              y={INSET.y}
              width={INSET.w}
              height={INSET.h}
              rx={8}
              className="fill-card stroke-border"
              strokeDasharray="3 3"
            />
            <text x={INSET.x + 10} y={INSET.y + 15} className="fill-muted-foreground text-[10px]">
              Galápagos
            </text>
            {galapagos.map((f) => renderProvince(f, galPath))}
            {cityMarkers.filter((m) => m.gal).map((m) => renderMarker(m, 1))}
          </g>
        )}
      </svg>

      {hover && (
        <div
          className="pointer-events-none absolute z-10 w-60 rounded-lg border bg-popover p-3 text-sm text-popover-foreground shadow-lg"
          style={{
            left: Math.min(hover.x + 14, (wrap.current?.clientWidth ?? 0) - 248),
            top: hover.y + 14,
          }}
        >
          <MapTooltip hover={hover} />
        </div>
      )}
    </div>
  );
}

function MapTooltip({ hover }: { hover: Hover }) {
  const p = hover.place;
  if (!p) return <div className="font-medium">{hover.provinceName}</div>;
  const m = margin(p);
  return (
    <div className="space-y-2">
      <div>
        <div className="font-semibold leading-tight">{p.name}</div>
        <div className="text-xs text-muted-foreground">
          {p.hasData ? `${fmtPct1(p.counted)} actas escrutadas` : "Sin resultados aún"}
        </div>
      </div>
      {p.candidates.slice(0, 3).map((c) => (
        <div key={c.code} className="flex items-center gap-2">
          <span className="size-2.5 shrink-0 rounded-full" style={{ background: c.color }} />
          <span className="min-w-0 flex-1 truncate">
            {c.name}
            <span className="block truncate text-[11px] text-muted-foreground">{shortParty(c.party)}</span>
          </span>
          <span className="tabular-nums font-medium">{fmtPct(c.percent)}</span>
        </div>
      ))}
      {m !== null && <div className="text-xs text-muted-foreground">Ventaja: {fmtPp(m)}</div>}
    </div>
  );
}
