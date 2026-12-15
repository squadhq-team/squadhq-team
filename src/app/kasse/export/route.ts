/**
 * #78 Kasse als Excel (Wunsch aus dem Nutzertest): Forderungen oder Kassenbuch als CSV-Datei, die Excel direkt öffnet.
 * Nur wer die ganze Kasse sehen darf (Trainer, Kassenwart).
 */
import { requireMember } from "@/lib/auth";
import { cashCsv } from "@/services/exportService";

export async function GET(request: Request) {
  const user = await requireMember("kasse.ansehen");
  const kind = new URL(request.url).searchParams.get("art") === "kassenbuch" ? "kassenbuch" : "forderungen";
  const csv = await cashCsv(user.teamId, kind);
  const day = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="squadhq-${kind}-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
