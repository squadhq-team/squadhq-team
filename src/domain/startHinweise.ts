/**
 * Hinweise auf der Startseite aus Nutzertest und internem Vortest (P6, 08.12.2026). Reine Fachlogik, per Unit-Test prüfbar.
 * - #73 (Vortest P2): Begonnene Termine stehen nicht mehr unter „Als Nächstes“, sondern unter „Läuft gerade“.
 * - #74 (Nutzertest, Vortest P6): Hinweis „Profil vervollständigen“, solange Position oder Rückennummer fehlen.
 */
import { SQUAD_ROLES, type Role } from "./permissions";

/** Termin hat begonnen und ist nicht abgesagt: Anwesenheit eintragen statt zu- oder absagen. */
export function isRunning(event: { startsAt: Date; cancelledAt: Date | null }, now = new Date()): boolean {
  return !event.cancelledAt && event.startsAt <= now;
}

/** Teilt die kommenden Termine (inkl. der letzten 3 Stunden) in „Läuft gerade“ und „Als Nächstes“. */
export function splitRunning<T extends { startsAt: Date; cancelledAt: Date | null }>(
  events: T[],
  now = new Date(),
): { running: T[]; next: T[] } {
  return {
    running: events.filter((e) => isRunning(e, now)),
    next: events.filter((e) => !isRunning(e, now)),
  };
}

/** Was im Profil noch fehlt (nur für Mitglieder im Kader, Trainer und Eltern brauchen keine Position). */
export function profileGaps(user: { role: Role; position: string | null; shirtNumber: number | null }): string[] {
  if (!SQUAD_ROLES.includes(user.role)) return [];
  const gaps: string[] = [];
  if (!user.position?.trim()) gaps.push("Position");
  if (user.shirtNumber === null) gaps.push("Rückennummer");
  return gaps;
}
