import { requireMember } from "@/lib/auth";
import { PENALTY_LABEL, entryTitle, formatEuro } from "@/lib/format";
import { getTeamCash } from "@/services/paymentService";
import { PageHeader } from "@/components/ui";
import { PrintButton } from "@/components/PrintButton";

const day = new Intl.DateTimeFormat("de-DE", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Europe/Berlin",
});

/**
 * #78 Kasse als PDF (Wunsch aus dem Nutzertest): Kassenbericht zum Drucken oder „Als PDF speichern“.
 * Kopfzeile und Navigation der App werden beim Drucken ausgeblendet.
 */
export default async function CashReportPage() {
  const user = await requireMember("kasse.ansehen");
  const cash = await getTeamCash(user.teamId);
  const transactions = cash.transactions.filter((t) => !t.cancelledAt);
  return (
    <>
      <PageHeader
        title="Kassenbericht"
        subtitle={`${user.team.name} · Stand ${day.format(new Date())}`}
        back={{ href: "/kasse", label: "Kasse" }}
      />
      <PrintButton />

      <section className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        <Kpi label="Kassenstand" value={formatEuro(cash.balanceCents)} />
        <Kpi label="Offen" value={formatEuro(cash.openCents)} />
        <Kpi label="Strafen & Beiträge bezahlt" value={formatEuro(cash.paidCents)} />
        <Kpi
          label="Einnahmen / Ausgaben"
          value={`${formatEuro(cash.incomeCents)} / ${formatEuro(cash.expenseCents)}`}
        />
      </section>

      <Table
        title="Offen je Mitglied"
        head={["Mitglied", "Offen"]}
        rows={cash.balances.map((b) => [b.name, formatEuro(b.saldoCents)])}
        empty="Niemand hat offene Beträge."
      />
      <Table
        title="Offene Forderungen"
        head={["Mitglied", "Bezeichnung", "Fällig", "Offen", "Status"]}
        rows={cash.open.map((e) => [
          e.player.name,
          entryTitle(e),
          e.dueDate ? day.format(e.dueDate) : "",
          formatEuro(e.openCents),
          PENALTY_LABEL[e.status],
        ])}
        empty="Keine offenen Forderungen."
      />
      <Table
        title="Kassenbuch"
        head={["Datum", "Wofür", "Betrag"]}
        rows={transactions.map((t) => [
          day.format(t.bookedAt),
          t.description,
          formatEuro(t.direction === "INCOME" ? t.amountCents : -t.amountCents),
        ])}
        empty="Keine Einnahmen oder Ausgaben."
      />
      <Table
        title="Bezahlte Forderungen"
        head={["Mitglied", "Bezeichnung", "Betrag", "Status"]}
        rows={cash.paid
          .filter((e) => e.status !== "CANCELLED")
          .map((e) => [e.player.name, entryTitle(e), formatEuro(e.paidCents), PENALTY_LABEL[e.status]])}
        empty="Noch nichts bezahlt."
      />
    </>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white p-3 ring-1 ring-stone-200">
      <p className="text-xs text-stone-500">{label}</p>
      <p className="font-bold">{value}</p>
    </div>
  );
}

function Table({ title, head, rows, empty }: { title: string; head: string[]; rows: string[][]; empty: string }) {
  return (
    <section className="break-inside-avoid-page rounded-2xl bg-white p-4 ring-1 ring-stone-200">
      <h2 className="display mb-2 text-lg">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-stone-500">{empty}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-300">
                {head.map((h) => (
                  <th key={h} className="py-1.5 pr-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b border-stone-100">
                  {r.map((c, j) => (
                    <td key={j} className="py-1.5 pr-3 align-top">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
