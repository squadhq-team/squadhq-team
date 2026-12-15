"use client";
/**
 * Hinweise auf der Startseite, die man wegklicken kann (gemerkt auf diesem Gerät):
 * - #74 (Nutzertest: Feld „Position“ gesucht): „Profil vervollständigen“, solange Position oder Rückennummer fehlen
 * - #75 (Nutzertest: Erinnerungen nicht bemerkt): beim ersten Start Push und E-Mail-Erinnerung anbieten
 */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { setEmailRemindersAction } from "@/app/actions";
import { ActionForm, SubmitButton } from "./SubmitButton";
import { PushToggle } from "./PushToggle";
import { BellIcon } from "./icons";
import { btn } from "./ui";

/** Liest, ob der Hinweis auf diesem Gerät schon geschlossen wurde. Bis das feststeht, wird nichts angezeigt. */
function useDismissed(storageKey: string) {
  const [dismissed, setDismissed] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(storageKey) === "1");
    } catch {
      setDismissed(false); // z. B. privater Modus ohne Speicher: Hinweis zeigen
    }
  }, [storageKey]);
  const dismiss = () => {
    try {
      localStorage.setItem(storageKey, "1");
    } catch {
      /* nicht speicherbar: nur für diesen Besuch schließen */
    }
    setDismissed(true);
  };
  return [dismissed, dismiss] as const;
}

export function ProfileHint({ userId, gaps }: { userId: string; gaps: string[] }) {
  const [dismissed, dismiss] = useDismissed(`squadhq.profilHinweis.${userId}`);
  if (gaps.length === 0 || dismissed !== false) return null;
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-brand-700/30">
      <Link href="/profil" className="min-w-0 flex-1">
        <span className="display block text-lg">Profil vervollständigen</span>
        <span className="block text-sm text-stone-600">
          {gaps.join(" und ")} {gaps.length === 1 ? "fehlt" : "fehlen"} noch. Trag sie im Profil ein, damit der Trainer
          dich aufstellen kann.
        </span>
      </Link>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <Link href="/profil" className={`${btn.small} bg-ink text-white`}>
          Zum Profil
        </Link>
        <button onClick={dismiss} className="text-xs text-stone-500 hover:underline">
          Später
        </button>
      </div>
    </div>
  );
}

export function ReminderOffer({
  userId,
  publicKey,
  emailAvailable,
  emailOn,
}: {
  userId: string;
  publicKey: string | null;
  /** E-Mail-Versand ist eingerichtet und das Konto hat eine Adresse */
  emailAvailable: boolean;
  emailOn: boolean;
}) {
  const [dismissed, dismiss] = useDismissed(`squadhq.erinnerungenAngeboten.${userId}`);
  if (dismissed === null) return null;
  // Nach „Fertig“ wie bisher: nur noch die kurze Push-Leiste, solange Push an diesem Gerät aus ist
  if (dismissed) return <PushToggle publicKey={publicKey} compact />;
  return (
    <section aria-labelledby="erinnerungen" className="space-y-3 rounded-2xl bg-ink p-4 text-white">
      <div className="flex items-start gap-3">
        <BellIcon className="h-7 w-7 shrink-0 text-accent" />
        <div>
          <h2 id="erinnerungen" className="display text-lg">
            Erinnerungen einrichten
          </h2>
          <p className="text-sm text-white/80">
            SquadHQ erinnert dich vor der Antwortfrist, wenn du noch nicht zu- oder abgesagt hast, und meldet neue
            Termine.
          </p>
        </div>
      </div>
      <Row title="Push aufs Handy" text="an diesem Gerät">
        <PushToggle publicKey={publicKey} inCard />
      </Row>
      {emailAvailable && (
        <Row
          title="E-Mail-Erinnerung"
          text={emailOn ? "ist an: Mail kurz vor der Frist, wenn du noch nicht geantwortet hast" : "ist aus"}
        >
          <ActionForm action={setEmailRemindersAction}>
            <input type="hidden" name="on" value={emailOn ? "0" : "1"} />
            <SubmitButton className={`${btn.small} bg-white/10 ring-1 ring-white/30 hover:bg-white/20`}>
              {emailOn ? "Ausschalten" : "Einschalten"}
            </SubmitButton>
          </ActionForm>
        </Row>
      )}
      <div className="flex items-center justify-between gap-2 pt-1">
        <p className="text-xs text-white/60">Später jederzeit im Profil änderbar.</p>
        <button onClick={dismiss} className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-ink">
          Fertig
        </button>
      </div>
    </section>
  );
}

function Row({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-white/10 p-3">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs text-white/70">{text}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}
