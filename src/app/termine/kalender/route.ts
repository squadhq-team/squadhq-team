/**
 * #78 Kalender-Export (Wunsch aus dem Nutzertest): alle Termine als Kalenderdatei (.ics) für iPhone, Google, Outlook.
 * Mit ?id=… nur ein Termin („In meinen Kalender“ auf der Termin-Seite).
 */
import { requireMember } from "@/lib/auth";
import { calendarFile } from "@/services/exportService";

export async function GET(request: Request) {
  const user = await requireMember();
  const id = new URL(request.url).searchParams.get("id") ?? undefined;
  try {
    const ics = await calendarFile(user.teamId, user.team.name, id);
    return new Response(ics, {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="${id ? "squadhq-termin" : "squadhq-termine"}.ics"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return new Response(e instanceof Error ? e.message : "Fehler", { status: 404 });
  }
}
