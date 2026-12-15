/**
 * 1-Klick-Rückmeldung zu einem Termin (REQ-ATT-01): Dabei, Fehle, Unsicher, Verletzt, optional mit Grund.
 * Mit memberId sagt ein Stellvertreter für ein anderes Mitglied zu oder ab.
 * #72: Grund-Feld über den Buttons und eigener Knopf „Grund speichern“, damit ein nachträglich getippter Grund nicht verloren geht.
 */
import { ActionForm, SubmitButton } from "./SubmitButton";
import { btn, inputClass } from "./ui";
import { respondAction } from "@/app/termine/actions";

const CHOICES = [
  { status: "ATTENDING", label: "Dabei", className: "bg-emerald-600 hover:bg-emerald-700" },
  { status: "EXCUSED", label: "Fehle", className: "bg-sky-600 hover:bg-sky-700" },
  { status: "UNSURE", label: "Unsicher", className: "bg-amber-500 hover:bg-amber-600" },
  { status: "INJURED", label: "Verletzt", className: "bg-violet-600 hover:bg-violet-700" },
] as const;

export function RespondForm({
  sessionId,
  memberId,
  current,
  note,
  showNote = true,
}: {
  sessionId: string;
  memberId?: string;
  current: string | null;
  note?: string | null;
  showNote?: boolean;
}) {
  const noteId = `grund-${sessionId}-${memberId ?? "ich"}`;
  return (
    <ActionForm action={respondAction} className="space-y-2">
      <input type="hidden" name="sessionId" value={sessionId} />
      {memberId && <input type="hidden" name="memberId" value={memberId} />}
      {/* #72 (Vortest P1): Grund-Feld steht VOR den Buttons, damit er mit „Fehle“ zusammen gespeichert wird */}
      {showNote && (
        <div className="space-y-1">
          <label htmlFor={noteId} className="block text-sm font-medium">
            Grund (optional)
          </label>
          <input
            id={noteId}
            name="note"
            defaultValue={note ?? ""}
            placeholder="z. B. Arbeit, krank, Urlaub"
            className={`${inputClass} py-2`}
          />
        </div>
      )}
      {current && <input type="hidden" name="current" value={current} />}
      <div className="grid grid-cols-4 gap-1.5 text-sm font-semibold text-white">
        {CHOICES.map((c) => (
          <SubmitButton
            key={c.status}
            name="status"
            value={c.status}
            current={current}
            className={`rounded-xl px-1 py-2.5 ${c.className}`}
          >
            {c.label}
          </SubmitButton>
        ))}
      </div>
      {showNote &&
        (current ? (
          // Wer schon geantwortet hat, ändert den Grund mit eigenem Knopf (Antwort bleibt gleich)
          <SubmitButton name="nurGrund" value="1" className={`w-full ${btn.secondary} py-2`}>
            Grund speichern
          </SubmitButton>
        ) : (
          <p className="text-xs text-stone-500">
            Erst den Grund eintippen, dann „Fehle“, „Unsicher“ oder „Verletzt“ wählen.
          </p>
        ))}
    </ActionForm>
  );
}
