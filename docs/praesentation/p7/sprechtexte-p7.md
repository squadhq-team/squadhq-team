# Sprechtexte P7 – Abschluss & Übergabe (16.12.2026)
Sprechtexte pro Folie, sachlich mit „Sie“. Dieselben Texte stehen in den Notizen der PowerPoint.

## Folie 1: Titel

Guten Tag. Wir stellen Ihnen heute zum Abschluss SquadHQ vor, unsere Web-App für Amateur-Fußballteams mit Terminen, Zusagen, Strafenkatalog und Teamkasse.

Das Wichtigste vorweg: SquadHQ ist fertig und läuft online. Alle sechs MVPs und alle geplanten Features sind umgesetzt, auch alle Wünsche aus dem Nutzertest, 189 automatisierte Tests sind grün, und im Nutzertest mit sieben Personen aus dem TSV Kronshagen hat die App einen SUS-Wert von 88,9 erreicht.

Zum Ablauf: Zuerst vergleichen wir geplant und erreicht und zeigen, was wir seit P6 umgesetzt haben. Dann stellen wir die finale Software vor, und jede Person aus unserem Team zeigt live eine Rolle. Danach diskutieren wir die Qualität anhand der Testergebnisse, fassen das Kundenfeedback zusammen, reflektieren das Projekt und zeigen zum Schluss, was wir abgeben.

## Folie 2: Geplant vs. erreicht seit P6

Links sehen Sie, was wir uns in P6 für die Zeit bis zur Abgabe vorgenommen hatten.

Wir haben alles noch einmal überprüft, also Funktionen, Tests und Dokumentation, und die Hinweise aus dem Nutzertest umgesetzt. Den geplanten zweiten Test mit der Mannschaft haben wir bis heute noch nicht durchgeführt. Die Änderungen sind deshalb automatisiert getestet, aber noch nicht mit echten Nutzern nachgeprüft. Die finale Abgabe ist vorbereitet.

Rechts das Ergebnis: Wir haben alle Hinweise umgesetzt, sechs Verbesserungen aus dem Nutzertest und zehn kleinere Punkte aus unserem Vortest, jeweils mit eigenem Issue und Regressionstest. Außerdem haben wir die Funktionen eingebaut, die sich die Testpersonen gewünscht haben: den Kalender-Export, die Kasse als Excel und PDF und eine Saison-Übersicht. Alle 189 automatisierten Tests sind grün.

## Folie 3: Umgesetzt seit P6

Hier sehen Sie, was wir seit P6 umgesetzt haben. Wir haben dabei nichts verschoben, sondern alle Hinweise und Wünsche aus dem Nutzertest und aus unserem internen Vortest eingebaut.

Links die Verbesserungen. Der Trainer sieht ein laufendes Training jetzt ganz oben auf der Startseite mit dem Knopf „Anwesenheit eintragen“. Das Feld für den Grund bei der Absage steht vor den Buttons, mit einem eigenen Knopf zum Speichern, sodass der Grund nicht mehr verloren gehen kann. Und die Teilzahlung ist in der Kasse ein eigener Knopf und nicht mehr unter „Mehr“ versteckt.

Rechts die neuen Funktionen, die sich die Testpersonen gewünscht haben: Termine lassen sich als Kalenderdatei in den eigenen Kalender übernehmen, die Saison-Übersicht zeigt alle Spiele und Turniere der Saison mit den Zusagen, und die Kasse lässt sich als Excel-Datei und als PDF-Bericht exportieren.

Außerdem gibt es einen Hinweis auf ein unvollständiges Profil, das Angebot für Erinnerungen beim ersten Start und eine Rückfrage, bevor ein neuer Team-Code erzeugt wird. Dazu kommen zehn kleinere Punkte aus dem Vortest, zum Beispiel Bestätigungsmeldungen nach dem Verbuchen, „Treffen … Minuten vorher“ beim Anlegen eines Termins und beschriftete Zähler.

Jede Änderung hat ein eigenes Issue und einen Regressionstest.

## Folie 4: Finale Software und Live-Demo

Jetzt zur finalen Software.

Links sehen Sie den Aufbau als vereinfachtes Schichtendiagramm. Oben die Oberfläche mit Startseite, Terminen, Kasse, Team und Chat. Darunter die Anwendungsschicht, die Eingaben verarbeitet und bei jeder Aktion die Rechte prüft. Die Services erledigen die Abläufe, also Zusagen, Strafen, Kasse und Protokoll. Die Fachlogik enthält die Regeln: wer was darf, den Strafenkatalog und die Statistik. Ganz unten der Datenzugriff über Prisma auf eine PostgreSQL-Datenbank bei Supabase.

