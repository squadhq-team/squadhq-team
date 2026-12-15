"use client";
/** #78: Seite drucken oder im Druckdialog „Als PDF speichern“ wählen. */
import { btn } from "./ui";

export function PrintButton({ label = "Drucken / als PDF speichern" }: { label?: string }) {
  return (
    <button onClick={() => window.print()} className={`${btn.primary} print:hidden`}>
      {label}
    </button>
  );
}
