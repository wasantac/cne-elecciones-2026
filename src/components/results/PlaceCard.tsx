import { ChevronRight, Flame } from "lucide-react";
import type { Place } from "@/lib/types";
import { isClose, margin } from "@/lib/analysis";
import { fmtPct1, fmtPp } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { CandidateBar } from "./CandidateBar";
import { cn } from "@/lib/utils";

export function PlaceCard({
  place,
  onOpen,
  showProvince,
}: {
  place: Place;
  onOpen: () => void;
  showProvince: boolean;
}) {
  const m = margin(place);
  const close = isClose(place);
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "group flex w-full min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-left text-card-foreground shadow-xs transition",
        "hover:border-foreground/20 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      )}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold leading-tight">{place.name}</h3>
          {showProvince && <p className="truncate text-xs text-muted-foreground">{place.provinceName}</p>}
        </div>
        {close && (
          <Badge variant="outline" className="shrink-0 gap-1 border-amber-500/40 text-amber-700 dark:text-amber-400">
            <Flame className="size-3" aria-hidden />
            Reñido
          </Badge>
        )}
        <ChevronRight
          className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5"
          aria-hidden
        />
      </div>

      {place.hasData ? (
        <>
          <ol className="space-y-2.5">
            {place.candidates.slice(0, 3).map((c, i) => (
              <CandidateBar key={c.code} c={c} rank={i + 1} leading={i === 0} compact />
            ))}
          </ol>
          <div className="mt-auto space-y-1.5 pt-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>
                Actas escrutadas <span className="font-medium tabular-nums text-foreground">{fmtPct1(place.counted)}</span>
              </span>
              {m !== null && (
                <span>
                  Ventaja <span className="font-medium tabular-nums text-foreground">{fmtPp(m)}</span>
                </span>
              )}
            </div>
            <div
              className="h-1 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={place.counted}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Actas escrutadas"
            >
              <div className="h-full rounded-full bg-foreground/70" style={{ width: `${place.counted}%` }} />
            </div>
          </div>
        </>
      ) : (
        <p className="py-6 text-center text-sm text-muted-foreground">Aún no hay actas procesadas.</p>
      )}
    </button>
  );
}