Die App läuft online unter squadhq-omega.vercel.app, auf dem Handy und auf dem Laptop. Alle sechs MVPs und alle geplanten Features sind umgesetzt. Das zeigen wir Ihnen jetzt live: Jede Person aus unserem Team zeigt eine Rolle.

[Station 1, Spieler, auf dem Handy:] Der Spieler sagt auf der Startseite für das nächste Training ab und trägt einen Grund ein. Danach sieht er sein Kassenkonto und kann offene Beträge direkt per PayPal bezahlen.

[Station 2, Trainer, auf dem Handy:] Das Training hat begonnen. Der Trainer sieht oben „Läuft gerade: Anwesenheit eintragen“, bestätigt, wer da ist, und setzt einen fehlenden Spieler auf unentschuldigt. Die App schlägt automatisch 20 Euro nach Position 8 des Strafenkatalogs vor. Die Strafe gilt erst, wenn der Trainer sie freigibt.

[Station 3, Kassenwart, am Laptop:] Der Kassenwart sieht die neue Forderung in der Kasse und verbucht eine Teilzahlung in bar. Der Rest bleibt offen. Danach exportiert er die Kasse als PDF-Bericht.

[Station 4, Protokoll:] Im Protokoll steht jeder dieser Schritte mit Uhrzeit, Person, altem und neuem Status. Ändern oder löschen lässt sich ein Eintrag nicht, auch nicht direkt in der Datenbank.

[Station 5, Saison und Statistik:] Zum Schluss die Saison-Übersicht mit allen Spielen, der Export der Termine in den eigenen Kalender und die Statistik mit Beteiligung und Leistungsbewertung.

Damit haben Sie alle sechs MVPs und die wichtigsten Features live gesehen.

## Folie 5: Qualität: automatisierte Tests

Jetzt zur Qualität, zuerst zu den automatisierten Tests.

Wir testen auf drei Ebenen. 138 Unit-Tests prüfen jede Fachregel einzeln, zum Beispiel Strafbeträge, Fristen und Rechte. 31 Komponententests prüfen ganze Abläufe gegen eine echte Datenbank, auch den Schutz des Protokolls gegen Änderungen. Und 20 Akzeptanztests klicken die Kernabläufe aus Sicht der Nutzer im Browser in der Handy-Ansicht durch. Zusammen sind das 189 Tests, und alle 189 sind bestanden.

Rechts sehen Sie, wie die Tests im Projekt mitgewachsen sind: von 25 zu P3 auf 189 heute. Jeder Lauf war grün. Getestet wird immer gegen leere Testdatenbanken und nie gegen die Live-Daten.

Bei jedem Pull Request prüft die CI zusätzlich Lint, Formatierung, Typen und den Build. Alle Testfälle stehen mit Eingabe und erwartetem Ergebnis im Testfallkatalog, die Ergebnisse je Präsentation im Testbericht.

## Folie 6: Qualität: Nutzertest, Defekte und Grenzen

Neben den automatisierten Tests zeigen wir die Qualität aus Sicht der Nutzer und anhand der Defekte.

Links der Nutzertest vom 8. Dezember mit sieben Personen aus dem TSV Kronshagen. Der SUS-Wert liegt im Mittel bei 88,9, das gilt als „sehr gut“. Alle 54 Aufgaben wurden gelöst, ohne Hilfe und in der Zielzeit. Die zwei Fehler betrafen beide das Profil. Dafür gibt es jetzt den Hinweis auf der Startseite.

In der Mitte die Defekte. Wir haben im Projekt vier Defekte gefunden und alle vier behoben, jeweils mit eigenem Issue und einem Regressionstest, der ohne die Behebung fehlschlägt.

Rechts die bekannten Grenzen, denn eine fundierte Qualitätsdiskussion gehört auch dazu. Die Verbesserungen und neuen Funktionen sind automatisiert getestet, aber noch nicht mit echten Nutzern nachgetestet. Den Kalender gibt es als Datei zum Übernehmen, aber noch nicht als Abo, das sich selbst aktualisiert. Push-Nachrichten funktionieren auf dem iPhone erst, wenn die App zum Home-Bildschirm hinzugefügt wurde. Das ist eine Vorgabe von Apple. Und das Deployment auf den Server lösen wir noch von Hand aus. Eine Anleitung für das automatische Deployment liegt in der Dokumentation.

