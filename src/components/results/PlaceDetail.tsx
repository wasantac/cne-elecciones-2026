import { useState } from "react";
import { BarChart3, Check, Link2, Table2 } from "lucide-react";
import type { Place } from "@/lib/types";
import { margin, shortParty } from "@/lib/analysis";
import { fmtDateTime, fmtInt, fmtPct, fmtPct1, fmtPp } from "@/lib/format";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { CandidateBar } from "./CandidateBar";

export function PlaceDetail({
  place,
  officeLabel,
  onClose,
}: {
  place: Place | undefined;
  officeLabel: string;
  onClose: () => void;
}) {
  const [view, setView] = useState<"barras" | "tabla">("barras");
  const [copied, setCopied] = useState(false);
  const m = place ? margin(place) : null;

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <Dialog open={Boolean(place)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        {place && (
          <>
            <DialogHeader>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {officeLabel} · {place.provinceName}
              </p>
              <DialogTitle className="text-2xl">{place.name}</DialogTitle>
              <DialogDescription>
                {place.hasData
                  ? `${fmtPct1(place.counted)} de actas escrutadas · actualizado ${fmtDateTime(place.updatedAt)}`
                  : "Aún no hay actas procesadas para esta dignidad."}
              </DialogDescription>
            </DialogHeader>

            {place.hasData && (
              <>
                <dl className="grid grid-cols-3 gap-2 rounded-lg bg-muted/50 p-3 text-center">
                  <div>
                    <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">Escrutado</dt>
                    <dd className="text-lg font-semibold tabular-nums">{fmtPct1(place.counted)}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">Ventaja</dt>
                    <dd className="text-lg font-semibold tabular-nums">{m !== null ? fmtPp(m) : "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">Candidatos</dt>
                    <dd className="text-lg font-semibold tabular-nums">{place.candidates.length}</dd>
                  </div>
                </dl>

                <div className="flex items-center justify-between gap-2">
                  <ToggleGroup
                    type="single"
                    variant="outline"
                    size="sm"
                    value={view}
                    onValueChange={(v) => v && setView(v as typeof view)}
                    aria-label="Vista"
                  >
                    <ToggleGroupItem value="barras" aria-label="Ver barras">
                      <BarChart3 /> Barras
                    </ToggleGroupItem>
                    <ToggleGroupItem value="tabla" aria-label="Ver tabla">
                      <Table2 /> Tabla
                    </ToggleGroupItem>
                  </ToggleGroup>
                  <Button variant="ghost" size="sm" onClick={share}>
                    {copied ? <Check /> : <Link2 />} {copied ? "Copiado" : "Compartir"}
                  </Button>
                </div>

                {view === "barras" ? (
                  <ol className="space-y-3.5">
                    {place.candidates.map((c, i) => (
                      <CandidateBar key={c.code} c={c} rank={i + 1} leading={i === 0} />
                    ))}
                  </ol>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-8">#</TableHead>
                        <TableHead>Candidato</TableHead>
                        <TableHead>Organización</TableHead>
                        <TableHead className="text-right">%</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {place.candidates.map((c, i) => (
                        <TableRow key={c.code}>
                          <TableCell className="tabular-nums text-muted-foreground">{i + 1}</TableCell>
                          <TableCell className="whitespace-normal font-medium">{c.fullName}</TableCell>
                          <TableCell className="whitespace-normal text-muted-foreground">
                            {shortParty(c.party)} <span className="text-xs">(L. {c.lists})</span>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {fmtPct(c.percent)}
                            {c.votes !== undefined && (
                              <div className="text-xs text-muted-foreground">{fmtInt(c.votes)}</div>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
                <p className="text-xs text-muted-foreground">
                  Porcentajes sobre votos válidos. Fuente: {place.source}. Resultados provisionales, no oficiales
                  hasta la proclamación del CNE.
                </p>
              </>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
