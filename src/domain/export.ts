/**
 * #78 Wünsche aus dem Nutzertest (08.12.2026): Kalender-Export, Kasse als Excel, Saison-Übersicht.
 * Reine Funktionen ohne Datenbank, damit sie per Unit-Test prüfbar sind.
 */

// ---------------------------------------------------------------------------------------------------------------
// Kalender (iCalendar, RFC 5545): Datei, die Handy-Kalender (iPhone, Google, Outlook) importieren
// ---------------------------------------------------------------------------------------------------------------

export interface CalendarEvent {
  id: string;
  title: string;
  opponent: string | null;
  startsAt: Date;
  location: string | null;
  meetingPoint: string | null;
  meetingAt: Date | null;
  notes: string | null;
  cancelledAt: Date | null;
  /** z. B. „Training“, „Spiel“ */
  typeLabel: string;
}

/** Dauer im Kalender, weil Termine in SquadHQ kein Ende haben */
export const CALENDAR_DURATION_MINUTES = 120;

const icsDate = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");

/** Sonderzeichen nach RFC 5545 maskieren */
export function escapeIcsText(v: string): string {
  return v.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Lange Zeilen falten (höchstens 75 Zeichen, Fortsetzung mit Leerzeichen) */
function fold(line: string): string {
  const parts: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    parts.push(rest.slice(0, 74));
    rest = ` ${rest.slice(74)}`;
  }
  parts.push(rest);
  return parts.join("\r\n");
}

export function toIcs(
  events: CalendarEvent[],
  options: { calendarName: string; appUrl: string; now?: Date; formatTime: (d: Date) => string },
): string {
  const stamp = icsDate(options.now ?? new Date());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SquadHQ//Termine//DE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(options.calendarName)}`,
  ];
  for (const e of events) {
    const end = new Date(e.startsAt.getTime() + CALENDAR_DURATION_MINUTES * 60 * 1000);
    const info = [
      e.typeLabel,
      e.meetingAt ? `Treffen ${options.formatTime(e.meetingAt)} Uhr` : null,
      e.meetingPoint ? `Treffpunkt: ${e.meetingPoint}` : null,
      e.notes,
      `Zu- und absagen: ${options.appUrl}/termine/${e.id}`,
    ].filter(Boolean);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.id}@squadhq`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${icsDate(e.startsAt)}`,
      `DTEND:${icsDate(end)}`,
      `SUMMARY:${escapeIcsText(`${e.cancelledAt ? "ABGESAGT: " : ""}${e.title}${e.opponent ? ` – ${e.opponent}` : ""}`)}`,
      ...(e.location ? [`LOCATION:${escapeIcsText(e.location)}`] : []),
      `DESCRIPTION:${escapeIcsText(info.join("\n"))}`,
      `URL:${options.appUrl}/termine/${e.id}`,
      `STATUS:${e.cancelledAt ? "CANCELLED" : "CONFIRMED"}`,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return `${lines.map(fold).join("\r\n")}\r\n`;
}

// ---------------------------------------------------------------------------------------------------------------
// Excel: CSV mit Semikolon und BOM, so öffnet Excel in Deutschland Umlaute und Spalten richtig
// ---------------------------------------------------------------------------------------------------------------

/** Betrag für Excel: „12,50“ (ohne €-Zeichen, damit Excel damit rechnen kann) */
export const centsForExcel = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");

function csvCell(v: string | number | null | undefined): string {
  let s = v === null || v === undefined ? "" : String(v);
  // Schutz vor Formel-Einschleusung: Text, der mit =, +, -, @ beginnt, führt Excel sonst als Formel aus
  if (/^[=+\-@]/.test(s) && !/^-?\d+(,\d+)?$/.test(s)) s = `'${s}`;
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(header: string[], rows: (string | number | null | undefined)[][]): string {
  return `\uFEFF${[header, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n")}\r\n`;
}

// ---------------------------------------------------------------------------------------------------------------
// Saison: Fußball-Saison läuft vom 1. Juli bis 30. Juni (z. B. „2026/27“)
// ---------------------------------------------------------------------------------------------------------------

export function seasonOf(date: Date): { label: string; start: Date; end: Date } {
  // Monat in deutscher Zeit; die Grenze 1. Juli 00:00 liegt in der Sommerzeit (UTC+2)
  const berlin = new Date(date.getTime() + 2 * 60 * 60 * 1000);
  const year = berlin.getUTCMonth() >= 6 ? berlin.getUTCFullYear() : berlin.getUTCFullYear() - 1;
  return {
    label: `${year}/${String((year + 1) % 100).padStart(2, "0")}`,
    start: new Date(Date.UTC(year, 6, 1) - 2 * 60 * 60 * 1000),
    end: new Date(Date.UTC(year + 1, 6, 1) - 2 * 60 * 60 * 1000),
  };
}
