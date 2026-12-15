/**
 * Regeln beim Anlegen eines Termins (P4 aus dem internen Vortest, 08.12.2026). Reine Fachlogik, per Unit-Test prüfbar.
 * - Treffen wird als „Minuten vor Beginn“ angegeben statt nochmal mit Datum und Uhrzeit.
 * - Rückmeldefrist ohne Eingabe: 3 Stunden vor Beginn. Liegt das schon in der Vergangenheit (kurzfristiger Termin),
 *   gilt der Beginn als Frist, damit niemand gleich „Frist abgelaufen“ sieht.
 */

/** Standard-Frist: so viele Stunden vor Beginn */
export const DEFAULT_DEADLINE_HOURS = 3;

export function defaultResponseDeadline(startsAt: Date, now: Date = new Date()): Date {
  const deadline = new Date(startsAt.getTime() - DEFAULT_DEADLINE_HOURS * 60 * 60 * 1000);
  return deadline < now ? startsAt : deadline;
}

/** Treffzeit aus „Minuten vorher“; 0 oder leer = kein Treffen. Wirft bei unsinnigen Angaben. */
export function meetingTimeFromMinutes(startsAt: Date, minutes: number | undefined): Date | null {
  if (minutes === undefined || minutes === 0) return null;
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 24 * 60)
    throw new Error("Treffen: bitte 0 bis 1440 Minuten vor Beginn angeben.");
  return new Date(startsAt.getTime() - minutes * 60 * 1000);
}
