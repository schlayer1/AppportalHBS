export interface SchoolApp {
  id: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  description: string;
  url: string;
  category: 'kollegium' | 'unterricht' | 'verwaltung';
  categories?: ('kollegium' | 'unterricht' | 'verwaltung')[];
  badge: string;
  badgeColor: 'blue' | 'amber' | 'teal' | 'slate';
  icon: string; // Lucide icon name
  tags: string[];
  isFeaturedStudentQr?: boolean;
  isBeta?: boolean;
  betaBannerText?: string;
  offlineReady?: boolean;
  privacyBadge?: string;
  pedagogicalValue?: string;
  quickGuide?: string[];
  shortcuts?: { label: string; url: string }[];
}

export interface ExternalLink {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  url: string;
  icon: string;
  badge: string;
}

export const PORTAL_CONFIG = {
  schoolName: "Staatliche Regelschule Heimbürgeschule",
  schoolLocation: "Kahla",
  portalTitle: "HBS App-Portal",
  portalSubtitle: "Zentraler Anlaufpunkt für Kollegium, Unterricht und Schulverwaltung",
  portalPassword: "HBS2025!",
  contactEmail: "schulleitung@regelschule-kahla.de"
};

export const SCHOOL_APPS: SchoolApp[] = [
  {
    id: "schul-ablage",
    title: "Dateiablage & Materialpool",
    shortTitle: "Dateiablage",
    subtitle: "Cloudflare R2 Speicher, Ordnersystem & Kollegiums-Tauschbörse",
    description: "Zentrale Schul-Dateiablage für das Kollegium: Eigener Bereich für persönliche Arbeitsblätter und gemeinsamer Austauschbereich für Fachschaften. Mit 1-Klick-Übernahme in den Kahoot-Generator, die Digitale Tafel und den Unterrichtsbaukasten.",
    url: "#ablage",
    category: "kollegium",
    categories: ["kollegium", "unterricht"],
    badge: "Cloudflare R2 • 10 GB",
    badgeColor: "blue",
    icon: "FolderOpen",
    tags: ["Dateiablage", "Cloudflare", "R2", "Materialpool", "PDF", "Arbeitsblätter", "Tauschbörse", "Kollegium"],
    isFeaturedStudentQr: false,
    offlineReady: true,
    privacyBadge: "DSGVO & 0€ Egress",
    pedagogicalValue: "Ermöglicht den schnellen, unkomplizierten Austausch von Unterrichtsmaterialien im Kollegium und speist Inhalte direkt in KI-Generatoren ein.",
    quickGuide: [
      "Kachel antippen, um zur Dateiablage zu wechseln.",
      "Zwischen 'Mein Speicher' und 'Kollegiums-Austausch' wählen.",
      "PDFs per Drag & Drop hochladen und per Klick auf ⚡ direkt als Kahoot-Quiz oder Tafelbild nutzen."
    ]
  },
  {
    id: "kollegiums-handbuch",
    title: "Kollegiums-Handbuch & Guide",
    shortTitle: "Handbuch & Guide",
    subtitle: "Bebilderte Anleitung, Tipps & PDF-Download",
    description: "Das offizielle Handbuch der Heimbürgeschule für das gesamte Kollegium: Ausführliche Anleitungen zu allen Tools, didaktische Praxistipps, Screenshots, Architektur-Erklärung und druckfertige PDF-Version.",
    url: "#handbuch",
    category: "kollegium",
    badge: "Bebildert & PDF",
    badgeColor: "blue",
    icon: "BookOpen",
    tags: ["Handbuch", "Anleitung", "PDF-Download", "Einführung", "Tipps", "Kollegium"],
    isFeaturedStudentQr: false,
    offlineReady: true,
    privacyBadge: "Offizieller Schul-Guide",
    pedagogicalValue: "Unterstützt Kolleginnen und Kollegen beim souveränen Einstieg, liefert Best-Practice-Methoden und erklärt alle Funktionen Schritt für Schritt.",
    quickGuide: [
      "Kachel antippen, um das bebilderte Handbuch direkt im Portal interaktiv zu durchstöbern.",
      "Kapitel für die gewünschte App (Tafel, Menti, Kahoot, Oncoo, Tischaufsteller) auswählen.",
      "Vollständige PDF-Version mit einem Klick herunterladen oder die interaktive Portal-Tour starten."
    ]
  },
  {
    id: "html-werkstatt",
    title: "HTML-Werkstatt für Lehrkräfte",
    shortTitle: "HTML-Werkstatt",
    subtitle: "11 interaktive Beispiele, Live-Editor & Ideen-Finder",
    description: "Praxiswerkstatt für das Kollegium: Entdecken Sie, was eine einzige HTML-Datei im Unterricht leisten kann. Mit Live-HTML-Editor samt .html-Download, 11 direkt klickbaren Regelschul-Beispielen (Kl. 5–10) und einem Ideen-Finder mit fertigen Prompts für alle Fächer der Thüringer Rahmenstundentafel.",
    url: "#html-werkstatt",
    category: "kollegium",
    badge: "Neu: HTML-Werkstatt",
    badgeColor: "blue",
    icon: "Code2",
    tags: ["HTML-Apps", "Kollegium", "Live-Editor", "Ideen-Finder", "Prompts", "Regelschule", "Offline"],
    isFeaturedStudentQr: false,
    offlineReady: true,
    privacyBadge: "100% Lokal im Browser",
    pedagogicalValue: "Macht anhand funktionierender Regelschul-Beispiele sofort greifbar, wie Lehrkräfte eigene interaktive Übungen, Quizze, Simulationen und Organisationstools als einzelne HTML-Datei ohne Installation nutzen können.",
    quickGuide: [
      "Im Live-Editor direkt HTML testen und bei Bedarf als eigene .html-Datei herunterladen.",
      "Alle 11 Beispiele (Einstieg, Erarbeitung, Übung, Sicherung, Organisation) durchklicken.",
      "Im Ideen-Finder Fach, Thema und Klassenstufe (Kl. 5–10) wählen und fertigen Prompt kopieren."
    ]
  },
  {
    id: "digitale-tafel",
    title: "Digitale Tafel (Classroom-Screen)",
    shortTitle: "Digitale Tafel",
    subtitle: "26 Widgets, Timer, Lärmampel & Zeichenfläche",
    description: "Vollwertige interaktive Schultafel für Smartboards und Tablets mit 26 Unterrichts-Widgets: Timer, Lärmampel, Zufalls-Schülerauswahl, PDF-Viewer, Würfel, Gruppen-Generator und Tafelbild-Export.",
    url: "#tafel",
    category: "unterricht",
    badge: "26 Widgets & Smartboard",
    badgeColor: "teal",
    icon: "Presentation",
    tags: ["Smartboard", "Classroomscreen", "Timer", "Lärmampel", "Zufallsauswahl", "Zeichnen", "Widgets"],
    isFeaturedStudentQr: false,
    offlineReady: true,
    privacyBadge: "100% DSGVO-konform",
    pedagogicalValue: "Strukturiert den Unterrichtsablauf visuell, fördert Aufmerksamkeit und Zeitmanagement und spart wertvolle Vorbereitungszeit.",
    quickGuide: [
      "Kachel antippen oder oben in der Navigationsleiste auf 'Tafel' klicken.",
      "Unten aus dem Dock beliebige Widgets (Uhr, Timer, Zufallsrad, Lärmampel) auf die Tafel ziehen.",
      "Tafelbild bei Bedarf als PDF/Bild speichern oder per QR-Code an Schüler übertragen."
    ]
  },
  {
    id: "menti-hbs",
    title: "HBS Menti (Live-Abfragen)",
    shortTitle: "HBS Menti",
    subtitle: "Wortwolken, Live-Votings & Quiz-Wettbewerbe",
    description: "Mentimeter-Clone für interaktive Unterrichtsfolien. Schüler stimmen per Smartphone oder iPad via QR-Code live ab. Mit Wortwolke, Multiple-Choice, Skalen und Quiz.",
    url: "#menti",
    category: "unterricht",
    badge: "Interaktiv & Live",
    badgeColor: "teal",
    icon: "BarChart2",
    tags: ["Unterricht", "Wortwolke", "Abstimmung", "Quiz", "QR-Code", "Smartboard"],
    isFeaturedStudentQr: true,
    offlineReady: true,
    privacyBadge: "100% DSGVO-konform",
    pedagogicalValue: "Aktiviert die gesamte Klasse, erfasst Vorwissen und Meinungsbilder sekundenschnell und macht Lernstände transparent.",
    quickGuide: [
      "In HBS Menti auf 'Präsentieren' klicken, um das Smartboard zu starten.",
      "Schüler scannen den QR-Code oder tippen den 6-stelligen PIN ein.",
      "Ergebnisse wachsen live in Echtzeit als Wortwolke oder animierte Balken."
    ]
  },
  {
    id: "kahoot-hbs",
    title: "HBS Kahoot! (Quiz & KI-Generator)",
    shortTitle: "HBS Kahoot",
    subtitle: "4-Farben-Quizze, KI-Generator & Live-Podium",
    description: "Authentischer Kahoot-Clone mit Smartboard-Countdown, 4-Farben-Gamepad (🔺🔷🟡🟩), KI-Fragen-Generator für Lehrkräfte und feierlichem 3-Stufen-Siegertreppchen.",
    url: "#kahoot",
    category: "unterricht",
    badge: "Neu: KI & Live",
    badgeColor: "teal",
    icon: "Flame",
    tags: ["Kahoot", "KI-Quiz", "Smartboard", "Wettbewerb", "Podium", "Live-Spiel"],
    isFeaturedStudentQr: true,
    offlineReady: true,
    privacyBadge: "100% DSGVO-konform",
    pedagogicalValue: "Maximale Motivation durch spielerischen Wettbewerb (Gamification), Festigung von Fachwissen und sekundenschnelle KI-Vorbereitung für Lehrkräfte.",
    quickGuide: [
      "Mit '✨ Mit KI generieren' Thema eingeben, Fragen prüfen und mit einem Klick übernehmen.",
      "Auf dem Smartboard 'Live Spielen' starten – Schüler scannen den QR-Code.",
      "Spannende Runden mit 4-Farben-Buttons, Live-Punkten und Siegerehrung auf dem Podest!"
    ]
  },
  {
    id: "hbs-oncoo",
    title: "HBS Oncoo (Kooperative Lernformen)",
    shortTitle: "HBS Oncoo",
    subtitle: "Kartenabfrage, Zielscheibe, Lerntempo & Co.",
    description: "1:1 Clone der beliebten Oncoo-Werkzeuge: Kartenabfrage mit Clustern, Zielscheiben-Feedback, Lerntempoduett (Tandem-Matching), Helfersystem und Placemat-Methode. Ohne Schüler-Login, 100% DSGVO-konform.",
    url: "#oncoo",
    category: "unterricht",
    badge: "5 Methoden",
    badgeColor: "teal",
    icon: "Target",
    tags: ["Oncoo", "Kartenabfrage", "Zielscheibe", "Lerntempoduett", "Helfersystem", "Placemat", "Kooperatives Lernen"],
    isFeaturedStudentQr: true,
    offlineReady: true,
    privacyBadge: "100% DSGVO-konform",
    pedagogicalValue: "Aktiviert kooperative Lernformen nach Heinz Klippert, fördert Binnendifferenzierung und strukturiert Schüleraustausch digital und transparent.",
    quickGuide: [
      "Methode auswählen (Kartenabfrage, Zielscheibe, Lerntempoduett, Helfersystem oder Placemat).",
      "Auf dem Smartboard präsentieren – Schüler scannen den QR-Code oder geben den 6-stelligen PIN ein.",
      "Karten ordnen, Zielscheibe live auswerten oder Tandems und Helfer automatisch matchen."
    ]
  },
  {
    id: "hbs-gruppen-qr",
    title: "HBS Gruppen per QR-Code (Zufallslos)",
    shortTitle: "Gruppen per QR",
    subtitle: "Faire Gruppenzuteilung per QR-Scan & Farb-Vollbild",
    description: "Sekundenschnelle, faire Gruppeneinteilung (2–12 Gruppen) per QR-Code nach dem sal1ke-Prinzip: Vergeben wird reihum in zufälliger Reihenfolge – die Gruppen sind immer gleich groß (höchstens eine Person Unterschied) und wer nacheinander scannt, kommt garantiert in verschiedene Gruppen. Jedes Schülergerät färbt sich vollflächig in seiner Gruppenfarbe und merkt sich seine Gruppe ohne Namen oder Login. Mit verstecktem Lehrer-Spickzettel, druckbaren Tischkarten und Tafel-Import.",
    url: "#gruppen",
    category: "unterricht",
    categories: ["unterricht", "kollegium"],
    badge: "Neu: QR-Gruppenlos",
    badgeColor: "teal",
    icon: "Dices",
    tags: ["Gruppen", "QR-Code", "Zufallsgenerator", "Gruppenarbeit", "Stationenlernen", "Farben", "Smartboard", "sal1ke"],
    isFeaturedStudentQr: true,
    offlineReady: true,
    privacyBadge: "100% DSGVO & Ohne Namen",
    pedagogicalValue: "Verhindert Diskussionen und Zeitverlust bei der Gruppenbildung: Da am Beamer nur die Gesamtzahl der gescannten Geräte steht (nicht die Verteilung je Gruppe), kann niemand ablesen oder abpassen, welche Gruppe als Nächstes gezogen wird.",
    quickGuide: [
      "Am Smartboard öffnen und optional über 'Runde anpassen' Gruppenanzahl (2–12), eigene Stationsnamen oder Arbeitsauftrag wählen.",
      "Schüler scannen den großen QR-Code oder geben den Runden-Code ein – jedes Gerät zeigt seine Gruppe riesig in der passenden Erkennungsfarbe.",
      "Bei Bedarf den versteckten 'Spickzettel' für die Einzelverteilung öffnen, '+10 Plätze mehr' freigeben oder farbige Tischkarten drucken."
    ]
  },
  {
    id: "hbs-sitzplan",
    title: "HBS Sitzplan (Raumplaner & Soziogramm)",
    shortTitle: "HBS Sitzplan",
    subtitle: "Klassenräume gestalten, Beziehungen prüfen & Sitzpläne freigeben",
    description: "Pädagogischer Sitzplan- & Klassenraumplaner: Tische per Finger oder Vorlage anordnen, Schülerprofile und Beziehungsregeln (inkl. Soziogramm & Widerspruchsprüfung) festlegen, automatisch optimierte Sitzpläne berechnen, in 3D/Lehrerblick prüfen und mit Perspektive ‚Tafel im Rücken‘ drucken. Mit Kollegiums-Übersicht nach Klassen & Fachräumen (Chemie, Physik, Kunst, Biologie) in Cloudflare R2.",
    url: "#sitzplan",
    category: "kollegium",
    categories: ["kollegium", "unterricht"],
    badge: "Neu: Raumplaner & 3D",
    badgeColor: "teal",
    icon: "LayoutPanelTop",
    tags: ["Sitzplan", "Klassenraum", "Soziogramm", "3D", "Fachraum", "Drucken", "Tafel im Rücken", "Cloudflare R2"],
    isFeaturedStudentQr: false,
    offlineReady: true,
    privacyBadge: "DSGVO & Cloudflare R2",
    pedagogicalValue: "Erleichtert die pädagogische Sitzplanung mit nachvollziehbarer Regelauswertung, verhindert Konflikte durch automatische Widerspruchsprüfung und ermöglicht dem Kollegium die schnelle Einsicht in Klassen- und Fachraumsitzpläne.",
    quickGuide: [
      "Klassenraum einrichten (Vorlage wählen, Tische ziehen oder einfach mit dem Finger umranden) und Kinderliste anlegen oder aus der Digitalen Tafel laden.",
      "Bei Bedarf Regeln ('Nicht zusammensetzen', 'Unbedingt zusammen' etc.) setzen und per 'Sitzplan erstellen' optimale Varianten berechnen lassen.",
      "Fertigen Sitzplan in der Lehrerperspektive ('Tafel im Rücken') drucken oder für Fachkollegen nach Klassen freigeben."
    ]
  },
  {
    id: "digitaler-museumsrundgang",
    title: "Digitaler Museumsrundgang (3D-Saal)",
    shortTitle: "Museumsrundgang",
    subtitle: "Virtuelle 3D-Ausstellungen, Galerie-Rundgang & Peer-Feedback",
    description: "Interaktiver 3D-Ausstellungssaal für Schülerarbeiten aller Fächer: Lernende reichen Plakate, mehrseitige PDFs, PowerPoint-Präsentationen (.pptx mit automatischer Folien-Konvertierung), Audio-Beiträge oder Videos per 6-stelligem Code ein. Anschließend wandert die Klasse gemeinsam oder im synchronisierten Beamer-Führungsmodus durch den 3D-Museumssaal (Klassisch, Moderne Galerie, Bei Nacht), vergibt Likes, verortet Fragen direkt auf dem Plakat und gibt strukturiertes 3-Kriterien-Sterne-Feedback.",
    url: "https://digitalesmuseum.vercel.app/",
    category: "unterricht",
    categories: ["unterricht", "kollegium"],
    badge: "Neu: 3D-Saal & R2",
    badgeColor: "teal",
    icon: "Landmark",
    tags: [
      "Museumsrundgang",
      "3D-Galerie",
      "Ausstellung",
      "Plakate",
      "PowerPoint",
      "PDF",
      "Audio & Video",
      "Peer-Feedback",
      "Beamer-Führung",
      "Cloudflare R2"
    ],
    isFeaturedStudentQr: true,
    offlineReady: false,
    privacyBadge: "100% DSGVO & Ohne Schüler-Login",
    pedagogicalValue: "Verwandelt klassische Plakat-, Präsentations- und Medienabgaben in ein gemeinsames, wertschätzendes Ausstellungserlebnis (digitaler Gallery Walk) mit Lesehilfen-Overlay, ortsgebundenen Rückfragen und kriteriengeleiteter Peer-Evaluation.",
    quickGuide: [
      "Lehrkraft meldet sich mit HBS-Portal-PIN an und legt eine neue Ausstellung (Titel, Klasse, Saal-Stil & Feedback-Kriterien) an.",
      "Schüler scannen den QR-Code oder geben den 6-stelligen Ausstellungscode ein und laden Plakate, PDFs, PPTX, Audio oder Video hoch (oder die Lehrkraft zieht Dateien per Drag & Drop hinein).",
      "Phase auf '2 · Rundgang' schalten: Alle erkunden den 3D-Saal frei oder folgen der geführten Beamer-Tour und geben Sterne-Rückmeldungen & Kommentare."
    ],
    shortcuts: [
      { label: "Lehrkraft-Bereich", url: "https://digitalesmuseum.vercel.app/#lehrer" },
      { label: "Probeausstellung", url: "https://digitalesmuseum.vercel.app/?demo&saal=klassisch" }
    ]
  },
  {
    id: "schueler-translator",
    title: "Übersetzer Schüler",
    shortTitle: "Übersetzer Schüler",
    subtitle: "Sprachbrücke für Unterricht & DaZ",
    description: "Schlanker, intuitiver Übersetzer für Schülerinnen und Schüler im Unterricht. Ideal für DaZ-Klassen und Sprachförderung per Schnellscan.",
    url: "https://schueler-translator-hbs.vercel.app/",
    category: "unterricht",
    badge: "Schüler & Unterricht",
    badgeColor: "amber",
    icon: "Languages",
    tags: ["Unterricht", "DaZ", "QR-Sofortscan", "Smartphone & iPad"],
    isFeaturedStudentQr: true,
    offlineReady: true,
    privacyBadge: "DSGVO-optimiert",
    pedagogicalValue: "Baut sprachliche Barrieren im Fachunterricht sofort ab und ermöglicht DaZ-Schülern eigenständiges Arbeiten.",
    quickGuide: [
      "QR-Code an die Wand projizieren oder Schülern zeigen.",
      "Schüler scannen den Code mit Schul-iPad oder Smartphone.",
      "Sprachausgabe und einfache Textübersetzung sofort einsatzbereit."
    ]
  },
  {
    id: "promptbaukasten",
    title: "KI-Unterrichts-Baukasten & Lernspiel-Werkstatt",
    shortTitle: "Unterrichts-Baukasten",
    subtitle: "Differenzierte Arbeitsblätter, HTML5-Lernspiele & Erwartungshorizonte",
    description: "Didaktisch geschärfter Baukasten für Thüringer Regelschulen (ThILLM & KMK AFB I–III). Generiert druckfertige DIN-A4-Arbeitsblätter, 100% autarke HTML5-Lernspiele mit Sound & Vorlesefunktion sowie transparente Bewertungsraster.",
    url: "https://promptbaukasten.vercel.app/",
    category: "unterricht",
    categories: ["unterricht", "kollegium"],
    badge: "ThILLM & HTML5",
    badgeColor: "blue",
    icon: "Sparkles",
    tags: ["Unterricht", "Differenzierung", "HTML5-Lernspiel", "AFB I-III", "Thüringen", "Inklusion", "DaZ", "Moodle-GIFT"],
    isFeaturedStudentQr: true,
    offlineReady: true,
    privacyBadge: "DSGVO-konform",
    pedagogicalValue: "Ermöglicht passgenaue Differenzierung nach Thüringer Operatoren und erzeugt sofort spielbare Tablet-Lernspiele ohne Registrierung.",
    quickGuide: [
      "Fach, Klassenstufe (5–10) und ThILLM-Lehrplanthema auswählen.",
      "Operatoren-Gewichtung nach AFB I–III einstellen und bei Bedarf Fördermodus (DaZ) aktivieren.",
      "Entweder 'Nur Prompt generieren' oder direkt per KI erstellen und das Lernspiel per QR-Code oder HTML-Download an Schüler verteilen."
    ]
  },
  {
    id: "promptbibliothek",
    title: "HBS Promptbibliothek (KI-Zentrale)",
    shortTitle: "Promptbibliothek",
    subtitle: "200+ Schul-Prompts, Live-Testarea & Schülerhände-Ready A4-Druck",
    description: "Pädagogische KI-Prompt-Zentrale für das Kollegium: Über 200 praxisnahe Prompts (inkl. Manuel Flick Guide) für Unterricht, Differenzierung und Elternarbeit. Mit interaktiven Variablen-Formularen ([Fach], [Thema]), integrierter Live-Testarea (Google Gemini Kaskade), Schülerhände-Ready Renderer (Stationenlernen, Hilfekarten, AFB I-III, Elternbriefe) mit A4-PDF Druckexport und automatischem DSGVO-Schülerdaten-Scanner.",
    url: "https://promptbibliothek.vercel.app/",
    category: "kollegium",
    categories: ["kollegium", "unterricht"],
    badge: "Neu: 200+ Prompts & Druck",
    badgeColor: "teal",
    icon: "BookOpen",
    tags: ["Kollegium", "Promptbibliothek", "Live-Testarea", "Schülerhände-Ready", "A4-Druck", "DSGVO-Scanner", "Manuel Flick Guide", "Formulare"],
    isFeaturedStudentQr: false,
    offlineReady: true,
    privacyBadge: "100% DSGVO-konform",
    pedagogicalValue: "Strukturierte, erprobte Prompts sparen Vorbereitungszeit. Formatiert KI-Ausgaben sauber für Schülerhände mit Schnittlinien und A4-PDF-Export.",
    quickGuide: [
      "In der Schulbibliothek oder im eigenen Bereich den passenden Prompt auswählen.",
      "Variablen wie [Fach], [Klassenstufe] und [Thema] im Formular anpassen – der Prompt setzt sich live zusammen.",
      "In der Live-Testarea prüfen, das didaktische Layout (Stationenlernen, Hilfekarten, AFB, Elternbrief) wählen und direkt schülerfertig als A4-PDF drucken oder für Word kopieren."
    ]
  },
  {
    id: "hbs-schulalmanach",
    title: "HBS Schulalmanach (Schulrecht & KI-Suche)",
    shortTitle: "Schulalmanach",
    subtitle: "61 Volltexte, KI-Embeddingsuche & Online-Referenzen",
    description: "Die digitale Rechts- und Wissensdatenbank für das Kollegium der Heimbürgeschule Kahla: Durchsucht 61 vollständige Thüringer Rechtsvorschriften und schulinterne Dokumente (3.025 Abschnitte – u. a. ThürSchulG, ThürSchulO, DienstO-L, VVOrg 2026/27, RiSU, VV Wandertage & Klassenfahrten, Dienstanweisung Gewalt/Kinderschutz, Nachteilsausgleich, Schulkonten sowie HBS-Schutzkonzept & Hausordnung) in natürlicher Alltagssprache per gemini-embedding-001. Mit 3-Stufen-KI-Antwort, sofortiger Dokument-Embeddingsuche, In-App-Reader (Vorheriger/Nächster Abschnitt) und direkten Deep-Links ins Thüringer Landesrecht.",
    url: "https://hbsschulalmanach.vercel.app/",
    category: "kollegium",
    categories: ["kollegium", "verwaltung"],
    badge: "Neu: 61 Dokumente & KI",
    badgeColor: "blue",
    icon: "Scale",
    tags: ["Schulrecht", "ThürSchulG", "ThürSchulO", "VVOrg", "RiSU", "Kinderschutz", "DienstO-L", "Embeddingsuche", "HBS Intern", "Offline-PWA"],
    isFeaturedStudentQr: false,
    offlineReady: true,
    privacyBadge: "100% DSGVO & Ohne Login",
    pedagogicalValue: "Gibt Lehrkräften und Schulleitung im Schulalltag sofortige rechtliche Handlungssicherheit – mit verifizierten Originalzitaten, Seitenangaben und direkten Landesrecht-Links ohne Suchen in PDF-Ordnern.",
    quickGuide: [
      "Frage in normaler Alltagssprache stellen (z. B. 'Schüler schlägt auf Schulhof' oder 'Nachteilsausgleich LRS') – Paragraphennummern müssen nicht bekannt sein.",
      "Zwischen 'KI-Antwort + Fundstellen' (3-Stufen-Auswertung) und 'Nur Embeddingsuche (Sofort)' für sekundenschnelle Treffer wählen.",
      "Bei jedem Treffer per 'Im Dokument öffnen' direkt im Volltext blättern oder über 'Online-Referenz' ins Thüringer Landesrecht springen."
    ]
  },
  {
    id: "denk-kern",
    title: "Denk-Kern • KI-Didaktik",
    shortTitle: "Denk-Kern",
    subtitle: "KI nutzen & eigenes Denken stärken (Kognitive Delegation)",
    description: "Der didaktische Kompass für reflektierten KI-Einsatz im Unterricht von Lucca Spohn (Digitales Pausenbrot): Definiert präzise, welche fachliche Denkhandlung zwingend bei den Lernenden verbleiben muss und wo KI als produktiver Sparringspartner unterstützen darf – ganz ohne Cognitive Offloading.",
    url: "https://digitalespausenbrot.ch/denk-kern/",
    category: "kollegium",
    categories: ["kollegium", "unterricht"],
    badge: "KI-Didaktik & Modell",
    badgeColor: "amber",
    icon: "Brain",
    tags: [
      "Denk-Kern",
      "Digitales Pausenbrot",
      "KI-Didaktik",
      "Kognitive Delegation",
      "Lucca Spohn",
      "Prompting",
      "Lernprozess",
      "Unterrichtsplanung",
      "Sekundarstufe"
    ],
    isFeaturedStudentQr: false,
    offlineReady: false,
    privacyBadge: "Freies OER-Material",
    pedagogicalValue: "Verhindert das passive Auslagern des Denkens an Chatbots und hilft Lehrkräften, Aufgaben so zu gestalten, dass KI echtes Verständnis, Urteilsvermögen und Eigenleistung herausfordert.",
    quickGuide: [
      "Kachel antippen, um das Denk-Kern-Konzept auf digitalespausenbrot.ch zu öffnen.",
      "Die 5 Ebenen kognitiver Delegation und didaktische Leitfragen für die eigene Unterrichtsplanung erkunden.",
      "Den 'Denkhandlungs-Finder' nutzen, um die unantastbare Denkleistung im Arbeitsblatt festzulegen."
    ],
    shortcuts: [
      { label: "Modell-Ebenen", url: "https://digitalespausenbrot.ch/denk-kern/#ebenen" },
      { label: "Methoden & Tools", url: "https://digitalespausenbrot.ch/denk-kern/#werkzeuge" }
    ]
  },
  {
    id: "lehrer-translator",
    title: "Übersetzer Lehrer",
    shortTitle: "Übersetzer Lehrer",
    subtitle: "Dolmetscher für Eltern- & Fachgespräche",
    description: "Professioneller KI-Sprachmittler mit 2-Wege-Audio, geteiltem Bildschirmmodus und Sprachausgabe für Elterngespräche und Schulanmeldungen.",
    url: "https://translator-hbs.vercel.app/",
    category: "kollegium",
    badge: "Kollegium & Beratung",
    badgeColor: "blue",
    icon: "Headphones",
    tags: ["Elterngespräche", "2-Wege-Audio", "Dolmetscher"],
    offlineReady: true,
    privacyBadge: "DSGVO-konform",
    pedagogicalValue: "Souveräne, empathische Verständigung mit Eltern bei Entwicklungs- und Schullaufbahngesprächen ohne Sprachbarriere.",
    quickGuide: [
      "Zwischen zwei Sprachen wählen (z. B. Deutsch ↔ Ukrainisch/Arabisch).",
      "Mikrofon-Button antippen und ganz normal sprechen.",
      "Die KI übersetzt und liest die Übersetzung in natürlicher Stimme vor."
    ]
  },
  {
    id: "getraenkefundus",
    title: "Getränkefundus HBS",
    shortTitle: "Getränkefundus",
    subtitle: "Digitale Vertrauenskasse & Kaffeekasse",
    description: "Bequeme Erfassung von Heiß- und Kaltgetränken, Snacks sowie Guthaben-Verwaltung für das Lehrerzimmer. Mit Barcode- und Kassenstand-Support.",
    url: "https://schlayer1.github.io/GetraenkefundusHBS/",
    category: "kollegium",
    badge: "Lehrerzimmer",
    badgeColor: "teal",
    icon: "Coffee",
    tags: ["Lehrerzimmer", "Vertrauenskasse", "Guthaben"],
    offlineReady: true,
    privacyBadge: "Schulintern",
    pedagogicalValue: "Stärkt die Gemeinschaft im Lehrerzimmer durch transparente, faire und unkomplizierte Kaffee- & Snack-Abrechnung.",
    quickGuide: [
      "Im Lehrerzimmer aufrufen oder als PWA auf dem Smartphone speichern.",
      "Getränk oder Snack per Klick auswählen.",
      "Guthaben aufladen (Bar oder digital) und Kassenstand einsehen."
    ]
  },
  {
    id: "vertretungsstatistik",
    title: "Vertretungsstatistik & AZV",
    subtitle: "Fehlzeiten, Mehrarbeit & AZV-Konten",
    shortTitle: "Vertretungsstatistik",
    description: "Dezentrale Erfassung von Ausfall- und Vertretungsstunden für das Kollegium im geschützten Kiosk-Modus und Cockpit für die Schulleitung.",
    url: "https://schlayer1.github.io/Statistik/",
    category: "kollegium",
    badge: "Kollegium & Leitung",
    badgeColor: "blue",
    icon: "CalendarDays",
    tags: ["Vertretung", "AZV-Konto", "Kiosk-Modus", "Firebase Cloud"],
    offlineReady: true,
    privacyBadge: "PIN-geschützt",
    pedagogicalValue: "Transparente und gerechte Dokumentation von Unterrichtsausfall, Mehrbelastung und Arbeitszeitkonten.",
    quickGuide: [
      "Lehrkraft wählt den eigenen Namen und gibt die 4-stellige PIN ein.",
      "Vertretungsstunden oder Abwesenheiten eintragen.",
      "Schulleitung hat den Gesamtüberblick im Master-Adminbereich."
    ]
  },
  {
    id: "tag-in-der-praxis",
    title: "Tag in der Praxis",
    shortTitle: "Praxistag",
    subtitle: "Reflexion & Berufsorientierung",
    description: "Begleit-App für den Praxistag der Regelschüler: Tagesreflexion, Kompetenzerfassung, Masterprompts und Auswertungs-Dashboard für Lehrkräfte.",
    url: "https://tag-in-der-praxis.vercel.app/",
    category: "unterricht",
    categories: ["unterricht", "kollegium"],
    badge: "Praxistag & BO",
    badgeColor: "teal",
    icon: "Briefcase",
    tags: ["Berufsorientierung", "Schüler-Reflexion", "Lehrer-Dashboard"],
    offlineReady: true,
    privacyBadge: "Cloud-Sync",
    pedagogicalValue: "Fördert die berufliche Selbstreflexion und liefert Lehrkräften fundierte Rückmeldungen aus den Praktikumsbetrieben.",
    quickGuide: [
      "Schüler füllen am Praxistag die digitale Reflexion aus.",
      "KI liefert sofortiges pädagogisches Feedback zur Dokumentation.",
      "Betreuende Lehrkräfte prüfen die Fortschritte im Lehrer-Dashboard."
    ]
  },
  {
    id: "projektkompass-20",
    title: "Projektkompass 2.0",
    shortTitle: "Projektkompass 2.0",
    subtitle: "Agile Projekt-Suite mit KI-Coach & Lehrer-Cockpit",
    description: "Die nächste Generation für anspruchsvolle Gruppen- und Langzeitprojekte: Im Unterschied zur Basis-Version mit Echtzeit-Lehrer-Cockpit (Klassenradar & Live-Hilfe-Ampel), geräteübergreifender Cloud-Synchronisation per Gruppen-Code, didaktischem KI-Projektcoach bei Blockaden, digitalem Projekt-Tagebuch, Meilenstein-Zeitstrahl und fertigem PDF-Druckbericht.",
    url: "https://projektkompass-20.vercel.app",
    category: "unterricht",
    categories: ["unterricht", "kollegium"],
    badge: "Neu: KI & Cockpit",
    badgeColor: "teal",
    icon: "Compass",
    tags: ["Lehrer-Cockpit", "Klassen-Radar", "KI-Coach", "Projekt-Tagebuch", "Cloud-Sync", "Meilensteine", "PDF-Druck"],
    isFeaturedStudentQr: true,
    offlineReady: true,
    privacyBadge: "Cloud-Sync & DSGVO",
    pedagogicalValue: "Ermöglicht professionelles selbstorganisiertes Lernen (SOL): Lehrkräfte behalten den Hilfebedarf aller Teams in Echtzeit im Blick, während Schüler durch KI-Impulse und Tagebuch-Reflexion strukturiert durch komplexe Projekte geführt werden.",
    quickGuide: [
      "Schüler treten mit anonymem Team-Code (z. B. PK-8A-01) auf Smartphone oder iPad bei.",
      "Aufgaben per Drag & Drop verwalten, Meilensteine planen und bei Problemen den KI-Coach aktivieren.",
      "Lehrkraft sieht den Fortschritt aller Teams live im Klassenradar des Lehrer-Cockpits.",
      "Am Ende das Projekt-Tagebuch ausfüllen und den Bericht als PDF mit Schulsiegel drucken."
    ]
  },
  {
    id: "projektkompass",
    title: "Projektkompass (Kompakt)",
    shortTitle: "Projektkompass",
    subtitle: "Schlankes Offline-Kanban für den schnellen Einstieg",
    description: "Die leichtgewichtige, rein lokale Basis-Version des Projektkompasses: Funktioniert komplett im Browser ohne Server, Cloud oder Schüler-Codes. Bietet ein einfaches 3-Spalten-Kanban-Board (Zu erledigen, In Arbeit, Erledigt), basale Aufgabenzerlegung und direkten Text-Export für EduPage-Nachrichten. Ideal für unkomplizierte Mini-Aufgaben und Einzelarbeiten.",
    url: "https://schlayer1.github.io/Projektkompass/",
    category: "unterricht",
    badge: "100% Offline",
    badgeColor: "amber",
    icon: "Compass",
    tags: ["100% lokal im Browser", "EduPage-Export", "Einfaches Kanban", "Ohne Login"],
    isFeaturedStudentQr: false,
    offlineReady: true,
    privacyBadge: "Keine Datenübertragung",
    pedagogicalValue: "Niedrigschwelliger Einstieg in die Aufgabenorganisation ohne technische Hürden: Schüler visualisieren ihre nächsten Arbeitsschritte direkt auf dem jeweiligen Gerät.",
    quickGuide: [
      "Thema anlegen und mit dem Zauberstab einfache Teilaufgaben vorschlagen lassen.",
      "Kärtchen im Kanban-Board per Drag & Drop in die Spalten ziehen.",
      "Am Stundenende den Kurzbericht kopieren und in eine EduPage-Nachricht einfügen."
    ]
  },
  {
    id: "elternmitmachbogen",
    title: "Eltern-Mitmachbogen",
    shortTitle: "Mitmachbogen",
    subtitle: "Kompetenznetzwerk & Schulförderung",
    description: "Digitales Mitmach- und Talentnetzwerk der Heimbürgeschule: Eltern erfassen Berufsfelder, Hobbys und Hilfsangebote für Schulprojekte, AGs und Feste. Inklusive geschütztem Admin-Cockpit.",
    url: "https://schlayer1.github.io/Mitmachbogen/",
    category: "verwaltung",
    categories: ["kollegium", "verwaltung"],
    badge: "Eltern & Netzwerk",
    badgeColor: "teal",
    icon: "HeartHandshake",
    tags: ["Elternarbeit", "Kompetenznetzwerk", "Berufsorientierung", "Schulprojekte", "Admin-Cockpit"],
    offlineReady: true,
    privacyBadge: "DSGVO-konform",
    pedagogicalValue: "Aktiviert die vielfältigen Ressourcen der Elternschaft für lebensnahen Fachunterricht, AGs, Praxistage und schulische Veranstaltungen.",
    quickGuide: [
      "Eltern füllen den digitalen Bogen zu Interessen, Fachwissen und Hilfsangeboten aus.",
      "Erhalten einen persönlichen Bearbeitungscode zur jederzeitigen Aktualisierung.",
      "Kollegium und Schulleitung finden im geschützten Admin-Bereich zielgenau Unterstützung."
    ]
  },
  {
    id: "zahlenkanone",
    title: "Zahlenkanone (Mathe Kl. 5–7)",
    shortTitle: "Zahlenkanone",
    subtitle: "Kopfrechen-Arcade für 1×1, Division, Quadrate & Ganze Zahlen",
    description: "Interaktives Kopfrechen- & Einmaleins-Spiel für den Mathematikunterricht (Kl. 5–7) in den Welten ‚Weltraum‘ und ‚Bonbon‘: Trainiert gezielt das Kleine 1×1, Große 1×1 (bis 20), Division, Quadratzahlen (?² bis 20²), Ganze Zahlen und den Kl. 5–7 Mix. Bietet einen Abenteuer-Modus mit Upgrades & Etappen, einen 10-Minuten-Rekord-Modus, einen stressfreien Üben-Modus mit adaptiver Fehler-Wiederholung sowie didaktische Erklärhilfen und Bestenlisten – 100% lokal im Browser ohne Schüler-Login.",
    url: "https://zahlenkanone.vercel.app/",
    category: "unterricht",
    categories: ["unterricht", "kollegium"],
    badge: "Neu: Mathe Kl. 5–7",
    badgeColor: "amber",
    icon: "Target",
    tags: [
      "Mathematik",
      "Zahlenkanone",
      "Kopfrechnen",
      "Einmaleins",
      "Kleines 1x1",
      "Großes 1x1",
      "Division",
      "Quadratzahlen",
      "Ganze Zahlen",
      "Potenzen",
      "Kl. 5-7",
      "Lernspiel",
      "Ohne Login"
    ],
    isFeaturedStudentQr: true,
    offlineReady: true,
    privacyBadge: "100% DSGVO & Lokal",
    pedagogicalValue: "Festigt automatisiertes Kopfrechnen und Zahlbeziehungen in Klasse 5–7 durch unmittelbare Rückmeldung, visuelle Zerlegungs- und Rechenstrategien bei Fehlern sowie gezieltes Nachüben schwieriger Aufgaben.",
    quickGuide: [
      "App per Smartboard-QR-Code oder Direktlink (zahlenkanone.vercel.app) auf iPad, Tablet oder PC öffnen.",
      "Themenbereich (Kleines 1×1, Großes 1×1, Division, Quadratzahlen, Ganze Zahlen oder Kl. 5–7 Mix) sowie ‚Abenteuer‘, ‚Rekord‘ oder ‚Üben‘ wählen.",
      "Passende Zahlenkugeln per Klick/Touch oder Tastatur abschießen; Fehler werden didaktisch erklärt und am Ende als gezielte Übung wiederholt."
    ]
  },
  {
    id: "lernrallye",
    title: "HBS Lern-Rallye (Mathe · Deutsch · Englisch)",
    shortTitle: "HBS Lern-Rallye",
    subtitle: "3D-Rennspiel für Mathe, Deutsch, Englisch & eigene Lernsets",
    description: "Interaktives 3D-Lernspiel für den Unterricht an der Heimbürgeschule (Kl. 5–8): Schülerinnen und Schüler steuern Kart oder Bike durch vier 3D-Streckenwelten (Alpen, Wüste, Neon, Schnee) mit fünf Fahrzeuglackierungen und fahren durch das passende Antwort-Tor. Enthält Mathe (1×1, Division, Quadrate & Potenzen, Ganze Zahlen, Brüche & Prozent), Deutsch (das/dass, Wortarten, Zeitformen, Groß-/Kleinschreibung), Englisch (Vokabeln, Irregular Verbs, Grammar, Opposites) sowie eigene dauerhaft in der Cloud gespeicherte Lehrer-Sets mit Code- und QR-Freigabe.",
    url: "https://lernrallye.vercel.app/",
    category: "unterricht",
    categories: ["unterricht", "kollegium"],
    badge: "Neu: 3D · Alle Fächer",
    badgeColor: "teal",
    icon: "Gamepad2",
    tags: [
      "Lern-Rallye",
      "Mathematik",
      "Deutsch",
      "Englisch",
      "Eigene Sets",
      "Vokabeln",
      "Einmaleins",
      "Rechtschreibung",
      "Grammatik",
      "3D-Spiel",
      "QR-Code",
      "Kl. 5-8"
    ],
    isFeaturedStudentQr: true,
    offlineReady: false,
    privacyBadge: "DSGVO & Cloud-Sets",
    pedagogicalValue: "Fördert schnelles Abrufen von Kernwissen in Mathe, Deutsch und Englisch mit hoher Spielmotivation; Lehrkräfte können eigene Fragensets dauerhaft speichern und per Code oder QR-Code sofort im Unterricht freigeben.",
    quickGuide: [
      "App per Smartboard-QR-Code oder Direktlink (lernrallye.vercel.app) auf iPad, MacBook oder Smartphone öffnen.",
      "Fach, Thema, Schwierigkeit, Spielmodus (Freie Fahrt oder Rennen), Fahrzeug/Lack und Streckenwelt wählen — oder bei ‚Eigene Sets‘ einen Lehrer-Code eingeben.",
      "Kolleginnen und Kollegen melden sich unter ‚Eigene Sets → Lehrkraft‘ mit ihrer Appportal-PIN an, legen Fragen per einfachem Karten-Editor an und teilen sie per 6-stelligem Code oder QR-Code."
    ]
  },
  {
    id: "epochenhub-retro-games",
    title: "Epochenhub • 16-Bit Geschichtsabenteuer (Beta)",
    shortTitle: "Epochenhub (Beta)",
    subtitle: "8 interaktive 16-Bit Retro-Lernspiele (70 Kapitel) & Natur-Atlas",
    description: "Zentrales 16-Bit-Epochenportal der Heimbürgeschule für den Geschichtsunterricht (Kl. 5–8): Vereint 8 spielbare Top-Down-Abenteuer mit insgesamt 70 Kapiteln von der Steinzeit (40.000 v. Chr.) über Altes Ägypten, Griechenland, Rom, Germanen, Wikinger und Mittelalter bis zur Reformation (1555 n. Chr.). Mit chronologischer Zeitreise, 16-Bit Natur-Atlas (Flora & Fauna), lokalem Schüler-Zeitreise-Pass (Chrono-Pass), Smartboard-QR-Codes, Hefter-Speichercodes und 1-Klick A4-Hefterblatt-Druck.",
    url: "https://epochenhub.vercel.app/",
    category: "unterricht",
    categories: ["unterricht", "kollegium"],
    badge: "Beta • 8 Spiele & 70 Kapitel",
    badgeColor: "amber",
    icon: "Gamepad2",
    tags: [
      "Epochenhub",
      "Beta",
      "16-Bit Retro Games",
      "Geschichte",
      "Steinzeit",
      "Ägypten",
      "Griechenland",
      "Rom",
      "Germanen",
      "Wikinger",
      "Mittelalter",
      "Reformation",
      "Natur-Atlas",
      "Chrono-Pass",
      "A4-Hefterblatt"
    ],
    isFeaturedStudentQr: true,
    isBeta: true,
    betaBannerText: "BETA-VERSION • 16-Bit Geschichtsabenteuer • QR-Schnellscan",
    offlineReady: true,
    privacyBadge: "100% DSGVO & Ohne Login",
    pedagogicalValue: "Verbindet historischen Fachunterricht (Thüringer Lehrplan Kl. 5–8) mit immersiven 16-Bit-Erkundungswelten: Jedes Spiel bietet ein 27-Begriffe-Fachlexikon, 5 Mitmach-Stationen, 360°-Primärquellen-Inspektor, deterministische Hefter-Speichercodes für das Geschichtsheft und druckfertige A4-Hefterblätter.",
    quickGuide: [
      "Epochenhub am Smartboard öffnen oder QR-Code für Schüler-iPads einblenden.",
      "Zwischen chronologischer 'Zeitreise', 'Raster' und dem 16-Bit 'Natur-Atlas' (Flora & Fauna) wählen.",
      "Epochenspiel direkt im Browser starten (jedes Kapitel ist für den Unterricht einzeln frei wählbar) und Fortschritte per Hefter-Code oder A4-Hefterblatt sichern."
    ],
    shortcuts: [
      { label: "Zeitreise", url: "https://epochenhub.vercel.app/#timeline" },
      { label: "Natur-Atlas", url: "https://epochenhub.vercel.app/#atlas" }
    ]
  },
  {
    id: "helfer-des-pharaos",
    title: "Gamificationstudio-Geschichte",
    shortTitle: "Gamificationstudio",
    subtitle: "20-Runden Geschichts-Abenteuerspiele & Studio",
    description: "Interaktive 20-Runden Geschichts-Expeditionen im Oregon-Trail-Stil für den Geschichtsunterricht: Didaktisches 4-Säulen-Machtmodell, differenzierte Sprachadaption, A/B-Entscheidungen, Pixel-Art und integriertes Lehrer-Studio mit PIN-Zugang, Kollegiums-Archiv und Google-Drive-Sync.",
    url: "https://gamificationstudio.vercel.app/",
    category: "unterricht",
    categories: ["unterricht", "kollegium"],
    badge: "Neu: Gamification",
    badgeColor: "amber",
    icon: "Crown",
    tags: ["Geschichte", "Gamification", "Altes Ägypten", "Antikes Rom", "Steinzeit", "1. Weltkrieg", "Lehrkraft-Studio"],
    isFeaturedStudentQr: true,
    offlineReady: true,
    privacyBadge: "DSGVO-konform & Ohne Login",
    pedagogicalValue: "Macht historische Herrschafts-, Gesellschafts- und Krisenmechanismen durch spielerische Entscheidungsfindung begreifbar und erlaubt Lehrkräften das Erstellen eigener Einheiten.",
    quickGuide: [
      "Schüler: Freigabecode von der Tafel eingeben oder offizielles Meisterspiel direkt starten.",
      "20 Runden lang das Gleichgewicht der Mächte wahren und historische Dilemmata meistern.",
      "Lehrkräfte: Mit persönlicher 4-stelliger PIN anmelden, eigene Spiele entwerfen oder Kollegiums-Vorlagen nutzen."
    ]
  },
  {
    id: "elternassistent",
    title: "Digitaler Eltern- & Schulassistent",
    shortTitle: "Elternassistent",
    subtitle: "Sprechstunden, Bildungswege & KI-Leitfaden",
    description: "Der smarte digitale Begleiter für Eltern und Kollegium: Zero-Login, interaktiver Thüringer Abschluss- & Bildungswege-Kompass, animierter Schultakt, KI-gestützte Beantwortung häufiger Fragen mit Sprachausgabe und Unterstützung in 5 Sprachen.",
    url: "https://elternassistent.vercel.app/",
    category: "verwaltung",
    categories: ["kollegium", "verwaltung"],
    badge: "Mehrsprachig & KI",
    badgeColor: "teal",
    icon: "Users",
    tags: ["Elternarbeit", "Bildungswege", "Mehrsprachig", "Vorlesefunktion", "Schultakt", "DSGVO-konform"],
    isFeaturedStudentQr: false,
    offlineReady: true,
    privacyBadge: "100% DSGVO-konform",
    pedagogicalValue: "Entlastet Lehrkräfte bei standardisierten Elternfragen, baut Sprachbarrieren ab und informiert transparent über Schullaufbahnen und Abschlüsse.",
    quickGuide: [
      "Sprache auswählen (Deutsch, Englisch, Ukrainisch, Russisch, Arabisch).",
      "Themengebiet wählen oder Frage per Tastatur bzw. Mikrofon stellen.",
      "Checklisten nutzen oder Bildungswege für Thüringer Regelschulen erkunden."
    ]
  },
  {
    id: "tip-matching",
    title: "TIP Matching (TipSwitch)",
    shortTitle: "TIP Matching",
    subtitle: "Matchingplattform Schüler ↔ Praxisbetriebe",
    description: "Tinder-Style Matchingplattform für den 'Tag in der Praxis' (TiP) an der Heimbürgeschule: Schüler wischen durch regionale Praxisbetriebe und Berufsfelder, während Betreuungslehrer im Cockpit Zuweisungen und Plätze organisieren.",
    url: "https://tipswitch.vercel.app/",
    category: "unterricht",
    categories: ["unterricht", "kollegium"],
    badge: "Praxistag & Matching",
    badgeColor: "teal",
    icon: "Sparkles",
    tags: ["Berufsorientierung", "Matching", "Betriebe", "Praxistag", "Lehrer-Cockpit"],
    isFeaturedStudentQr: true,
    offlineReady: true,
    privacyBadge: "Cloud-Sync & DSGVO",
    pedagogicalValue: "Erhöht die Eigeninitiative der Schüler bei der Betriebswahl durch intuitive Matching-Mechanik und erleichtert die Koordination für Lehrkräfte.",
    quickGuide: [
      "Schüler wählen ihre Interessen und bewerten Betriebe mit Swipe-Gesten.",
      "Lehrkräfte loggen sich mit dem Lehrercode ein und sehen die Wunschlisten.",
      "Automatische Vorschläge erleichtern die finale Platzvergabe."
    ]
  },
  {
    id: "nawistudio",
    title: "NaWi Studio (Mathe · Physik · Chemie · Biologie)",
    shortTitle: "NaWi Studio",
    subtitle: "116 MINT-Figuren, 3D-Körper-Labor, Algebra-Kacheln & A4-Arbeitsblatt",
    description: "Umfassende deutsche MINT-Grafik- und Interaktions-Werkbank für Unterricht, Klassenarbeiten und Arbeitsblätter: Vereint 116 Generatoren und Editoren aus Mathematik (inkl. 3D-Körper-Labor & Algebra-Kachel-Waage), Physik (DIN-EN-60617 Schaltpläne, Optik, Mechanik), Chemie (Bohr-Modelle für alle 118 Elemente, Titrationskurven, Organik-Editor) und Biologie (Punnett-Quadrate, Zellen, Ökologie). Mit ziehbaren Beschriftungen, Schüler-Lückenmodus, 1-Klick PNG/SVG-Export, A4-Sammel-Arbeitsblatt sowie Cloud-Sitzungen und Tafelcodes über Firebase & Cloudflare R2.",
    url: "https://nawistudio.vercel.app/",
    category: "unterricht",
    categories: ["unterricht", "kollegium"],
    badge: "Neu: 116 MINT-Module",
    badgeColor: "teal",
    icon: "Atom",
    tags: [
      "NaWi Studio",
      "Mathematik",
      "Physik",
      "Chemie",
      "Biologie",
      "3D-Körper",
      "Algebra-Kacheln",
      "Schaltplan",
      "Koordinatensystem",
      "Arbeitsblatt",
      "SVG",
      "Cloud-Sitzungen",
      "QR-Code"
    ],
    isFeaturedStudentQr: true,
    offlineReady: true,
    privacyBadge: "DSGVO & Cloud-Sync",
    pedagogicalValue: "Erspart Lehrkräften mühsames Zeichnen maßstäblicher Abbildungen, ermöglicht interaktive Erkundungen am Smartboard und auf Schüler-iPads (3D-Körper & Algebra-Kacheln) per Tafelcode/QR-Code und liefert druckfertige A4-Arbeitsblätter.",
    quickGuide: [
      "NaWi Studio direkt am Smartboard oder per QR-Code unter nawistudio.vercel.app öffnen (Schüler benötigen keinen Login).",
      "Fachbereich (Mathe, Physik, Chemie, Biologie), 3D-Körper-Labor oder Algebra-Kachel-Labor wählen, Maße einstellen und bei Bedarf den Lücken-Modus aktivieren.",
      "Grafik direkt als hochauflösendes PNG/SVG kopieren, aufs A4-Sammel-Arbeitsblatt legen oder per HBS-PIN dauerhaft in Firebase & Cloudflare R2 sichern."
    ],
    shortcuts: [
      { label: "Mathematik", url: "https://nawistudio.vercel.app/#mathe" },
      { label: "3D-Körper-Labor", url: "https://nawistudio.vercel.app/#koerper-labor" },
      { label: "Algebra-Kacheln", url: "https://nawistudio.vercel.app/#algebra-kacheln" },
      { label: "Physik", url: "https://nawistudio.vercel.app/#physik" },
      { label: "Chemie", url: "https://nawistudio.vercel.app/#chemie" },
      { label: "Biologie", url: "https://nawistudio.vercel.app/#biologie" }
    ]
  },
  {
    id: "grundgesetzmappe",
    title: "Digitales Arbeitsheft: Das Grundgesetz (Kl. 8)",
    shortTitle: "Grundgesetz-Heft",
    subtitle: "12 Einheiten, Methoden & Portfolio, Kürzel-Login & Lehrer-Bepunktung",
    description: "Interaktive digitale Fassung des Arbeitsheftes ‚Das Grundgesetz – Demokratie, Freiheit und Rechte‘ für Sozialkunde Klasse 8 (Thüringen): 12 aufeinander aufbauende Unterrichtseinheiten (Art. 1–5, 8, 20, 21, 38, 79 GG), Grundrechte-Detektiv, Vier-Ecken-Methode, Mini-Gericht, Grundgesetz-Bingo, 5-Karten-Portfolio und Kompass-Check. Mit niedrigschwelligem Schüler-Kürzel-Login (z. B. LMUE) für asynchrones Weiterarbeiten auf geteilten Schul-iPads, Formulierungshilfen, zentraler Kapitel-Live-Freigabe sowie Lehrer-Dashboard mit Bepunktung, Rückmeldung und CSV-Export.",
    url: "https://ggheft.vercel.app/",
    category: "unterricht",
    categories: ["unterricht", "kollegium"],
    badge: "Neu: Sozialkunde Kl. 8",
    badgeColor: "teal",
    icon: "Scale",
    tags: [
      "Grundgesetz",
      "Sozialkunde",
      "Klasse 8",
      "Thüringen",
      "Demokratie",
      "Grundrechte",
      "Arbeitsheft",
      "Portfolio",
      "Kürzel-Login",
      "Bepunktung",
      "Cloud-Sync",
      "QR-Code"
    ],
    isFeaturedStudentQr: true,
    offlineReady: true,
    privacyBadge: "DSGVO & Cloud-Sync",
    pedagogicalValue: "Ermöglicht selbstständiges, differenziertes und asynchrones Arbeiten am Grundgesetz (inkl. Satzstartern und Wortspeicher) bei voller Übersicht, Live-Kapitelfreigabe und individueller Bepunktung für die Lehrkraft.",
    quickGuide: [
      "App am Smartboard oder per QR-Code unter ggheft.vercel.app auf Schüler-iPads öffnen.",
      "Schüler legen einmalig ihr 4-stelliges Kürzel an (z. B. LMUE), arbeiten asynchron weiter und melden sich am Stundenende für das nächste Kind ab.",
      "Lehrkräfte schalten im Lehrer-Dashboard Kapitel live frei, sehen Lernstände und Formulierungshilfen ein, vergeben Punkte pro Kapitel und exportieren die Übersicht als CSV."
    ]
  },
  {
    id: "gamedesign-werkstatt",
    title: "HBS Game Design Werkstatt (KI-Promptlabor)",
    shortTitle: "HBS Game Design",
    subtitle: "8-Stationen-Atelier, ICAP-Didaktik & strukturierter Start-Prompt für Lernspiele",
    description: "Interaktive 8-Stationen-Werkbank im HBS-Skyline-Atelier für das Kollegium: Lehrkräfte entwickeln Schritt für Schritt aus Fach, Lerngruppe, Lernziel, eigenem Material und gewünschtem Lernerlebnis einen didaktisch fundierten Game-Design-Startprompt (inkl. ICAP-Modell nach Chi & Wylie, Prompt-Injection-Schutz für eingefügte Texte, Vertical-Slice- & Asset-Plan sowie JSON-Sicherung) – 100 % lokal im Browser ohne Datenübertragung.",
    url: "https://gamedesign-hbs.vercel.app/",
    category: "kollegium",
    categories: ["kollegium", "unterricht"],
    badge: "Neu: 8-Stationen-Labor",
    badgeColor: "teal",
    icon: "Gamepad2",
    tags: [
      "Game Design",
      "Lernspiel",
      "Promptlabor",
      "ICAP-Modell",
      "KI-Didaktik",
      "Kollegium",
      "Ohne Login",
      "Offline-fähig"
    ],
    isFeaturedStudentQr: false,
    offlineReady: true,
    privacyBadge: "100% Lokal & DSGVO-konform",
    pedagogicalValue: "Übersetzt pädagogische Lernziele und Unterrichtsmaterialien automatisch in strukturierte Game-Design-Prompts – ganz ohne Vorkenntnisse in Spielmechanik oder Programmierung.",
    quickGuide: [
      "Im HBS-Atelier auf 'Klicke, um weiterzumachen' tippen und die 8 Stationen (Sofa bis Drucker) durchlaufen.",
      "Fach, Lerngruppe, Lernziel, Material und gewünschtes Lernerlebnis angeben – offene Punkte werden gezielt als Rückfragen an die KI formuliert.",
      "Fertigen Start-Prompt an Station 8 kopieren (oder als .txt/.json sichern) und in Claude, ChatGPT oder Gemini einfügen."
    ]
  },
  {
    id: "lozis-world",
    title: "Lozis World (Kostenlose Lernspiele)",
    shortTitle: "Lozis World",
    subtitle: "220+ interaktive Lernabenteuer für Klasse 5–10 (ohne Anmeldung)",
    description: "Umfangreiche Sammlung von über 220 kostenlosen, direkt im Browser spielbaren Lernspielen für die Klassenstufen 5–10 – unter anderem für Mathematik, Geschichte, Geographie, Biologie, Physik, Englisch, Informatik & Medienbildung, NwT, WBS und AES. Jedes Lernabenteuer startet ohne Schüler-Login per Direktlink oder QR-Code auf iPads und bietet häufig passendes PDF-Begleitmaterial mit Lösungen.",
    url: "https://lozis.world/kostenlos/",
    category: "unterricht",
    categories: ["unterricht", "kollegium"],
    badge: "220+ Gratis-Spiele",
    badgeColor: "amber",
    icon: "Gamepad2",
    tags: [
      "Lozis World",
      "Lozys World",
      "Lernspiele",
      "Lernabenteuer",
      "Mathematik",
      "Geschichte",
      "Geographie",
      "Biologie",
      "Physik",
      "Englisch",
      "Informatik",
      "Klasse 5-10",
      "QR-Code",
      "PDF-Begleitmaterial",
      "Kostenlos",
      "Ohne Login"
    ],
    isFeaturedStudentQr: true,
    offlineReady: false,
    privacyBadge: "Kostenlos & Ohne Login",
    pedagogicalValue: "Ermöglicht sofort einsetzbare, motivierende Übungs- und Erkundungsphasen sowie Vertretungsstunden in vielen Fächern der Klassen 5–10 – komplett ohne Registrierung und mit passenden PDF-Arbeitsblättern.",
    quickGuide: [
      "Auf lozis.world/kostenlos/ nach Fach (z. B. Mathe, Geschichte, Geographie, Biologie, Englisch) und Klassenstufe filtern.",
      "Gewünschtes Lernabenteuer am Smartboard öffnen oder direkt den dort angezeigten QR-Code bzw. Direktlink für Schüler-iPads freigeben.",
      "Optional das zugehörige PDF-Begleitmaterial für die Ergebnissicherung herunterladen."
    ]
  },
  {
    id: "firstfive-hbs",
    title: "HBS FirstFive – Warm-ups & Interactives",
    shortTitle: "HBS FirstFive",
    subtitle: "33 Tafel-Warm-ups, 28 Spielmechaniken & Handy-Fernbedienung für die ersten 5 Minuten",
    description: "Interaktive Warm-up- und Unterrichtseinstiegs-Suite für das Smartboard mit allen 33 HBS-Interactives (Fly Swatter, Balloon Twister, Factory Sorter, Hangman, Word Hunt, Tug of War, Today-Kalender, Wetterbericht, Arbeitsphasen-Timer, Geburtstage u. v. m.) in 6 Design-Paketen. Englisch-Originalmodus (1:1) sowie Deutsch-/Alle-Fächer-Modus umschaltbar, inklusive Gemini-Vokabelscanner per Buchfoto/PDF, HBS-PIN-Speicherung für Klassen & Decks sowie flüchtiger QR-Handy-Fernbedienung (automatische Löschung nach Session-Ende bzw. 6h TTL).",
    url: "https://firstfive-hbs.vercel.app/",
    category: "kollegium",
    categories: ["kollegium", "unterricht"],
    badge: "Neu: 33 Interactives",
    badgeColor: "teal",
    icon: "Sparkles",
    tags: [
      "FirstFive",
      "Warm-ups",
      "Unterrichtseinstieg",
      "Englisch",
      "Deutsch",
      "Smartboard",
      "QR-Fernbedienung",
      "Vokabelspiele",
      "Fly Swatter",
      "Word Hunt",
      "Timer",
      "Gemini OCR"
    ],
    isFeaturedStudentQr: false,
    offlineReady: true,
    privacyBadge: "Flüchtige Spielsessions (6h TTL)",
    pedagogicalValue: "Aktiviert die gesamte Klasse in den ersten fünf Unterrichtsminuten durch spielerische Wortschatz-, Sprech-, Quiz- und Struktur-Rituale am Smartboard – steuerbar vom Lehrer-Smartphone inklusive geheimer Lösungskarte.",
    quickGuide: [
      "Klasse und gewünschtes Deck im Studio wählen (optional mit 4-stelliger HBS-PIN dauerhaft speichern) oder per Buchfoto/PDF neue Begriffe scannen.",
      "Über 'Solo am Board' sofort ohne Datenbank-Schreibvorgänge starten oder via 'Board + Handy-QR' den 6-stelligen QR-Code mit dem Smartphone als Fernbedienung koppeln.",
      "Am Ende auf 'Beenden' tippen – die flüchtige Live-Session wird sofort und rückstandsfrei gelöscht."
    ]
  },
  {
    id: "geotools-hbs",
    title: "HBS Geotools – Interaktives Erdkunde-Labor",
    shortTitle: "HBS Geotools",
    subtitle: "11 Erdkunde-Simulationen, 3D-Globus, Klimadiagramme & QR-Klassenquiz",
    description: "Eigenständige Erdkunde-Suite der Heimbürgeschule Kahla mit allen 11 interaktiven Werkzeugen für Smartboard & iPad: Plattentektonik (Zieh-Labor, 7 Weltbeispiele & 3D-Schalenmodell), drehbarer 3D-Gradnetz-Globus (inkl. Tag/Nacht & Orts-Quiz), Dartpfeil-Atlas, Ebbe & Flut mit 14 Pegeln & 3D-Mondbahn, Schild- & Schichtvulkan-Wachstum, Wetterlandschaft inkl. Drachenflug-Check, normgerechte Walter-Lieth-Klimadiagramme & 12-Schritte-Auswertung (inkl. Station Kahla/Jena), Alpen-Muschel-Animation sowie Stadt Land Fluss (Kategorie ‚HBS Kahla‘) & Länderquiz mit flüchtigen QR-Klassenräumen (6h TTL) – 100 % lokal im Browser ohne Schüler-Login.",
    url: "https://geotools-hbs.vercel.app/",
    category: "unterricht",
    categories: ["unterricht", "kollegium"],
    badge: "Neu: 11 Erdkunde-Tools",
    badgeColor: "teal",
    icon: "Globe",
    tags: [
      "Erdkunde",
      "Geographie",
      "Geotools",
      "Plattentektonik",
      "Gradnetz",
      "3D-Globus",
      "Klimadiagramm",
      "Ebbe und Flut",
      "Vulkane",
      "Wetterlandschaft",
      "Dartpfeil-Atlas",
      "Stadt Land Fluss",
      "Länderquiz",
      "Alpen",
      "QR-Code",
      "Offline-fähig"
    ],
    isFeaturedStudentQr: true,
    offlineReady: true,
    privacyBadge: "100% Lokal · QR-Räume 6h TTL",
    pedagogicalValue: "Macht abstrakte geographische Prozesse – von Plattentektonik und Tag/Nacht-Zonen bis zu Gezeiten, Klimadiagrammen und Topografie – anschaulich am Smartboard erlebbar und bietet sofortige QR-Klassenquizze ohne Schülerkonten.",
    quickGuide: [
      "Tool direkt über die Übersichtskarten, ⌘K-Schnellsuche oder Portal-Shortcuts (z. B. #gradnetz, #klimaauswertung) am Smartboard oder iPad öffnen.",
      "Simulationen wie Plattentektonik, Vulkane, Wetterlandschaft oder Klimadiagramme (inkl. Kahla/Jena) interaktiv vorführen oder als JPG/A4 sichern.",
      "Für Stadt Land Fluss (inkl. ‚HBS Kahla‘) oder Alle Länder dieser Erde optional einen flüchtigen QR-Klassenraum (6h TTL) am Beamer eröffnen."
    ],
    shortcuts: [
      { label: "Plattentektonik", url: "https://geotools-hbs.vercel.app/#plattentektonik" },
      { label: "3D-Gradnetz", url: "https://geotools-hbs.vercel.app/#gradnetz" },
      { label: "Dartpfeil-Atlas", url: "https://geotools-hbs.vercel.app/#dartpfeil" },
      { label: "Ebbe & Flut", url: "https://geotools-hbs.vercel.app/#ebbeflut" },
      { label: "Vulkane", url: "https://geotools-hbs.vercel.app/#vulkane" },
      { label: "Wetterlandschaft", url: "https://geotools-hbs.vercel.app/#wetter" },
      { label: "Klimadiagramme", url: "https://geotools-hbs.vercel.app/#klimadiagramme" },
      { label: "12-Schritte-Auswertung", url: "https://geotools-hbs.vercel.app/#klimaauswertung" },
      { label: "Stadt Land Fluss", url: "https://geotools-hbs.vercel.app/#stadtlandfluss" },
      { label: "Alle Länder", url: "https://geotools-hbs.vercel.app/#laender" },
      { label: "Muschel in den Alpen", url: "https://geotools-hbs.vercel.app/#alpen" }
    ]
  },
  {
    id: "georeiseplanung",
    title: "Weltentdecker 6 – Reiseplanung (Geografie)",
    shortTitle: "Weltentdecker 6",
    subtitle: "Reiseplanung mit Budget-Waage, Weltkarte, Kürzel-Login & Lehrer-Vorgaben",
    description: "Realistische Reiseplanungs-Werkbank für den Geografie-Unterricht (Klasse 6): Schülerinnen und Schüler planen selbstständig eine Reise (Standard: 15.000 €, 4 Personen, 3 Wochen) mit interaktiver Weltkarte, Verkehrsmittel-Linien, geführtem Recherche-Regal inkl. Größenordnungs-Kompass, Tagesplan mit Struktur-Chips, Kassenbuch inkl. Währungsumrechner, Realismus-Checkliste, Smartboard-Präsentationsmodus sowie DIN-A4-PDF-Dossier. Lehrkräfte legen Budget & Reisedauer flexibel vorab fest, sehen alle Stände live ein und geben direkt Feedback.",
    url: "https://georeiseplanung.vercel.app/",
    category: "unterricht",
    categories: ["unterricht", "kollegium"],
    badge: "Neu: Geografie Kl. 6",
    badgeColor: "teal",
    icon: "Compass",
    tags: [
      "Geografie",
      "Erdkunde",
      "Reiseplanung",
      "Weltentdecker",
      "Klasse 6",
      "Budget",
      "Kassenbuch",
      "Weltkarte",
      "Verkehrsmittel",
      "Kürzel-Login",
      "Cloud-Sync",
      "Präsentation",
      "QR-Code"
    ],
    isFeaturedStudentQr: true,
    offlineReady: true,
    privacyBadge: "DSGVO & Cloud-Sync",
    pedagogicalValue: "Fördert eigenständige Recherche, realistisches Rechnen und räumliche Orientierung – die App unterstützt beim Strukturieren und Prüfen, die Denkleistung bleibt vollständig bei den Schülerinnen und Schülern.",
    quickGuide: [
      "App am Smartboard oder per QR-Code unter georeiseplanung.vercel.app auf Schüler-iPads öffnen.",
      "Optional vorab im Lehrkraft-Bereich Budget-Limit, Reisedauer und Personenanzahl für die Klasse einstellen.",
      "Schüler lesen die Start-Anleitung, legen ihr eindeutiges 2+2-Kürzel an (z. B. LUMU) und arbeiten über mehrere Stunden in der Cloud weiter."
    ]
  },
  {
    id: "tinywow",
    title: "TinyWow (Online-Werkzeuge)",
    shortTitle: "TinyWow",
    subtitle: "Kostenlose PDF-, Bild-, Video- & KI-Tools",
    description: "Das Schweizer Taschenmesser für Dateien im Schulalltag: Über 200 kostenlose Online-Tools zum Konvertieren, Bearbeiten und Komprimieren von PDFs, Bildern, Videos und Office-Dokumenten. Direkt im Browser nutzbar – 100% kostenlos und ohne Anmeldung.",
    url: "https://tinywow.com/",
    category: "unterricht",
    categories: ["unterricht", "kollegium"],
    badge: "200+ Gratis-Tools",
    badgeColor: "blue",
    icon: "Wrench",
    tags: ["TinyWow", "PDF-Tools", "Bildbearbeitung", "Video-Tools", "Dateikonverter", "Komprimieren", "HEIC-JPG", "Hintergrund-Entferner", "Kostenlos", "Ohne Login"],
    isFeaturedStudentQr: false,
    offlineReady: false,
    privacyBadge: "Kostenlos & Ohne Login",
    pedagogicalValue: "Löst typische Dateiformat- und Größenprobleme bei Unterrichtsmaterialien sekundenschnell: iPhone-Fotos (HEIC) umwandeln, Arbeitsblätter als PDF zusammenfügen oder teilen, Videos für EduPage/Cloud verkleinern und Freistellungen für Präsentationen erstellen.",
    quickGuide: [
      "Kategorie auf tinywow.com wählen (z. B. PDF, Image, Video oder File Converter).",
      "Gewünschtes Tool anklicken (z. B. 'PDF zusammenfügen', 'Bild freistellen' oder 'Video komprimieren').",
      "Datei hochladen, automatisch im Browser verarbeiten lassen und das fertige Ergebnis herunterladen."
    ]
  }
];

export const EXTERNAL_LINKS: ExternalLink[] = [
  {
    id: "edupage",
    title: "EduPage",
    subtitle: "Stundenplan, Vertretungsplan & Noten",
    description: "",
    url: "https://regelschule-kahla.edupage.org/",
    icon: "GraduationCap",
    badge: "Schulsystem"
  },
  {
    id: "schulportal-thueringen",
    title: "TSP",
    subtitle: "Thüringer Schulportal",
    description: "",
    url: "https://schulportal-thueringen.de/start",
    icon: "School",
    badge: "Land Thüringen"
  },
  {
    id: "schul-cloud-thueringen",
    title: "TSC",
    subtitle: "Thüringer Schulcloud",
    description: "",
    url: "https://schulportal-thueringen.de/thueringer_schulcloud/startseite_thueringer_schulcloud",
    icon: "CloudSun",
    badge: "Lernplattform"
  }
];
