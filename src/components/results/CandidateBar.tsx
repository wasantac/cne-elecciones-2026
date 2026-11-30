import type { Candidate } from "@/lib/types";
import { shortParty } from "@/lib/analysis";
import { fmtInt, fmtPct } from "@/lib/format";
import { cn } from "@/lib/utils";

/** One ranked row: name + party in text inks, a thin bar in party colour, value right-aligned. */
export function CandidateBar({
  c,
  rank,
  leading,
  compact = false,
}: {
  c: Candidate;
  rank: number;
  leading?: boolean;
  compact?: boolean;
}) {
  return (
    <li className="group/row">
      <div className="flex items-baseline gap-2">
        <span className="w-4 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{rank}</span>
        <div className="min-w-0 flex-1">
          <div className={cn("truncate leading-tight", leading ? "font-semibold" : "font-medium", compact && "text-sm")}>
            {c.name}
          </div>
          <div className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
            <span className="size-2 shrink-0 rounded-full" style={{ background: c.color }} aria-hidden />
            <span className="truncate">{shortParty(c.party)}</span>
            <span className="shrink-0">· Lista {c.lists}</span>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className={cn("tabular-nums", leading ? "text-base font-semibold" : "text-sm font-medium")}>
            {fmtPct(c.percent)}
          </div>
          {c.votes !== undefined && (
            <div className="text-[11px] tabular-nums text-muted-foreground">{fmtInt(c.votes)} votos</div>
          )}
        </div>
      </div>
      <div className="ml-6 mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div
          className="h-full rounded-full transition-[width] duration-700 ease-out"
          style={{ width: `${Math.max(0.5, Math.min(100, c.percent))}%`, background: c.color }}
        />
      </div>
    </li>
  );
}
