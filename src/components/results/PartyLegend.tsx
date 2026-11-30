import type { PartyTally } from "@/lib/analysis";
import { shortParty } from "@/lib/analysis";

/**
 * Map legend that doubles as a "who leads where" summary. Text stays in text inks;
 * the swatch carries party identity. Bars share one scale (max leads).
 */
export function PartyLegend({ tallies, total, unit }: { tallies: PartyTally[]; total: number; unit: string }) {
  if (!tallies.length) return <p className="text-sm text-muted-foreground">Sin resultados todavía.</p>;
  const max = tallies[0].leads;
  return (
    <ul className="space-y-2" aria-label={`${unit} lideradas por organización`}>
      {tallies.map((t) => (
        <li key={t.party} title={t.places.join(", ")}>
          <div className="flex items-center gap-2 text-sm">
            <span className="size-3 shrink-0 rounded-[3px]" style={{ background: t.color }} aria-hidden />
            <span className="min-w-0 flex-1 truncate">{shortParty(t.party)}</span>
            <span className="tabular-nums font-medium">
              {t.leads}
              <span className="font-normal text-muted-foreground">/{total}</span>
            </span>
          </div>
          <div className="ml-5 mt-1 h-1 rounded-full bg-muted" aria-hidden>
            <div className="h-full rounded-full bg-foreground/60" style={{ width: `${(t.leads / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
