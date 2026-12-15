/**
 * Akzeptanztests (Ebene 3): die Kernabläufe von SquadHQ im Browser, aus Sicht von Trainer, Spielern und Kassenwart.
 * Jeder Test entspricht einem Testfall AT-xx in docs/testing/testfallkatalog.md (Eingaben und erwartetes Ergebnis).
 *
 * Die Testfälle bauen aufeinander auf wie ein echter Saisonstart: Trainer gründet ein Team, Spieler treten bei,
 * es gibt ein Training, eine Strafe, eine Zahlung. Deshalb laufen sie nacheinander (mode "serial").
 * „Das Training ist vorbei“ wird hergestellt, indem der Test den Beginn in der Datenbank in die Vergangenheit legt.
 */
import { expect, test, type Browser, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { E2E_DATABASE_URL } from "../../playwright.config";

test.describe.configure({ mode: "serial" });

const PASSWORT = "Geheim-Test26";
const TEAM = "SV Akzeptanz 1. Herren";
const PERSONEN = {
  trainer: { name: "Tina Trainer", email: "tina@akzeptanz.test" },
  spieler: { name: "Sam Spieler", email: "sam@akzeptanz.test" },
  spielerin: { name: "Pia Spielerin", email: "pia@akzeptanz.test" },
  kasse: { name: "Kai Kasse", email: "kai@akzeptanz.test" },
  fremd: { name: "Fritz Fremd", email: "fritz@akzeptanz.test" },
  fremd2: { name: "Franzi Falschcode", email: "franzi@akzeptanz.test" },
} as const;
type Person = keyof typeof PERSONEN;

const db = new PrismaClient({ datasourceUrl: E2E_DATABASE_URL });
let teamCode = "";

test.afterAll(async () => {
  await db.$disconnect();
});

/** Eigenes Browserfenster je Person, damit mehrere gleichzeitig angemeldet sein können. */
async function neuesFenster(browser: Browser): Promise<Page> {
  const context = await browser.newContext();
  return context.newPage();
}

async function registrieren(browser: Browser, person: Person, code?: string): Promise<Page> {
  const page = await neuesFenster(browser);
  await page.goto("/registrieren");
  await page.getByLabel("Vor- und Nachname").fill(PERSONEN[person].name);
  await page.getByRole("textbox", { name: /^E-Mail/ }).fill(PERSONEN[person].email);
  await page.getByRole("textbox", { name: /^Passwort Mindestens/ }).fill(PASSWORT);
  await page.getByLabel("Passwort wiederholen").fill(PASSWORT);
  if (code) await page.getByRole("textbox", { name: /^Team-Code/ }).fill(code);
  await page.getByRole("button", { name: "Registrieren" }).click();
  return page;
}

async function anmelden(browser: Browser, person: Person): Promise<Page> {
  const page = await neuesFenster(browser);
  await page.goto("/");
  await page.getByRole("textbox", { name: "E-Mail" }).fill(PERSONEN[person].email);
  await page.getByRole("textbox", { name: "Passwort" }).fill(PASSWORT);
  await page.getByRole("button", { name: "Anmelden" }).click();
  await expect(page).not.toHaveURL(/\/$/);
  return page;
}

/** Listeneintrag eines Mitglieds (über den Namen als Absatz, nicht über Auswahllisten mit demselben Namen) */
function mitglied(page: Page, name: string) {
  return page.locator("li").filter({ has: page.locator("p", { hasText: name }) });
}

function tageAbHeute(tage: number, uhrzeit: string): string {
  const d = new Date(Date.now() + tage * 24 * 60 * 60 * 1000);
  return `${d.toISOString().slice(0, 10)}T${uhrzeit}`;
}

/** Testvorbereitung „Training ist vorbei“: Beginn eine Stunde in der Vergangenheit */
async function trainingIstVorbei(titel: string) {
  const vorEinerStunde = new Date(Date.now() - 60 * 60 * 1000);
  await db.trainingSession.updateMany({
    where: { title: titel },
    data: { startsAt: vorEinerStunde, responseDeadline: new Date(vorEinerStunde.getTime() - 3 * 60 * 60 * 1000) },
  });
}

async function trainingAnlegen(page: Page, titel: string) {
  await page.goto("/termine/neu");
  await page.getByRole("textbox", { name: /^Titel/ }).fill(titel);
  await page.getByLabel("Beginn", { exact: true }).fill(tageAbHeute(3, "19:00"));
  await page.getByLabel("Ort", { exact: true }).fill("Kunstrasen");
  await page.getByRole("button", { name: "Termin erstellen" }).click();
  await expect(page.getByRole("status")).toHaveText("Termin angelegt.");
}

test("AT-01 Trainer registriert sich und gründet ein Team (AK7)", async ({ browser }) => {
  const page = await registrieren(browser, "trainer");
  await expect(page).toHaveURL(/\/willkommen/);
  await page.getByLabel("Name des Teams").fill(TEAM);
  await page.getByRole("button", { name: "Team gründen" }).click();
  await expect(page.getByRole("link", { name: new RegExp(`SquadHQ ${TEAM}`) })).toBeVisible();

  await page.goto("/team");
  const code = page.locator("p", { hasText: "Team-Code zum Beitreten" }).locator("xpath=following-sibling::p[1]");
  teamCode = (await code.innerText()).trim();
  expect(teamCode).toMatch(/^[A-Z0-9]{6}$/);
  await expect(page.getByRole("heading", { name: "Trainer (1)" })).toBeVisible();
});

test("AT-02 Spieler treten mit dem Team-Code bei, Schreibweise egal (AK7)", async ({ browser }) => {
  // Kleinbuchstaben und Leerzeichen wie beim Abtippen aus WhatsApp
  for (const person of ["spieler", "spielerin", "kasse"] as const) {
    const page = await registrieren(browser, person, ` ${teamCode.toLowerCase()} `);
    await expect(page).toHaveURL(/\/start/);
    await expect(page.getByRole("heading", { name: `Hallo ${PERSONEN[person].name.split(" ")[0]}` })).toBeVisible();
    await expect(page.getByRole("link", { name: new RegExp(TEAM) })).toBeVisible();
  }
  const trainer = await anmelden(browser, "trainer");
  await trainer.goto("/team");
  await expect(trainer.getByRole("heading", { name: "Spieler (3)" })).toBeVisible();
});

test("AT-03 Trainer macht ein Mitglied zum Kassenwart (REQ-SEC-01)", async ({ browser }) => {
  const page = await anmelden(browser, "trainer");
  await page.goto("/team");
  const kai = mitglied(page, PERSONEN.kasse.name);
  await kai.getByText("Verwalten", { exact: true }).click();
  await kai.getByRole("button", { name: "Kassenwart" }).click();
  await expect(page.getByRole("status")).toHaveText("Rolle geändert.");
  await expect(page.getByRole("heading", { name: "Kassenwart (1)" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Spieler (2)" })).toBeVisible();
});

test("AT-04 Trainer legt ein Training an, Spieler sagt mit einem Klick zu (MVP-1, REQ-ATT-01)", async ({ browser }) => {
  const trainer = await anmelden(browser, "trainer");
  await trainingAnlegen(trainer, "Dienstagstraining");
  await trainingAnlegen(trainer, "Donnerstagstraining");

  const sam = await anmelden(browser, "spieler");
  await sam.goto("/termine");
  const termin = sam.locator("li").filter({ hasText: "Dienstagstraining" });
  await termin.getByRole("button", { name: "Dabei" }).click();
  await expect(termin.getByRole("button", { name: /Dabei/ })).toHaveAttribute("aria-pressed", "true");
  await expect(termin).toContainText(/1\s*dabei/);

  const pia = await anmelden(browser, "spielerin");
  await pia.goto("/termine");
  await pia.locator("li").filter({ hasText: "Donnerstagstraining" }).getByRole("button", { name: "Dabei" }).click();
  await expect(
    pia.locator("li").filter({ hasText: "Donnerstagstraining" }).getByRole("button", { name: /Dabei/ }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("AT-05 Unentschuldigt erzeugt einen Strafvorschlag, Trainer gibt ihn frei (MVP-2, MVP-3, AK1, AK2)", async ({
  browser,
}) => {
  await trainingIstVorbei("Dienstagstraining");
  const page = await anmelden(browser, "trainer");
  await page.goto("/termine");
  await page.getByRole("link", { name: /Dienstagstraining/ }).click();

  const sam = page
    .locator("li")
    .filter({ hasText: PERSONEN.spieler.name })
    .filter({
      has: page.getByRole("button", { name: "Unentsch." }),
    });
  await sam.getByRole("button", { name: "Unentsch." }).click();

  const vorschlag = page.locator("li").filter({ hasText: "Pos. 8: Unentschuldigtes Fehlen beim Training" });
  await expect(vorschlag).toContainText(PERSONEN.spieler.name);
  await expect(vorschlag).toContainText("20,00 €");
  await vorschlag.getByRole("button", { name: "Freigeben" }).click();
  await expect(page.getByRole("heading", { name: "Strafvorschläge zur Freigabe" })).toHaveCount(0);

  await page.goto("/kasse");
  await expect(page.locator("li").filter({ hasText: PERSONEN.spieler.name }).first()).toContainText("20,00 €");
});

test("AT-06 Rechte: Trainer verbucht keine Zahlungen, Spieler sieht kein Protokoll (AK9)", async ({ browser }) => {
  const trainer = await anmelden(browser, "trainer");
  await trainer.goto("/kasse");
  await expect(trainer.getByRole("heading", { name: "Offene Forderungen" })).toBeVisible();
  await expect(trainer.getByRole("button", { name: "Bezahlt (bar)" })).toHaveCount(0);

  const sam = await anmelden(browser, "spieler");
  await sam.goto("/protokoll");
  await expect(sam).toHaveURL(/\/start/);
  await sam.goto("/kasse");
  await expect(sam.getByText("Mein Kassenkonto")).toBeVisible();
  await expect(sam.getByRole("heading", { name: "Offene Forderungen" })).toHaveCount(0);
});

test("AT-07 Kassenwart hinterlegt PayPal, Spieler sieht den Bezahllink mit Betrag (#54)", async ({ browser }) => {
  const kai = await anmelden(browser, "kasse");
  await kai.goto("/kasse?ansicht=einstellungen");
  await kai.getByRole("textbox", { name: /PayPal.me-Name/ }).fill("paypal.me/svakzeptanz");
  await kai.getByRole("button", { name: "Speichern" }).click();
  await expect(kai.getByRole("status")).toBeVisible();

  const sam = await anmelden(browser, "spieler");
  await sam.goto("/kasse");
  const link = sam.getByRole("link", { name: "Per PayPal zahlen (20,00 €)" });
  await expect(link).toHaveAttribute("href", "https://paypal.me/svakzeptanz/20.00EUR");
});

test("AT-08 Kassenwart verbucht die Zahlung bar, das Konto des Spielers ist ausgeglichen (MVP-4, MVP-5, AK4)", async ({
  browser,
}) => {
  const kai = await anmelden(browser, "kasse");
  await kai.goto("/kasse");
  const forderung = kai.locator("li").filter({ hasText: "Pos. 8" }).filter({ hasText: PERSONEN.spieler.name });
  await forderung.getByRole("button", { name: "Bezahlt (bar)" }).click();
  // P8 (Vortest): Bestätigung mit Name und Betrag
  await expect(kai.getByRole("status")).toHaveText(/^Verbucht: Sam Spieler, 20,00\s€ bar\.$/);
  await expect(kai.getByRole("heading", { name: "Offene Forderungen" })).toBeVisible();
  await expect(kai.getByText("Keine offenen Strafen oder Beiträge.")).toBeVisible();

  const sam = await anmelden(browser, "spieler");
  await sam.goto("/kasse");
  await expect(sam.getByText("Alles bezahlt. Danke!")).toBeVisible();
  await expect(sam.locator("li").filter({ hasText: "Pos. 8" })).toContainText("Bezahlt (bar)");
});

test("AT-09 Protokoll zeigt jeden Schritt mit Bearbeiter (MVP-6, AK5, AK6)", async ({ browser }) => {
  const kai = await anmelden(browser, "kasse");
  await kai.goto("/protokoll");
  const eintraege = kai.locator("main li");
  // neueste zuerst
  await expect(eintraege.nth(0)).toContainText("Bezahlt verbucht");
  await expect(eintraege.nth(0)).toContainText("Offen → Bezahlt (bar) · von Kai Kasse");
  await expect(eintraege.nth(1)).toContainText("Strafe freigegeben");
  await expect(eintraege.nth(2)).toContainText("Strafe vorgeschlagen");
  await expect(eintraege.nth(3)).toContainText("Anwesenheit gesetzt");
  await expect(eintraege.nth(3)).toContainText("Dabei → Unentschuldigt · von Tina Trainer");
  await expect(kai.locator("main li").filter({ hasText: "Rolle geändert" })).toContainText("Spieler → Kassenwart");
});

test("AT-10 Trainer bewertet, Spielerin sieht nur ihre eigene Bewertung (AK10, AK11)", async ({ browser }) => {
  await trainingIstVorbei("Donnerstagstraining");
  const trainer = await anmelden(browser, "trainer");
  await trainer.goto("/termine");
  await trainer.getByRole("link", { name: /Donnerstagstraining/ }).click();
  await trainer.getByRole("textbox", { name: "Notiz für Pia Spielerin" }).fill("Gutes Passspiel, Kopfball üben");
  await trainer
    .getByRole("group", { name: "Sterne für Pia Spielerin" })
    .getByRole("button", { name: "4 Sterne" })
    .click();
  // Gespeichert: vier Sterne leuchten, und es gibt „Entfernen“ für die Bewertung
  const piaZeile = trainer
    .locator("li")
    .filter({ has: trainer.getByRole("group", { name: "Sterne für Pia Spielerin" }) });
  await expect(piaZeile.getByRole("button", { name: "Entfernen" })).toBeVisible();
  await expect(piaZeile.locator(".text-amber-500")).toHaveCount(4);
  await expect(piaZeile.getByRole("textbox", { name: "Notiz für Pia Spielerin" })).toHaveValue(
    "Gutes Passspiel, Kopfball üben",
  );

  const piaId = (await db.user.findUniqueOrThrow({ where: { email: PERSONEN.spielerin.email } })).id;
  const pia = await anmelden(browser, "spielerin");
  await pia.goto(`/team/statistik/${piaId}`);
  await expect(pia.getByRole("heading", { name: "Meine Leistung" })).toBeVisible();
  await expect(pia.getByText("Gutes Passspiel, Kopfball üben")).toBeVisible();

  // Ein anderer Spieler darf Pias Bewertungen nicht sehen, auch nicht über die direkte Adresse
  const sam = await anmelden(browser, "spieler");
  await sam.goto(`/team/statistik/${piaId}`);
  await expect(sam).toHaveURL(/\/team\/statistik\?ansicht=leistung/);
  await expect(sam.getByText("Gutes Passspiel, Kopfball üben")).toHaveCount(0);
});

test("AT-11 Ein anderes Team sieht nichts von diesem Team (AK8)", async ({ browser }) => {
  const fritz = await registrieren(browser, "fremd");
  await fritz.getByLabel("Name des Teams").fill("FC Nebenan");
  await fritz.getByRole("button", { name: "Team gründen" }).click();
  await expect(fritz.getByRole("link", { name: /SquadHQ FC Nebenan/ })).toBeVisible();

  await fritz.goto("/termine");
  await expect(fritz.getByText("Dienstagstraining")).toHaveCount(0);
  await fritz.goto("/kasse");
  await expect(fritz.getByText(PERSONEN.spieler.name)).toHaveCount(0);
  await fritz.goto("/team");
  await expect(fritz.getByText(PERSONEN.trainer.name)).toHaveCount(0);
  await expect(fritz.getByRole("heading", { name: "Trainer (1)" })).toBeVisible();
});

test("AT-12 Registrierung mit falschem Team-Code wird mit Hinweis abgelehnt (Regressionstest D-03)", async ({
  browser,
}) => {
  const page = await registrieren(browser, "fremd2", "QQ00QQ");
  await expect(page).toHaveURL(/\/registrieren/);
  await expect(page.getByRole("alert").first()).toContainText("Diesen Team-Code gibt es nicht");
  // Es wurde kein Konto angelegt: mit richtigem Code klappt es danach mit derselben E-Mail
  const zweiterVersuch = await registrieren(browser, "fremd2", teamCode);
  await expect(zweiterVersuch).toHaveURL(/\/start/);
});

test("AT-13 Team-Seite zählt in Einzahl richtig (Regressionstest D-02)", async ({ browser }) => {
  const fritz = await anmelden(browser, "fremd");
  await fritz.goto("/team");
  await expect(fritz.getByText("FC Nebenan · 1 Mitglied", { exact: true })).toBeVisible();
});

// ---------------------------------------------------------------------------------------------------------------
// Regressionstests zu den Verbesserungen aus Nutzertest und internem Vortest (P6, 08.12.2026), Issues #72–#77
// ---------------------------------------------------------------------------------------------------------------

test("AT-14 Grund nach „Fehle“ nachtragen geht nicht verloren (#72, Regressionstest Vortest P1)", async ({
  browser,
}) => {
  const trainer = await anmelden(browser, "trainer");
  await trainingAnlegen(trainer, "Freitagstraining");

  const sam = await anmelden(browser, "spieler");
  await sam.goto("/termine");
  await sam.getByRole("link", { name: /Freitagstraining/ }).click();
  // so wie im Vortest: erst „Fehle“, danach den Grund tippen
  await sam.getByRole("button", { name: "Fehle" }).click();
  await expect(sam.getByRole("button", { name: /Fehle/ })).toHaveAttribute("aria-pressed", "true");
  await sam.getByRole("textbox", { name: "Grund (optional)" }).fill("Arbeit");
  await sam.getByRole("button", { name: "Grund speichern" }).click();
  await expect(sam.getByRole("status")).toHaveText("Grund gespeichert.");

  await sam.reload();
  await expect(sam.getByRole("textbox", { name: "Grund (optional)" })).toHaveValue("Arbeit");
  await expect(sam.getByRole("button", { name: /Fehle/ })).toHaveAttribute("aria-pressed", "true");

  // Startseite: Grund ist zu sehen, der Trainer sieht ihn im Termin
  await sam.goto("/start");
  await expect(sam.locator("li").filter({ hasText: "Freitagstraining" })).toContainText("Grund: Arbeit");
});

test("AT-15 Begonnenes Training steht unter „Läuft gerade“ mit „Anwesenheit eintragen“ (#73, Vortest P2)", async ({
  browser,
}) => {
  const trainer = await anmelden(browser, "trainer");
  await trainingAnlegen(trainer, "Samstagstraining");
  const vorZwanzigMinuten = new Date(Date.now() - 20 * 60 * 1000);
  await db.trainingSession.updateMany({
    where: { title: "Samstagstraining" },
    data: { startsAt: vorZwanzigMinuten, responseDeadline: new Date(vorZwanzigMinuten.getTime() - 60 * 60 * 1000) },
  });

  await trainer.goto("/start");
  const laeuft = trainer.locator("section", {
    has: trainer.getByRole("heading", { name: "Läuft gerade: Anwesenheit eintragen" }),
  });
  await expect(laeuft).toContainText("Samstagstraining");
  // nicht mehr unter „Als Nächstes“
  const naechstes = trainer.locator("section", { has: trainer.getByRole("heading", { name: "Als Nächstes" }) });
  await expect(naechstes).not.toContainText("Samstagstraining");

  await laeuft
    .locator("li")
    .filter({ hasText: "Samstagstraining" })
    .getByRole("link", { name: "Anwesenheit eintragen" })
    .click();
  await expect(trainer).toHaveURL(/#anwesenheit$/);
  await expect(trainer.getByRole("heading", { name: "Anwesenheit bestätigen" })).toBeVisible();

  // Spieler sehen den Abschnitt ohne Knopf (sie tragen keine Anwesenheit ein)
  const sam = await anmelden(browser, "spieler");
  await sam.goto("/termine");
  await expect(sam.getByRole("heading", { name: "Läuft gerade", exact: true })).toBeVisible();
  await expect(sam.getByRole("link", { name: "Anwesenheit eintragen" })).toHaveCount(0);
});

test("AT-16 Startseite bietet Erinnerungen an und erinnert ans Profil (#74, #75)", async ({ browser }) => {
  const pia = await anmelden(browser, "spielerin");
  await pia.goto("/start");
  // #75: Erinnerungen beim ersten Start anbieten, „Fertig“ schließt die Karte dauerhaft (auf diesem Gerät)
  await expect(pia.getByRole("heading", { name: "Erinnerungen einrichten" })).toBeVisible();
  await pia.getByRole("button", { name: "Fertig" }).click();
  await expect(pia.getByRole("heading", { name: "Erinnerungen einrichten" })).toHaveCount(0);
  await pia.reload();
  await expect(pia.getByRole("heading", { name: "Hallo Pia" })).toBeVisible();
  await expect(pia.getByRole("heading", { name: "Erinnerungen einrichten" })).toHaveCount(0);

  // #74: Profil ist in der Kopfzeile beschriftet, der Hinweis verschwindet, wenn Position und Nummer eingetragen sind
  await expect(pia.getByRole("link", { name: "Mein Profil" })).toContainText("Profil");
  await expect(pia.getByText("Profil vervollständigen")).toBeVisible();
  await pia.getByRole("link", { name: "Zum Profil" }).click();
  await pia.getByLabel("Position").fill("Abwehr");
  await pia.getByLabel("Rückennr.").fill("5");
  await pia.getByRole("button", { name: "Speichern" }).click();
  await expect(pia.getByRole("status")).toHaveText("Profil gespeichert.");
  await pia.goto("/start");
  await expect(pia.getByRole("heading", { name: "Hallo Pia" })).toBeVisible();
  await expect(pia.getByText("Profil vervollständigen")).toHaveCount(0);
});

test("AT-17 Teilzahlung über eigenen Knopf (#76)", async ({ browser }) => {
  const kai = await anmelden(browser, "kasse");
  await kai.goto("/kasse/beitrag");
  await kai.getByLabel("Bezeichnung").fill("Trikotwäsche");
  await kai.getByLabel("Betrag je Mitglied in €").fill("5");
  await kai.getByRole("button", { name: "Beitrag anlegen" }).click();
  await expect(kai.getByRole("status")).toContainText("Beitrag für");

  await kai.goto("/kasse");
  const forderung = kai.locator("li").filter({ hasText: "Trikotwäsche" }).filter({ hasText: PERSONEN.spieler.name });
  await forderung.getByText("Teilzahlung", { exact: true }).click();
  await forderung.getByLabel("Gezahlter Betrag in Euro").fill("2");
  await forderung.getByRole("button", { name: "bar", exact: true }).click();
  await expect(forderung).toContainText("Teilweise bezahlt");
  await expect(forderung).toContainText("3,00 €");
  await expect(forderung).toContainText("von 5,00 €");
});

test("AT-18 Neuer Team-Code erst nach Rückfrage (#77)", async ({ browser }) => {
  const tina = await anmelden(browser, "trainer");
  await tina.goto("/team");
  const ja = tina.getByRole("button", { name: "Ja, neuen Code erzeugen" });
  await expect(ja).toBeHidden();
  await tina.getByText("Code ändern …").click();
  await expect(tina.getByText("funktionieren danach nicht mehr")).toBeVisible();
  await ja.click();
  await expect(tina.getByRole("status")).toHaveText("Neuer Team-Code erstellt. Der alte gilt nicht mehr.");
  const neu = await db.team.findFirstOrThrow({ where: { name: TEAM } });
  expect(neu.joinCode).not.toBe(teamCode);
});

test("AT-19 Treffen in Minuten vorher, Trainer-Rolle nur mit Rückfrage (Vortest P4, P13)", async ({ browser }) => {
  const tina = await anmelden(browser, "trainer");
  await tina.goto("/termine/neu");
  await tina.getByRole("textbox", { name: /^Titel/ }).fill("Sonntagstraining");
  await tina.getByLabel("Beginn", { exact: true }).fill(tageAbHeute(4, "10:00"));
  await tina.getByLabel("Treffen (Minuten vorher)").fill("15");
  await tina.getByRole("button", { name: "Termin erstellen" }).click();
  await expect(tina.getByRole("status")).toHaveText("Termin angelegt.");
  await expect(tina.getByText("09:45")).toBeVisible();

  await tina.goto("/team");
  const pia = mitglied(tina, PERSONEN.spielerin.name);
  await pia.getByText("Verwalten", { exact: true }).click();
  await expect(pia.getByRole("button", { name: "Trainer", exact: true })).toHaveCount(0);
  await pia.getByText("Zum Trainer machen …").click();
  await expect(pia.getByRole("button", { name: "Ja, Pia zum Trainer machen" })).toBeVisible();
});

test("AT-20 Kalender-Export, Kasse als Excel/PDF, Saison-Übersicht (#78)", async ({ browser }) => {
  const tina = await anmelden(browser, "trainer");
  // Spiel anlegen, damit die Saison-Übersicht etwas zeigt
  await tina.goto("/termine/neu");
  await tina.getByText("Spiel", { exact: true }).click();
  await tina.getByLabel("Gegner").fill("TSV Altenholz");
  await tina.getByLabel("Beginn", { exact: true }).fill(tageAbHeute(5, "15:00"));
  await tina.getByRole("button", { name: "Termin erstellen" }).click();
  await expect(tina.getByRole("status")).toHaveText("Termin angelegt.");

  // Kalender: Datei mit allen Terminen, einzelner Termin über die Termin-Seite
  const kalender = await tina.request.get("/termine/kalender");
  expect(kalender.headers()["content-type"]).toContain("text/calendar");
  const ics = (await kalender.text()).replace(/\r\n /g, "");
  expect(ics).toContain("SUMMARY:Spiel – TSV Altenholz");
  expect(ics).toContain("SUMMARY:Sonntagstraining");
  await expect(tina.getByRole("link", { name: "In meinen Kalender übernehmen" })).toHaveAttribute(
    "href",
    /\/termine\/kalender\?id=/,
  );

  // Saison-Übersicht
  await tina.goto("/termine");
  await tina.getByRole("link", { name: "Saison-Übersicht" }).click();
  await expect(tina.getByRole("heading", { name: /^Saison \d{4}\/\d{2}$/ })).toBeVisible();
  await expect(tina.getByText("gegen TSV Altenholz")).toBeVisible();

  // Kasse als Excel (CSV) und als Bericht zum Drucken (PDF)
  const kai = await anmelden(browser, "kasse");
  const excel = await kai.request.get("/kasse/export?art=forderungen");
  expect(excel.headers()["content-type"]).toContain("text/csv");
  const csv = await excel.text();
  expect(csv).toContain("Mitglied;Art;Bezeichnung");
  expect(csv).toContain("Trikotwäsche");
  await kai.goto("/kasse");
  await kai.getByRole("link", { name: "Bericht (PDF)" }).click();
  await expect(kai.getByRole("heading", { name: "Kassenbericht" })).toBeVisible();
  await expect(kai.getByRole("button", { name: "Drucken / als PDF speichern" })).toBeVisible();

  // Spieler bekommen die Team-Kasse nicht als Datei
  const sam = await anmelden(browser, "spieler");
  const verboten = await sam.request.get("/kasse/export?art=forderungen");
  expect(await verboten.text()).not.toContain("Mitglied;Art;Bezeichnung");
});
