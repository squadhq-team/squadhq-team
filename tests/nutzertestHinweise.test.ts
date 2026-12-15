/**
 * Regressionstests zu den Verbesserungen aus Nutzertest und internem Vortest (P6, 08.12.2026):
 * #73 „Läuft gerade“ statt „Als Nächstes“ (Vortest P2), #74 Hinweis „Profil vervollständigen“,
 * P4 Treffen in Minuten und Frist bei kurzfristigen Terminen, P14 einheitliches Minuszeichen.
 * Die Oberfläche (#72, #75–#77) prüfen die Akzeptanztests AT-14 bis AT-18 (tests/e2e/akzeptanz.spec.ts).
 */
import { describe, expect, it } from "vitest";
import { isRunning, profileGaps, splitRunning } from "@/domain/startHinweise";
import { defaultResponseDeadline, meetingTimeFromMinutes } from "@/domain/termine";
import { formatEuro } from "@/lib/format";

const now = new Date("2026-12-15T18:30:00Z");
const termin = (id: string, minutenAbJetzt: number, abgesagt = false) => ({
  id,
  startsAt: new Date(now.getTime() + minutenAbJetzt * 60_000),
  cancelledAt: abgesagt ? new Date(now.getTime() - 86_400_000) : null,
});

describe("#73 Begonnene Termine stehen unter „Läuft gerade“ (Vortest P2)", () => {
  it("ein Training, das vor 30 Minuten begonnen hat, läuft gerade", () => {
    expect(isRunning(termin("a", -30), now)).toBe(true);
  });

  it("ein Termin, der genau jetzt beginnt, läuft schon", () => {
    expect(isRunning(termin("a", 0), now)).toBe(true);
  });

  it("ein kommender Termin läuft noch nicht", () => {
    expect(isRunning(termin("a", 10), now)).toBe(false);
  });

  it("ein abgesagter Termin läuft nie", () => {
    expect(isRunning(termin("a", -30, true), now)).toBe(false);
  });

  it("teilt die Liste und behält die Reihenfolge", () => {
    const { running, next } = splitRunning(
      [termin("lauf", -60), termin("abgesagt", -20, true), termin("morgen", 24 * 60), termin("gleich", 15)],
      now,
    );
    expect(running.map((e) => e.id)).toEqual(["lauf"]);
    expect(next.map((e) => e.id)).toEqual(["abgesagt", "morgen", "gleich"]);
  });
});

describe("#74 Hinweis „Profil vervollständigen“ (Nutzertest: Feld „Position“ gesucht)", () => {
  it("Spieler ohne Position und Rückennummer bekommt beide als Lücke", () => {
    expect(profileGaps({ role: "PLAYER", position: null, shirtNumber: null })).toEqual(["Position", "Rückennummer"]);
  });

  it("nur Leerzeichen als Position zählen als leer", () => {
    expect(profileGaps({ role: "CASHIER", position: "  ", shirtNumber: 7 })).toEqual(["Position"]);
  });

  it("vollständiges Profil: kein Hinweis", () => {
    expect(profileGaps({ role: "PLAYER", position: "Abwehr", shirtNumber: 4 })).toEqual([]);
  });

  it("Trainer und Eltern brauchen keine Position", () => {
    expect(profileGaps({ role: "TRAINER", position: null, shirtNumber: null })).toEqual([]);
    expect(profileGaps({ role: "GUARDIAN", position: null, shirtNumber: null })).toEqual([]);
  });
});

describe("P4 (Vortest): Treffen in Minuten, Frist bei kurzfristigen Terminen", () => {
  it("Treffen 15 Minuten vorher", () => {
    expect(meetingTimeFromMinutes(new Date("2026-12-15T18:00:00Z"), 15)).toEqual(new Date("2026-12-15T17:45:00Z"));
  });

  it("leer oder 0 = kein Treffen", () => {
    expect(meetingTimeFromMinutes(now, undefined)).toBeNull();
    expect(meetingTimeFromMinutes(now, 0)).toBeNull();
  });

  it("negative oder unsinnige Minuten werden abgelehnt", () => {
    expect(() => meetingTimeFromMinutes(now, -5)).toThrow();
    expect(() => meetingTimeFromMinutes(now, 2.5)).toThrow();
    expect(() => meetingTimeFromMinutes(now, Number.NaN)).toThrow();
  });

  it("Frist ohne Eingabe: 3 Stunden vor Beginn", () => {
    const beginn = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    expect(defaultResponseDeadline(beginn, now)).toEqual(new Date(beginn.getTime() - 3 * 60 * 60 * 1000));
  });

  it("kurzfristiger Termin (in 1 Stunde): Frist ist der Beginn, nicht schon abgelaufen", () => {
    const beginn = new Date(now.getTime() + 60 * 60 * 1000);
    expect(defaultResponseDeadline(beginn, now)).toEqual(beginn);
  });
});

describe("P14 (Vortest): einheitliches Minuszeichen", () => {
  it("negative Beträge mit „−“, positive unverändert", () => {
    expect(formatEuro(-1800)).toMatch(/^−18,00\s€$/);
    expect(formatEuro(2500)).toMatch(/^25,00\s€$/);
  });
});
