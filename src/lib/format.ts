const pct = new Intl.NumberFormat("es-EC", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct1 = new Intl.NumberFormat("es-EC", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const int = new Intl.NumberFormat("es-EC");
const time = new Intl.DateTimeFormat("es-EC", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Guayaquil",
});
const dateTime = new Intl.DateTimeFormat("es-EC", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Guayaquil",
});

export const fmtPct = (n: number) => `${pct.format(n)} %`;
export const fmtPct1 = (n: number) => `${pct1.format(n)} %`;
export const fmtPp = (n: number) => `${pct.format(n)} pp`;
export const fmtInt = (n: number) => int.format(n);
export const fmtTime = (iso: string | null | undefined) => (iso ? time.format(new Date(iso)) : "—");
export const fmtDateTime = (iso: string | null | undefined) => (iso ? dateTime.format(new Date(iso)) : "—");

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}
