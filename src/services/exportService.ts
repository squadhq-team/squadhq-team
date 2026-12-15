/**
 * ExportService (#78, Wünsche aus dem Nutzertest): Termine als Kalenderdatei, Kasse als Excel-Datei (CSV),
 * Saison-Übersicht aller Spiele. Alles nur innerhalb eines Teams (teamId).
 */
import { prisma } from "@/lib/db";
import { EVENT_TYPE_LABEL, PENALTY_LABEL, entryTitle, formatTime } from "@/lib/format";
import { centsForExcel, seasonOf, toCsv, toIcs } from "@/domain/export";
import { getTeamCash } from "./paymentService";
import { appUrl } from "./mailService";

export { seasonOf } from "@/domain/export";

/** Wie weit zurück der Kalender-Export reicht (vergangene Termine bleiben kurz im Kalender sichtbar) */
const CALENDAR_PAST_DAYS = 30;

/** Kalenderdatei: alle kommenden Termine (und die letzten 30 Tage) oder nur ein Termin. */
export async function calendarFile(teamId: string, teamName: string, sessionId?: string) {
  const sessions = await prisma.trainingSession.findMany({
    where: sessionId
      ? { teamId, id: sessionId }
      : { teamId, startsAt: { gte: new Date(Date.now() - CALENDAR_PAST_DAYS * 24 * 60 * 60 * 1000) } },
    orderBy: { startsAt: "asc" },
  });
  if (sessionId && sessions.length === 0) throw new Error("Diesen Termin gibt es in deinem Team nicht.");
  return toIcs(
    sessions.map((s) => ({ ...s, typeLabel: EVENT_TYPE_LABEL[s.type] })),
    { calendarName: `SquadHQ ${teamName}`, appUrl: appUrl(), formatTime },
  );
}

const KIND_LABEL = { PENALTY: "Strafe", LATE_FEE: "Mahngebühr", FEE: "Beitrag" } as const;
const dateDe = new Intl.DateTimeFormat("de-DE", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Europe/Berlin",
});
const fmt = (d: Date | null | undefined) => (d ? dateDe.format(d) : "");

/** Kasse als Excel-Datei: alle Forderungen (offen und bezahlt) oder das Kassenbuch. */
export async function cashCsv(teamId: string, kind: "forderungen" | "kassenbuch") {
  const cash = await getTeamCash(teamId);
  if (kind === "kassenbuch") {
    return toCsv(
      ["Datum", "Art", "Wofür", "Betrag in €", "Gebucht von", "Storniert"],
      cash.transactions.map((t) => [
        fmt(t.bookedAt),
        t.direction === "INCOME" ? "Einnahme" : "Ausgabe",
        t.description,
        centsForExcel(t.direction === "INCOME" ? t.amountCents : -t.amountCents),
        t.createdBy.name,
        t.cancelledAt ? fmt(t.cancelledAt) : "",
      ]),
    );
  }
  const rows = [...cash.open, ...cash.paid].map((e) => [
    e.player.name,
    KIND_LABEL[e.kind],
    entryTitle(e),
    e.session ? `${e.session.title} ${fmt(e.session.startsAt)}` : "",
    centsForExcel(e.amountCents),
    centsForExcel(e.paidCents),
    centsForExcel(e.amountCents - e.paidCents),
    PENALTY_LABEL[e.status],
    fmt(e.dueDate),
  ]);
  return toCsv(
    ["Mitglied", "Art", "Bezeichnung", "Termin", "Betrag in €", "Bezahlt in €", "Offen in €", "Status", "Fällig am"],
    rows,
  );
}

/** Saison-Übersicht: alle Spiele und Turniere der laufenden Saison (1. Juli bis 30. Juni) mit Zusagen. */
export async function listSeasonGames(teamId: string, now: Date = new Date()) {
  const season = seasonOf(now);
  const games = await prisma.trainingSession.findMany({
    where: { teamId, type: { in: ["GAME", "TOURNAMENT"] }, startsAt: { gte: season.start, lt: season.end } },
    include: { attendances: true },
    orderBy: { startsAt: "asc" },
  });
  return { season, games };
}
