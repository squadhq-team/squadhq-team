/**
 * #73 (interner Vortest, Problem P2): Termine, die schon begonnen haben, stehen in einem eigenen Abschnitt
 * „Läuft gerade“ statt unter „Als Nächstes“. Wer die Anwesenheit bestätigen darf, kommt mit einem Klick dorthin.
 */
import Link from "next/link";
import { EVENT_TYPE_LABEL, formatTime } from "@/lib/format";
import { ButtonLink } from "./ui";

type RunningEvent = {
  id: string;
  type: keyof typeof EVENT_TYPE_LABEL;
  title: string;
  opponent: string | null;
  startsAt: Date;
  location: string | null;
};

export function RunningEvents({ events, canConfirm }: { events: RunningEvent[]; canConfirm: boolean }) {
  if (events.length === 0) return null;
  return (
    <section aria-labelledby="laeuft-gerade" className="space-y-3 rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-700/20">
      <h2 id="laeuft-gerade" className="display flex items-center gap-2 text-xl">
        <span aria-hidden className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-600" />
        {canConfirm ? "Läuft gerade: Anwesenheit eintragen" : "Läuft gerade"}
      </h2>
      <ul className="space-y-2">
        {events.map((e) => (
          <li key={e.id} className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-black/5">
            <Link href={`/termine/${e.id}`} className="block hover:underline">
              <span className="block font-semibold">
                {e.title}
                {e.opponent ? ` – ${e.opponent}` : ""}
              </span>
              <span className="block text-sm text-stone-500">
                {EVENT_TYPE_LABEL[e.type]} · seit {formatTime(e.startsAt)} Uhr{e.location ? ` · ${e.location}` : ""}
              </span>
            </Link>
            {canConfirm && (
              <ButtonLink href={`/termine/${e.id}#anwesenheit`} className="mt-2 w-full">
                Anwesenheit eintragen
              </ButtonLink>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
