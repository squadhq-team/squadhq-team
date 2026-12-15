/**
 * Unit-Tests zu #78 (Wünsche aus dem Nutzertest): Kalender-Export (.ics), Kasse als Excel (CSV), Saison-Grenzen.
 */
import { describe, expect, it } from "vitest";
import { centsForExcel, escapeIcsText, seasonOf, toCsv, toIcs } from "@/domain/export";

const termin = {
  id: "t1",
  title: "Punktspiel",
  opponent: "TSV Altenholz",
  startsAt: new Date("2026-12-13T14:00:00Z"),
  location: "Sportplatz, Kunstrasen",
  meetingPoint: "Kabine 2",
  meetingAt: new Date("2026-12-13T12:45:00Z"),
  notes: "Weiße Stutzen; schwarze Hosen",
  cancelledAt: null,
  typeLabel: "Spiel",
};
const optionen = {
  calendarName: "SquadHQ SV Test",
  appUrl: "https://squadhq.example",
  now: new Date("2026-12-01T10:00:00Z"),
  formatTime: () => "13:45",
};

describe("#78 Kalender-Export (iCalendar)", () => {
  const ics = toIcs([termin], optionen);
  const zeilen = ics.split("\r\n");

  it("enthält Kalender und Termin mit Beginn in UTC, Ende 2 Stunden später", () => {
    expect(zeilen[0]).toBe("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART:20261213T140000Z");
    expect(ics).toContain("DTEND:20261213T160000Z");
    expect(ics).toContain("UID:t1@squadhq");
    expect(ics).toContain("SUMMARY:Punktspiel – TSV Altenholz");
    expect(ics.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
  });

  it("maskiert Komma, Semikolon und Zeilenumbruch", () => {
    expect(ics).toContain("LOCATION:Sportplatz\\, Kunstrasen");
    expect(escapeIcsText("a;b\nc\\d")).toBe(String.raw`a\;b\nc\\d`);
  });

  it("Beschreibung nennt Treffen, Treffpunkt und den Link zum Zusagen", () => {
    const entfaltet = ics.replace(/\r\n /g, "");
    expect(entfaltet).toContain("Treffen 13:45 Uhr");
    expect(entfaltet).toContain("Treffpunkt: Kabine 2");
    expect(entfaltet).toContain("https://squadhq.example/termine/t1");
  });

  it("keine Zeile ist länger als 75 Zeichen", () => {
    expect(Math.max(...zeilen.map((z) => z.length))).toBeLessThanOrEqual(75);
  });

  it("abgesagte Termine stehen als abgesagt im Kalender", () => {
    const abgesagt = toIcs([{ ...termin, cancelledAt: new Date() }], optionen);
    expect(abgesagt).toContain("STATUS:CANCELLED");
    expect(abgesagt).toContain("SUMMARY:ABGESAGT: Punktspiel");
  });
});

describe("#78 Kasse als Excel (CSV)", () => {
  it("Semikolon, BOM für Umlaute, Beträge mit Komma", () => {
    const csv = toCsv(["Mitglied", "Betrag in €"], [["Jörg Müller", centsForExcel(1250)]]);
    expect(csv.startsWith("﻿Mitglied;Betrag in €\r\n")).toBe(true);
    expect(csv).toContain("Jörg Müller;12,50");
  });

  it("Text mit Semikolon oder Anführungszeichen wird eingeschlossen", () => {
    expect(toCsv(["A"], [['Bälle; "neu"']])).toContain('"Bälle; ""neu"""');
  });

  it("Formeln werden nicht ausgeführt, negative Beträge bleiben Zahlen", () => {
    const csv = toCsv(["A", "B"], [["=SUMME(A1)", centsForExcel(-1800)]]);
    expect(csv).toContain("'=SUMME(A1);-18,00");
  });
});

describe("#78 Saison-Übersicht: Saison vom 1. Juli bis 30. Juni", () => {
  it("Dezember 2026 gehört zur Saison 2026/27", () => {
    expect(seasonOf(new Date("2026-12-15T12:00:00Z")).label).toBe("2026/27");
  });

  it("30. Juni 23:30 deutscher Zeit gehört noch zur alten Saison, 1. Juli 00:30 zur neuen", () => {
    expect(seasonOf(new Date("2027-06-30T21:30:00Z")).label).toBe("2026/27");
    expect(seasonOf(new Date("2027-06-30T22:30:00Z")).label).toBe("2027/28");
  });

  it("Grenzen: 1. Juli 00:00 deutscher Zeit (Sommerzeit)", () => {
    const s = seasonOf(new Date("2026-12-15T12:00:00Z"));
    expect(s.start.toISOString()).toBe("2026-06-30T22:00:00.000Z");
    expect(s.end.toISOString()).toBe("2027-06-30T22:00:00.000Z");
  });
});
