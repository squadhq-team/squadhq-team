import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { EVENT_TYPE_LABEL, formatDateTime } from "@/lib/format";
import { listSeasonGames } from "@/services/exportService";
import { Badge, Card, EmptyState, PageHeader, Stat } from "@/components/ui";

/**
 * #78 Saison-Übersicht (Wunsch aus dem Nutzertest): alle Spiele und Turniere der laufenden Saison auf einen Blick,
 * mit Gegner, Ort, Zusagen bzw. Anwesenheit. Zum Kalender-Export siehe „In meinen Kalender“.
 */
export default async function SeasonPage() {
  const user = await requireMember();
  const { season, games } = await listSeasonGames(user.teamId);
  const now = new Date();
  const played = games.filter((g) => !g.cancelledAt && g.startsAt <= now).length;
  const upcoming = games.filter((g) => !g.cancelledAt && g.startsAt > now).length;
  return (
    <>
      <PageHeader
        title={`Saison ${season.label}`}
        subtitle="Alle Spiele und Turniere vom 1. Juli bis 30. Juni"
        back={{ href: "/termine", label: "Termine" }}
      />
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Spiele gesamt" value={String(games.length)} />
        <Stat label="Gespielt" value={String(played)} />
        <Stat label="Kommend" value={String(upcoming)} />
      </div>
      <Card>
        {games.length === 0 && (
          <EmptyState>
            Noch keine Spiele in dieser Saison. Spiele lassen sich auch per Spielplan-Import anlegen.
          </EmptyState>
        )}
        <ul className="divide-y divide-stone-100">
          {games.map((g) => {
            const past = g.startsAt <= now;
            const attending = g.attendances.filter((a) => a.status === "ATTENDING").length;
            return (
              <li key={g.id}>
                <Link
                  href={`/termine/${g.id}`}
                  className="flex items-center justify-between gap-2 py-3 hover:bg-stone-50"
                >
                  <div className="min-w-0">
                    <p className={`truncate font-medium ${g.cancelledAt ? "line-through" : ""}`}>
                      {g.opponent ? `gegen ${g.opponent}` : g.title}
                    </p>
                    <p className="text-sm text-stone-500">
                      {formatDateTime(g.startsAt)}
                      {g.location ? ` · ${g.location}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap justify-end gap-1">
                    {g.type === "TOURNAMENT" && <Badge tone="violet">{EVENT_TYPE_LABEL[g.type]}</Badge>}
                    {g.cancelledAt ? (
                      <Badge tone="gray">Abgesagt</Badge>
                    ) : past ? (
                      <Badge tone="gray">Gespielt · {attending} dabei</Badge>
                    ) : (
                      <Badge tone="green">{attending} zugesagt</Badge>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </Card>
    </>
  );
}
