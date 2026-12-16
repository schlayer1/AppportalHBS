import { ChangelogRelease } from '../types/requestTypes';

export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    version: '3.19.0',
    title: 'Neue Geografie-App im Portal: Weltentdecker 6 – Reiseplanung mit Cloud-Sync & Lehrer-Vorgaben',
    date: '16. Dezember 2026',
    isLatest: true,
    highlight: 'Mit „Weltentdecker 6“ (https://georeiseplanung.vercel.app/) steht im App-Portal unter „Schüler & Unterricht“ sowie „Lehrerzimmer & Kollegium“ eine neue Geografie-Werkbank für Klasse 6 bereit: Schüler planen selbstständig ihre Reise mit Weltkarte, Recherche-Regal, Kassenbuch, Realismus-Check und Smartboard-Präsentation, während Lehrkräfte Budget & Reisedauer flexibel vorab einstellen und live Feedback geben.',
    items: [
      {
        id: 'cl-3190-1',
        type: 'neu',
        title: 'Weltentdecker 6 im App-Portal & Schüler-QR-Zugang (georeiseplanung.vercel.app)',
        description: 'Umfasst Start-Anleitung (Welcome-Screen), interaktive Weltkarte mit 6 Verkehrsmitteln, Geografie-Steckbrief, geführtes Recherche-Regal inkl. Größenordnungs-Kompass, Tagesplan mit Struktur-Chips, Kassenbuch mit Fremdwährungs-Umrechner sowie 5-Folien-Präsentationsmodus & DIN-A4-PDF.',
        badge: 'Geografie Kl. 6'
      },
      {
        id: 'cl-3190-2',
        type: 'neu',
        title: 'Eindeutige 2+2-Kürzel & Cloud-Weiterarbeit über mehrere Unterrichtsstunden',
        description: 'Schülerinnen und Schüler melden sich ohne E-Mail mit einem eindeutigen 2+2-Kürzel (z. B. LUMU) an und setzen ihren Plan dank Firebase-Firestore-Regeln auf jedem Schul-iPad nahtlos fort.',
        badge: 'Kürzel & Firestore'
      },
      {
        id: 'cl-3190-3',
        type: 'neu',
        title: 'Lehrkraft-Cockpit: Budget & Reisedauer konfigurierbar + direktes Feedback',
        description: 'Lehrkräfte stellen vor Planungsbeginn Maximalbudget, Reisedauer (Tage/Wochen) und Personenanzahl zentral ein, lesen alle Schülerstände live ein und hinterlegen Rückmeldungen direkt in der App.',
        badge: 'Lehrer-Steuerung'
      }
    ]
  },
  {
    version: '3.18.0',
    title: 'Neue Erdkunde-Suite im Portal: HBS Geotools – Interaktives Erdkunde-Labor (11 Module & 3D)',
    date: '15. Dezember 2026',
    isLatest: false,
    highlight: 'Mit „HBS Geotools“ (https://geotools-hbs.vercel.app/) steht ab sofort eine vollständige Erdkunde-App im HBS-Skyline-Design mit allen 11 interaktiven Modellen, Three.js-3D-Globus & -Schalenmodell, Station Kahla/Jena, Kategorie „HBS Kahla“ sowie flüchtigen QR-Klassenräumen (6h TTL) für Unterricht & Schüler-iPads bereit.',
    items: [
      {
        id: 'cl-3180-1',
        type: 'neu',
        title: 'Alle 11 Erdkunde-Tools inklusive Three.js 3D-Modelle & Illustrationen',
        description: 'Umfasst Plattentektonik (Zieh-Canvas, 7 Weltbeispiele & 3D-Schalenmodell), 3D-Gradnetz-Globus (inkl. Tag/Nacht & Quiz), Ebbe & Flut (14 Pegel & 3D-Mondbahn), Schild-/Schichtvulkan, Wetterlandschaft (inkl. Drachenflug-Check) und die 6-Schritte-Alpen-Muschel-Animation.',
        badge: '3D & Simulation'
      },
      {
        id: 'cl-3180-2',
        type: 'neu',
        title: 'Klimadiagramm-Werkstatt & 12-Schritte-Auswertung mit Kahla/Jena',
        description: 'Normgerechte Walter-Lieth-Diagramme (1:2-Skala, 100-mm-Stauchung) inklusive lokaler Station „Kahla / Jena (Thüringen)“, Diagramm-Fokus pro Auswertungsschritt sowie JPG-, Text- und A4-Druckexport.',
        badge: 'Thüringen-Bezug'
      },
      {
        id: 'cl-3180-3',
        type: 'neu',
        title: 'Dartpfeil-Atlas, Stadt Land Fluss & Alle Länder dieser Erde (QR-Klassenräume)',
        description: '100 % offline im Solo-/Tafelmodus sowie optionale flüchtige QR-Klassenräume (max. 6h TTL, sofortiges Löschen beim Beenden) und direkte Portal-Shortcuts zu jedem der 11 Tools.',
        badge: 'QR-Multiplayer'
      }
    ]
  },
  {
    version: '3.17.0',
    title: 'Neue Smartboard-App im Portal: HBS FirstFive – Warm-ups & Interactives (33 Vorlagen & Handy-QR)',
    date: '15. Dezember 2026',
    isLatest: false,
    highlight: 'Mit „HBS FirstFive“ (https://firstfive-hbs.vercel.app/) steht ab sofort eine vollständige Warm-up- und Unterrichtseinstiegs-Suite mit 33 Interactives (28 Spiel- & Ritualmechaniken), 6 Theme-Paketen, Englisch-/Deutsch-Umschaltung, Gemini-Vokabel-OCR und flüchtiger QR-Handy-Fernbedienung bereit.',
    items: [
      {
        id: 'cl-3170-1',
        type: 'neu',
        title: 'Alle 33 Interactives & 28 Mechaniken + 6 Design-Pakete',
        description: 'Enthält Fly Swatter, Balloon Twister, Word Hunt, Word Race, Hangman, Factory Sorter, Tug of War, Today-Kalender, Wetterbericht, Klassen-Check-in, Phasen-Timer, Geheimquiz, Tricky Words und mehr im handgezeichneten Notizblock-Design.',
        badge: '33 Vorlagen'
      },
      {
        id: 'cl-3170-2',
        type: 'neu',
        title: 'Flüchtige Live-Sessions (6h TTL) + Handy-QR-Fernbedienung',
        description: 'Solo-Smartboard-Modus schreibt 0 Datenbank-Einträge; gekoppelte QR-Runden laufen flüchtig (max. 6h TTL, automatische Bereinigung + sofortige Löschung beim Beenden).',
        badge: 'Smartboard & QR'
      },
      {
        id: 'cl-3170-3',
        type: 'neu',
        title: 'Schulbuch-Foto/PDF-Scanner via /api/gemini & HBS-PIN-Sync',
        description: 'Vokabel- oder Fachbegriffslisten lassen sich per Foto/PDF extrahieren und über den HBS-Kollegiums-PIN dauerhaft pro Klasse sichern oder anonym im Demo-Modus testen.',
        badge: 'Gemini OCR & PIN'
      }
    ]
  },
  {
    version: '3.16.0',
    title: 'Neue Link-Kachel im App-Portal: Lozis World (220+ kostenlose Lernspiele für Kl. 5–10)',
    date: '15. Dezember 2026',
    isLatest: false,
    highlight: 'Mit „Lozis World“ (https://lozis.world/kostenlos/) steht im App-Portal unter „Schüler & Unterricht“ sowie „Lehrerzimmer & Kollegium“ eine neue Link-Kachel mit über 220 kostenlosen, anmeldefreien Browser-Lernabenteuern für Klasse 5–10 bereit – inklusive Fachfilter, QR-Direktstart für Schüler-iPads und PDF-Begleitmaterial.',
    items: [
      {
        id: 'cl-3160-1',
        type: 'neu',
        title: 'Lozis World im App-Portal & Schüler-QR-Zugang verlinkt',
        description: 'Direkter Einstieg auf über 220 kostenlose Lernspiele für Mathematik, Geschichte, Geographie, Biologie, Physik, Englisch, Informatik & Medienbildung, NwT, WBS und AES ohne Login.',
        badge: '220+ Lernspiele'
      },
      {
        id: 'cl-3160-2',
        type: 'neu',
        title: 'Suche & Kategorien im Portal erweitert',
        description: 'Die Kachel ist über „Schüler & Unterricht“, „Lehrerzimmer & Kollegium“, die Schnellsuche (auch über „Lozys World“) sowie per Portal-QR-Code direkt erreichbar.',
        badge: 'Unterricht & Kollegium'
      }
    ]
  },
  {
    version: '3.15.0',
    title: 'Neue Unterrichts-App: Digitales Arbeitsheft „Das Grundgesetz“ (Sozialkunde Kl. 8) mit Cloud-Login & Bepunktung',
    date: '14. Dezember 2026',
    isLatest: false,
    highlight: 'Das neue „Digitale Arbeitsheft: Das Grundgesetz“ (https://ggheft.vercel.app/) ergänzt das App-Portal unter „Schüler & Unterricht“ sowie „Lehrerzimmer & Kollegium“: Die 1:1-digitale Grundgesetzmappe für Klasse 8 (Thüringen) bietet 12 Einheiten, Methoden & 5-Karten-Portfolio, asynchrones Weiterarbeiten per Schüler-Kürzel in Firebase sowie ein Lehrer-Dashboard mit Live-Kapitelfreigabe, Bepunktung und CSV-Export.',
    items: [
      {
        id: 'cl-3150-1',
        type: 'neu',
        title: 'Grundgesetz-Arbeitsheft im Portal & QR-Zugang (ggheft.vercel.app)',
        description: 'Alle 12 Unterrichtseinheiten (Art. 1–5, 8, 20, 21, 38, 79 GG), Grundrechte-Detektiv, Vier-Ecken-Methode, Mini-Gericht, Grundgesetz-Bingo, 5-Karten-Portfolio und Kompass-Zuordnung inklusive Formulierungshilfen & Wortspeicher.',
        badge: 'Sozialkunde Kl. 8'
      },
      {
        id: 'cl-3150-2',
        type: 'neu',
        title: 'Niedrigschwelliger Schüler-Kürzel-Login & Firebase-Cloud-Sync',
        description: 'Schülerinnen und Schüler erstellen ein 4-stelliges Kürzel (z. B. LMUE), setzen ihre Mappe geräteübergreifend asynchron fort und geben geteilte Schul-iPads per Abmelden-Button sauber wieder frei.',
        badge: 'Kürzel-Login & Cloud'
      },
      {
        id: 'cl-3150-3',
        type: 'neu',
        title: 'Lehrer-Dashboard mit Live-Kapitelfreigabe, Bepunktung & CSV-Export',
        description: 'Lehrkräfte schalten Kapitel zentral in Echtzeit frei, lesen Ausarbeitungen kapitelweise nach Aufgaben geordnet, vergeben Punkte samt Feedback pro Kapitel und exportieren die Klassenübersicht als CSV.',
        badge: 'Bepunktung & Cockpit'
      }
    ]
  },
  {
    version: '3.14.0',
    title: 'Neues Unterrichtswerkzeug: Fokus-Video (YouTube-Unterrichtsplayer mit Pause-Fragen & KI-Vorbereitung)',
    date: '10. Dezember 2026',
    isLatest: false,
    highlight: 'Mit „Fokus-Video“ (#fokus-video in der Navigationsleiste und als Widget auf der Digitalen Tafel) bereiten Lehrkräfte YouTube-Erklärvideos gezielt und ablenkungsfrei für den Unterricht auf: inklusive Start-/Endzeit-Ausschnitt, Vorab-, Pause- und Abschlussimpulsen, Google-Gemini-KI-Vorschlägen auf Basis von Videokapiteln & Transkript sowie direkter QR-Freigabe für Schülerinnen und Schüler.',
    items: [
      {
        id: 'cl-3140-1',
        type: 'neu',
        title: 'Ablenkungsfreier Unterrichtsplayer mit Start-/End-Ausschnitt & Pause-Impulsen',
        description: 'Spielt definierte Video-Ausschnitte im Clean-Screen-Modus mit wählbarer Geschwindigkeit (0,75× / 1× / 1,25×), optionalem Countdown und Untertiteln ab und stoppt automatisch an gesetzten Zeitmarken für Reflexions- und Arbeitsaufträge.',
        badge: 'Fokus-Video Player'
      },
      {
        id: 'cl-3140-2',
        type: 'neu',
        title: 'KI-Vorbereitung (Google Gemini) & YouTube-Suche direkt im Studio',
        description: 'Analysiert Videobeschreibung, Kapitel und Transkript per Gemini-KI und schlägt automatisch passende Zeitfenster sowie didaktische Start-, Zwischen- und Abschlussfragen vor. Fertige Videos lassen sich in der Kollegiums-Cloud speichern und teilen.',
        badge: 'Gemini KI & Cloud'
      },
      {
        id: 'cl-3140-3',
        type: 'neu',
        title: 'Tafel-Widget, Schüler-QR-Code & Tischaufsteller-Integration',
        description: 'Einbettbar als eigenes Widget in der Digitalen Tafel sowie über 6-stellige Freigabecodes (?fokusvideo=CODE) direkt per QR-Code und Tischaufsteller auf Schüler-iPads nutzbar.',
        badge: 'Tafel & QR-Code'
      }
    ]
  },
  {
    version: '3.13.0',
    title: 'Neue Kollegiums-Werkbank: HBS Game Design Werkstatt (8-Stationen-Promptlabor)',
    date: '07. Dezember 2026',
    isLatest: false,
    highlight: 'Die neue „HBS Game Design Werkstatt“ im HBS-Skyline-Design (https://gamedesign-hbs.vercel.app/) ergänzt das App-Portal unter „Lehrerzimmer & Kollegium“: Lehrkräfte entwickeln in 8 interaktiven Atelier-Stationen aus Lernziel, Material und Lernerlebnis einen strukturierten Start-Prompt für KI-gestütztes Lernspiel-Design nach dem ICAP-Modell.',
    items: [
      {
        id: 'cl-3130-1',
        type: 'neu',
        title: '8-Stationen-Kamerafahrt durch das HBS Pixel-Art-Atelier',
        description: 'Geführter Workflow vom Lernziel über Materialschutzmarken, Denkhandlung und Erleben bis zum druckfertigen Prompt mit Abreißkante, Live-Vorschau und Zwischenspeicherung.',
        badge: 'HBS Skyline & ICAP'
      },
      {
        id: 'cl-3130-2',
        type: 'neu',
        title: '100 % lokal im Browser, DSGVO-konform & JSON-Export/Import',
        description: 'Keine Anmeldung und keine Datenübertragung an Server; Eingaben werden lokal gesichert und können als .txt oder .json exportiert und wieder geladen werden.',
        badge: 'Datenschutz & Export'
      }
    ]
  },
  {
    version: '3.12.0',
    title: 'Neue MINT-Werkbank: NaWi Studio (116 Figuren, 3D-Körper-Labor, Algebra-Kacheln & Cloud-Sync)',
    date: '06. Dezember 2026',
    isLatest: false,
    highlight: 'Das neue „NaWi Studio“ (https://nawistudio.vercel.app/) ist ab sofort im App-Portal unter „Schüler & Unterricht“ sowie „Lehrerzimmer & Kollegium“ verankert: Es bündelt 116 deutsche MINT-Generatoren und interaktive Editoren für Mathematik, Physik, Chemie und Biologie inklusive 3D-Körper-Labor, Algebra-Kachel-Waage, DIN-A4-Sammel-Arbeitsblatt und dauerhafter Sitzungsspeicherung in Firebase & Cloudflare R2.',
    items: [
      {
        id: 'cl-3120-1',
        type: 'neu',
        title: '116 MINT-Figuren & Editoren in einer gemeinsamen Schul-App',
        description: 'Umfasst Geometrie, Funktionsgraphen, Statistik, Mechanik, DIN-EN-60617 Schaltpläne, Strahlenoptik, alle 118 Bohr-Atommodelle, Organik-Strukturformel-Editor, Genetik (Punnett/Stammbaum), Zellschemata und 20 gezielte Regelschul-Erweiterungen – mit ziehbaren Labels, Lücken-Modus und 1-Klick PNG/SVG-Export.',
        badge: 'Mathe · Physik · Chemie · Bio'
      },
      {
        id: 'cl-3120-2',
        type: 'neu',
        title: 'Interaktives 3D-Körper-Labor & Algebra-Kachel-Labor mit Schüler-QR-Code',
        description: 'Drehbare 3D-Körper (inkl. Einheitswürfel, Körpernetz & Querschnitt) sowie Algebra-Kachel-Waage (Gleichungen lösen, Multiplizieren, Faktorisieren) lassen sich per Direktlink oder 6-stelligem Tafelcode ohne Login auf Schüler-iPads freigeben.',
        badge: '3D-Körper & Algebra'
      },
      {
        id: 'cl-3120-3',
        type: 'neu',
        title: 'Kollegiums-Cloud (Firebase + Cloudflare R2) & DIN-A4-Arbeitsblatt-Studio',
        description: 'Lehrkräfte melden sich per bekannter HBS-PIN an, sichern komplette Arbeitssitzungen und Arbeitsblätter dauerhaft in Firebase + Cloudflare R2 (nawistudio/) und teilen Vorlagen im Kollegiums-Pool.',
        badge: 'Firebase & R2 Sync'
      }
    ]
  },
  {
    version: '3.11.0',
    title: 'Neue Unterrichts-App: HBS Lern-Rallye (3D) für Mathe, Deutsch, Englisch & eigene Cloud-Sets',
    date: '30. November 2026',
    isLatest: false,
    highlight: 'Das neue 3D-Lernrennspiel „HBS Lern-Rallye“ (https://lernrallye.vercel.app/) ist ab sofort im App-Portal unter „Schüler & Unterricht“ verfügbar: Trainiert Mathe, Deutsch und Englisch in vier 3D-Welten (Alpen, Wüste, Neon, Schnee) – inklusive speicherbarer Kollegiums-Sets in Firebase + Cloudflare R2 samt Code- und QR-Freigabe für Schülerinnen und Schüler.',
    items: [
      {
        id: 'cl-3110-1',
        type: 'neu',
        title: 'HBS Lern-Rallye im Portal & direkter Schüler-Zugang per QR-Code',
        description: 'Als Appkarte unter „Schüler & Unterricht“ sowie über https://lernrallye.vercel.app/ und ?set=CODE direkt am Smartboard, iPad oder MacBook startbar.',
        badge: 'Mathe · Deutsch · Englisch'
      },
      {
        id: 'cl-3110-2',
        type: 'neu',
        title: 'Karten-Editor & dauerhafte Cloud-Fragensets (Firebase + R2 Backup)',
        description: 'Kolleginnen und Kollegen melden sich mit ihrer bekannten Appportal-PIN an, erfassen neue Aufgaben per übersichtlichem Karten-Editor (oder Listen-Import) ohne Code-Syntax und geben sie per 6-stelligem Tafel-Code oder QR-Code für ihre Klasse frei.',
        badge: 'Kollegiums-Sets'
      },
      {
        id: 'cl-3110-3',
        type: 'verbessert',
        title: 'Vier 3D-Streckenwelten, fünf Lackierungen & adaptives Text-HUD',
        description: 'Kart oder Bike in 5 HBS-Lackierungen durch Alpen, Wüste, Neon oder Schnee steuern – wahlweise in Freier Fahrt oder im Rennen gegen 5 KI-Gegner.',
        badge: '3D-Optik & HUD'
      }
    ]
  },
  {
    version: '3.10.0',
    title: 'Neue Unterrichts-App: Zahlenkanone (Mathe Kl. 5–7) im App-Portal integriert',
    date: '30. November 2026',
    isLatest: false,
    highlight: 'Neues interaktives Kopfrechen-Lernspiel für den Mathematikunterricht (https://zahlenkanone.vercel.app/): „Zahlenkanone“ deckt neben dem Kleinen 1×1 gezielt das Große 1×1, Division, Quadratzahlen (bis 20²), Ganze Zahlen sowie den Kl. 5–7 Mix ab – inklusive Abenteuer-, 10-Minuten-Rekord- und stressfreiem Üben-Modus samt Fehler-Nachübung und Smartboard-QR-Code.',
    items: [
      {
        id: 'cl-3100-1',
        type: 'neu',
        title: 'Zahlenkanone-Appkarte unter „Schüler & Unterricht“ & Smartboard-QR',
        description: 'Direktstart unter https://zahlenkanone.vercel.app/ inklusive Quick-Guide, Themen-Tags und prominentem QR-Code für Schüler-iPads und Smartboards.',
        badge: 'Mathe Kl. 5–7'
      },
      {
        id: 'cl-3100-2',
        type: 'neu',
        title: '6 Themenbereiche, 3 Spielmodi & zwei visuelle Spielwelten (Weltraum & Bonbon)',
        description: 'Enthält Kleines 1×1, Großes 1×1 (bis 20), Division, Quadratzahlen (?² = q), Ganze Zahlen und Kl. 5–7 Mix sowie Abenteuer (mit Upgrades), Rekord (10 Min.) und Üben (ohne Zeitdruck, mit Reihentraining & Fehler-Wiederholung).',
        badge: 'Didaktik & Modi'
      },
      {
        id: 'cl-3100-3',
        type: 'verbessert',
        title: '100 % DSGVO-konform & lokal im Browser nutzbar',
        description: 'Funktioniert ohne Schüler-Login mit lokal gespeicherten Bestenlisten, didaktischen Rechenhilfen bei Fehlern und Touch-/Maus-/Tastatursteuerung.',
        badge: 'Ohne Login'
      }
    ]
  },
  {
    version: '3.9.0',
    title: 'HTML-Werkstatt für Lehrkräfte: 11 Regelschul-Beispiele, Live-Editor & Thüringer Ideen-Finder',
    date: '25. November 2026',
    isLatest: false,
    highlight: 'Neues Kollegiums-Werkzeug direkt in der Bento-Ansicht (#html-werkstatt): Die interaktive HTML-Werkstatt zeigt anhand von elf direkt klickbaren Beispielen aus dem Regelschulalltag (Kl. 5–10), was eine einzige HTML-Datei ohne Installation und Internetverbindung leisten kann – inklusive Live-HTML-Editor mit .html-Download sowie einem Ideen-Finder mit fertigen Prompts für alle Fächer der Thüringer Rahmenstundentafel.',
    items: [
      {
        id: 'cl-390-1',
        type: 'neu',
        title: 'Live-HTML-Editor mit Sofort-Vorschau & .html-Download',
        description: 'Im Bereich „Grundidee“ testen Kolleginnen und Kollegen Regelschul-Vorlagen (Text, Aufklapp-Lösung, Tabelle, farbiger Merkkasten) in Echtzeit mit direkter Browser-Vorschau und können das Ergebnis mit einem Klick als eigenständige .html-Datei herunterladen.',
        badge: 'Live-Editor & Export'
      },
      {
        id: 'cl-390-2',
        type: 'neu',
        title: '11 funktionierende Unterrichts-Beispiele für die Regelschule (Kl. 5–10)',
        description: 'Sortiert nach Unterrichtsphasen (Einstieg, Erarbeitung, Übung, Sicherung, Organisation) – darunter Entscheidungsgeschichte (Geschichte Kl. 6), Prozent-Zahlenschloss (Mathe Kl. 7), Zinseszins-Simulation, Wasserkreislauf-Schaubild (MNT/Geo), Wortarten-Zuordnung per Drag & Drop oder iPad-Tap, Englisch-Lernkarten, Endlos-Aufgabengenerator, Kaufvertrag-Quiz (§ 110 BGB), Lerncheckliste, Zufallsauswahl & Phasen-Timer.',
        badge: '11 Live-Demos'
      },
      {
        id: 'cl-390-3',
        type: 'neu',
        title: 'Ideen-Finder für alle Fächer der Thüringer Rahmenstundentafel',
        description: 'Wählen Sie ein beliebiges Regelschulfach (von Deutsch, Mathe und Englisch über MNT, Chemie, Physik, Astronomie, WTH/S, Ethik/Religion bis Darstellen & Gestalten), Ihr Thema und die Lerngruppe (Kl. 5–10): Der Ideen-Finder generiert passende, direkt kopierbare KI-Prompts.',
        badge: 'Thüringer Stundentafel'
      },
      {
        id: 'cl-390-4',
        type: 'verbessert',
        title: 'Gezielte Kollegiums-Integration im HBS-Design & Smartboard-Schutz',
        description: 'Erscheint als eigene Kachel im Kollegiums-Bereich der Bento-Ansicht (im Schüler-/Smartboard-Modus automatisch ausgeblendet) und läuft zu 100 % lokal im Browser im einheitlichen Heimbürgeschule-Design.',
        badge: 'Kollegium & HBS-Design'
      }
    ]
  },
  {
    version: '3.8.0',
    title: 'HBS Sitzplan (Sitzplangenerator): Raumplaner, Soziogramm, 3D-Lehrerblick & Cloudflare-R2-Freigabe',
    date: '25. November 2026',
    isLatest: false,
    highlight: 'Neues Vollbild-Werkzeug für Kollegium und Klassenleitungen (#sitzplan): Mit „HBS Sitzplan“ gestalten Lehrkräfte Klassen- und Fachräume flexibel per Vorlage oder Finger-Umrandung, pflegen Kinderlisten samt Beziehungsregeln (inkl. Soziogramm und automatischer Widerspruchsprüfung), lassen pädagogisch optimierte Sitzpläne berechnen, prüfen diese in der 3D-Lehrerperspektive und drucken bzw. teilen fertige Pläne nach Klassen und Fachräumen über Cloudflare R2.',
    items: [
      {
        id: 'cl-380-1',
        type: 'neu',
        title: 'Interaktiver Klassenraum- & Tischplaner mit Raumvorlagen',
        description: 'Tische, Pult, Tafel, Türen und Fenster per Klick, Ziehen oder Vorlage anordnen – wahlweise als Klassenraum oder Fachraum (Chemie, Physik, Kunst, Biologie). Enthält eine fertige Musterklasse zum sofortigen Ausprobieren.',
        badge: 'Raum-Editor'
      },
      {
        id: 'cl-380-2',
        type: 'neu',
        title: 'Schülerprofile, Beziehungsregeln, Soziogramm & Widerspruchsprüfung',
        description: 'Regeln wie „Unbedingt zusammensetzen“ oder „Nicht zusammensetzen“ sowie Sitz-Präferenzen (vorne/ruhig) lassen sich visuell im Soziogramm verwalten. Der Generator erkennt Regelkonflikte automatisch und berechnet optimierte Sitzplan-Varianten.',
        badge: 'Sitzplan-Engine'
      },
      {
        id: 'cl-380-3',
        type: 'neu',
        title: '3D-Klassenraumansicht & Druck in Lehrerperspektive („Tafel im Rücken“)',
        description: 'Sitzpläne lassen sich räumlich in 3D aus der Lehrerperspektive kontrollieren und sauber als PDF oder PNG ausgeben – inklusive Ansicht „Tafel im Rücken“ für den schnellen Überblick am Pult.',
        badge: '3D-Ansicht & PDF/PNG'
      },
      {
        id: 'cl-380-4',
        type: 'neu',
        title: 'Kollegiums-Freigabe für Klassen & Fachräume über Cloudflare R2',
        description: 'Klassenleitungen und Fachlehrkräfte können abgestimmte Sitzpläne für das Kollegium freigeben, nach Klassen oder Fachräumen filtern und geräteübergreifend in Cloudflare R2 synchronisieren.',
        badge: 'Kollegiums-Sync (R2)'
      }
    ]
  },
  {
    version: '3.7.0',
    title: 'HBS Gruppen per QR-Code: Faire Gruppenzulosung mit Farb-Vollbild, Einzel-Arbeitsaufträgen & 48h-Auto-Cleanup',
    date: '20. November 2026',
    isLatest: false,
    highlight: 'Neues Vollbild-Unterrichtswerkzeug direkt im App-Portal (#gruppen): Mit „HBS Gruppen per QR-Code“ losen Lehrkräfte ihre Klasse in Sekunden fair und ohne Diskussionen in 2 bis 12 gleich große Gruppen oder Lernstationen. Wer nacheinander scannt, landet garantiert in verschiedenen Gruppen. Jedes Schülergerät färbt sich vollflächig in seiner Gruppenfarbe und zeigt auf Wunsch direkt den gruppenspezifischen Arbeitsauftrag an – komplett ohne Schüler-Login, ohne Namen und mit automatischer Datenbank-Bereinigung nach 48 Stunden.',
    items: [
      {
        id: 'cl-370-1',
        type: 'neu',
        title: 'Fairer Round-Robin-Zufallstopf & Informationsschutz am Smartboard',
        description: 'Die Vergabe erfolgt reihum aus einem Zufallstopf: Alle Gruppen bleiben immer gleich groß (höchstens 1 Person Unterschied) und aufeinanderfolgende Scans kommen in verschiedene Gruppen. Auf der Beamer-Bühne steht standardmäßig nur die Gesamtzahl der gescannten Geräte, damit niemand abpassen kann, welche Gruppe als Nächstes gezogen wird.',
        badge: 'Fairer Zufallstopf'
      },
      {
        id: 'cl-370-2',
        type: 'neu',
        title: 'Farb-Vollbild auf Schülergeräten & individuelle Arbeitsaufträge je Gruppe',
        description: 'Nach dem QR-Scan (oder der Code-Eingabe) färbt sich das gesamte Display auf Smartphone oder iPad in einer von 12 kräftigen Erkennungsfarben. Lehrkräfte können sowohl einen allgemeinen Auftrag als auch für jede einzelne Gruppe/Station einen eigenen Arbeitsauftrag hinterlegen, der sofort auf dem Schülergerät und den druckbaren A4-Tischkarten erscheint.',
        badge: 'Farb-Vollbild & Aufträge'
      },
      {
        id: 'cl-370-3',
        type: 'neu',
        title: 'Versteckter Lehrer-Spickzettel, Tafel-Import & A4-Tischkarten-Druck',
        description: 'Über den zuschaltbaren „Spickzettel“ sieht die Lehrkraft in Echtzeit die genaue Verteilung je Gruppe. Zudem lassen sich die Schülerlisten aus dem Gruppen-Generator der Digitalen Tafel mit einem Klick übernehmen sowie farbige Tischkarten und Falt-Aufsteller direkt im Browser als A4-Blatt drucken.',
        badge: 'Spickzettel & Tafel-Brücke'
      },
      {
        id: 'cl-370-4',
        type: 'verbessert',
        title: '100% DSGVO-konform & automatische 2-Tage-Datenbankbereinigung (48h TTL)',
        description: 'Es werden keinerlei Schülernamen in der Cloud gespeichert; jedes Gerät merkt sich nur seine Gruppennummer für die laufende Runde (erneutes Scannen verbraucht keinen weiteren Platz). Alle Runden-Daten haben eine strikte Vorhaltezeit von maximal 48 Stunden und werden danach automatisch aus Firestore und dem Gerätespeicher entfernt.',
        badge: 'DSGVO & 48h Auto-Cleanup'
      }
    ]
  },
  {
    version: '3.6.0',
    title: 'Digitaler Museumsrundgang (3D-Saal): Virtuelle Klassenausstellungen mit PPTX/PDF/Audio/Video, Beamer-Führung & Cloudflare R2',
    date: '20. November 2026',
    isLatest: false,
    highlight: 'Neues Highlight für alle Unterrichtsfächer: Mit dem Digitalen Museumsrundgang (https://digitalesmuseum.vercel.app/) wird der klassische „Gallery Walk“ zum interaktiven 3D-Erlebnis. Schülerinnen und Schüler reichen Plakate, mehrseitige PDFs, PowerPoint-Präsentationen (.pptx), Audio-Podcasts oder Lernvideos per 6-stelligem Code ein – danach wandert die gesamte Klasse frei oder im synchronisierten Beamer-Führungsmodus durch den 3D-Museumssaal mit Schulsiegel im Giebel, vergibt Likes, verortet Fragen auf dem Exponat und gibt kriteriengeleitetes Sterne-Feedback.',
    items: [
      {
        id: 'cl-360-1',
        type: 'neu',
        title: 'Begehbarer 3D-Museumssaal (WebGL) mit 3 Architektur-Stilen & HBS-Portal',
        description: 'Frei begehbarer 3D-Ausstellungssaal (mit 2D-Karussell-Fallback) in den Stilen „Klassisch“ (Weinrot & Goldrahmen), „Moderne Galerie“ und „Bei Nacht (Spotlights)“ – inklusive Heimbürgeschule-Siegel im Eingangs-Giebel, Grundriss-Minimap und mehrseitigem Blättern direkt am Bilderrahmen.',
        badge: '3D-Museumssaal'
      },
      {
        id: 'cl-360-2',
        type: 'neu',
        title: 'Multimediale Exponate: Bilder, PDFs, automatischer PPTX-Konverter, Audio & Video',
        description: 'Unterstützt Einzelbilder, mehrseitige PDF-Dokumente (mit Seitenauswahl), PowerPoint-Dateien (.pptx werden direkt im Browser in Einzelfolien und PDF umgewandelt), Videos (.mp4/.mov/.webm), eigenständige Audio-Exponate (.mp3/.m4a/.wav) sowie gesprochene Audio-Kommentare zu Plakaten – gespeichert in Cloudflare R2.',
        badge: 'PPTX • PDF • Audio • Video'
      },
      {
        id: 'cl-360-3',
        type: 'neu',
        title: 'Lesehilfen-Zeichner, ortsgebundene Fragen & 3-Kriterien-Sterne-Feedback',
        description: 'Einreichende können eigene Lesehilfen (Textmarker, Kreise, Pfeile, Freihandstift) auf ihren Seiten einzeichnen. Beim Rundgang lassen sich Fragen und Kommentare per Klick exakt an einer Bildstelle anheften und strukturierte Rückmeldungen („Das ist euch gut gelungen“ / „Ein Tipp“) vergeben.',
        badge: 'Peer-Feedback & Annotationen'
      },
      {
        id: 'cl-360-4',
        type: 'neu',
        title: 'Lehrkraft-Cockpit mit HBS-PIN-Sync, Drag-&-Drop-Sammelupload, Beamer-Führung & R2-Cleanup',
        description: 'Synchronisierte Kollegiums-Anmeldung (inkl. Anrede Frau/Herr aus der Vertretungsstatistik), 3-Phasen-Steuerung (Aufbau, Rundgang, Geschlossen), Lehrer-Sammelupload per Drag & Drop, Live-Beamer-Führung (alle Schülergeräte folgen dem Smartboard) sowie restloses Löschen von Ausstellungen samt aller Cloudflare-R2-Dateien.',
        badge: 'Lehrkraft-Cockpit & R2'
      }
    ]
  },
  {
    version: '3.5.0',
    title: 'Epochenhub (Beta) im App-Portal integriert: 8 interaktive 16-Bit Geschichtsabenteuer (70 Kapitel) & Natur-Atlas',
    date: '20. November 2026',
    isLatest: false,
    highlight: 'Neues Geschichts-Portal für Unterricht & Kollegium: Das Epochenhub (https://epochenhub.vercel.app/) ist ab sofort mit offiziellem Beta-Banner im App-Portal unter „Schüler & Unterricht“ sowie „Lehrerzimmer & Kollegium“ verankert. Es bündelt 8 interaktive 16-Bit Top-Down-Geschichtsabenteuer mit insgesamt 70 Kapiteln von der Steinzeit (40.000 v. Chr.) bis zur Reformation (1555 n. Chr.) – inklusive chronologischer Zeitreise, 16-Bit Natur-Atlas (Flora & Fauna), Schüler-Zeitreise-Pass (Chrono-Pass), Smartboard-QR-Codes und A4-Hefterblatt-Druck.',
    items: [
      {
        id: 'cl-350-1',
        type: 'neu',
        title: 'Epochenhub (Beta) mit Beta-Banner im App-Portal verankert',
        description: 'Direktstart des Epochenhubs unter https://epochenhub.vercel.app/ (deklariert mit eigenem Beta-Banner in der Bento-, Kompakt- und Detailansicht) sowie Schnell-QR-Code für Schüler-iPads und Smartboards.',
        badge: 'Epochenhub (Beta)'
      },
      {
        id: 'cl-350-2',
        type: 'neu',
        title: '8 spielbare 16-Bit Geschichts-Expeditionen mit 70 Kapiteln (Klasse 5–8)',
        description: 'Umfasst alle 8 Epochenspiele nach Thüringer Lehrplan: Steinzeit bis Eisenzeit (6 Kap.), Altes Ägypten (6 Kap.), Antikes Griechenland (10 Kap.), Römisches Reich (12 Kap.), Die Germanen (8 Kap.), Die Wikinger (12 Kap.), Europäisches Mittelalter / Feudalsystem (8 Kap.) sowie Die Reformation 1517–1555 (8 Kap.). Jedes Kapitel ist im Unterricht einzeln direkt anwählbar.',
        badge: '8 Spiele • 70 Kapitel'
      },
      {
        id: 'cl-350-3',
        type: 'neu',
        title: 'Interaktiver 16-Bit Natur-Atlas (Flora & Fauna) & Chrono-Pass',
        description: 'Neben der chronologischen Zeitleiste und der Raster-Ansicht bietet das Epochenhub einen interaktiven 16-Bit Natur-Atlas (Bestiarium & Herbarium der Epochen) sowie einen lokalen Schüler-Zeitreise-Pass zum Stempeln erforschter Epochen – 100 % DSGVO-konform und ohne Login.',
        badge: 'Natur-Atlas & Pass'
      },
      {
        id: 'cl-350-4',
        type: 'neu',
        title: 'Didaktische Unterrichtswerkzeuge: 27-Begriffe-Lexikon, Hefter-Codes & A4-Hefterblatt',
        description: 'Jedes Spiel enthält ein progressives Fachlexikon mit 27 Lehrplan-Begriffen und Vorlesefunktion, 5 interaktive Mitmach-Stationen, einen 360°-Quelleninspektor, deterministische Hefter-Speichercodes für das Geschichtsheft sowie ein 1-Klick A4-Hefterblatt-Drucksystem.',
        badge: 'Didaktik & A4-Druck'
      }
    ]
  },
  {
    version: '3.4.1',
    title: 'Dateiablage 2.0: Rekursive Ordner-Zählung, Finder-Listenansicht mit Sortierung & sicheres Übernehmen',
    date: '17. November 2026',
    isLatest: false,
    highlight: 'Upgrade für die Dateiablage & den Materialpool: Oberordner zählen ab sofort alle Dateien in beliebig tief verschachtelten Unterordnern mit, das Verschieben bzw. Übernehmen aus dem Kollegiums-Austausch in „Mein Speicher“ ordnet die Datei zuverlässig der angemeldeten Lehrkraft zu, und die neue Finder-/Explorer-Listenansicht sortiert Ordner und Dateien gemeinsam nach Name, Typ/Fach, Größe, Ersteller und Datum.',
    items: [
      {
        id: 'cl-341-1',
        type: 'behoben',
        title: 'Rekursive Dateizählung über alle Unterordner hinweg',
        description: 'Übergeordnete Ordner (z. B. Organisation oder Fachschaften) zeigen nun die Gesamtanzahl aller Dateien inklusive verschachtelter Unterordner sowie die Unterordner-Anzahl und Gesamtgröße an.',
        badge: 'Ordner-Baum'
      },
      {
        id: 'cl-341-2',
        type: 'behoben',
        title: 'Zuverlässiges Übernehmen/Verschieben in „Mein Speicher“',
        description: 'Beim Übernehmen einer Datei aus dem Kollegiums-Austausch in den persönlichen Bereich wird nun immer die eigene Nutzer-ID gesetzt (bei Dateien anderer Kollegen wird eine sichere persönliche Kopie erzeugt, ohne das Original im Austausch zu löschen) – inkl. 1-Klick-Sprung in „Mein Speicher“.',
        badge: 'Mein Speicher'
      },
      {
        id: 'cl-341-3',
        type: 'neu',
        title: 'Finder-/Explorer-Listenansicht mit Spalten-Sortierung',
        description: 'Die Listenansicht vereint Ordner und Dateien in einer sortierbaren Tabelle (Name, Typ/Fach, Größe/Inhalt, Erstellt von, Geändert) mit auf-/absteigender Sortierung, „Ordner oben“-Option und direkter Umbenennen- sowie Teilen-/Übernehmen-Aktion in beiden Ansichten.',
        badge: 'Finder-Liste'
      },
      {
        id: 'cl-341-4',
        type: 'neu',
        title: 'Drag & Drop sowie Kopieren, Ausschneiden & Einfügen',
        description: 'Dateien und ganze Ordner (inkl. Unterordner) lassen sich ab sofort per Drag & Drop auf Zielordner, Pfad-Breadcrumbs oder die Bereiche „Mein Speicher“ / „Kollegiums-Austausch“ ziehen. Alternativ stehen an jeder Datei und jedem Ordner „Kopieren“ und „Ausschneiden“ mit einer „Hier einfügen“-Leiste bereit (inkl. Zyklusschutz).',
        badge: 'Drag & Drop / Clipboard'
      }
    ]
  },
  {
    version: '3.4.0',
    title: 'Schuljahres-Sync der Kollegenliste, Smartboard-PIN-Sperre, aufgeräumter Header & PWA-Update-Banner',
    date: '17. November 2026',
    isLatest: false,
    highlight: 'Großes Qualitäts- & Bedienbarkeits-Update für den Schulalltag: Die Login-Liste synchronisiert sich ab sofort streng nach dem aktiven Schuljahr aus der Vertretungsstatistik, sodass ehemalige Kolleginnen und Kollegen automatisch ausgeblendet werden. Dazu kommen eine Smartboard-PIN-Sperre gegen versehentliches Verlassen im Unterricht, ein schnellerer Tablet-/Handy-Login mit Ziffernblock und Auto-Submit, ein entschlackter Header sowie ein kontrolliertes PWA-Update-Banner.',
    items: [
      {
        id: 'cl-340-1',
        type: 'behoben',
        title: 'Schuljahres-Filter beim Vertretungsstatistik-Sync der Login-Liste',
        description: 'Der Echtzeit-Abgleich mit der Vertretungsstatistik (schools/HBS) wertet nun das aktuelle Schuljahr (staffStatus, Einträge und Monatskonfigurationen in yearsJson) aus. Ehemalige oder inaktive Kolleginnen und Kollegen aus früheren Schuljahren erscheinen nicht mehr im Login-Dropdown und werden im Admin-Panel sauber als „Archiv“ getrennt (ohne gespeicherte Vorlagen oder Dateien zu verlieren).',
        badge: 'Schuljahres-Sync'
      },
      {
        id: 'cl-340-2',
        type: 'neu',
        title: 'Smartboard-PIN-Sperre für den Klassenraum',
        description: 'Beim Wechsel aus dem Smartboard-/Beamer-Modus zurück in die Normalansicht oder Dateiablage verlangt das Portal ab sofort die persönliche 4-stellige Lehrkraft-PIN (bzw. Admin-Passwort). Zudem werden Menü- und Admin-Schaltflächen im Smartboard-Modus ausgeblendet.',
        badge: 'Unterrichtsschutz'
      },
      {
        id: 'cl-340-3',
        type: 'verbessert',
        title: 'Schnellerer Tablet- & Smartphone-Login (Ziffernblock, Vorauswahl, Auto-Submit)',
        description: 'Das PIN-Feld öffnet auf iPads und Smartphones direkt den Ziffernblock, erhält nach Namensauswahl automatisch den Fokus und meldet nach Eingabe der 4. Ziffer ohne zusätzlichen Klick an. Die zuletzt genutzte Lehrkraft bleibt auf demselben Gerät vorausgewählt.',
        badge: 'Login-UX'
      },
      {
        id: 'cl-340-4',
        type: 'verbessert',
        title: 'Entschlackter Header & Browser-Zurück-Navigation',
        description: 'Sekundäre Werkzeuge (Tour, Handbuch, KI-Studio, Tischaufsteller, Wünsche, Changelog, Guide, Sortieren und + Link) sind nun einheitlich im Menü-Dropdown gebündelt. Außerdem werden Editor- und Presenter-Ansichten von Menti, Kahoot und Oncoo in der Browser-History geführt, sodass der Zurück-Button intuitiv zurück ins Studio navigiert.',
        badge: 'Navigation & Cockpit'
      },
      {
        id: 'cl-340-5',
        type: 'neu',
        title: 'Automatische Service-Worker-Versionierung & Update-Banner',
        description: 'Jeder Produktions-Build erzeugt automatisch eine neue Service-Worker-Cache-Version. Steht auf einem iPad oder Rechner ein neues Portal-Update bereit, erscheint unten ein dezentes Banner zum kontrollierten Aktualisieren per Klick.',
        badge: 'PWA Update'
      }
    ]
  },
  {
    version: '3.3.0',
    title: 'HBS Schulalmanach im Portal integriert: 61 Volltexte, echte KI-Embeddingsuche & Themenübersicht',
    date: '17. November 2026',
    isLatest: false,
    highlight: 'Neues Flaggschiff-Werkzeug für das Kollegium: Der HBS Schulalmanach (https://hbsschulalmanach.vercel.app/) ist ab sofort fest im App-Portal unter „Lehrerzimmer & Kollegium“ und „Schulverwaltung & Organisation“ verlinkt. Über eine echte semantische KI-Embeddingsuche (gemini-embedding-001, 768 Dimensionen) lassen sich 61 vollständige Thüringer Rechtsvorschriften und schulinterne HBS-Konzepte (3.025 Abschnitte) in natürlicher Alltagssprache durchsuchen – inklusive Doppel-Verlinkung direkt ins Dokument und ins Thüringer Landesrecht.',
    items: [
      {
        id: 'cl-330-1',
        type: 'neu',
        title: 'HBS Schulalmanach im App-Portal verankert (Kollegium & Verwaltung)',
        description: 'Direktstart des HBS Schulalmanachs unter https://hbsschulalmanach.vercel.app/ mit komplettem Volltext-Korpus aus ThürSchulG, ThürSchulO (ab 01.08.2025), DienstO-L, VVOrg 2026/27, RiSU (KMK), VV Wandertage & Klassenfahrten, Dienstanweisung Gewalt & Kinderschutz, Nachteilsausgleich, Schulkonten sowie HBS-Schutzkonzept, Konzeptpapier und Hausordnung.',
        badge: 'Neue App'
      },
      {
        id: 'cl-330-2',
        type: 'neu',
        title: 'Echte Alltagssprache-Embeddingsuche (gemini-embedding-001) + Sofort-Modus',
        description: 'Kolleginnen und Kollegen können Fragen völlig frei in Alltagssprache formulieren, ohne Paragraphennummern zu kennen. Neben der 3-Stufen-KI-Auswertung steht der Modus „Nur Embeddingsuche (Sofort)“ bereit, der die Top-10-Originalfundstellen mit Relevanzwert in Sekundenbruchteilen anzeigt.',
        badge: 'KI-Embeddingsuche'
      },
      {
        id: 'cl-330-3',
        type: 'neu',
        title: 'Doppel-Verlinkung (Im Dokument & Online-Referenz) + Kompakte Themenübersicht',
        description: 'Jeder Treffer bietet einen Klick in den In-App-Reader (mit Vorheriger-/Nächster-Abschnittsnavigation und Seitenzahl) sowie den direkten Deep-Link ins Thüringer Landesrecht bzw. offizielle Portal. Eine neue Startseiten-Übersicht und der nach 8 Themen gruppierte Gesetzeskatalog machen alle 61 Dokumente sofort transparent.',
        badge: 'Verlinkung & Katalog'
      }
    ]
  },
  {
    version: '3.2.0',
    title: 'HBS Oncoo 2.0: Placemat-Gruppenkonsens, Smartboard Touch-Kartenabfrage, dynamische Zielscheiben (2–10) & Helfersystem',
    date: '9. November 2026',
    isLatest: false,
    highlight: 'Großes Interaktions-Update für das kooperative Lernmethoden-Modul HBS Oncoo: Schülerinnen und Schüler können den Gruppenkonsens in der Placemat-Methode ab sofort direkt vom Handy/Tablet formulieren und an die Tafel übertragen. Die Kartenabfrage startet nun standardmäßig als offene, touch-optimierte Pinnwand (Pointer Events) mit automatischer Einrast-Funktion für frei definierbare Spalten. Die Zielscheibe unterstützt flexible Skalen von 2 bis 10 Ringen mit bis zu 6 frei benennbaren Kriterien, das Helfersystem erlaubt konkrete Aufgabenstellungen/Stationen und die Teilnehmerzählung wurde präzisiert.',
    items: [
      {
        id: 'cl-320-1',
        type: 'neu',
        title: 'Placemat: Mobiler Gruppenkonsens & 4-Quadranten-Einsicht (Think-Pair-Share)',
        description: 'In der Schüleransicht (QR-Code-Scan oder PIN) kann in Phase 3 (Share) nahtlos zwischen dem eigenen Außenfeld (Think) und dem gemeinsamen Gruppenkonsens (Share) gewechselt werden. Schüler sehen die Notizen aller 4 Tischecken (Norden, Osten, Süden, Westen) direkt auf ihrem Smartphone-Bildschirm und können den vereinbarten Konsens formulieren, der sofort live im Zentrum der Tafel-Placemat und in der Cloud erscheint.',
        badge: 'Placemat Share'
      },
      {
        id: 'cl-320-2',
        type: 'neu',
        title: 'Kartenabfrage: Standardmäßig freie Pinnwand mit Smartboard-Touch & magnetischen Spalten',
        description: 'Neue Kartenabfragen starten standardmäßig auf einer weiten, freien Pinnwand-Fläche mit Dot-Grid-Muster. Alle Kärtchen lassen sich per Finger- oder Whiteboardstift-Touch (Pointer Events mit Pointer Capture) völlig frei an der interaktiven Tafel verschieben. Über „+ Spalte“ kann die Lehrkraft jederzeit flexible Kategorien anlegen: Hineingezogene Kärtchen leuchten auf und rasten ein, herausgezogene Kärtchen werden wieder zu frei schwebenden Notizen.',
        badge: 'Smartboard Touch'
      },
      {
        id: 'cl-320-3',
        type: 'verbessert',
        title: 'Zielscheibe: Frei wählbare Skala (2 bis 10 Ringe) & bis zu 6 Kriterien',
        description: 'Im Erstellungs-Modal kann die Bewertungsskala flexibel zwischen 2 (z. B. Ja/Nein) und 10 Stufen (z. B. Schulnoten) eingestellt werden. Zudem können bis zu 6 Auswertungskriterien frei benannt, hinzugefügt und gelöscht werden. Die konzentrische Vektor-Zielscheibe an der Tafel sowie die mobilen Bewertungs-Buttons passen sich vollautomatisch an die gewählte Skalierung an.',
        badge: 'Zielscheibe 2–10'
      },
      {
        id: 'cl-320-4',
        type: 'verbessert',
        title: 'Helfersystem: Aufgaben & Stationen durch Lehrkraft frei definierbar',
        description: 'Beim Anlegen des Helfersystems kann die Lehrkraft die konkreten Aufgabenstellungen oder Lernstationen des Unterrichts (z. B. Station 1: Bruchrechnen, Station 2: Textaufgaben etc.) hinterlegen. Das Dropdown-Menü auf den Schüler-Geräten zeigt exakt diese Stationen an, sodass sich Schüler passgenau als hilfesuchend (🆘) oder helfend (💡) eintragen können.',
        badge: 'Peer-Teaching'
      },
      {
        id: 'cl-320-5',
        type: 'behoben',
        title: 'Teilnehmerzahl: Korrekte Zählung aktiver Schüler im Placemat',
        description: 'Behebung des statischen Fallbacks, der im Oncoo-Presenter unabhängig von der tatsächlichen Schüleranzahl immer „4“ anzeigte. Die Teilnehmerzahl errechnet sich nun präzise anhand der aktiven Beitragsleistenden und verbundenen Schülerinnen und Schüler.',
        badge: 'Bugfix Live-Count'
      }
    ]
  },
  {
    version: '3.1.0',
    title: 'HBS Menti Asynchrone Umfragen (Audience Pace), Dauerhafte Gültigkeit & Ergebnis-Auswertungszentrum',
    date: '9. November 2026',
    isLatest: false,
    highlight: 'Einführung des asynchronen Mentimeter-Umfragemodus (Audience Pace) mit konfigurierbarer Gültigkeitsdauer (2 Tage, 7 Tage Menti-Standard, 14 Tage, 30 Tage oder dauerhaft): Umfragen bleiben vollständig unabhängig von Login-Sitzungen des Erstellers in der Cloud aktiv. Kolleginnen und Kollegen können per Freigabe-Link selbstgesteuert durch alle Folien navigieren. Alle Ergebnisse werden dauerhaft in Google Cloud Firestore gesichert und lassen sich jederzeit über das neue interaktive Ergebnis-Dashboard einsehen, drucken oder am Smartboard präsentieren.',
    items: [
      {
        id: 'cl-310-1',
        type: 'neu',
        title: 'Asynchroner Umfrage-Modus (Audience Pace) wie beim echten Mentimeter',
        description: 'Jede Menti-Präsentation kann nun als selbstgesteuerte Umfrage für das Kollegium freigegeben werden. Der erzeugte Teilnahme-Link und QR-Code funktionieren dauerhaft – auch wenn die erstellende Lehrkraft aus dem Schulapps-Portal ausgeloggt ist oder der Browser geschlossen wird. Kolleginnen und Kollegen blättern selbstständig Frage für Frage durch und senden ihre Stimmen ab.',
        badge: 'Audience Pace'
      },
      {
        id: 'cl-310-2',
        type: 'neu',
        title: 'Konfigurierbare Gültigkeitsdauer (2, 7, 14, 30 Tage oder Dauerhaft)',
        description: 'Über das neue Freigabemenü („Umfrage-Link“) lässt sich die Laufzeit nach Mentimeter-Vorbild flexibel definieren (2 Tage Schnellumfrage, 7 Tage Standard, 14 Tage, 30 Tage oder unbegrenzt). Eine smarte Status-Plakette im Dashboard zeigt die verbleibende Restzeit an. Mit einem Klick auf „+7 Tage verlängern“ kann jede Umfrage reaktiviert werden.',
        badge: 'Gültigkeitsdauer'
      },
      {
        id: 'cl-310-3',
        type: 'neu',
        title: 'Interaktives Auswertungszentrum & permanentes Ergebnis-Archiv',
        description: 'Loggt sich der Ersteller Tage später wieder ein, erscheint direkt auf der Kachel die Anzahl der eingegangenen Stimmen. Ein Klick auf „Ergebnisse“ öffnet die Gesamtauswertung mit hochauflösenden Diagrammen, Wortwolken mit Frequenztabellen, Skalenmittelwerten, 2x2-Priorisierungsquadranten und Freitext-Karten. Die Ergebnisse können ausgedruckt, am Beamer präsentiert oder für eine neue Gruppe zurückgesetzt werden.',
        badge: 'Auswertung & Export'
      },
      {
        id: 'cl-310-4',
        type: 'verbessert',
        title: 'Responsiver Self-Service-Voter mit Fortschrittsanzeige & Ergebniseinsicht',
        description: 'Der mobile Voter erkennt selbstgesteuerte Umfragen automatisch und blendet einen Fortschrittsbalken („Frage X von Y“) mit Vor- und Zurück-Navigation ein. Antworten werden zuverlässig per Firestore-Cloudpush gespeichert. Nach Abschluss bedankt sich das System mit einer Bestätigung und erlaubt – falls freigegeben – einen Blick auf den aktuellen Zwischenstand der Kollegiums-Ergebnisse.',
        badge: 'Mobile Voter'
      }
    ]
  },
  {
    version: '3.0.0',
    title: 'Cloudflare R2 Dateiablage, Workers AI Sprachdiktat, Web Analytics & HBS Kahoot Live-Sync',
    date: '5. November 2026',
    isLatest: false,
    highlight: 'Einführung des schuleigenen Datei- und Ordnersystems auf Cloudflare R2 Basis (10 GB kostenloser Speicher, 0 € Egress-Kosten, Trennung von persönlichem Bereich und Kollegiums-Austausch), KI-Sprachdiktat via Cloudflare Workers AI Whisper & Web Speech API, Tafelbild-Cloudspeicherung mit Miniatur-Vorschauen, DSGVO-konforme Web Analytics, Kahoot Live-Player Stabilisierung sowie responsiver Header-Schutz für Arbeitsplatz-Monitore.',
    items: [
      {
        id: 'cl-300-1',
        type: 'neu',
        title: 'Dateiablage & Ordnersystem (Cloudflare R2 + Firestore)',
        description: 'Zentrale, unbegrenzte Dateiablage für das Kollegium: Streng isolierter persönlicher Speicher („Mein Speicher“) für eigene Entwürfe und gemeinsamer „Kollegiums-Austausch“ mit vorkonfigurierten Fachschaftsordnern (Mathematik, Deutsch, Englisch, Biologie etc.). Drag & Drop Upload bis 30 MB, Breadcrumb-Navigation, Echtzeit-Synchronisation via Firestore und 10-GB-Quota-Monitor.',
        badge: 'Cloudflare R2'
      },
      {
        id: 'cl-300-2',
        type: 'neu',
        title: 'Direkte KI-Weiterverwendung im Kahoot-Nachbau (⚡ 1-Klick-Quiz)',
        description: 'Aus jedem hinterlegten Arbeitsblatt oder Textauszug per Klick auf das Blitzsymbol ⚡ sekundenschnell ein spielbares Kahoot-Quiz generieren lassen. Google Gemini Flash liest den Dokumentenkontext ein und formuliert passgenaue Multiple-Choice-Fragen inklusive Erklärungen. Alternativ kann jedes Material direkt im Kahoot-Generator über „📁 Aus Dateiablage wählen“ geladen werden.',
        badge: 'Gemini KI & Kahoot'
      },
      {
        id: 'cl-300-3',
        type: 'neu',
        title: 'Verknüpfung mit Unterrichtsbaukasten & Digitaler Tafel',
        description: 'Materialien lassen sich mit einem Klick per signiertem Deep-Link im Thüringer KI-Unterrichtsbaukasten öffnen oder als PDF- und Bild-Widget im Vollbild auf die Digitale Smartboard-Tafel projizieren.',
        badge: 'Interoperabilität'
      },
      {
        id: 'cl-300-4',
        type: 'neu',
        title: 'Integrierte Dokumentenvorschau (PDF, Bild, Audio)',
        description: 'Eingebauter Viewer für PDFs, Bilddateien und Audios direkt im Portal ohne Downloadzwang – inklusive schneller Download-Links über zeitlich signierte Presigned URLs (S3).',
        badge: 'Dokumenten-Viewer'
      },
      {
        id: 'cl-300-5',
        type: 'verbessert',
        title: 'Bugfix & Härtung: HBS Kahoot Live-Player Antwortsynchronisation',
        description: 'Behebung des Aussetzers von Antworttasten auf Schüler-Smartphones bei Zwischenfragen: Durch einen monotonen Zeitstempel-Schutz (updatedAt-Guard) wird verhindert, dass verzögerte Hintergrund-Heartbeats einen neueren Fragenstatus überschreiben. Zusätzlich garantiert ein ausfallsicherer 4-Farben-Gamepad-Fallback die lückenlose Anzeige aller Tasten, selbst wenn Fragepakete im instabilen Mobilfunknetzwerk verzögert eintreffen.',
        badge: 'Live-Sync Bugfix'
      },
      {
        id: 'cl-300-6',
        type: 'neu',
        title: 'Admin-Speicherübersicht & Kollegiums-Monitoring',
        description: 'In der Administrator-Übersicht sehen Schulleitung und IT-Beauftragte nun live die Belegung des Cloudflare R2 Speichers (Gesamtbelegung des 10-GB-Pools, Anzahl aktiver Lehrkräfte und Dateien). In der Kollegiumstabelle wird pro Lehrkraft der exakte Speicherverbrauch mit Datei- und Fachschaftsaufteilung angezeigt. Über einen Klick auf den Spaltenkopf lässt sich das Kollegium absteigend nach Speicherbelegung sortieren.',
        badge: 'Admin & Speicher'
      },
      {
        id: 'cl-300-7',
        type: 'neu',
        title: '1-Klick-Deprovisionierung scheidender Lehrkräfte mit Materialschutz',
        description: 'Scheidet eine Lehrkraft aus dem Schuldienst aus, kann sie im Admin-Panel mit einem Klick vollständig deprovisioniert werden: Alle privaten Dateien werden restlos aus Cloudflare R2 und Firestore gelöscht. Über eine smarte Option („Fachschafts-Materialien im Austausch erhalten“) bleiben erstellte Fachschaftsmaterialien der Schule erhalten und werden automatisch auf „Fachschaft (Ehemalige Lehrkraft)“ übertragen, sodass keine wertvollen Unterrichtsmaterialien verloren gehen.',
        badge: 'DSGVO & Deprovisioning'
      },
      {
        id: 'cl-300-8',
        type: 'neu',
        title: 'Digitale Schultafel: R2-Cloudspeicherung & automatische Miniatur-Vorschauen',
        description: 'Tafelbilder werden ab sofort automatisch in Cloudflare R2 gesichert und mit einem Live-Miniaturbild (Thumbnail) versehen. Dies entlastet die Firestore-Datenbank vollständig vom 1-MB-Dokumentenlimit und ermöglicht im Auswahlmenü „Tafelbilder & Vorlagen“ sowie im Admin-Panel gestochen scharfe Bildvorschauen des tatsächlichen Tafelstands.',
        badge: 'Digitale Tafel & R2'
      },
      {
        id: 'cl-300-9',
        type: 'neu',
        title: 'Cloudflare Web Analytics & 100 % DSGVO-konformes Schul-Cockpit',
        description: 'Vollständige Integration von Cloudflare Web Analytics mit SPA-Routenerkennung (#tafel, #kahoot, #menti, #oncoo, #ablage). Völlig frei von Cookies und IP-Logging (kein Cookie-Banner erforderlich). Der neue Admin-Reiter „Statistik & Analytics“ bietet ein Token-Verwaltungscockpit, einen Direktzugriff auf das Cloudflare-Dashboard, eine Live-Client-Diagnose (Endgeräte, Auflösung, Cloudflare-Latenz) sowie ein aggregiertes Nutzungsranking der beliebtesten Schul-Apps.',
        badge: 'Analytics & DSGVO'
      },
      {
        id: 'cl-300-10',
        type: 'neu',
        title: 'Cloudflare Workers AI (Whisper) & Live-Sprachdiktat für Tafel & Kahoot',
        description: 'Integriertes KI-Sprachdiktat für Lehrkräfte und Schüler: Per Klick auf das Mikrofon-Symbol 🎤 in der Digitalen Schultafel oder im Kahoot-KI-Generator können Texte, Tafelnotizen, Arbeitsanweisungen oder Quiz-Prompts freihändig eingesprochen werden. Ein hybrider Dual-Engine-Ansatz kombiniert latenzfreie Browser-Spracherkennung (Web Speech API) für sofortiges Echtzeit-Feedback mit Cloudflare Workers AI Whisper für hochpräzise Transkription bei komplexen Fachbegriffen – vollkommen kostenlos im Cloudflare Free Tier (bis zu 4 Stunden Spracherkennung pro Tag).',
        badge: 'Workers AI & Audio'
      },
      {
        id: 'cl-300-11',
        type: 'verbessert',
        title: 'Responsives Header-Layout & Ausfallsicherer Abmelde-Button',
        description: 'Optimierung des oberen Navigationsbereichs für kompakte Schulmonitore, Laptops und alternative Bildschirm-Seitenverhältnisse (z. B. 1280×1024, 1366×768, 1440×900 oder Windows 125 % Skalierung): Der Abmelde-Button ist nun rot akzentuiert und fest verankert (shrink-0), sodass er unter keinen Umständen vom rechten Bildschirmrand verdrängt wird. Auf Bildschirmen unter 27 Zoll werden selten genutzte Hilfetools elegant in einem aufklappbaren „Mehr ▾“-Menü gebündelt und die Ansichten-Leiste schrumpft inaktiv auf Symbole, wodurch über 600 px horizontaler Freiraum gewonnen werden.',
        badge: 'Responsivität & UI'
      }
    ]
  },
  {
    version: '2.9.0',
    title: 'Vollintegration der TIP Matchingplattform (TipSwitch) & TinyWow-Tools',
    date: '4. November 2026',
    isLatest: false,
    highlight: 'Vollintegration der interaktiven Tinder-Style Matchingplattform „TipSwitch“ für den Tag in der Praxis (TIP) an der Heimbürgeschule Kahla: 53 regionale Kooperationsbetriebe, 4-stelliges Kürzel-Login, Live-Firestore-Sync, Turnus-Plätze-Cockpit für Lehrkräfte, PWA mit offiziellem HBS-Schulsiegel sowie Aufnahme der TinyWow-Werkzeugsuite.',
    items: [
      {
        id: 'cl-290-1',
        type: 'neu',
        title: 'Vollintegration: TIP Matchingplattform (TipSwitch)',
        description: 'Die offizielle Betriebe-Matchingplattform (https://tipswitch.vercel.app/) für den Tag in der Praxis (TIP) der Klassenstufen 8 und 9 ist ab sofort nahtlos im Portal unter „Unterricht & Schüler“ sowie „Lehrerzimmer & Kollegium“ eingebunden – inklusive Smartboard-QR-Code, Direktstarter und Eintrag im Admin-Passwort-Tresor.',
        badge: 'Berufsorientierung'
      },
      {
        id: 'cl-290-2',
        type: 'neu',
        title: 'Tinder-Style Matching für Schüler (53 regionale Partnerbetriebe)',
        description: 'Schülerinnen und Schüler erkunden spielerisch alle 53 regionalen Kooperationsbetriebe der Heimbürgeschule: Wischen nach links (Weiter), Wischen nach rechts (Interesse/Merken) und Wischen nach oben (⭐ Traumberuf / Super-Like mit Konfetti-Animation). Inklusive Branchenfiltern, verlinkten EduPage-PDF-Steckbriefen und Direktverbindung zu den Ausbildungsberufen.',
        badge: 'Swipe-Matching'
      },
      {
        id: 'cl-290-3',
        type: 'neu',
        title: 'Sanfter AutoScrollText & PWA mit offiziellem HBS-Schulsiegel',
        description: 'Für Smartphones und Tablets optimiert: Längere Betriebsbeschreibungen gleiten nach kurzer Lesepause per GPU-beschleunigtem Sanftlauf automatisch durch und stoppen bei Berührung. Volle Unterstützung von iOS Safe-Areas (Notch, Dynamic Island & Home-Bar) und Standalone-PWA mit offiziellem Heimbürgeschule-Schulsiegel im App-Icon.',
        badge: 'Mobile & UX'
      },
      {
        id: 'cl-290-4',
        type: 'neu',
        title: 'Niedrigschwelliger Schüler-Zugang (4-Buchstaben-Kürzel & Klassen 8a–9c)',
        description: 'Einstieg ohne Hürden: Gemäß dem Schulstandard school-student-auth loggen sich Schüler einfach mit ihrem 4-stelligen Kürzel (z. B. LMUE aus Vor- und Nachname) ein – komplett ohne E-Mail-Adresse oder Passwort. Vollständige Klassenstufen-Matrix für 8a, 8b, 8c, 9a, 9b und 9c.',
        badge: 'Schüler-Login'
      },
      {
        id: 'cl-290-5',
        type: 'neu',
        title: 'Lehrkraft-Souveränität & Turnus-Verwaltung (Cockpit)',
        description: 'Geschütztes Lehrer-Cockpit mit Schulleitungspasswort: Echtzeit-Übersicht aller Schülerwünsche und Top-Favoriten, 1-Klick-Kopierfunktion für Login-Kürzel und Filter nach Klassenstufen. Erstmals können Lehrkräfte die TIP-Praktikumsplätze je Betrieb für alle vier Durchgänge (Turnus 1–4) manuell und feingranular konfigurieren sowie alle 53 Betriebe per Knopfdruck in die Cloud synchronisieren.',
        badge: 'Lehrer-Cockpit'
      },
      {
        id: 'cl-290-6',
        type: 'verbessert',
        title: 'Firebase Firestore Cloud-Synchronisation mit Ausfallschutz',
        description: 'Zwei-Wege-Synchronisation mit der Schul-Datenbank (tag-in-der-praxis-kahla): Schülerpräferenzen und Turnus-Plätze werden sofort in der Cloud gesichert. Bei instabilem Schul-WLAN sichert der intelligente Offline-Cache im lokalen Gerätespeicher (localStorage) die unterbrechungsfreie Nutzung.',
        badge: 'Cloud & Offline'
      },
      {
        id: 'cl-290-7',
        type: 'neu',
        title: 'Integration: TinyWow (Über 200 kostenlose Online-Werkzeuge)',
        description: 'Das Schweizer Taschenmesser für Dateien im Schulalltag (https://tinywow.com/): Über 200 kostenlose Online-Tools zum Konvertieren, Bearbeiten und Komprimieren von PDFs, Bildern, Videos und Office-Dokumenten – direkt im Browser nutzbar, 100% kostenlos und ohne Anmeldung.',
        badge: 'Werkzeugsuite'
      }
    ]
  },
  {
    version: '2.8.1',
    title: 'Zentraler PIN-Sync & Multi-User-Studio für Gamificationstudio-Geschichte',
    date: '15. Oktober 2026',
    isLatest: false,
    highlight: 'Nahtlose Integration der zentralen Lehrer-PINs aus der Vertretungsstatistik in das Gamificationstudio-Geschichte: Duales Zugangs-Gate, persönliche Entwürfe und schulweites Kollegiums-Archiv mit Google-Drive-Sync.',
    items: [
      {
        id: 'cl-281-1',
        type: 'neu',
        title: 'Zentraler Lehrer-PIN-Sync für das Gamificationstudio-Geschichte',
        description: 'Lehrkräfte der Heimbürgeschule können sich im Studio von „Gamificationstudio-Geschichte“ (Helfer des Pharaos) ab sofort direkt mit ihrer gewohnten persönlichen 4-stelligen PIN aus der zentralen Vertretungsstatistik anmelden. Berechtigungen und Profile synchronisieren sich in Echtzeit über Firebase Firestore mit vollwertigem Offline-Ausfallschutz.',
        badge: 'Authentifizierung'
      },
      {
        id: 'cl-281-2',
        type: 'neu',
        title: 'Getrenntes Zugangs-Gate (Schüler vs. Lehrkraft)',
        description: 'Duales Einstiegsportal: Schüler gelangen ohne Login per Freigabecode (z. B. ROM01, EGY01) direkt in ihr Spiel, während Lehrkräfte über ihre 4-stellige PIN sofort erkannt werden (z. B. „Willkommen, Frau Keller!“) und eine dauerhafte Sitzung auf ihrem Gerät erhalten.',
        badge: 'UI & UX'
      },
      {
        id: 'cl-281-3',
        type: 'neu',
        title: 'Persönliche Spiele, Entwürfe & Kollegiums-Archiv',
        description: 'Das Teacher-Studio trennt nun sauber zwischen privaten Unterrichtsentwürfen, offiziellen Meisterspielen und dem schulweiten Kollegiums-Archiv. Lehrkräfte können Kollegenspiele mit 1 Klick als eigene Vorlage duplizieren, bearbeiten und für die eigene Klasse freigeben.',
        badge: 'Gamification-Studio'
      },
      {
        id: 'cl-281-4',
        type: 'verbessert',
        title: 'Google-Drive-Cloud-Synchronisation mit Autor-Metadaten',
        description: 'Freigegebene Spiele werden mitsamt Autor-Metadaten im zentralen Google-Drive-Ordner der Schule abgelegt, sodass Schüler-Codes schulweit und geräteübergreifend abrufbar bleiben.',
        badge: 'Cloud-Sync'
      }
    ]
  },
  {
    version: '2.8.0',
    title: 'Zentraler Admin-Passwort-Tresor & Neue App-Integrationen',
    date: '15. Oktober 2026',
    isLatest: false,
    highlight: 'Neuer zentraler, verschlüsselter Admin-Passwort-Tresor im Admin-Panel mit 1-Klick-Kopierfunktion sowie Aufnahme von Helfer des Pharaos, Elternassistent und TIP Matching in das App-Portal.',
    items: [
      {
        id: 'cl-280-1',
        type: 'neu',
        title: 'Zentraler Admin- & Lehrerpasswort-Tresor',
        description: 'Alle Adminpasswörter, Schulleitungs-PINs und Lehrer-Zugangscodes der integrierten Schulapps (z. B. TIP 2.0, TIP Matching, Vertretungsstatistik, Getränkefundus, Mitmachbogen) sind nun gebündelt und geschützt im Admin-Panel abrufbar. Inklusive Ein-/Ausblenden-Umschalter (••••••), 1-Klick-Kopieren und Direktverlinkung zur jeweiligen App.',
        badge: 'Admin-Tresor'
      },
      {
        id: 'cl-280-2',
        type: 'neu',
        title: 'Integration: Helfer des Pharaos (Gamification-Geschichtsspiel)',
        description: 'Das interaktive 20-Runden Ägypten-Abenteuerspiel im Oregon-Trail-Stil für den Geschichtsunterricht (Klasse 5/6) wurde nahtlos mit animiertem Kronen-Icon, QR-Sofortscan und Beamer-Freigabe integriert.',
        badge: 'Unterricht'
      },
      {
        id: 'cl-280-3',
        type: 'neu',
        title: 'Integration: Digitaler Eltern- & Schulassistent',
        description: 'Der mehrsprachige Elternassistent mit Bildungswege-Kompass, Schultakt und KI-Sprechstunden-Leitfaden ist nun in den Bereichen Verwaltung und Kollegium verfügbar.',
        badge: 'Eltern & Kollegium'
      },
      {
        id: 'cl-280-4',
        type: 'neu',
        title: 'Integration: TIP Matching (TipSwitch)',
        description: 'Die Betriebe-Matching-Plattform für den Tag in der Praxis steht Schülern und Betreuungslehrkräften nun direkt als Web-App im Portal zur Verfügung.',
        badge: 'Berufsorientierung'
      }
    ]
  },
  {
    version: '2.7.2',
    title: 'Sanfter Autoscroll-Effekt für App-Beschreibungen & Optimierte Bereichs-Zuordnungen',
    date: '30. September 2026',
    isLatest: false,
    highlight: 'Intelligente Autoscroll-Animation für längere Beschreibungstexte bei 100% einheitlicher Kachelhöhe sowie flexible Mehrfachzuordnung von didaktischen Werkzeugen (z. B. Promptbaukasten, Promptbibliothek) in den Bereichen Kollegium und Unterricht.',
    items: [
      {
        id: 'cl-272-1',
        type: 'neu',
        title: 'GPU-beschleunigter Autoscroll-Effekt für App-Beschreibungen',
        description: 'Um die absolut einheitliche Kachelhöhe im Bento-Grid beizubehalten, scrollen Texte, die länger als 3 Zeilen sind, nach einer 3-sekündigen Lesepause automatisch und butterweich nach unten durch. Am Textende wird für 2,5 Sekunden pausiert, bevor die Ansicht geschmeidig an den Anfang zurückkehrt. Der Effekt pausiert bei Mausberührung (Hover) und erlaubt freies Scrollen per Mausrad oder Touch.',
        badge: 'UI & Animation'
      },
      {
        id: 'cl-272-2',
        type: 'verbessert',
        title: 'Erweiterte Bereichs-Zuordnung für Unterricht & Kollegium',
        description: 'Didaktische Doppelnutzungs-Apps wie der KI-Unterrichts-Baukasten (Unterrichtsvorbereitung für Lehrkräfte & Lernspiele für Schüler), die Promptbibliothek, Tag in der Praxis (Schüler-Reflexion & Lehrer-Cockpit) und Projektkompass 2.0 erscheinen nun intuitiv sowohl unter „Lehrerzimmer & Kollegium“ als auch unter „Unterricht & Schüler“. Der Beamer-/Smartboard-Modus bleibt dabei weiterhin geschützt und zeigt ausschließlich schülergerechte Tools.',
        badge: 'Kategorien & Navigation'
      }
    ]
  },
  {
    version: '2.7.1',
    title: 'Harmonisierung der Bento-App-Karten: Einheitliche Höhe, Ausrichtung & Symmetrie',
    date: '30. September 2026',
    isLatest: false,
    highlight: 'Optimierung des Bento-Grids für ein absolut einheitliches, ruhiges und harmonisches Gesamtbild: Sämtliche App-Karten besitzen nun eine einheitliche Höhe über alle Zeilen und Spalten hinweg, mit vertikal perfekt ausgerichteten Symbolen, zweizeiligen Titelblöcken, standardisierten 3-Zeilen-Beschreibungen und deckungsgleichen Aktionsleisten.',
    items: [
      {
        id: 'cl-271-1',
        type: 'verbessert',
        title: 'Einheitliche Kartenhöhe & lückenloses Raster',
        description: 'Beseitigung ungleicher Kartenlängen durch vollständige Höhenvererbung (h-full) über die 3D-Container-Hierarchie. Alle Kacheln schließen in jeder Zeile und Bildschirmauflösung exakt bündig ab.',
        badge: 'Bento-Grid'
      },
      {
        id: 'cl-271-2',
        type: 'verbessert',
        title: 'Pixelgenaue Ausrichtung von Icons, Texten & Tags',
        description: 'Titel (line-clamp-2 mit fester 56px-Höhe), Untertitel (1 Zeile) und Beschreibungen (line-clamp-3) sind nun typografisch normiert. Die Tag-Leiste ist auf einheitliche zwei Zeilen mit intelligentem „+X“-Zähler standardisiert, wodurch die Buttonleiste unten immer auf derselben Horizontale liegt.',
        badge: 'Typografie & Layout'
      }
    ]
  },
  {
    version: '2.7.0',
    title: 'HBS Promptbibliothek: KI-Zentrale mit Schülerhände-Ready A4-Druck, Live-Testarea & DSGVO-Scanner',
    date: '30. September 2026',
    isLatest: false,
    highlight: 'Offizieller Start der HBS Promptbibliothek (https://promptbibliothek.vercel.app/): Didaktisch geschärfte Prompt-Zentrale mit über 200 praxiserprobten Schul-Prompts, interaktiven Variablen-Formularen ([Fach], [Thema]), integrierter Live-Testarea mit Google Gemini Kaskade, Schülerhände-Ready Rendering für alle 7 pädagogischen Formate mit A4-PDF-Druckexport und automatischem DSGVO-Schülerdaten-Scanner.',
    items: [
      {
        id: 'cl-270-1',
        type: 'neu',
        title: 'HBS Promptbibliothek im Portal integriert',
        description: 'Vollwertige Web-App zur Unterrichtsvorbereitung und Arbeitsentlastung. Enthält eine gemeinsame Kollegiums-Bibliothek, einen PIN-geschützten persönlichen Arbeitsbereich und einen nahtlosen 1-Klick-Freigabe-Workflow.',
        badge: 'Promptbibliothek'
      },
      {
        id: 'cl-270-2',
        type: 'neu',
        title: 'Schülerhände-Ready Rendering für 7 pädagogische Formate',
        description: 'KI-Ausgaben werden nicht als unformatierter Fließtext ausgegeben, sondern automatisch in unterrichtsfertige Layouts gerendert: Stationenlernen mit Tischaufstellern & Laufzettel, gestufte 4-Farb-Hilfekarten (🟢 🟡 🟠 🎯), 3-Stufen-Differenzierung (AFB I-III), Bewertungsrubriken mit HBS-Noten, formelle Elternbriefe mit Abtrenn-Streifen (✂️), 45-Min-Stundenverlaufspläne und Arbeitsblätter mit echten Schreiblinien & Checkboxen.',
        badge: 'Schülerhände-Ready'
      },
      {
        id: 'cl-270-3',
        type: 'neu',
        title: 'A4-PDF Druckexport & Rich-Word-Zwischenablage',
        description: 'Druckt saubere DIN-A4-Handouts direkt aus der Testarea via window.print() mit vollständiger Ausblendung der Web-UI und Seitentrennungsschutz. Inklusive Schnittlinien-Umschalter für die Papierschneidemaschine, Schüler- vs. Lehrerlösungsmodus und 1-Klick formatiertem Kopieren für Microsoft Word & LibreOffice.',
        badge: 'A4-Druck & Word'
      },
      {
        id: 'cl-270-4',
        type: 'neu',
        title: 'Interaktive Variablen-Formulare (Mad-Libs)',
        description: 'Platzhalter wie [Fach], [Klassenstufe] oder [Thema] werden beim Öffnen automatisch zu praktischen Auswahlfeldern. Der fertige Prompt setzt sich live vor den Augen der Lehrkraft zusammen.',
        badge: 'Formular-Ausfüller'
      },
      {
        id: 'cl-270-5',
        type: 'neu',
        title: 'Integrierte Live-Testarea mit Schul-Gemini-API',
        description: 'Prompts können vorab direkt im Browser risikofrei mit der schuleigenen Gemini-Flash-Kaskade getestet werden – ohne Vorab-Setup oder mit eigenem API-Key.',
        badge: 'Live-Testarea'
      },
      {
        id: 'cl-270-6',
        type: 'neu',
        title: 'DSGVO- & Schülerdaten-Scanner (Privacy Guard)',
        description: 'Schützt vor unabsichtlichen Datenschutzfehlern: Warnt vor Schülernamen, Noten oder Diagnosen im Prompt und schlägt sofort neutrale Pseudonyme vor.',
        badge: 'DSGVO-Schutz'
      },
      {
        id: 'cl-270-7',
        type: 'neu',
        title: 'Kuratierter Manuel Flick Starter-Katalog & Notion-Importer',
        description: 'Über 200 Vorlagen aus dem bekannten ChatGPT-Guide für Lehrkräfte strukturiert nach Unterrichtsentwürfen, Differenzierung nach AFB I-III, Elternbriefen, Leichter Sprache und Zeugnisphrasen. Beliebige Notizen können per Notion-Importer eingespielt werden.',
        badge: 'Notion & Flick'
      }
    ]
  },
  {
    version: '2.6.0',
    title: 'KI-Unterrichts-Baukasten & Lernspiel-Werkstatt: Digitale Lernstationen, HBS-Notenschlüssel & A4-Druck',
    date: '30. September 2026',
    isLatest: false,
    highlight: 'Vollständiger Launch des neuen KI-Unterrichts-Baukastens: Generierung dreigleisiger Unterrichtsmaterialien (Offline-HTML5-Lernspiele oder interaktive 5-Minuten-Lernstationen, differenzierte A4-Arbeitsblätter und Thüringer Bewertungsraster mit offiziellem HBS-Notenschlüssel), cloudbasierter Kollegiums-Fundus mit PIN-Schutz und saubere Druck-Optimierung.',
    items: [
      {
        id: 'cl-260-1',
        type: 'neu',
        title: 'Digitale Lernstationen (Webseite) mit anpassbaren Modulen',
        description: 'Umfassendes Single-Page-Format mit 3D-Lernkarten, interaktivem Lückentext (optional mit Wortspeicher), Anti-A-Bias-Quiz, AFB I-III differenzierten Lernstationen, kuratierten YouTube-Recherchelinks und druckbarem Merkkasten.',
        badge: 'Lernstation'
      },
      {
        id: 'cl-260-2',
        type: 'neu',
        title: 'Offizieller Notenschlüssel der Heimbürgeschule Kahla',
        description: 'Exakte mathematische Abbildung der HBS-Notentabelle (95%, 80%, 65%, 45%, 25%) mit frei wählbarer Maximalpunktzahl, Live-Schüler-Notenrechner und direkt editierbarem Kriterienraster.',
        badge: 'Notenschlüssel'
      },
      {
        id: 'cl-260-3',
        type: 'verbessert',
        title: 'Isolierter DIN-A4-Arbeitsblatt- & Rasterdruck',
        description: 'Browser-Druckbefehle drucken nun ausschließlich das formatierte Arbeitsblatt oder das Bewertungsraster ohne störende App-Menüs, Sidebar oder Tabs.',
        badge: 'A4-Print'
      },
      {
        id: 'cl-260-4',
        type: 'neu',
        title: 'Cloud-Materialfundus & PIN-Authentifizierung',
        description: 'Direktes Speichern, Durchsuchen und Laden von generierten Unterrichtseinheiten in der Firebase Cloud für das gesamte Kollegium mit Lehrer-PIN-Schutz (3841).',
        badge: 'Cloud-Fundus'
      }
    ]
  },
  {
    version: '2.5.3',
    title: 'Kahoot: Lobby-Echtzeit-Synchronisation & Firestore-Undefined-Fix',
    date: '26. September 2026',
    isLatest: false,
    highlight: 'Behebung des Übertragungsfehlers beim Beitreten der Kahoot-Lobby: Durch eine globale Firestore-Sanitierungs-Pipeline werden optionale Felder wie teamMembers und ungesetzte Antwort-Keys vor dem Senden bereinigt, wodurch beigetretene Spieler sofort und ohne Verzögerung im Spielleiter-Smartboard erscheinen.',
    items: [
      {
        id: 'cl-253-1',
        type: 'behoben',
        title: 'Lobby: Sofortige Spielleiter-Aktualisierung bei Schüler-Beitritt',
        description: 'Ein von Firestore erzeugter „Unsupported field value: undefined“-Fehler beim Beitreten im Einzelspieler-Modus verhinderte bisher das Speichern neuer Teilnehmer in der Lobby. Mit der neuen automatischen Tiefen-Bereinigung und einer auf 1 Sekunde beschleunigten Abfrage erscheinen Spieler nun augenblicklich im Lehrer-Dashboard.',
        badge: 'Lobby-Sync'
      },
      {
        id: 'cl-253-2',
        type: 'verbessert',
        title: 'Firestore: Robuste Payload-Sanitization für alle Unterrichtstools',
        description: 'Alle Datenflüsse für Kahoot, Mentimeter und Oncoo werden nun vor dem Firestore-Transport gegen ungültige Werte gehärtet, um Abstürze bei unvollständigen Netzwerk-Objekten auszuschließen.',
        badge: 'Firestore-Härtung'
      }
    ]
  },
  {
    version: '2.5.2',
    title: 'Kahoot: Lobby-Spielerzähler, KI-Antwortzufall & manuelle Antwort-Sortierung',
    date: '26. September 2026',
    isLatest: false,
    highlight: 'Drei gezielte Erweiterungen für HBS Kahoot: Prominenter Live-Spielerzähler in der Lobby (auf Smartboard und Schüler-Handy), Zufallsverteilung der richtigen Antwort bei KI-generierten Fragen sowie flexible manuelle Umsortierung und Mischen von Antworten im Quiz-Editor.',
    items: [
      {
        id: 'cl-252-1',
        type: 'behoben',
        title: 'Lobby: Zuverlässige Anzeige der angemeldeten Spielerzahl',
        description: 'Vollständige Bereinigung der PIN- und Sitzungscodes (Entfernung von Leerzeichen in allen Firebase-Pfaden) und Hinzufügen einer gut sichtbaren Live-Spielerzahlanzeige sowohl auf dem Lehrer-Smartboard als auch direkt auf dem Schüler-Smartphone nach dem Beitreten.',
        badge: 'Lobby-Sync'
      },
      {
        id: 'cl-252-2',
        type: 'verbessert',
        title: 'KI-Fragengenerierung: Zufallsverteilung der richtigen Antwort',
        description: 'Didaktische Optimierung des Gemini-Prompts und automatisches Mischen der Antwortoptionen (Fisher-Yates-Algorithmus). Die richtige Antwort steht nun zufällig verteilt auf Position 1, 2, 3 oder 4 und nicht mehr vorwiegend auf der ersten Position.',
        badge: 'KI-Generator'
      },
      {
        id: 'cl-252-3',
        type: 'neu',
        title: 'Editor: Antwort-Reihenfolge ändern & Antworten mischen',
        description: 'Lehrkräfte können im Quiz-Editor und im KI-Vorschaumodus die Reihenfolge der 4 Antworten zu jeder Frage mit Pfeiltasten (Nach oben / Nach unten) frei vertauschen oder die Antworten mit 1 Klick („🎲 Antworten mischen“) zufällig anordnen lassen.',
        badge: 'Quiz-Editor'
      }
    ]
  },
  {
    version: '2.5.1',
    title: 'Rock-Solid Gameplay-Synchronisation für Kahoot, Mentimeter & Oncoo',
    date: '26. September 2026',
    isLatest: false,
    highlight: 'Umfassende Härtung und Zuverlässigkeits-Update für alle interaktiven Unterrichts-Tools: Beseitigung des automatischen Weiterspringens bei Kahoot-Fragen 2 & 3, fehlerfreier Lobby-Zustand, lückenlose Folien-Erkennung bei Mentimeter und sofortige Echtzeit-Rückmeldung bei Oncoo.',
    items: [
      {
        id: 'cl-251-1',
        type: 'behoben',
        title: 'Kahoot: Frage-2-&-3-Auto-Advance & Antwortfelder behoben',
        description: 'Bisher konnte eine Antwort aus Frage 1 dazu führen, dass Folgefragen fälschlicherweise als bereits beantwortet galten und die Spielleiter-Ansicht sofort weiterlief. Durch strenge Frage-Index-Zuordnung (answeredQuestionIndex) und per-Frage-Zustand im Schüler-Client sind die 4 Farbfelder nun bei jeder neuen Frage garantiert voll bedienbar.',
        badge: 'Kahoot'
      },
      {
        id: 'cl-251-2',
        type: 'verbessert',
        title: 'Lobby & Netzwerkausfallsicherheit: Aktiver 2s-Polling-Heartbeat',
        description: 'Geräte in Schul-WLANs und mobilen Funknetzen erhalten zusätzlich zum WebSocket-Stream einen automatischen 2-Sekunden-Heartbeat. Schüler erscheinen dadurch ohne Verzögerung oder manuelles Neuladen in der Spielleiter-Lobby.',
        badge: 'Echtzeit-Sync'
      },
      {
        id: 'cl-251-3',
        type: 'verbessert',
        title: 'Mentimeter & Oncoo: Strikte Trennung von Präsentations- und Abstimmungsdaten',
        description: 'Vermeidung von Daten-Echoeffekten: Folienwechsel der Lehrkraft überschreiben niemals eingegangene Schüler-Voten. Volle Unterstützung für Zielscheibe, Kartenabfrage, Helfersystem, Placemat und Lerntempoduett mit automatischer Kriterien-Vorbelegung.',
        badge: 'Menti & Oncoo'
      }
    ]
  },
  {
    version: '2.5.0',
    title: 'Neu im Portal: Projektkompass 2.0 (Agile Projekt-Suite mit KI-Coach & Lehrer-Cockpit)',
    date: '26. September 2026',
    isLatest: false,
    highlight: 'Der brandneue Projektkompass 2.0 ist ab sofort im App-Portal integriert: Mit Live-Lehrer-Cockpit (Klassenradar & Hilferuf-Ampel), didaktischem KI-Projektcoach bei Hürden, geräteübergreifender Cloud-Synchronisation per Gruppen-Code, digitalem Tagebuch, Meilenstein-Zeitstrahl und offiziellem PDF-Druckbericht.',
    items: [
      {
        id: 'cl-25-1',
        type: 'neu',
        title: 'Projektkompass 2.0 integriert (Große Projekt-Suite für den Fachunterricht)',
        description: 'Im Unterschied zum kompakten, rein lokalen Projektkompass bietet Version 2.0 volle Cloud-Synchronisation über anonyme Team-PINs (z. B. PK-8A-01). Schülerteams können so zeitgleich von Schul-iPads, Handys und PCs an ihrem gemeinsamen Aufgaben-Board arbeiten – vollkommen datenschutzkonform ohne Benutzerkonten.',
        badge: 'Projektkompass 2.0'
      },
      {
        id: 'cl-25-2',
        type: 'neu',
        title: 'Lehrer-Cockpit & Klassenradar mit Live-Hilfe-Ampel',
        description: 'Lehrkräfte behalten im Klassenradar den Bearbeitungsstand aller Schülergruppen in Echtzeit im Blick: Grüne/gelbe/rote Status-Signale warnen sofort, wenn ein Team feststeckt oder blockiert ist. Mit 1 Klick können didaktische Feedback-Snippets direkt auf das Schülerboard gesendet werden.',
        badge: 'Lehrer-Funktion'
      },
      {
        id: 'cl-25-3',
        type: 'neu',
        title: 'KI-Zauberstab 2.0 & didaktischer Blocker-Coach',
        description: 'Komplexe Aufgabenstellungen werden mit dem KI-Zauberstab in machbare 4–5 Teilschritte zerlegt. Gerät ein Team ins Stocken, aktiviert der Klick auf „Hilfe / Blockiert“ den interaktiven KI-Coach mit zielführenden Reflexionsfragen.',
        badge: 'KI & Pädagogik'
      },
      {
        id: 'cl-25-4',
        type: 'neu',
        title: 'Projekt-Tagebuch & druckfertiger PDF-Report mit Schulsiegel',
        description: 'Am Ende jeder Stunde halten Schüler ihre Lernerfahrungen im integrierten Projekt-Tagebuch fest. Zum Projektabschluss generiert die App einen repräsentativen DIN-A4-Ausdruck mit Unterschriftenfeld und Schulsiegel.',
        badge: 'Dokumentation'
      },
      {
        id: 'cl-25-5',
        type: 'verbessert',
        title: 'Klarer Unterschied zum kompakten Projektkompass',
        description: 'Der bisherige Projektkompass bleibt als „Projektkompass (Kompakt)“ für schnelle, rein browserlokale Offline-Aufgaben ohne Cloud-Anbindung weiterhin verfügbar. Beide Werkzeuge sind in der Übersicht klar voneinander abgegrenzt beschrieben.',
        badge: 'App-Portal'
      }
    ]
  },
  {
    version: '2.4.0',
    title: 'Echtzeit-Synchronisation für Kahoot, Menti & Oncoo (Smartboard ↔ Schüler-Handys)',
    date: '26. September 2026',
    isLatest: false,
    highlight: 'Drahtlose Live-Verbindung zwischen Klassen-Smartboard und Schüler-Smartphones: Schüler scannen den QR-Code, wählen optional einen Nickname und erscheinen sofort in der Kahoot-Lobby. Auch Antworten, Punkte, Ranglisten sowie Menti-Abstimmungen und Oncoo-Karten übertragen sich jetzt sekundenschnell über die Schul-Cloud.',
    items: [
      {
        id: 'cl-24-1',
        type: 'behoben',
        title: 'Kahoot: Zuverlässige Lobby, Antwort-Zähler & korrekte Punkte-Rangliste',
        description: 'Behebung des Fehlers bei der Live-Synchronisation: Schüler, die den QR-Code scannen, erscheinen ab sofort verlässlich in der Lobby auf dem Smartboard. Antworten von Schüler-Smartphones erhöhen direkt den Live-Zähler („X / Y geantwortet“) an der Tafel. Richtige Antworten werden auf dem Smartphone garantiert als richtig mit Punktegutschrift angezeigt und alle Schüler fließen mit ihren gesammelten Punkten und Siegesserien (Streaks) in die Rangliste und das Siegerpodest ein.',
        badge: 'HBS Kahoot'
      },
      {
        id: 'cl-24-2',
        type: 'neu',
        title: 'Schnellstart für Schüler (Zufällige Nicknames mit 1 Klick)',
        description: 'Damit der Unterricht nicht durch langes Tippen aufgehalten wird, können Schüler ab sofort mit einem Klick auf „🎲 Zufälligen Namen wählen“ witzige Schul-Maskottchen (z. B. Schlauer Fuchs, Turbo Panda) auswählen und mit einem einzigen Fingertippen sofort ins Quiz einsteigen.',
        badge: 'Schüler-Bedienung'
      },
      {
        id: 'cl-24-3',
        type: 'behoben',
        title: 'Menti: Live-Abstimmungen, Wortwolken & Sofort-Reaktionen',
        description: 'Alle Folienabfragen (Mehrfachauswahl, Wortwolken, Skalen, offene Fragen und fliegende Herz-/Daumen-Reaktionen ❤️ 👍 💡) werden jetzt im exakten Format in Echtzeit von den Smartphones der Schüler auf die Tafel übertragen – ohne Verzögerung und ohne dass Schüler ein Benutzerkonto anlegen müssen.',
        badge: 'HBS Menti'
      },
      {
        id: 'cl-24-4',
        type: 'behoben',
        title: 'Oncoo: Interaktive Kartenabfrage, Zielscheibe & Lerntempoduett',
        description: 'Die vier kooperativen Oncoo-Methoden (Kartenabfrage, Zielscheiben-Reflexion, Tandem-Partnerfindung im Lerntempoduett und Placemat) übertragen eingereichte Schülerkarten und Selbsteinschätzungen jetzt mit stabiler Dauerverbindung direkt über die Schul-Cloud an die Lehrkraft-Tafel.',
        badge: 'HBS Oncoo'
      },
      {
        id: 'cl-24-5',
        type: 'verbessert',
        title: 'Direkter Schülerzugang ohne Passwort-Eingabe (DSGVO-konform)',
        description: 'Schüler-Geräte, die per QR-Code oder Direktlink auf Kahoot, Menti oder Oncoo zugreifen, gelangen direkt in den interaktiven Spielmodus, ohne nach dem Lehrkraft-Passwort gefragt zu werden. Vollkommen datensparsam und ideal für den schnellen Start zu Unterrichtsbeginn.',
        badge: 'Datenschutz & Komfort'
      }
    ]
  },
  {
    version: '2.3.0',
    title: 'Kollegiums-Wünsche, neues App-Symbol & Tafel-Verbesserungen',
    date: '19. September 2026',
    isLatest: false,
    highlight: 'Neuer digitaler Wunschkasten fürs Kollegium, eigenes Changelog-Menü, Schulsiegel als Handy-App-Symbol, wischbare Tafel auf dem iPhone und freie Video-Wiedergabe.',
    items: [
      {
        id: 'cl-23-1',
        type: 'neu',
        title: 'Wünsche & Feedback (Digitaler Wunschkasten fürs Kollegium)',
        description: 'Neuer eigener Menüpunkt „Wünsche“ oben in der Leiste: Sie können ab sofort eigene Vorschläge für neue Apps, didaktische Ideen für den Unterricht oder Fehlerberichte einreichen. Kolleginnen und Kollegen können mit dem Daumen-hoch-Knopf (Upvote) dafür abstimmen, damit die meistgewünschten Funktionen zuerst umgesetzt werden.',
        badge: 'Kollegium'
      },
      {
        id: 'cl-23-2',
        type: 'neu',
        title: 'Was ist neu? (Interaktives Änderungsbuch / Changelog)',
        description: 'Neuer eigener Menüpunkt „Changelog“ oben in der Leiste: Ein übersichtliches Notizbuch aller Portal-Aktualisierungen. Hier sehen Sie jederzeit in leicht verständlicher Sprache, welche Verbesserungen und Hilfen für den Schulalltag neu dazugekommen sind.',
        badge: 'Transparenz'
      },
      {
        id: 'cl-23-3',
        type: 'verbessert',
        title: 'Freie Videos abspielen (eigene Videodateien, MP4 & Streaming)',
        description: 'Im Video-Fenster der digitalen Tafel können Sie jetzt auch eigene Videodateien (.mp4, .mov, .webm vom Speicher/USB-Stick) oder freie Internet-Videos abspielen. Hinweis: Manche geschützten Mediatheken verbieten aus Sicherheitsgründen das direkte Einbetten (sog. iFrame-Sperre). Das Fenster erkennt dies nun automatisch und bietet Ihnen einen praktischen Knopf „In neuem Tab abspielen“ sowie einen Schüler-QR-Code zum Scannen von der Tafel.',
        badge: 'Tafel-Videos'
      },
      {
        id: 'cl-23-4',
        type: 'verbessert',
        title: 'Wischbare Menüleiste am Smartphone & iPhone',
        description: 'Auf kleinen Handy-Bildschirmen waren bisher manche Knöpfe der Tafel abgeschnitten. Jetzt sind die Leisten wischbar: Sie können die Steuerknöpfe oben und die Werkzeugleiste unten einfach mit dem Daumen horizontal nach links und rechts schieben (wischen), sodass jedes Werkzeug bequem erreichbar ist.',
        badge: 'Handy-Nutzung'
      },
      {
        id: 'cl-23-5',
        type: 'verbessert',
        title: 'Offizielles Schulsiegel als App-Symbol auf dem Startbildschirm',
        description: 'Wenn Sie das Portal auf Ihrem iPhone, iPad oder Android-Gerät „Zum Home-Bildschirm hinzufügen“ (wie eine richtige App installieren – PWA), erscheint auf Ihrem Display ab sofort das gestochen scharfe, bunte Wappen der Heimbürgeschule statt eines leeren Standard-Symbols.',
        badge: 'App-Symbol'
      },
      {
        id: 'cl-23-6',
        type: 'behoben',
        title: 'Gastmodus am Smartboard aufgeräumt',
        description: 'Wenn Sie die Tafel ohne vorherige Anmeldung am Klassen-Smartboard starten (als Tafel-Gast), sind persönliche Knöpfe wie „Speichern“ oder „Vorlagen laden“ und die Begrüßungstour ausgeblendet. So bleibt der Bildschirm übersichtlich und sofort einsatzbereit für den Unterricht.',
        badge: 'Gast-Tafel'
      },
      {
        id: 'cl-23-7',
        type: 'verbessert',
        title: 'Automatische Synchronisation zwischen all Ihren Geräten (Cloud-Sync)',
        description: 'Echtzeit-Synchronisation (Cloud-Sync = automatischer Datenabgleich übers Schulkonto): Wenn Sie an Ihrem iMac oder Dienst-Laptop Favoriten-Sterne vergeben, eigene Weblinks anlegen oder Apps sortieren, sind diese Änderungen im selben Moment auch auf Ihrem Smartphone oder Tablet sichtbar – ganz ohne die Seite neu laden zu müssen.',
        badge: 'Cloud-Sync'
      },
      {
        id: 'cl-23-8',
        type: 'verbessert',
        title: 'Startseite aufgeräumt (KI-Studio Einstellungskachel)',
        description: 'Die Kachel „Google Gemini KI-Studio“ wurde aus der Kachel-Übersicht entfernt, da sie nur für technische Einstellungen gedacht war. Alle nützlichen KI-Werkzeuge für automatische Quizfragen und Tafel-Ideen bleiben natürlich wie gewohnt über den Menüpunkt „KI-Studio“ sowie direkt in Kahoot und Menti für Sie da.',
        badge: 'Startseite'
      }
    ]
  },
  {
    version: '2.2.1',
    title: 'Offizieller Schulname & Original-Screenshots im Handbuch',
    date: '17. September 2026',
    highlight: 'Korrektur des Schulnamens im Handbuch und Austausch der Abbildungen für HBS Menti, Kahoot und Oncoo.',
    items: [
      {
        id: 'cl-221-1',
        type: 'behoben',
        title: 'Schulname überall einheitlich korrigiert',
        description: 'Im gesamten Benutzerhandbuch, in der Begrüßung und in der Einführungstour wurde die Schulbezeichnung auf „Staatliche Regelschule Heimbürgeschule Kahla“ korrigiert.',
        badge: 'Schulname'
      },
      {
        id: 'cl-221-2',
        type: 'behoben',
        title: 'Original-Screenshots für Menti, Kahoot und Oncoo',
        description: 'In der gedruckten PDF und in der Tour wurden zuvor irrtümlich Bilder der Tafel angezeigt. Diese wurden durch echte Abbildungen der Live-Abfragen (Menti), der Quiz-Arena (Kahoot) und der Lerntools (Oncoo) ersetzt.',
        badge: 'Dokumentation'
      },
      {
        id: 'cl-221-3',
        type: 'verbessert',
        title: 'Druckfertiges Kollegiums-Handbuch (8 MB PDF)',
        description: 'Das druckfertige DIN-A4-Handbuch wurde mit allen neuen Bildschirmfotos und didaktischen Praxistipps für das Lehrerzimmer neu generiert und steht zum Download bereit.',
        badge: 'PDF-Handbuch'
      }
    ]
  },
  {
    version: '2.2.0',
    title: 'Künstliche Intelligenz (Google Gemini) für Quizze & Menti-Folien',
    date: '17. September 2026',
    highlight: 'Google Gemini KI-Anbindung zur 1-Klick-Fragenerstellung in Kahoot & Menti mit automatischer Modell-Kaskade.',
    items: [
      {
        id: 'cl-22-1',
        type: 'neu',
        title: '1-Klick-Fragengenerator mit Google Gemini KI',
        description: 'Lehrkräfte können jetzt direkt in HBS Kahoot und HBS Menti per Knopfdruck vollständige Multiple-Choice-Fragen, Vokabeltests und Umfragefolien zu jedem Unterrichtsthema von der KI entwerfen lassen.',
        badge: 'KI-Helfer'
      },
      {
        id: 'cl-22-2',
        type: 'neu',
        title: 'Vorkonfigurierter Schulschlüssel aktiv',
        description: 'Der KI-Zugang für die Heimbürgeschule ist bereits fest hinterlegt. Kolleginnen und Kollegen müssen sich nirgends registrieren oder Schlüssel eingeben – alles funktioniert sofort schlüsselfertig.',
        badge: 'Einfachheit'
      },
      {
        id: 'cl-22-3',
        type: 'verbessert',
        title: 'Zukunftssichere Modell-Kaskade',
        description: 'Modell-Kaskade bedeutet: Das System prüft im Hintergrund automatisch, welche KI-Versionen von Google gerade am schnellsten und aktuellsten sind (z. B. Gemini 3.6 Flash). Ältere, vom Hersteller abgeschaltete Versionen werden unbemerkt übersprungen, damit die KI dauerhaft zuverlässig funktioniert.',
        badge: 'Zuverlässigkeit'
      }
    ]
  },
  {
    version: '2.1.0',
    title: 'Interaktive Kennenlern-Tour & QR-Tischaufsteller',
    date: '17. September 2026',
    highlight: '6-Schritte Onboarding-Tour für Kolleginnen und Kollegen, DIN-A4 Tischaufsteller-Generator und QuickTools.',
    items: [
      {
        id: 'cl-21-1',
        type: 'neu',
        title: 'Interaktive Kennenlern-Tour (Onboarding)',
        description: 'Ein freundlicher 6-Schritte-Assistent führt Kolleginnen und Kollegen beim ersten Besuch Schritt für Schritt durch alle Kernbereiche des Portals und zeigt, wo Sie Apps, die Tafel und Ihre Favoriten finden.',
        badge: 'Einstieg'
      },
      {
        id: 'cl-21-2',
        type: 'neu',
        title: 'QR-Code Tischaufsteller für Schüler (DIN A4 Faltprisma)',
        description: 'Erstellt auf Knopfdruck druckreife Faltaufsteller für die Schülertische. Enthält den direkten WLAN-Zugang fürs Klassenzimmer sowie Schüler-QR-Codes für die Unterrichts-Apps.',
        badge: 'Druckvorlage'
      },
      {
        id: 'cl-21-3',
        type: 'neu',
        title: 'Unterrichts-QuickTools (Seitenleiste)',
        description: 'Ein ausklappbares Schnellmenü an der Seite, mit dem Sie Timer, Ampeln und KI-Einstellungen aufrufen können, ohne die aktuelle Seite zu verlassen.',
        badge: 'Schnellzugriff'
      }
    ]
  },
  {
    version: '2.0.1',
    title: 'Individuelle Startseite, App-Sortierung & Eigene Weblinks',
    date: '17. September 2026',
    highlight: 'Apps frei anordnen, eigene Links abspeichern und persönliche Favoriten-Sterne vergeben.',
    items: [
      {
        id: 'cl-201-1',
        type: 'neu',
        title: 'Apps frei sortieren (Reorder-Modus)',
        description: 'Über den Menüpunkt „Sortieren“ können Sie die Kacheln auf der Startseite mit den Pfeiltasten frei verschieben und nach Ihren Lieblingsfächern oder Vorlieben anordnen.',
        badge: 'Personalisierung'
      },
      {
        id: 'cl-201-2',
        type: 'neu',
        title: 'Eigene Weblinks hinzufügen',
        description: 'Hinterlegen Sie eigene Web-Links (z. B. digitale Schulbücher, Fachportale oder Übungsseiten) direkt auf Ihrer persönlichen Startseite.',
        badge: 'Eigene Links'
      },
      {
        id: 'cl-201-3',
        type: 'neu',
        title: 'Favoriten-Sterne',
        description: 'Mit dem Stern-Symbol auf jeder Kachel heben Sie wichtige Apps hervor, sodass diese immer ganz oben in Ihrer Favoritenleiste bereitstehen.',
        badge: 'Favoriten'
      }
    ]
  },
  {
    version: '2.0.0',
    title: 'Offizieller Start des HBS App-Portals',
    date: '17. September 2026',
    highlight: 'Zentrale Schaltzentrale der Heimbürgeschule mit 26 Tafel-Werkzeugen, HBS Menti, Kahoot und Oncoo.',
    items: [
      {
        id: 'cl-20-1',
        type: 'neu',
        title: 'Gemeinsamer digitaler Hub der Heimbürgeschule',
        description: 'Zentrale Anlaufstelle für Kollegium, Smartboard und Schüler: Bento-Raster (übersichtliche Kachelansicht mit großen Symbolen) und Kompakt-Modus für Smartphones.',
        badge: 'Schulportal'
      },
      {
        id: 'cl-20-2',
        type: 'neu',
        title: 'Digitale Tafel mit 26 Unterrichts-Werkzeugen',
        description: 'Analoge/Digitale Schuluhren, Countdown-Timer, Lärmampel mit Mikrofon, Zufallsrad, Rollo-Vorhang zur Phasenabdeckung und Freihand-Zeichenfläche mit Handballenschutz (Palm Rejection).',
        badge: 'Tafel'
      },
      {
        id: 'cl-20-3',
        type: 'neu',
        title: 'HBS Menti & HBS Kahoot!',
        description: 'Datenschutzkonforme, schuleigene Alternativen zu Mentimeter und Kahoot: Live-Wortwolken, Multiple-Choice-Abfragen und Quizze ohne Schüler-Accounts und ohne Werbung.',
        badge: 'Interaktion'
      },
      {
        id: 'cl-20-4',
        type: 'neu',
        title: 'HBS Oncoo (Kooperative Lernmethoden)',
        description: 'Kooperative Methoden nach Klippert (Helfersystem, Lerntempoduett, Mindmap, Placemat) direkt am Smartboard durchführen.',
        badge: 'Didaktik'
      },
      {
        id: 'cl-20-5',
        type: 'neu',
        title: '3 abgestimmte Zugangsrollen & Datenschutz',
        description: 'Kollegium mit persönlicher 4-stelliger PIN, Gastmodus für Smartboards ohne Login sowie Schulleitungs-Admin. 100% DSGVO-konform ohne Speicherung von Schülerdaten.',
        badge: 'Sicherheit'
      }
    ]
  }
];