Zur Einordnung der Nutzertest-Werte: Sie stammen unverändert aus den Bögen. Einige Uhrzeiten im Protokoll passen nicht zur Reihenfolge der Phasen. Das haben wir in der Auswertung dokumentiert.

## Folie 7: Kundenfeedback

Hier fassen wir das Kundenfeedback über das ganze Projekt zusammen, jeweils mit wer, wie, Ergebnis und Konsequenz.

Am Anfang standen die Interviews mit Trainer, Kassenwart und einem Spieler aus dem TSV Kronshagen und der Strafenkatalog des Vereins. Ergebnis: Absagen kommen in der WhatsApp-Gruppe zu spät, Strafen sollen erst bestätigt werden, und Zahlungen müssen nachvollziehbar sein. Daraus sind die sechs MVPs entstanden.

Nach P3 haben wir die Live-App Spielern, Trainer und Kassenwart gezeigt. Die Rückmeldung war positiv, Änderungswünsche gab es nicht.

Von Ihnen, Herr Petersen, kam in P3 und P4 der Hinweis, dass Diagramme und Code übereinstimmen müssen und dass wir erst Fehler beheben und dann neue Features bauen. Deshalb haben wir eine gemeinsame Namensliste und ein Schichtendiagramm eingeführt und den Defekt D-01 zuerst behoben.

Der Nutzertest mit sieben Personen hat einen SUS-Wert von 88,9 ergeben und vier unklare Stellen gezeigt. Daraus sind die sechs Verbesserungen entstanden. Die gewünschten Exporte und die Saison-Übersicht haben wir ebenfalls umgesetzt.

Seit P6 haben wir alle Hinweise und Wünsche umgesetzt. Eine neue Rückmeldung der Mannschaft dazu steht noch aus.

## Folie 8: Reflexion

Zum Schluss unsere Reflexion.

Gut lief vor allem, dass wir früh mit einem echten Team gesprochen haben. Die Anforderungen kommen aus Interviews und aus dem echten Strafenkatalog des Vereins und nicht aus Annahmen. Gut war auch der klare Schnitt: Wir haben erst die sechs MVPs fertig gebaut und danach die weiteren Features. Die Tests auf drei Ebenen laufen automatisch in der CI, und weil die App früh online war, konnten wir mit realen Personen testen.

Schlecht lief: Zu P3 haben wir die Testläufe nicht schriftlich festgehalten und mussten sie später nachholen. Nach P3 passten Diagramme und Code nicht mehr genau zusammen. Reviews hatten erst ab P5 einen festen Ablauf. Im Nutzertest war das Protokoll teilweise lückenhaft, einzelne Uhrzeiten passen nicht zur Reihenfolge. Und das Deployment lösen wir bis heute von Hand aus.

Anders machen würden wir deshalb: Testbericht und Review ab dem ersten Pull Request, eine gemeinsame Namensliste für alle Diagramme von Anfang an, den Nutzertest früher und mit einem Pilotlauf und Zeitstempeln, ein automatisches Deployment nach jedem Merge und die Regel „erst Fehler, dann Features“ von Sprint 1 an.

Unsere wichtigste Lehre: früh echte Nutzer einbinden und die Qualität von Beginn an messbar machen.

## Folie 9: Übergabe

Zum Abschluss: Das geben wir ab.

Den Code im GitHub-Repository, auf dem Hauptzweig mit grüner CI. Die lauffähige App online, mit Testkonten und einer Anleitung zum Starten im README. Dazu die Dokumentation: die Anforderungen mit Interviews, Feedback-Matrix, MVPs, Strafenkatalog und Traceability, die Architektur mit allen Diagrammen und der Namensliste, zur Qualität den Testfallkatalog, den Testbericht, das Review-Protokoll und die Coding-Guidelines, das komplette Material des Nutzertests mit Auswertung und alle Präsentationen mit Sprechtexten.

Der Backlog aus P6 ist vollständig umgesetzt. Rechts sehen Sie, was nach der Abgabe als Nächstes käme: die neuen Funktionen mit der Mannschaft testen, ein Kalender-Abo, das sich selbst aktualisiert, und das automatische Deployment, für das die Anleitung schon in der Dokumentation steht.

Vielen Dank für Ihre Aufmerksamkeit. Wir freuen uns auf Ihre Fragen.
