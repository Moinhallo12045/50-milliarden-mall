# Changelog

Alle sichtbaren Änderungen an **50-Milliarden-Mall** folgen dem Schema `OVERHAUL.MAJOR.MINOR.PATCH` (ohne abschließende `.0`).

## 3.15.2 – 2026-12-27

### First-Person-Equipment, Flash-Sales & Besucher-Evakuierung
- **Express-Scanner auf allen 7 Ladentresen:** Der Scanner sitzt ab Freischaltung nicht mehr in der Spielerhand, sondern direkt auf jedem offenen Ladentresen (grüner Ruhe-Laser, beim Abkassieren hellrot).
- **Aufgeräumtes Blickfeld & vollwertige Hände:** Frei schwebende Turbo-Spule und VIP-/Schwarz-Karte in der Handansicht entfernt; Einkaufswagen, Hubwagen und Mobile-Banking-Smartphone werden von modellierten Händen mit Fingern, Manschette und Sakko-Ärmel gehalten (inkl. Gold-Färbung bei *Goldene Hände*).
- **Einkaufskorb & Rolltreppen-Neigung:** Der Korb trägt einen hochgeklappten Tragbügel ohne Sockel und behält beim Abstellen per `[E]` seine 1:1-Größe. Aktiv geschobene Einkaufswagen und Hubwagen neigen sich auf den Rolltreppen passend zur Steigung.
- **VIP-Flash-Sale-Fix:** Flash-Sales erscheinen erst dann im 1. Obergeschoss, sobald die Rolltreppen repariert sind.
- **Besucher-Panik bei Polizei-Einsatz:** Beim Eintreffen der Polizei rufen die Mall-Besucher Warnungen und rennen Richtung Ausgang (OG-Besucher nehmen die Abwärts-Rolltreppe oder warten oben, solange sie gesperrt ist).

## 3.15.1 – 2026-12-27

### Bugfixes & Konsistenz
- **Endlos-Modus-Abrechnung korrigiert:** Zusätzliche Ausgaben im Endlos-Modus nach einer Zwischenspeicherung werden beim Verlassen oder Schließen wieder vollständig für Kronkorken und Gesamtumsatz verbucht.
- **Einheitliche Tasten-Hinweise:** Veraltete `[Tab]`- und `[F]`-Hinweise am 3D-Terminal, im Skilltree-Fenster und in der Steuerungshilfe wurden auf die aktuelle Belegung (`[U]`, `[F]`, `[E]`, `[Esc]`) abgestimmt.

## 3.15 – 2026-12-27

### Aktive Polizei-Verfolgung, Rolltreppen-Reparatur & Skilltree-Progression
- **Puffer-Abverkauf am Laden:** Geld-Partikel für abverkaufte Laden-Puffer fliegen jetzt direkt aus der jeweiligen 3D-Pufferkiste zum Tresen, während Handgeld weiterhin aus der Spielerhand fliegt.
- **3D-Pufferkiste, Boden-Auslauf-Rampe & Automaten-Übergabe:** An jedem angebundenen Laden steigt das Förderband jetzt sichtbar über eine schräge Rampe mit geschlossenem Keil-Gehäuse und durchgehendem Glasdach aus dem Boden hoch und kippt die Geldbündel in eine oben offene 3D-Pufferkiste mit Sichtfenstern. Der Verkaufsautomat (Stufe 2) greift die Bündel per Linear-Greifarm direkt aus der Kiste, zieht sie durch den Einzug und schiebt sie über eine Ausgabe-Brücke Richtung Ladentresen.
- **Squircle-UI & abgerundete 3D-Hero-Objekte:** Karten, Modals, Buttons, Eingabefelder und Skilltree-Kacheln (inkl. synchronisierter SVG-Maske) nutzen jetzt weiche Squircle-Kurven (`corner-shape: squircle` mit Rounded-Fallback). Prominente 3D-Objekte wie Upgrade-Terminal, Auto-Kasse-Kiosks, Ladentresen, Mall-Bänke sowie Couch und Möbel in Thomas’ Pausenraum sind sauber abgerundet.
- **Zuverlässige Skilltree-Klicks auf macOS:** Der In-Game-Cursor verarbeitet jetzt sowohl `pointer*`- als auch `mouse*`-Events sauber mit typ-spezifischer Deduplizierung, automatischer Rücksetzung bei losgelassener Taste (`buttons === 0`) sowie Fokus-Reset beim Öffnen von Menüs.
- **Aktive Polizei-Verfolgung am Run-Ende:** Bei `00:00.0` stürmen Polizisten sichtbar vom Eingang in die Mall und jagen den Spieler (inkl. 1. OG, Geheimkammer und Thomas’ Pausenraum) mit steigendem Tempo und Verstärkung bis zu 8 Einsatzkräften. Du kannst während der Flucht weiter Geld ausgeben; Menüs bleiben gesperrt, bis dich ein Polizist schnappt (`ERWISCHT!`-Sequenz ohne Teleport vor der Auswertung).
- **Sequenzieller, progressiver Skilltree (41 Knoten):** Gleichartige Stufenupgrades werden eine Stufe unter Maximum (`maxLevel - 1`) als Vorschau sichtbar und sind erst kaufbar, sobald der Vorgänger komplett auf Maximum (`maxLevel`) ausgebaut ist. Verzweigungen in neue Mechaniken öffnen sich weiterhin ab Lv. 1. Nicht sichtbare Knoten und ihre Linien bleiben verborgen, bereits gekaufte Knoten bleiben immer sichtbar und aktiv.
- **Rolltreppen-Reparatur für das 1. OG:** Das neue Kronkorken-Upgrade **Rolltreppen-Reparatur** (`35` KK) erscheint nach Entdeckung aller 4 EG-Läden. Bis dahin stehen die Rolltreppen mit 3D-Absperrband und `AUẞER BETRIEB`-Schild still und Bots bleiben im Erdgeschoss; der **1.-OG-Geld-Aufzug** erscheint nach der Reparatur und der Entdeckung des ersten OG-Ladens. Bestehende Spielstände mit entdecktem OG-Laden oder Geld-Aufzug behalten die reparierten Rolltreppen automatisch.
- **Einkaufskorb, Wagen-Räder & Abstellen (`[E]`):** Aus dem *Geld-Rucksack* wird der **Einkaufskorb** (`🧺`, echtes 3D-Korbmodell). Einkaufswagen und Hubwagen stehen mit Untergestell und 4 Rädern/Rollen stabil auf dem Boden (drehen nur horizontal mit `yaw`, kein Mitschleudern beim Hoch-/Runtergucken) und prüfen mit einer Front-Hitbox gegen den Trichter und zentrale Hindernisse. Korb, Einkaufswagen und Hubwagen lassen sich per **`[E]`** abstellen (Bargeld bleibt passiv im Träger, Handkapazität sinkt auf die vorherige Stufe) und in der Nähe wieder aufnehmen.
- **Mobile-Banking-Smartphone & entschlackte Tastenbelegung:** Das 3D-Smartphone klebt nicht mehr am Wagen oder Hubwagen, sondern wird beim Öffnen des Skilltrees außerhalb des Terminals kurz von deiner Hand hochgehoben (ohne dritte Hand). Der Skilltree öffnet und schließt über **`[U]`** (am Terminal zusätzlich öffnen mit **`[F]`**, Verlassen über **`[Esc]`**/`[U]`); **`[Tab]`** ist frei.
- **Geteilte Laden-Zonen & Puffer-Einwurf:** Die Tresen-Zonen aller 7 Läden sind deutlich kompakter (weniger versehentliches Ausgeben im Vorbeigehen). Bei jedem Laden mit aktiver Pufferkiste gibt es eine eigene kompakte Pufferkisten-Zone, über die du Bargeld per **`[F]`** in einem Schwung (mit Korb-Reinkipp-Animation und Geld-Partikeln) direkt in die Pufferkiste kippen kannst.
- **Zonenerkennung mit Einkaufswagen & Hubwagen:** Solange du einen Einkaufswagen oder Hubwagen schiebst, reicht dessen vordere Position für alle Interaktionskreise (mit Vorrang vor der Spielerposition); nach dem Abstellen zählt wieder nur deine eigene Position.
- **Freitragende Rolltreppen & Brunnen-Drehsockel:** Die Rolltreppen haben jetzt einen schlanken, schrägen Edelstahl-Trägerkörper statt massiver Dreieckskästen und lassen sich im Erdgeschoss im hohen hinteren Bereich unterlaufen. Die rotierende Huebenthaler-Münze auf dem Brunnen sitzt bündig auf einem gestuften Messing-Drehsockel mit Achse und Fassung.
- **Mall-Wand-Deko & überarbeitete Ladenschilder:** Beleuchtete Citylight-Poster im Huebi-Kanal-Stil (Göttertrunk, 50 Mrd. Huebenthaler, 868 Streetwear, Thomas-Pausenposter, Spezi-Club VIP und 1.-OG-Wegweiser), warme Messing-Wandleuchten sowie horizontale Messing-Brüstungsleisten schmücken die freien Wandflächen in EG und 1. OG. Alle 7 Ladenschilder zeigen ein überarbeitetes Marken-Design in plastischen 3D-Leuchtkästen mit Messing-Gesims, abgerundeten Endkappen, Neon-Akzent und seitlichem Stechschild.

## 3.14 – 2026-12-27

### Grafik-Ausbau, Dach, Läden, Uniformen & Hitbox-Audit
- **Grafik & Performance:** Prozedurale Marmor- und Travertin-PBR-Oberflächen, Luxus-Mall-Beleuchtung, atmosphärischer Himmel mit dezenten Sonnenstrahlen und Staubpartikeln, MSAA, Half-Res-GTAO und subtiler Bloom kombiniert mit statischem Mesh-Batching und schlanker Schatten-Pipeline.
- **Geschlossenes Mall-Dach:** Durchgehende Deckenflächen mit gläsernem Stahl-Oberlicht, umlaufender Attika und verlängerten Kronleuchter-Aufhängungen.
- **Eingangstüren & Transporter-Durchbruch:** Automatische Schiebetür mit Alu-Antriebskasten, Bewegungsmelder, `EINGANG`-Schild und gerahmten Glasflügeln rechts; links plastische Sicherheitsglas-Reste im Rahmen, V-förmig geknickter Querträger mit Kabeln, am Scharnier hängender Türflügel, zerbrochener Türflügel am Boden und dichteres Scherbenfeld mit Bremsspuren.
- **Thomas’ Pausenraum:** Verglaster Pausenraum im Erdgeschoss (Ostwand) mit Couch, Tisch, Spezi-Kühlschrank, Kaffeebar, „Mitarbeiter des Monats“-Poster und aktiver Pausen-Routine für Thomas.
- **Alle 7 Läden geschlossen & offen:** Geschlossene Läden zeigen ein nach oben aufrollendes Sicherheits-Rollgitter mit oberem Kasten, Boutique-Plakette, Status-LED und gedimmtem Innenlicht, das beim Öffnen hochfährt und aufhellt. Geöffnete Läden erhalten neue Auslagen, Vitrinen, 8K-Canvas-Screens, Showroom-Spec-Tafel, Concierge-Desk sowie Mission-Control-Konsolen und Launch-Gantry.
- **Verkäufer, Hoodies & Auto-Kasse:** Sieben individuelle Verkäufer-Uniformen mit passenden Accessoires, kontrastreiche `ue clothing`-Drops mit klaren Front- und Backprints unterhalb der Kapuze sowie neu gestaltete Auto-Kasse-Kiosks (Stufe 2/3) mit Touchscreen, Schein-Einzug, Scan-Kammer und Drohnen-Landeplattform.
- **Hitbox-Audit & Versionsanzeige:** Rolltreppen (inkl. Bot-Routing) und alle Deko- sowie Raumobjekte im EG und 1. OG (Brunnen, Terminal, 4 Palmenkübel, 4 Bänke, Spezi-Automaten/-Kisten, Geheimkammer-Möbel und die Glaswände sowie Möbel von Thomas’ Pausenraum) kollidieren präzise bei frei erreichbaren Zonen und Akten. Die aktuelle Version steht jetzt direkt im Hauptmenü.
- **Anti-Exploit beim Run-Abbruch:** Beim Verlassen eines laufenden Runs ins Hauptmenü (sowie beim Neuladen/Schließen ohne regulären Abschluss) werden verdientes Cashback, gekaufte Upgrades, Akten und Slot-Änderungen des abgebrochenen Runs auf den Stand vor Run-Start zurückgerollt.
- **Erst-Erklärungen für die Automatisierung:** Beim ersten Freischalten von **EG-Einwurf-Trichter** (3-Schritte-Übersicht), **1.-OG-Geld-Aufzug** und **Van-Ansaugbrücke / Vollautomatik** erscheint sofort im Skilltree eine kompakte Einführung mit direktem Sprung zum Tab „Laden-Logistik“ (pro Save-Slot einmalig gespeichert).
- **Cursor-, Kollisions- & Stabilitäts-Feinschliff:** Zuverlässige Klicks und Hover-Übergänge mit dem In-Game-Cursor im Skilltree, lückenlose 1.-OG-Balustraden- und Bot-Navigation, verlustfreie Endlos-Abrechnung sowie deutlich kompaktere Desktop-App-Pakete und ein gehärteter 2-Wege-Feedback-Dienst.

## 3.13.3 – 2026-12-24

### Bugfix: Trichter-Füller-Bots aktiv unterwegs
- **Pendeln zwischen Transporter und Einwurf-Trichter:** Thomas und weitere Bots in der Crew-Rolle **Trichter-Füller** laufen jetzt aktiv vom Geldtransporter zum Einwurf-Trichter, werfen sichtbare Geldbündel ein und holen danach Nachschub – statt reglos am Transporter stehen zu bleiben. Ist kein Laden-Puffer frei, warten sie mit dem Geld vor dem Trichter.
- **Sichtbarer Bandfluss:** Sowohl der Einwurf durch Bots als auch der automatische Trichter-Zubringer aktivieren jetzt den laufenden Geldkisten-Fluss und das Statuslicht am Trichter.

## 3.13.2 – 2026-12-24

### Bugfix: Skilltree-Hover mit In-Game-Cursor
- **Knoten bleiben an Ort und Stelle:** Die allgemeine `.vc-hover`-Regel überschrieb `transform: translate(-50%, -50%)` bei den Skilltree-Knoten, sodass diese beim Hovern mit dem In-Game-Cursor wegsprangen. `.skill-node` ist jetzt ausgenommen und nutzt sauber `translate(-50%, -50%) scale(1.06)`.

## 3.13.1 – 2026-12-24

### Unabhängiges, levelbares Trichter-Abgabetempo
- **Leveln über „EG-Einwurf-Trichter“ (Lv. 1–5):** Lv. 1 baut weiterhin den zentralen Einwurf-Trichter und schaltet EG-Bänder sowie Kaufmaschinen frei; Lv. 2–5 verdreifachen jeweils das Abgabetempo (`×3` pro Level, mit Cashback).
- **Unabhängig von freigeschalteten Läden:** Die Abgabegeschwindigkeit am Einwurf-Trichter, am 1.-OG-Geld-Aufzug und als Basis für den Trichter-Zubringer skaliert über Trichter-Level, Scheinwert und Logistik-Tempo statt über den angebundenen Laden.
- **Einmal-Bau für „1. Band“ pro Laden:** Das Band pro Laden (`stage1Level`) ist ein einmaliger Bau; der Laden-Puffer bleibt separat bis Lv. 5 ausbaubar. Bestehende Spielstände mit `stage1Level > 1` werden auf `1` gesetzt und erhalten das überschüssige Cashback automatisch zurück.
- **Kiosk-Band beim Trichter-Kauf inklusive:** Beim Kauf von „EG-Einwurf-Trichter“ Lv. 1 wird das erste Band zum Kiosk kostenlos mit freigeschaltet.
- **Gleichmäßige Puffer-Verteilung:** Einwurf-Trichter, Geld-Aufzug und Trichter-Zubringer verteilen ihre Rate gleichmäßig auf alle freigeschalteten Läden mit Band; Überschuss voller Puffer fließt im selben Tick in die übrigen freien Läden weiter.
- **Neue Crew-Aufgabe „Kassierer“:** Bots mit dieser Aufgabe bleiben an Läden mit gefülltem Band-Puffer und verkaufen dort direkt ab, ohne zum Geldtransporter zurückzulaufen (bevorzugt aktive VIP-Flash-Sales).
- **Bugfix VIP-Flash-Sale:** Der Toast beim Start eines Flash-Sales zeigt jetzt wieder den korrekten Prozentwert (`+25 %` bzw. `+60 % Cashback`) statt `+NaN %`.
- **In-Game-Cursor & PointerLock in In-Game-Menüs:** Der echte Mauszeiger bleibt in allen In-Game-Menüs (Skilltree, Laden-Logistik, Crew-Kontrolle, Slotmachine, Trophäen-Buch, Events, Sieg & Prestige) gecaptured und wird im Haupt- und Pause-Menü freigegeben. Ein gestylter Mall-Pfeil in Smaragd und Messing-Gold (1:1 Pixelbewegung, startet beim Öffnen aus dem Spiel in der Mitte) bedient Klicks, Doppelklicks, Dragging, Slider und Mausrad.
- **Bündige Glas-Weichen-Kammern an den Bandabzweigungen:** Alle 4 T-Kreuzungen in EG und OG besitzen bündige Glas-Weichen-Kammern mit drehender Messing-Verteilerscheibe, Richtungs-Chevrons und dynamisch geöffneten Anschluss-Seiten – ohne querlaufende Tunnelwände, Doppel-Überlagerungen oder Pfosten im Gang. Die Förderband-Führung am EG-Trichter verläuft in glatten Bögen um die Rolltreppen.
- **Crew-Rolle „Trichter-Füller“ sofort verfügbar:** Die Aufgabe steht direkt ab EG-Einwurf-Trichter und Crew-Kontrolle bereit (ohne erst den Tier-5-Knoten freizuschalten) – inklusive Schnellauswahl-Buttons für **Trichter** und **Kassierer** im Terminal und im Pause-Menü.

## 3.13 – 2026-12-20

### Trichter-Zubringer statt Schnell-Einwurf
- **Neuer Skilltree-Knoten „Trichter-Zubringer“ (#5):** Hinter *Turbo-Rohrpost* befüllt er den Einwurf-Trichter automatisch vom Geldtransporter aus. Er ist bis Lv. 5 levelbar (+6 % Band-Tempo pro Level), sodass man am Trichter nicht mehr stehen muss.
- **Neue Crew-Aufgabe „Zubringer“:** Mit dem Knoten können auch Bots (inkl. Thomas) die Aufgabe übernehmen. Sie bleiben am Geldtransporter und erhöhen das automatische Einwerfen.
- **Schnell-Einwurf entfernt:** Der 1,5-Sekunden-Einwurf aus 3.12 ist wieder weg.

## 3.12 – 2026-12-20

### Balancing nach dem ersten Abschluss, schneller Einwurf & sichtbarer Run-Start
- **Ausgewogene späte Runs (#4):** Das Kassier-Tempo steigt ab ×3 nur noch mit abnehmenden Erträgen. Runs nach dem ersten Abschluss dauern dadurch deutlich länger als 30 Sekunden.
- **Weniger Rumstehen am Trichter (#5):** Eine volle Ladung ist nach spätestens 1,5 Sekunden im Trichter, auch im Late-Game.
- **Run-Start immer sichtbar (#6):** Im Skilltree-Fenster schrumpft das Board bei kleinen Fenstern, und die Fußzeile mit „Run starten“ bleibt immer sichtbar.
- **Download-Hinweis:** Die Release-Seite erklärt jetzt gut sichtbar, was bei der macOS-Meldung „App nicht geöffnet“ zu tun ist.

## 3.11.3 – 2026-12-18

### Windows-Installer ohne Signaturzertifikat
- **Update-Verifikation passend zum unsignierten Windows-Build:** Electron Builder überspringt die Publisher-Prüfung, wenn kein Windows-Code-Signing-Zertifikat konfiguriert ist.

## 3.11.2 – 2026-12-18

### Plattformübergreifende Release-Pipeline
- **Unsigned Update-Metadaten aus der Paket-Konfiguration:** Alle Desktop-Builds verwenden die zentrale Electron-Builder-Konfiguration ohne plattformspezifische CLI-Überschreibung.

## 3.11.1 – 2026-12-18

### Release-Pipeline für Desktop-Installer
- **Unsigned Update-Metadaten für alle Plattformen:** macOS-, Windows- und Linux-Builds übergeben die Unsigned-Manifest-Option ausdrücklich an Electron Builder.

## 3.11 – 2026-12-18

### Förder-Tunnel mit Glasdach & Geldbündel-Flug im gleichen Look
- **Förderkanäle als echte Tunnel:** Im Erdgeschoss liegen die Förderbänder jetzt 20 cm tief im Marmorboden. Der Boden ist dort ausgeschnitten, und die Tunnel haben dunkle Seitenwände, eine goldene Randleiste und ein begehbares Glasdach, das bündig im Boden liegt. Die Tunnel der oberen Etage ragen als flacher Glas-Tunnel heraus. Die Geldbündel auf dem Band haben die volle Bündel-Höhe.
- **Fliegendes Geld wie der Rest:** Beim Einwurf und beim Ausgeben fliegen dieselben gepackten Euro-Geldbündel mit Banderole und `ue`-Logo wie in Händen, Läden und an den Drohnen.

## 3.10.1 – 2026-12-18

### Gepackte Euro-Geldbündel mit `ue`-Logo, Glas-Förderkanäle, bündige Mall-Wände & Mobile-/iPad-Direkt-Tap
- **Gepackte Euro-Geldbündel mit `ue`-Logo auf allen Seiten:**
  - Sämtliche Geldstapel im Geldtransporter, in den Laden-Puffern, im 1.-OG-Geld-Aufzug, an den Drohnen, in den Bot-Händen sowie im eigenen Hand-Stapel bestehen aus einzeln gepackten Euro-Geldbündeln in natürlichen Proportionen (kein Verzerren zu massiven Blöcken).
  - Jedes Bündel trägt geschichtete Schein-Kanten, eine umlaufende Papier-Banderole und das `ue`-Logo auf Ober-, Unter- sowie allen vier Seitenflächen in der aktuellen Euro-Banknoten-Farbe.
- **Begehbare Glas-Förderkanäle im Boden:**
  - Alle Förderbänder liegen flach und bündig im Mall-Boden unter einer begehbaren Sicherheitsglas-Abdeckung mit schrägen Randleisten – Geld bündelweise darunter im Blick, ohne dass man über ein erhöhtes Band laufen oder stolpern muss.
- **Bündige Mall-Innenwände & präzise Architektur:**
  - Die Seiten- und Rückwände der Mall schließen direkt an den begehbaren Korridor (`±13,15` / `-53,7`) an – mit passgenauen Laden-Ausschnitten, Alkoven-Decken und bündiger Eingangs-Glasfassade.
- **Überarbeitetes Mobile- & iPad-HUD mit Direkt-Tap in 3D:**
  - Auf Touch-Geräten (iPhone, iPad, Android) löst ein direkter Tipp auf ein 3D-Objekt (Geldtransporter, Laden-Tresen, Terminal, Einwurf-Trichter, Koffer, Fundstücke) die passende Interaktion aus – ohne umständlichen Aktions-Button.
  - Aufgeräumte Mobile-/iPad-Oberfläche mit kompakter Icon-Leiste oben rechts und schmaler Statusleiste am unteren Bildschirmrand.
  - Vollbild-Verhalten für Mobilgeräte verbessert: auf iPadOS/iOS wird der Safari-Tipphinweis im Vollbild vermieden, auf Android greift die Vollbild-API beim Run-Start inkl. PWA-Manifest (`display: fullscreen`).
- **Credits & Release-Hinweise:**
  - Kumulative Token-Statistik in den Credits zählt alle Projekt-Sessions vollständig mit; `README.md` und Release-Seiten bleiben spoilerfrei und führen klar zu allen Plattformen sowie zur Web-Version.

## 3.10 – 2026-12-18

### 3-Slot-Multisave, 3-Stufen-Laden-Logistik, Geräte-Weiche (Touch), scrollfreie Menüs, Crew-Aufgaben & Euro-Scheine
- **Multisave mit 3 Speicher-Slots & vollständiger Slot-Wipe:**
  - Direkt im Hauptmenü stehen **3 getrennte Speicher-Slots** mit kompakter Fortschritts-Vorschau (Run, Kronkorken, Fortschritt) und 2-Stufen-Löschfunktion bereit; bestehende Spielstände liegen nahtlos in Slot 1.
  - **Globale Einstellungen:** Audio (Mute & Lautstärke), Grafikqualität, FPS-Limit, Kamera-Empfindlichkeit, Eingabe-Modus und Theme gelten global für alle 3 Slots und bleiben beim Löschen eines Slots erhalten.
  - **Vollständiger Slot-Wipe:** Setzt den gewählten Slot sauber auf Anfang zurück – inklusive Kronkorken, Cashback, Skilltree, Laden-Logistik, Bot-Namen, Bot-Aufgaben, Intro-Status, Sammel-Fortschritt und Event-Tracker.
- **Individuelle 3-Stufen-Laden-Logistik (pro Laden, je Lv. 1–5) & abgerundete Fließbänder:**
  - Alle Fließbänder laufen als kontinuierliche, **abgerundete Kurven-Bänder** mit mitlaufender Pfeil-Textur, gebogenen Chrom-Schienen und Messing-Umlenkrollen.
  - Im scrollfreien Tab **Laden-Logistik** (mit EG-/OG-Umschalter direkt im Upgrade-Menü) wird jeder der 7 Läden einzeln mit Cashback über 3 Stufen + eigenen Puffer ausgebaut, wobei jeder Bereich **inkrementell von Lv. 1 bis Lv. 5** gesteigert werden kann:
    - **Stufe 1 – Band (Trichter → Laden-Puffer):** Transportiert eingeworfenes Geld vom Trichter in eine 3D-Ablageschale am Laden (sichtbar wachsender Geldstapel in Euro-Farben) – ohne zu kaufen. Abkassiert wird manuell am Laden (auch mit leerer Hand), durch Bots oder ab Stufe 2. Upgrades erhöhen das Band-Tempo.
    - **Puffer-Ausbau (Lv. 1–5):** Großzügiger Start-Puffer ab Band-Bau plus eigenes Puffer-Upgrade pro Laden (`+85 %` Puffer-Kapazität pro Level).
    - **Stufe 2 – 3D-Kaufmaschine am Band-Ende:** Stellt eine automatische 3D-Kasse mit Scanner-Laser ans Band-Ende, die den Laden-Puffer selbstständig abkauft. Upgrades erhöhen das Maschinen-Tempo.
    - **Stufe 3 – Vollautomatik ab Geldtransporter:** Ergänzt den goldenen Drohnen-Empfänger am Laden und liefert samt Kauf komplett automatisch ab Van. Upgrades steigern den Van-Durchsatz.
  - Die Skilltree-Knoten *EG-Einwurf-Trichter*, *1.-OG-Geld-Aufzug* und *Van-Ansaugbrücke & Drohnen* schalten die jeweilige Etagen-/Van-Infrastruktur frei; die Laden-Logistik bietet Direkt-Sprünge zum passenden Knoten.
- **Kronkorken-Upgrades & Respec nur außerhalb eines Runs:**
  - **Kronkorken-Knoten** sowie **Skilltree-Respec** stehen gezielt **außerhalb eines laufenden Runs** (Hauptmenü & nach Run-Ende) zur Verfügung; während eines Runs lassen sich weiterhin sämtliche **Cashback-Knoten** und **Laden-Logistik-Stufen** ausbauen. Ein Respec erstattet neben Skilltree-Kronkorken und -Cashback auch das in die Laden-Logistik investierte Cashback zu 100 %.
- **Erst-Event-Pause-Modals & spoilerfreies Trophäen-Buch (`[C]`):**
  - Beim ersten Auftreten neuer Events und Mechaniken pro Slot (z. B. Goldkoffer, VIP-Flash-Sale, erster neuer Laden, Turbo `[Q]` und Endlos-Modus) pausiert ein kompaktes Erklär-Modal das Spiel und schließt per `Leertaste`, `Enter` oder `Esc`.
  - **Lesbare Fundstücke & spoilerfreie Geheimnisse (`[C]`):** Gefundene Dokumente öffnen sich direkt als lesbare Ansicht und bleiben im Trophäen-Buch (`[C]`) jederzeit abrufbar; alle unentdeckten Geheimnisse bleiben konsequent spoilerfrei hinter `???` verborgen.
- **Scrollfreie Menüs & Geräte-Weiche (Phone / Tablet / Desktop):**
  - Kein Menü und kein Modal scrollt mehr – inhaltsreiche Ansichten nutzen kompakte **Tabs & Seiten** (Trophäen-Buch mit 3 Tabs, Einstellungen mit 2 Tabs & 3-Spalten-Namensraster, Upgrade-Menü mit Skilltree-/Laden-Logistik-Tabs, Feedback-Inbox mit Seiten-Navigation, kompakte 2-Spalten-Menüs für Hauptmenü & Pause).
  - **Geräte-Weiche (`Auto / Desktop / Touch`) & Mobiler Vollbildmodus:** Automatische Erkennung von Smartphones (mit Querformat-Pause-Overlay im Hochformat), Tablets (Touch-Controls ohne Querformat-Zwang) und Desktop (WASD + Maus), inkl. virtuellem Joystick (mit Auto-Sprint am Rand), rechtem Touch-Look-Pad, Direkt-Buttons (`[F]`, `[Q]`, `[U]`, `[C]`, Pause, Vollbild `⛶`), automatischem Browser-Vollbild beim Run-Start (`Fullscreen API` + `100dvh` + `viewport-fit=cover`) sowie PWA-Manifest (`display: fullscreen`) für randloses Spielen auf iOS & Android.
- **Unzuverlässigerer Thomas, freischaltbare Crew-Kontrolle im Terminal & Skilltree-Kauf-UX:**
  - **Thomas (Bot #1)** hebt sich mit häufigeren & längeren Spezi-Pausen, kurzem Zögern am Transporter und gelegentlichen Trödel-Umwegen spürbar von späteren Crew-Bots ab.
  - **Neuer Skilltree-Knoten „Crew-Kontrolle“ (hinter Thomas & Starter-Crew):** Schaltet den eigenen Tab **📋 Crew-Kontrolle** direkt im Terminal frei (ohne pausieren zu müssen) – für **alle 12 Bots inklusive Thomas** lassen sich 4 Rollen (*Allrounder*, *Nur EG*, *Nur OG*, *Flash-Sale-Jäger*) sowie Bot-Namen ab #2 direkt verwalten; vorher arbeiten Bots als Allrounder.
  - **Skilltree-Kauf-UX:** Erster Klick wählt sicher im Inspektor aus, ein zweiter Klick auf denselben ausgewählten Knoten kauft direkt `+1` (mit strengerem `8 px`-Drag-Schwellenwert) und triggert einen leuchtenden Kauf-Puls direkt am Knoten.
- **Konsistente Euro-Banknoten-Farben, Kamera-Steuerung & präzise Hitbox-Fixes:**
  - Alle Schein-Stufen folgen durchgängig den echten Euro-Banknoten-Farben (**5er Grau**, **10er Rot**, **20er Blau**, **50er Orange**, **100er Grün**, **200er Gelb**, **500er Violett** plus **Gold**, **Diamant**, **Platin**) – synchron in Hand-Bündel, Geldtransporter-Paletten, Partikeln, Bot-Stapeln, Förderband-/Drohnen-Kisten, 3D-Laden-Puffern, HUD & Sammel-Buch.
  - **Nahtloses 360°-Umschauen:** Zuverlässiges PointerLock-Auto-Relock (inkl. Cooldown-Retry und Maus-Bewegungs-Relock in der Desktop-App) sowie sanftes Kappen statt Verwerfen schneller Maus-Drehungen verhindern das Anstoßen am linken/rechten Fensterrand.
  - **Rolltreppen-EG-Hitbox abgedichtet** (seitliche Balustraden-Wände inkl. Anti-Tunneling, lückenloser Unterbau & strenger Frontal-Einstieg) und **gedrehte 2D-OBB-Hitbox** exakt passend zum schräg stehenden Geldtransporter.

## 3.9 – 2026-12-18

### Aktive VIP-Flash-Sales, 4 Synergie-Brücken, Mall-Akten & Geheimes 2. Ending
- **Aktive VIP-Flash-Sales in freigeschalteten Läden:**
  - Alle `24–36 s` startet in einem der stärksten aktuell freigeschalteten Läden ein **14-Sekunden-VIP-Flash-Sale** (`4×` Ausgabetempo und `+25 %` Extra-Cashback) mit leuchtendem 3D-Lichtstrahl/Halo im Laden, HUD-Timer-Badge, Richtungs-Pfeil und Mall-Durchsage-Jingle.
- **4 goldene Synergie-Brücken im 38-Knoten-Skilltree (`42` Kanten, kollisionsfrei):**
  - **Magnet-Flash-Deal** (*Geld-Staubsauger* × *Große Scheine*): Häufigere Flash-Sales (`17–26 s`), `+60 %` Cashback & `+2` Bonus-Kronkorken je abkassiertem Sale.
  - **Turbo-Kassensturm** (*Express-Scanner* × *Schnell-Greifer*): Aktives Ausgeben halbiert den `[Q]`-Turbo-Cooldown und verleiht `+35 %` Extra-Ausgabetempo bei Goldkoffern & Flash-Sales.
  - **Thomas’ Spezi-Hype** (*Thomas & Starter-Crew* × *Geld-Trolley*): Jede Spezi-Pause von Thomas löst 8 Sekunden lang `+50 %` Ausgabetempo & `+35 %` Lauftempo aus (inkl. HUD-Badge & Spezi-Zisch-Sound).
  - **Express-Logistik** (*Sprint-Sohlen* × *1.-OG-Geld-Aufzug*): Überträgt `40 %` des eigenen Lauftempo-Bonus direkt auf Fließbänder, Geld-Aufzug und Vollautomatik-Drohnen.
  - Der Skilltree-Inspektor zeigt bei Synergien beide klickbaren Eltern-Knoten als Sprung-Links an; alle 42 Kanten sind mathematisch und visuell frei von Überschneidungen oder Doppellinien.
- **5 versteckte Mall-Akten, Mini-Lore & Geheimes 2. Ending („Mall-Übernahme“):**
  - Über EG & OG verteilt schweben **5 leuchtende Mall-Akten** (u. a. am Transporter, hinter dem Brunnen, neben Gucci, auf dem OG-Balkon und am Raumfahrt-Kiosk). Jeder Fund schaltet seinen Story-Eintrag frei und bringt dauerhaft `+5 %` Ausgabetempo sowie `+3` Kronkorken beim Erstfund.
  - In der erweiterten Geheimkammer hinter dem Huebenthaler-Poster steht neben der Slotmachine ein beleuchtetes **Mall-Kaufvertrag-Pult**. Wer alle 5 Akten gesammelt hat und die Notar-Anzahlung (`1 Mio. HT` Run-Umsatz oder `50.000` Cashback) erreicht, unterschreibt den Übernahme-Vertrag und schaltet das **2. Geheime Ending** samt dauerhaftem `+25 %` Mall-Eigentümer-Ausgabetempo frei.
- **Trophäen- & Sammel-Buch (`[C]` & Menü-Buttons):**
  - Neues Übersichts-Modal mit prozentualem Komplett-Fortschritt für beide **Endings**, alle **5 Mall-Akten** (inkl. klarer Such-Hinweise), alle **7 Läden**, alle **10 Schein-Stufen** und **8 Meilensteine** (bis zur *Sub-30-Endgame-Legende* und *Synergie-Meister*).
- **Angenehmeres Sound-Design & knackigeres Pacing:**
  - Wärmere pentatonische Kassen-/Pickup-Töne und weichere Dreieck-/Sinus-Klangfarben (statt schriller Sägezahn-Töne) plus neue Jingles für Synergien, Flash-Sales, Akten-Funde, Spezi-Hype und das 2. Ending.
  - Gestraffte Kostenkurven für frühen Bot-, Turbo- und Automatisierungs-Zugang bei erhaltener Anti-0,01s-Sicherung und anspruchsvoller **Sub-30s**-Endgame-Krone; bestehende `v5`-Spielstände werden fälschungssicher nach `v6` übertragen.

## 3.8 – 2026-12-17

### Tiefer 34-Knoten-Skilltree & interaktive Pan-&-Zoom-Karte
- **Echter 4–5-Stufen-Baum statt langer Level-Wiederholungen:** Der Skilltree wurde auf **34 spezialisierte Knoten** über 4 Äste mit **4 bis 5 Tiefenstufen** ausgebaut. Jeder Knoten hat höchstens **Lv. 1 bis Lv. 5** (statt 12–30 identischer Stufen) und führt über verzweigte Pfade bis zu 4 Endgame-Meilensteinen (**Mall-Phantom**, **Platin-Schwarz-Karte**, **Goldene Hände**, **Quanten-Logistik**):
  - **Komfort & Tempo:** *Laufschuhe* → *Geld-Staubsauger* → *Smartphone-Banking* → *Rolltreppen-Express* sowie *Sprint-Sohlen* → *Polizei-Verzögerung* → *Innenstadt-Stau* → *Mall-Phantom*.
  - **Kasse & Bonus:** *Schnellkasse* → *Große Scheine* → *Goldkoffer (5×)* → *Goldkoffer-Magnet* / *Edel-Scheine* → *Platin-Schwarz-Karte* sowie *Express-Scanner* → *VIP-Cashback-Karte* (bis 20 % Cashback) → *VIP-Privatkasse*.
  - **Kraft & Turbo:** *Geld-Rucksack* → *Schnell-Greifer* → *Turbo-Taste `[Q]`* → *Turbo-Overclock* / *Saug-Greifer* sowie *Geld-Trolley* → *Hubwagen-Palette* → *Goldene Hände*.
  - **Automation & Crew:** *EG-Fließbänder* → *1.-OG-Geld-Aufzug* → *Vollautomatik ab Van* → *Turbo-Rohrpost* / *Drohnen-Schwarm* → *Quanten-Logistik* sowie *Thomas & Starter-Crew* → *Spezi-Koffein* (stärkere Bots & kürzere Thomas-Pausen) / *Profi-Crew* (bis 12 Bots).
- **Interaktive Pan-&-Zoom-Karte & vollständige visuelle Überarbeitung:**
  - Kollisionsfreie virtuelle `1760×660`-Bühne mit genau 4 Wurzel-Verbindungen aus dem Kronkorken-Kern, garantiert ohne Linienkreuzungen, Knoten-Durchquerungen oder überlappende Ast-Labels (`overflow: clip` verhindert unerwünschtes Fokus-Scrollen am Rand).
  - Flüssiges Ziehen zum Verschieben, Cursor-verankerter Mausrad-Zoom, Zoom-Buttons (`− / % / +`), Schnell-Fokus-Leiste (**Zentrum**, **Übersicht**, **Komfort**, **Kasse**, **Kraft**, **Automation**) und größere dynamische Board-Höhe ohne Scrollen auf `1280×800` und `1440×900`.
  - Kontraststarke Darkmode- und Lightmode-Knotenrahmen, Stufen-/Meilenstein-Badges (`✦`), `ue`-Logo & Kronkorken-SVG im Inspektor, klickbare Voraussetzungs-Sprünge zum Eltern-Knoten sowie bereinigte Button-Abstände.
- **Bewusstes Upgraden im Skilltree (ohne `[1]`–`[5]`-Schnellkauf):** Die 5 Schnellkauf-Chips und `[1]`–`[5]`-Hotkeys wurden aus HUD, 3D-Terminal und Menüsteuerung entfernt; alle Upgrades laufen übersichtlich über den Skilltree (`[F]` am Terminal oder `[Tab]`/`[U]` mit *Smartphone-Banking*).
- **Verlustfreie Best-Effort-Migration bestehender Spielstände:** Spielstände aus älteren Versionen (`v3.0–v3.7.4`) werden fälschungssicher in das neue 34-Knoten-Schema übertragen, übernehmen erreichte Meilensteine bestmöglich und erstatten sämtliches Restguthaben exakt (Cashback & Kronkorken).

## 3.7.4 – 2026-12-17

### 2-Wege-In-Game-Feedback („Meine Meldungen“)
- **Eigene Meldungen, Status & Support-Antworten direkt im Spiel:** Das Feedback-Modal besitzt jetzt zwei Tabs (**Neu melden** und **Meine Meldungen**). Gemeldete Issues werden lokal gemerkt; beim Start prüft das Spiel im Hintergrund auf neue Antworten oder Status-Änderungen (`Offen` / `Behoben`) und zeigt ein kompaktes Ungelesen-Badge am Feedback-Button.
- **Direktes Antworten ohne Login (HMAC-Issue-Token):** Beim Anlegen einer Meldung liefert der Cloudflare-Worker ein zustandsloses, pro Issue signiertes `HMAC-SHA256`-Antwort-Token zurück. Damit können Spieler direkt im Spiel unter **Meine Meldungen** auf ihre eigenen Meldungen antworten – ohne Account und ohne dass Fremde auf andere Issues schreiben können.
- **Cloudflare-Worker & Desktop-IPC erweitert:** Neue abgesicherte Worker-Routen `/status` und `/reply` (inkl. CORS-/Rate-Limit-/Sanitizing-Härtung) sowie Main-Process-IPC (`desktop:feedbackRequest`) in Electron.

## 3.7.3 – 2026-12-17

### Saubere Menü-Steuerung & Polizei-Einsatz-Animation
- **Deterministische Menü-Navigation & Keybindings (`menuController.js`):**
  - `Esc` schließt jetzt zuverlässig immer genau die oberste Menü-Ebene (Untermenüs, Terminal-Skilltree, Slotmachine, Hauptmenü-Skilltree, Pause) und springt nie mehr ungewollt in die Pause oder öffnet die Pause nach dem Schließen erneut (behoben durch Debounce + Resume-Grace-Fenster + verzögertes Re-Lock nach Keyboard-Exit).
  - Symmetrische Tasten: `[F]` schließt Terminal & Slotmachine nun genauso wieder, wie es sie öffnet; `[Tab]`/`[U]` schließen auch den Hauptmenü-Skilltree; Klick auf den abgedunkelten Hintergrund schließt alle abbrechbaren Menüs.
  - Fokussierte Slider (`Lautstärke`, `Maus-Empfindlichkeit`), Checkboxen oder Buttons blockieren `Esc` nicht mehr; Untermenüs aus der Pause überlagern das Pause-Fenster nicht mehr doppelt; Fokus-Bereinigung & Mouse-Spike-Filter beim Zurückkehren ins Spiel.
- **Volle Polizei-Animation (2 Streifenwagen + 4 sprintende Polizisten + Zugriffs-Sequenz):**
  - In den letzten 16 Sekunden rasen nun **2 detaillierte Streifenwagen** (Ost & West) mit drehenden Rädern, Scheinwerfern, aufleuchtenden Bremslichtern, Brems-Nicken, Reifenquietschen und danach aufschwingenden Vordertüren vor die Mall.
  - **4 Polizisten** steigen aus den offenen Türen aus und sprinten mit echter Lauf-Animation durch die geöffneten Schiebetüren sowie die zersprungene Glasfront in die Mall hinein und nehmen am Ziel eine „Halt! Hände hoch!“-Pose ein.
  - Bei `00:00.0` startet eine kurze, jederzeit überspringbare **Zugriffs-Sequenz (~1,85 s)** mit Blaulicht-Stroboskop, Kamera-Schwenk auf die anstürmenden Polizisten und anschließendem Übergang in die Run-Abrechnung.

## 3.7.2 – 2026-12-16

### Text- & Präsentations-Feinschliff (aus einem Guss)
- **Zeitlose, natürlich wirkende In-Game-Texte:** Nachträgliche Änderungs- und Rechtfertigungs-Zusätze in HUD, Skilltree, How-to-Play, Mall-Tipps, Einstellungen, Slotmachine, Feedback-Modal, Upgrade-Toasts und am 3D-Terminal bereinigt (u. a. `Vereinheitlichter 2D-Skilltree (alle Upgrades bleiben dauerhaft!)` → `Skilltree`, `CASHBACK (DAUERHAFT)` → `CASHBACK (10 %)`, `Grafik: Hoch (Optimiert: ...)` / `Leistung (Ultra-Sparsam)` → `Hoch (Bloom & Schatten)` / `Leistung`, `KAUFHAUS-EDITION 3.7` → `KAUFHAUS-EDITION`, natürliche Formulierungen für Rolltreppen, Automatisierung, Thomas-Crew, Slotmachine und Feedback).
- **Stimmige Projektdokumentation:** `README.md` und `CONCEPT.md` vollständig auf den aktuellen Spielstand harmonisiert, sodass Spiel und Doku wie von Anfang an zusammen entworfen wirken.

## 3.7.1 – 2026-12-16

### UX- & Onboarding-Feinschliff (aus Blind-Playtest)
- **Kein versehentlicher Sofortkauf im 2D-Skilltree:** Einzelklick wählt einen Knoten jetzt immer nur sicher im Inspektor aus (inkl. Vorher/Nachher-Vorschau); gekauft wird erst per **Doppelklick** oder über die Buttons **+1 Kaufen / MAX** rechts (behebt den `mouseenter`→`click`-Sofortkauf).
- **Kompaktes Skilltree-Modal für `1280×800`-Laptops:** Neue `@media (max-height: 860px)`-Anpassung sorgt dafür, dass der komplette 2D-Skilltree inklusive Abrechnung, Inspektor und Footer-Buttons (*Run starten* / *Hauptmenü*) ohne Scrollen auf MacBook-Bildschirme passt.
- **Klarere Erstspieler-Führung am Start:** Spawn-Position & Blickrichtung (`x: 1.4, z: 9.2, yaw: 0`) zeigen Van (links), 3D-Terminal (rechts), Kiosk und Rolltreppen ab Sekunde 0 gleichzeitig im Sichtfeld; `[U]` außerhalb des Terminals blendet zusätzlich einen 8-Sekunden-Richtungspfeil zum `3D-Terminal` ein.
- **Startmenü, HUD-Klarheit & Run-1-Startschwelle:** `Maus Umsehen` in der Hauptmenü-Steuerungsleiste ergänzt, Kronkorken-Vorschau zeigt vor dem ersten Kronkorken `+0 (ab 1.000)`, und *Tragekapazität Lv. 1* startet bei `50` Cashback (Faktor `2,2`), sodass bereits nach der ersten Kiosk-Fuhre in Run #1 das erste Upgrade spürbar wird.

## 3.7 – 2026-12-16

### Kritische Fixes, UX & Kontraste
- **Echter Endlos-Modus & reparierter Fortschritts-Cache:** Nach dem 50-Mrd.-Sieg läuft im Endlos-Modus kein Polizei-Countdown mehr ab (Timer zeigt `∞ Laufzeit`, keine Polizei-Vignette/Anfahrt mehr) und die Zielanzeige zeigt echte `> 100 %`-Werte, ohne im Folgerun über den DOM-Cache einzufrieren (`setTextCached` setzt `__goalPctNode` und `__nsTextNode` sauber zurück).
- **Kontextsensitiver 2D-Skilltree (Hauptmenü, Terminal, Sieg, Polizei):** Das Öffnen des Skilltrees aus dem Hauptmenü oder nach dem 50-Mrd.-Sieg zeigt nicht länger *„POLIZEI IST EINGETROFFEN“*, blinkende rote Vignette oder eine `0`-Abrechnung, sondern passende Header (*Hauptmenü-Werkstatt* bzw. *50 Milliarden geschafft! 🏆*).
- **Kontrast- & Lesbarkeits-Feinschliff (Darkmode & Lightmode):** Intro-Cutscene-Untertitel sind im Standard-Darkmode jetzt gestochen scharf hell auf den dunklen Kinobalken (`#f4efe2`), alle 4 Skilltree-Äste, SVG-Linien, Slot-Kabinett, Brass-Texte und Turbo-Badges nutzen dedizierte kontraststarke Theme-Tokens (≥ 4,5:1).
- **Stabiles HUD, faires Mid-Run-Skilltree-Verhalten & QoL:** Event-Pfeil kollidiert nicht mehr mit dem oberen HUD-Block; `policeDelay`-Käufe mitten im Run addieren die Zeit sofort, während Mid-Run-Respecs Timer, Bargeld und Buffs fair kappen; Pause, Tab-Wechsel & Fenster-Schließen speichern dauerhaftes Cashback zuverlässig; `0 %`-Lautstärke bleibt nach Neustart erhalten; *„Zurück ins Hauptmenü“* in der Pause schützt mit 2-Stufen-Bestätigung vor versehentlichem Run-Abbruch; offenes Feedback-Modal und Slotmachine-Spin-Timer schließen sauber bei Phasenwechsel; alle 10 skalierenden Skilltree-Vorschauen respektieren `MAX`; `[Q]` gibt vor Freischaltung klares Feedback; Automation-Popups zeigen exakt den abgerechneten Betrag.

### Sicherheit, Worker, Electron & Datenschutz
- **Cloudflare-Worker & Feedback-Pipeline gehärtet:** Natives Cloudflare `[[ratelimits]]`-Binding (`5/60 s`) plus LRU-Isolate-Fallback (ohne Map-Clear-Reset), Streaming-Body-Reader mit hartem `16 KB`-Byte-Limit, serverseitige Markdown-Montage mit `@mention`-, Issue-Referenz- (`#123`) & Tracking-Bild-Schutz, `AbortSignal.timeout(8 s)` + `try/catch`, minimaler `/health`-Endpoint und striktes Verbot von `Origin: null` (Desktop-App sendet sicher über Main-Process-IPC `desktop:submitFeedback`).
- **Electron-Härtung & Update auf Electron 45:** Upgrade auf `electron@45.8.0` & `electron-builder@26.18.0` (0 Runtime-CVEs!), `DEV_URL` und DevTools/Reload nur im unkompilierten Dev-Modus, strikte `file://`-Navigations- und `senderFrame`-IPC-Prüfung, gedrosseltes `desktop:lockPointer` und `.catch()` auf `shell.openExternal`.
- **Savegame, CSP, Installer & CI/CD:** Unsignierten Legacy-v1/v2-Tamper-Bypass geschlossen, `canonicalStringify` mit Tiefenlimit & `Object.hasOwn`, Skilltree-`parentId`-Durchsetzung beim Laden, enge Production-CSP per Vite-Build-Plugin (`object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, nur GitHub-API & Worker in `connect-src`), `.dev.vars*`/Key-Endungen in `.gitignore`, sichereres `mkdtempSync`/`lstatSync`-Staging + Post-Swap-`codesign` in `scripts/install-mac-app.mjs`, SHA-gepinnte GitHub-Actions-Workflows mit Tag-Prüfung & `SHA256SUMS` sowie bereinigte lokale `.git/config`.

### Performance-Sprung Teil 2 & Schlankheit
- **Drastische Draw-Call-Reduktion (~2.000 → < 300):** `THREE.InstancedMesh` für Cash-Partikel (`180 → 0..1 DC`), 48 Rolltreppenstufen (`288 → 2 DCs`), 36 Truck-Geldpaletten inkl. Banderolen (`252 → 4 DCs`), 16 First-Person-Hand-Bündel (`96 → 1 DC`) und ~30 Förderband-Kisten (`~180 → 1 DC`); 28 geklonte Förderband-Materialien/-Texturen auf 2 geteilte Materialien mit UV-Skalierung reduziert.
- **Charakter-Rig-Sharing, 0 Shader-Stutter & 0-GC Hot-Loop:** Geteilte Geometrien & Material-Caches + Einzelmaterial-Torso + `.dispose()`-Helfer in `characterRig.js`; Polizei-`PointLight`s bleiben ohne Sichtbarkeits-Toggle `visible` (kein Shader-Recompile-Ruckler bei `16 s`), 2 unnötige permanente `PointLight`s (`bayLight`, `roomLight`) durch emissive Leuchten ersetzt; `RoomEnvironment.dispose()` & Lazy-`UnrealBloomPass` (0 Bloom-VRAM in *Leistung*); gecachtes `Intl.NumberFormat('de-DE')`; `onUELogoReady` Doppel-Render behoben; `three`-Vendor-Chunk-Splitting in `vite.config.js` und Entfernung von Dead Code/CSS/Textur-Funktionen.

## 3.6 – 2026-12-16

### Balancing & Endgame-Progression
- **Langzeit-Balancing komplett neu kalibriert (Anti-0,01s-Instant-Win & echtes mehrstündiges Sub-30s-Endgame):**
  - **4-fach-Exponent bei Vollautomatik beseitigt:** *Kassier-Tempo* (`+20 %/Lv.`, max. Lv. 25), *Maschinen-Tempo* (`+15 %/Lv.`, max. Lv. 15), *Maschinen-Kapazität* (`+22 %/Lv.`, max. Lv. 15) und *Maschinen & Logistik* (Lv. 3 = `14 %` Basis-Anteil, `+8 %/Lv.` bis Lv. 12 MAX) skalieren jetzt sauber kontrolliert statt sich exponentiell in Billionen hochzuschaukeln.
  - **Physikalischer Rohrpost-Anlauf & Tier-Weichen-Ramp-up:** Die Vollautomatik fährt zu Run-Beginn über `2,0 s` und bei jeder neu freigeschalteten Laden-Stufe über `1,0 s` hoch und überspringt maximal 1 Laden-Schwelle pro Tick – ein `0,01`-s-Instant-Win ist mathematisch ausgeschlossen.
  - **Dauerhaftes Cashback & Kostenkurven auf Langzeit-Grind abgestimmt:** Cashback-Quote auf **10 %** (dauerhaft!) kalibriert, 7 Laden-Basisraten harmonisiert (`40/s` bis `185 Mio./s`), klare Level-Caps für alle skalierenden Knoten gesetzt (bestehende Spielstände werden beim Laden sauber auf die neuen Caps geklemmt) und ein faires **10-Spins-pro-Run-Limit** für die geheime Slotmachine ergänzt.
  - **Neue Endgame-Krone Sub-30s (`00:30.0`):** Titel- und Sieg-Screen zeigen jetzt gestaffelt den Weg über **Sub-60s** (`01:00.0`) bis zur **👑 Sub-30-Legende** (`00:30.0`), die erst nach intensivem mehrstündigem Ausbau + aktivem Goldkoffer-/Turbo-Timing knackbar ist.

## 3.5 – 2026-12-16

### Neu & Kernsystem-Umbau
- **Vereinheitlichtes Upgrade-System (ein einziger, dauerhafter 2D-Skilltree mit Dual-Währung):** Die beiden getrennten Upgrade-Systeme wurden vollständig zusammengeführt und alle 5 doppelten `Start-*`-Knoten entfernt:
  - **5 dauerhafte Cashback-Basis-Knoten (`[1]`–`[5]`, Messing-Gold):** *Tragekapazität*, *Lauftempo*, *Kassier-Tempo*, *Maschinen & Logistik* und *Aufhebe-Tempo* liegen jetzt direkt im 2D-Skilltree, werden mit **dauerhaftem Cashback (`meta.cashback`)** bezahlt und **bleiben über alle Runs erhalten** (inkl. **MAX-Kauf** im Skilltree-Inspektor und Schnell-Kauf per `[1]`–`[5]`).
  - **9 Kronkorken-Perks & Crew-Knoten (Smaragd-Grün):** *Geld-Staubsauger*, *Smartphone-Banking*, *Polizei-Verzögerung*, *Schein-Größe*, *Goldkoffer (5×)*, *Turbo `[Q]`*, *Maschinen-Tempo*, *Maschinen-Kapazität* und *Mitläufer-Bots (Thomas & Crew)* hängen direkt im selben 2D-Knotennetz.
  - **Ein gemeinsames Modal für Terminal & Prestige:** Das 3D-Terminal am Van (und später *Smartphone-Banking* `[U]`/`[Tab]`) öffnet jetzt direkt denselben vereinheitlichten 2D-Skilltree (im Terminal-Modus inkl. Laden-Fortschrittsleiste und beiden Guthaben oben rechts) – kein getrenntes Wegwerf-Upgrade-Menü mehr.
  - **100-%-Dual-Respec & verlustfreie Migration:** *„↺ Skilltree zurücksetzen“* erstattet jetzt 100 % der investierten Kronkorken **und** 100 % des investierten Cashbacks. Bestehende v3.0–v3.4-Spielstände werden fälschungssicher migriert und übernehmen bisherige `Start-*`-Level direkt als dauerhafte Level.
  - **Geheime Slotmachine:** Nutzt direkt dein dauerhaftes Cashback (weiterhin nie Kronkorken, mit gedeckelten Bonus-Kronkorken pro Run).

## 3.4 – 2026-12-16

### Neu & Performance-Update
- **Massives GPU-, CPU- & Akku-Performance-Update:**
  - **Smart-FPS-Limit & neue Einstellungs-Wahl (`30 / 60 / Max`):** `60 FPS` ist jetzt kühler Standard (halbiert die Last auf 120-Hz-ProMotion-MacBooks gegenüber unbegrenztem Rendering); in den Einstellungen jederzeit auf **30 FPS (Akku-Sparmodus)** oder **Unbegrenzt (Display-Hz)** umschaltbar – inkl. verlustfreier Migration bestehender v3.3-Spielstände.
  - **0-%-GPU-Idle in Menüs & Hintergrund:** Im Pause-, Upgrade-, Slotmachine-, Skilltree- und Einstellungs-Menü sowie bei minimiertem/inaktivem Tab wird der 3D-Render-Loop sauber angehalten statt dauerhaft durchzurechnen; der Hauptmenü-Orbit läuft energiesparend mit `30 FPS`.
  - **Half-Res-Bloom & Retina-DPR-Optimierung:** `UnrealBloomPass` läuft jetzt auf halber Auflösung (~75 % weniger Bloom-Shader-Last bei identischem weichem Glow), `pixelRatio` ist auf max. `1.5` (Hoch, ~44 % weniger Retina-Pixel) bzw. `1.0` (Leistung) begrenzt.
  - **Schlankere Schatten, Lichter & Materialien:** `PCFShadowMap` (`1024×1024`, alle 2 Frames aktualisiert im Spiel), Torso-only-Schatten für Charaktere (spart ~700+ Shadow-Draw-Calls), Rolltreppenstufen ohne redundante Einzel-Schatten, komplett deaktivierte Polizei-`PointLight`s vor den letzten 16 Sekunden sowie Umstellung der 16 `MeshPhysicalMaterial`-Clearcoat-Shader auf effiziente `MeshStandardMaterial`s mit IBL-Glanz.
  - **HUD-DOM-Caching & kein WebGL-Backdrop-Blur:** `updateHUD()`, `setMoney()` und `setKronkorken()` cachen alle Werte und aktualisieren wiederverwendbare Text-/SVG-Nodes nur noch bei echten Änderungen (statt 60–120×/Sek. das DOM und 18-Zacken-SVGs neu zu bauen); `backdrop-filter: blur(6px)` auf HUD-Karten wurde durch performante Banknoten-Transparenz ersetzt.

## 3.3.2 – 2026-12-16

### Behoben
- **Kritischer Hotfix im Game-Loop (`src/main.js`):** Ein beim Umbau des automatischen Maus-Capturings vergessener Aufruf von `updateLockHint()` im Haupt-Loop (`tick()`) wurde durch `syncCaptureMode()` ersetzt, sodass das Spiel nach dem Start wieder flüssig läuft und nicht mehr im ersten Frame einfriert.
- **Saubere Electron-Lock-Trennung:** In der Desktop-App übernimmt der IPC-Handler `desktop:lockPointer` das Pointer-Capturing jetzt exklusiv ohne doppelten parallelen Browser-`requestPointerLock()`-Aufruf.

## 3.3.1 – 2026-12-16

### Verbessert
- **Automatisches Maus-Capturing ohne Klick-Zwang:** Im aktiven Spiel (`playing`) wird die Maus jetzt direkt automatisch erfasst (in der Desktop-App über einen sicheren Electron-IPC-Handler `desktop:lockPointer` auch direkt nach dem Intro-Ende und Menü-Schließen ohne extra Klick; im Browser per sofortigem, nahtlosem Free-Look-Fallback ohne Klick plus automatischem Hardware-PointerLock-Einrasten bei der ersten Taste/Eingabe). Der störende Hinweis *„Klicke ins Bild zum Umsehen“* entfällt, und der Chromium-Escape-Cooldown greift nicht mehr unnötig nach dem Schließen von Upgrade-/Slotmachine-Menüs.
- **Interaktionen vollständig auf `[F]` verlegt:** Aufnehmen am Transporter, Ausgeben in den Läden sowie das Öffnen von 3D-Upgrade-Terminal und geheimer Slotmachine liegen jetzt durchgängig auf **`[F]`** (inkl. aller HUD-Prompts, 3D-Terminal-Grafik, Skilltree-Texte, Hauptmenü & Anleitung).

## 3.3 – 2026-12-16

### Neu
- **In-App-Update-Hinweis im Hauptmenü (`src/updates.js`):** Prüft beim Start einmalig und nicht-blockierend das neueste offizielle GitHub-Release. Ist eine neuere Version verfügbar, erscheint im Hauptmenü ein kompaktes Banknoten-Update-Banner mit sicherem Download-/Release-Link (auch über Electron's gewhitelistetes `openExternal`) und Ausblenden-Button; ist die App aktuell oder offline, bleibt das Menü unverändert aufgeräumt.
- **Direkte macOS-Installation in `/Applications` (`npm run install:mac`):** Neues Installationsscript (`scripts/install-mac-app.mjs`) baut das macOS-Bundle inkl. lokalem Feedback-Webhook (`.env.local` durch `.gitignore` geschützt), beendet eine laufende App-Instanz sauber, prüft die Signatur per `codesign --verify --deep --strict` und tauscht `/Applications/50-Milliarden-Mall.app` atomar mit Rollback-Schutz aus.

## 3.2.1 – 2026-12-16

### Neu
- **In-Game-Feedback- & GitHub-Issue-Webhook-System (Hybrid):** Neues Banknoten-Darkmode-Modal **„Feedback & Bug melden“** im Haupt- und Pause-Menü (`src/feedback.js`) mit Kategorien (*Bug*, *Idee*, *Balancing*), Eingabevalidierung, Zeichenzähler, Anti-Spam-Cooldown und opt-in anonymen Technik-Infos (App-Version, Plattform, Auflösung, Theme – ohne persönliche Daten).
  - **Sofort einsatzbereit (GitHub-Direktmodus):** Öffnet ein fertig vorausgefülltes GitHub Issue im Browser (in Electron über streng gewhitelistetes `desktopApp.openExternal`).
  - **Vollautomatischer Webhook-Proxy (`worker/`):** Produktionsreifer, zero-dependency Cloudflare Worker (`worker/feedback-worker.js` + `wrangler.toml` + deutsche Anleitung) hält den `GITHUB_TOKEN` sicher serverseitig mit CORS- & Rate-Limit-Schutz und legt nach Hinterlegen der GitHub-Repo-Variable `VITE_FEEDBACK_WEBHOOK_URL` direkt echte GitHub Issues an.
- **Automatischer KI-Token-Sync (`npm run sync:tokens` & `prebuild`):** Neues Sync-Script (`scripts/sync-token-stats.mjs`) entdeckt lokal automatisch alle Haupt- & Subagent-Session-Logs (ohne fest codierte Pfade/Klarnamen im Repo) und hält `src/creditsData.js` inklusive Versions- & Datumsstand bei jedem lokalen Build aktuell (in CI bleibt der eingecheckte Stand sicher erhalten).

## 3.2 – 2026-12-16

### Neu & Verbessert
- **7 reine Custom-Markenschilder ohne Spiel-Infos & aufgeräumte Mall:** Alle 7 Läden tragen jetzt überarbeitete, individuelle Kaufhaus-Markenschilder ohne `/Sek.`- oder Etagen-Infos (Kiosk mit Retro-Markise & Lollipop, Sneaker-Store mit High-Top-Icon, Elektronik-Markt mit PCB-Chip, Pariser Gucci-Plakette, GT-Supersportwagen-Wappen, Südsee-Palmen-Insel & Raumfahrt-Saturn/Rakete). Alle übrigen Info- und Wegweiser-Schilder (Geldtransporter-Schild, Obergeschoss-Wegweiser, Mall-Verzeichnis-Stelen sowie Geld-Aufzug- und Band-Einwurf-Schilder) wurden entfernt – erhalten bleiben nur die 7 Markenschilder, das geheime Huebenthaler-Poster und die Gesperrt-Banner.
- **Upgrade-Terminal Richtung Rolltreppen ausgerichtet:** Das 3D-Upgrade-Terminal neben dem Van zeigt mit seinem Bildschirm jetzt sauber Richtung Rolltreppen und Mittelgang (inkl. passend vorgelagerter Terminal-Zone).
- **Rotierende Tipps auf dem Start-Screen:** Die Mall-Tipps vom Ladebildschirm (inkl. dem Gerücht über das geheime Poster, Thomas-Pausen, Teil- vs. Vollautomatik & Rolltreppen-Boost) erscheinen jetzt auch direkt im Hauptmenü, wechseln automatisch und lassen sich per Klick weiterschalten.
- **Lebendige NPC-Routen mit runden Kurven, Ein-/Ausgang & dynamischen Einkaufstüten:** Rechts in der Eingangs-Glasfront gibt es jetzt geöffnete automatische Schiebetüren. Die 16 Mall-Besucher nutzen ein kollisionsfreies Wegpunkt-Netz mit weichen quadratischen Bézier-Kurven statt eckiger 90°-Knicke, laufen abwechslungsreiche Routen von draußen herein und wieder hinaus, kommen teils bereits mit Tüte oder holen sich an den Läden farblich passende Einkaufstüten ab und verlassen die Mall mit Tüte.
- **Datenschutz / Credits:** Klarnamen aus Credits und Paket-Metadaten vollständig entfernt (nur noch `Moinhallo12045`).

## 3.1.2 – 2026-12-16

### Behoben & Verbessert
- **Crash-Intro-Timing & Glasbruch exakt synchronisiert:** Der Geldtransporter fährt im Intro nicht mehr durch eine noch intakte Scheibe in die Mall – die Front-Stoßstange trifft jetzt exakt bei `t = 0,50` (`z = 11,2`) auf die vollständig intakte Glasfassade, lässt sie genau im Aufprallmoment in 42 Glassplitter (inkl. Nachbar-Rissen & verbogenem Stahlpfosten) zerspringen und schleudert erst danach in die Mall (inkl. sauber nach hinten-außen öffnender Hecktüren).
- **Echte Stufen-Automatisierung (Lv. 0 Handarbeit → Lv. 1–2 Teilautomatik → Lv. 3+ Vollautomatik):**
  - **Lv. 0:** Alles selbst tragen und ausgeben (ggf. mit Helfer-Bots).
  - **Lv. 1 (EG-Fließbänder – Teilautomatik):** Kein passives Geld-Abzapfen mehr direkt ab dem Van! Stattdessen erscheint im Erdgeschoss eine neue 3D-**Band-Einwurfstation** (`BAND-EINWURF`), an der du dein getragenes Bargeld ablädst – die EG-Fließbänder transportieren genau dein eingeworfenes Geld per Kisten in den höchsten EG-Laden.
  - **Lv. 2 (1.-OG-Aufzug & OG-Bänder – Teilautomatik):** Weiterhin manuelles Füttern am Band-Einwurf oder Aufzug, liefert jetzt automatisch bis in die 1.-OG-Läden.
  - **Lv. 3+ (Vollautomatik ab Van):** Erst ab Lv. 3 verbindet sich das Zuführband direkt mit dem Geldtransporter und aktiviert zusammen mit der Überkopf-Rohrpost & 6 Drohnen den vollautomatischen End-to-End-Prozess.

## 3.1.1 – 2026-12-16

### Neu
- **macOS-DMG-Installer im Banknoten-Darkmode:** Maßgeschneiderter HiDPI-/Retina-DMG-Hintergrund (`@1x` & `@2x` Multi-Resolution-TIFF) im Tannengrün-/Messing-Gold-Banknoten-Design mit Guilloché-Rosetten, `ue`-Siegel, integrierten Glaskarten (inkl. im Hell- & Dunkelmodus lesbarer Namensschilder), goldenem Drag-&-Drop-Medaillon in Richtung „Programme“ und eigenem DMG-Volume-Badge-Icon.
- **Windows-Setup-Assistent (NSIS) im Banknoten-Darkmode:** Eigene Willkommensseite auf Deutsch & Englisch (`build/installer.nsh`), handgestaltete unskalierte 24-Bit-BMP-Seitenleiste (`164×314`) und Kopfzeile (`150×57`) mit App-Icon & `ue`-Emblem sowie ein 7-stufiges mehrauflösendes Windows-Icon (`build/icon.ico`, `16 px` bis `256 px`).

## 3.1 – 2026-12-16

### Neu
- **Edler Banknoten-Darkmode (Standard) + Theme-Umschalter:** Tiefes Tannengrün-Anthrazit, warme Elfenbein-Schrift und Messing-Gold sind jetzt Standard – in den Einstellungen frei umschaltbar zwischen **Dunkel**, **Hell** und **System** (`prefers-color-scheme`).
- **Credits-Modal mit echtem KI-Token-Verbrauch:** Neues Credits-Fenster im Haupt- und Pause-Menü mit Projekt-Credits und der echten kumulativen Token-Auswertung der gesamten Entwicklung.
- **Schwarzes `ue`-Cap & echte `ue clothing`-Streetwear für alle NPCs:** Besucher, Mitläufer-Bots und Laden-Verkäufer tragen jetzt schwarze `ue`-Caps (mit gesticktem weißem `ue`-Logo sauber oberhalb der Augen) und 9 verschiedene `ueclothing.de`-inspirierte Streetwear-Drops (*86830*, *19degrees*, *uenlimited*, *ue racing team*, *Mother Earth*, *Write The Future*, *uetopia*, *Göttertrunk*) inkl. 3D-Hoodie-Kapuzen und Front-/Backprints.
- **7 individuell gestaltete 3D-Markenschilder:** Jeder Laden hat jetzt ein eigenes, handdesigntes Markenschild im 3D-Leuchtkasten (Retro-Markise beim Kiosk, Streetwear-Sneaker-Brand, Schaltkreis-Tech-Design, Pariser Gucci-Webstreifen, italienischer Motorsport-Showroom, tropisches Resort & Weltraum-Orbital-Emblem).
- **Kino-Crash-Intro & zersprungene Glasfront:** Die Glasfront am Eingang bleibt vor dem Aufprall intakt und zerspringt exakt beim Durchbruch des Transporters mit **42 fliegenden 3D-Glassplittern**, Aufprall-Camera-Shake, zackigen Glasspitzen im verbogenen Rahmen und Spinnennetz-Rissen auf den Nachbarscheiben.

### Behoben & Verbessert
- **Detaillierter hohler Transporter & klar sichtbarer Geldberg:** Heller silber-weißer Banktransporter mit smaragdgrünem Streifen, geformter Kabine (Motorhaube, Kühlergrill, Scheinwerfer, Spiegel) und **hohlem, beleuchtetem Laderaum**, in dem die 36 großen Huebenthaler-Geldpaletten jetzt sofort sichtbar bis unters Dach gestapelt sind und weit in die Halle purzeln.
- **Nahtlose Knie- & Gelenk-Animation:** Runde Gelenkkugeln an Hüften, Knien und Ellbogen sowie überlappende Kapseln schließen die sichtbaren Knie-Lücken beim Laufen vollständig.
- **Kappen-Sitz & lesbare Sprechblasen:** Caps sitzen sauber oberhalb der Augen; NPC- und Thomas-Sprechblasen nutzen jetzt immer kontraststarke Theme-Farben.
- **Schlankeres, luftiges HUD:** Kompaktere, halbtransparente HUD-Karten und kontextabhängige Schnell-Kauf-Chips (nur sichtbar am Terminal oder mit *Smartphone-Banking*).

## 3.0 – 2026-12-16

### Neu
- **Komplettes UI- & Menü-Redesign (Banknoten- & Kaufhaus-Look):** Warmes Elfenbeinpapier, Banknoten-Tannengrün, Messing-Gold, feine Doppelrahmen und klassische Typografie lösen den dunklen Neon-Look vollständig ab.
- **Loading Screen & echtes Hauptmenü:** Stilvoller Ladebildschirm mit drehendem Sunset-Kronkorken und verstecktem Mall-Hinweis sowie ein vollwertiges Startmenü links über der laufenden 3D-Mall inkl. dediziertem **Einstellungen-Menü** (**Master-Lautstärke-Slider**, **Maus-Empfindlichkeit**, Grafik-Qualität & Bot-Namen-Editor) und *Beenden*-Button in der Desktop-App.
- **Huebenthaler (`ue`-Logo) & Kronkorken-Visuals:** Die gesamte Spielwährung wurde von Euro auf **Huebenthaler** mit dem echten **`ue`-Logo** als Währungssymbol umgestellt. „Hype“ heißt jetzt **Kronkorken** (mit gezackten **Sunset-Wellen-Kronkorken-Visuals** im HUD, Skilltree & Auswertung), und „Gamba“ wurde vollständig durch den **Goldkoffer** (Ast *„Kasse & Bonus“*) ersetzt.
- **Geheime 3D-Slotmachine hinter einer durchlaufbaren Wand:** Hinter dem *„Huebenthaler werden hier akzeptiert!“*-Poster im Erdgeschoss wartet eine goldene Hinterkammer mit eigener 3D-Slotmachine – spielbar **nur mit Cashback** (nie Kronkorken), mit echten Short-Term-Loss-Nieten, aber langfristig positiver Auszahlungsquote (`> 130 %`) plus gedeckelten Bonus-Kronkorken.
- **Echte 3D-Rolltreppen & Sicherheits-Kammplatten:** Mechanisch mitlaufende einzelne 3D-Treppenstufen, Edelstahl-Verkleidung, Glasbalustraden & schwarze Handläufe (ohne seitliche Streifen) plus flache Sicherheits-Kammplatten an beiden Enden, damit man bei versehentlichem Drauftreten nie gefangen ist.
- **Breitere Mall, realistisches Draußen & schrumpfender Geldberg:** Mall-Innenbreite um 5 m erweitert, realistischer Außenbereich (Straße mit Zebrastreifen, Gehweg, Parkplatz mit Autos, Bäume, Laternen & Stadt-Skyline) und ein 36-Bündel-Geldberg im Transporter, der weitgehend linear zu den 50 Mrd. Huebenthalern schrumpft.
- **Animierte Crash-Intro-Cutscene (und kein Outro):** Der Geldtransporter rast im Intro animiert von der Straße durch die Glasfront in die Mall; bei 50 Mrd. erscheint direkt der Sieg-Screen.
- **Aufhebe-Tempo-Upgrade, alle Run-Upgrades im Skilltree & 4-Stufen-Automatisierung:** Feste, upgradable Aufhebe-Rate (`X [ue]/s`, `[5]`), permanente **Start-Level-Knoten für alle 5 Run-Upgrades** im 14-Knoten-Kronkorken-Skilltree, klar benannter **„↺ Skilltree zurücksetzen“**-Button und eine **4-Stufen-Automatisierung** (Handarbeit → Helfer-Bots → EG-Bänder & 1.-OG-Aufzug → **Stufe 4 Vollautomatik-Rohrpost & 6 fliegende 3D-Geld-Drohnen**; Run-Upgrades bleiben Selbstkauf).
- **QoL & Web-Zugang:** **„MAX kaufen“**-Button für jedes Run-Upgrade, **Event-Richtungs-Pfeil** im HUD (Goldkoffer & neue Läden), **Auto-Pause** bei Tab-/Fensterwechsel sowie automatisches **GitHub-Pages-Web-Deployment** (`https://moinhallo12045.github.io/50-milliarden-mall/`).
- **Sicherheits-Härtung & Savegame-Integrität:** Electron-Sandbox + Navigations-/Popup-/Permission-Sperre, strenge CSP, XSS-freie DOM-Erstellung und kryptografische Prüfsumme/Signatur für `localStorage` (inkl. verlustfreier Einmal-Migration alter v1/v2-Stände).

### Behoben
- **Polizei-Logikfehler behoben:** Zu Run-Beginn sind keine Polizisten, kein Streifenwagen und kein Absperrband vor Ort – Streifenwagen & Beamte rücken erst in den letzten 16 Sekunden mit Blaulicht an.
- **Maus-Capturing (PointerLock) stabilisiert:** Cooldown-aware Re-Lock, `pointerlockerror`-Handling und klarer *„Klicke ins Bild zum Umsehen“*-Hinweis nach dem Schließen von Menüs in Browser & Electron.
- **Rolltreppen-Kollision & Zonen:** NPC-Routen laufen kollisionsfrei um Rolltreppen & Aufzug herum; Terminal- und Transporter-Zone sind jetzt sauber getrennt; Bot #1 ist dauerhaft fest auf **Thomas** gesperrt; das **Sunset-Wellen-Spezi-Design** ist auf Dosen, Kästen & Automaten deutlich erkennbarer; Lighting ausgewogener und hohe Grafik als neuer Standard.

## 2.0 – 2026-12-16

### Neu
- **Interaktiver 2D-Hype-Skilltree & 100-%-Respec:** Die flache Prestige-Liste wurde durch ein interaktives 2D-Knotennetz mit SVG-Verbindungslinien über 4 Skill-Äste (*Komfort & Zeit*, *Kasse & Gamba*, *Kraft & Active Skill*, *Automation & Crew*), Live-Vorher/Nachher-Inspektor und einem kostenlosen **100-%-Respec-Button** ersetzt (volle Rückwärtskompatibilität zu bestehenden v1.4-Spielständen).
- **Früher Auto-[E]-Perk („Geld-Staubsauger“):** Permanenter Skilltree-Perk (`2 Hype`), der Bargeld am Transporter und in allen freigeschalteten Läden automatisch im Radius aufnimmt bzw. ausgibt – kein dauerhaftes `[E]`-Halten mehr nötig.
- **Physisches 3D-Upgrade-Terminal & „Smartphone-Banking“:** Beleuchtetes 3D-Terminal rechts neben dem Geldtransporter inkl. pulsierender Bodenzone bei bezahlbaren Run-Upgrades. Globale Hotkeys (`Tab`/`U` & `1`–`4`) von überall in der Mall werden über den Perk **Smartphone-Banking** (`4 Hype`) freigeschaltet.
- **„Gamba“-Drops & aktive Turbo-Taste `[Q]`:**
  - **Gamba-Drops (`6 Hype`):** Alle 20–30 s spawnt ein goldener Bonus-Koffer mit Lichtstrahl beim Transporter – Einsammeln zündet 10 Sek. lang **5× Ausgabetempo** inkl. Jackpot-Jingle.
  - **Turbo-Taste `[Q]` (`7 Hype`):** Aktive Fähigkeit mit HUD-Fortschrittsbalken für 6 Sek. lang **3× Kassier-Tempo** (`25 s` Cooldown, stapelt multiplikativ mit Gamba auf bis zu **15×**!).
- **Umbenennbare Bots, 3D-Nametags & „Thomas“-Gag:** Alle Mitläufer-Bots tragen jetzt schwebende 3D-Nametags (`THREE.Sprite`) mit Community-Standardnamen (u. a. *Thomas, Alina, Dävid, Basti, Vik, Sephiron, Domtendo, Mezzo-Hater, Spezi-Bot*), lassen sich im Pause-Menü dauerhaft umbenennen, und jeder Bot namens **Thomas** macht regelmäßig kurze Pausen mit lustigen Sprechblasen.
- **„How to Play“-Modal:** Kompakter 4-Karten-Guide direkt im Titel- und Pause-Menü.
- **Überspringbare Intro- & Outro-Cutscenes:** Kinobalken-Kamerafahrten beim ersten Start (Transporter-Crash & Polizei-Sirene vor der Mall, jederzeit im Titelmenü erneut abspielbar) und beim 50-Mrd.-€-Sieg (Atrium-Jubel aller 7 Verkäufer, Geldregen aus allen 7 Läden & Start der Tier-7-Raumfahrtrakete).
- **Tageslicht-Atmosphäre, Speedrun-PB & Live-€/s-HUD:** Heller blauer Tageshimmel mit ziehenden Wolken und sonnendurchflutetem Glasdach, prominente **Personal-Best-Anzeige** inkl. `< 01:00.0` Sub-60-Speedrun-Anreiz im Titel- & Sieg-Screen sowie eine rollende **Live-`€/s`-Anzeige** im HUD.

## 1.4.0.1 – 2026-12-16

### Behoben
- **Fließband-Pfeile ausgerichtet:** Die animierten Pfeile auf allen EG- und OG-Fließbändern zeigen und laufen jetzt exakt in Fahrtrichtung der Geldkisten (zum Aufzug und in die Läden).

## 1.4 – 2026-12-15

### Neu
- **Automatisierung: Fließbänder & Geld-Aufzug in den 1. Stock:**
  - Neues temporäres Run-Upgrade **`Fließbänder & Aufzug` (`[4]`)**: Schaltet auf Lv. 1 sichtbare animierte EG-Fließbänder mit fahrenden `ue`-Geldkisten zu allen freigeschalteten EG-Läden frei, auf Lv. 2 den gläsernen **Geld-Aufzug direkt zwischen den Rolltreppen** samt OG-Fließbändern und einer **Auto-Abladezone** im EG (automatisches Abladen direkt in den höchsten freigeschalteten Laden ohne Hochlaufen), ab Lv. 3+ jeweils `+60 %` Durchsatz.
  - Zwei neue permanente Prestige-Upgrades über Hype: **`Aufzug- & Band-Tempo`** (`+35 %` Förder-Geschwindigkeit) und **`Aufzug- & Band-Kapa`** (`×2` Ladungs-Kapazität).
- **Higher-Poly 3D-Upgrade:** Aerodynamisch modellierter Supersportwagen (beveled Extrude-Silhouette, Bremssättel, Auspuffrohre, Seitenspiegel), Lathe-Raumfahrtrakete mit 4 Triebwerksglocken & Delta-Flossen, geschwungene mehrwedelige Palmen & Spitzbug-Megayacht auf der Privatinsel, 32-Segment-Atrium-Brunnen mit 8 parabolischen Wasserstrahlen, gerundete Mall-Säulen sowie feiner modellierte First-Person-Hand mit Fingern & Armbanduhr.

### Behoben
- **Natürliche Lauf-Animation ohne Knie-Pivot:** Komplett neues hierarchisches Charakter-Rig (`characterRig.js`) mit rund modellierten Körperteilen für alle NPCs und Mitläufer-Bots – Beine schwingen jetzt sauber aus der Hüfte und beugen sich realistisch am Knie nach hinten, statt um das Knie zu rotieren.

## 1.3.1.1 – 2026-12-15

### Behoben
- **Erdgeschoss-Ladenschilder nicht mehr abgeschnitten:** Ladenhöhe (`3,45 m`) und Schildposition (`Y = 3,51–4,83 m`) im Erdgeschoss passen jetzt sauber unter die Zwischendecke des Obergeschosses (`Y = 4,95 m`).
- **Keine Säulen mehr vor Ladenöffnungen:** Die Wand-Säulen entlang beider Mall-Seiten stehen jetzt strikt zwischen den Ladenfronten statt mitten vor Elektronik-Markt, Sneaker-Store, Gucci-Boutique oder Privatinsel-Makler.

## 1.3.1 – 2026-12-15

### Geändert
- **Echtes `ue`-Logo auf allem Geld:** Das authentische geschwungene `ue`-Logo ersetzt jetzt den Text auf den Geldscheinen in der First-Person-Hand, auf den Geldstapeln am Transporter sowie auf der goldenen Atrium-Brunnen-Münze.
- **Saubere Rolltreppen-Optik:** Die auffälligen Richtungstafeln, Speed-Texte und das Rolltreppen-HUD-Badge wurden entfernt – die animierten grünen (`↑`) und orangen (`↓`) Stufen sprechen jetzt ganz natürlich für sich, während die Förderband-Physik (`+4,5 m/s` / `-4,5 m/s`) unverändert aktiv bleibt.

## 1.3 – 2026-12-15

### Neu
- **Gegenläufige Rolltreppen mit Förderband-Physik (`+Speed` / `-Speed`):** Die rechte Rolltreppe fährt ins Obergeschoss (grüne `↑`-Pfeile), die linke Rolltreppe fährt zurück ins Erdgeschoss (orange `↓`-Pfeile). Mit der Fahrtrichtung gibt es einen `+4,5 m/s` Speed-Boost (inkl. automatischem Mitfahren im Stehen), gegen die Fahrtrichtung `-4,5 m/s` Gegenwind – inkl. klaren Richtungsschildern, HUD-Anzeige und schlauen Mitläufer-Bots, die automatisch die richtige Rolltreppe nehmen.
- **Natürliche Huebi-Easter-Eggs:** Gestapelte Spezi-Kästen neben Kiosk & OG-Automat sowie ein „Monopoly-Geld wird hier akzeptiert!“-Poster in der Mall.

### Geändert
- **Branding verschlankt:** Übertriebene „UE-“-Präfixe auf Transporter, Obergeschoss-Schild, Wegweiser, Geldscheinen, Spezi-Automat und UI entfernt – es bleiben die dezenten, organischen Easter-Eggs (Spezi-Pyramide & -Automaten, einzelne goldene `UE`-Brunnen-Münze, Spezi-Kästen, Monopoly-Poster und lockere NPC-Sprüche).

## 1.2 – 2026-12-15

### Neu
- **Huebi / UE-Branding (UE Edition):**
  - **UE-Neon-Logos & goldene „UE“-Atrium-Münze:** Leuchtende `UE`-Embleme an den Mall-Wänden und über dem Atrium-Eingang sowie eine rotierende goldene `UE`-Münze auf dem zentralen Brunnen.
  - **Spezi-Easter-Eggs:** Retro-gestreifte **Spezi-Dosen-Pyramide** auf dem Kiosk-Tresen sowie beleuchtete **Spezi-Automaten** (`Eiskalte UE-Spezi • 0 % Mezzo Mix!`) im Kiosk und auf dem OG-VIP-Deck.
  - **UE-Transporter, Scheine & NPC-Flair:** `UE-BANK EXPRESS`-Branding auf dem verunglückten Geldtransporter, dezente `UE`-Prägung auf dem 3D-Geldstapel in der Hand, `UE EDITION`-Akzente auf Start- und Sieg-Screen sowie liebevolle Huebi-/UE-Reaktionen in den NPC-Sprechblasen.

## 1.1 – 2026-12-15

### Neu
- **Visual-Komplettpaket:** Echtzeit-Schatten (`PCFSoftShadowMap`), selektives Bloom-Post-Processing (`EffectComposer` + `UnrealBloomPass`), reflektierender Marmor-Boden mit Environment-Map (`RoomEnvironment`), gewölbte Decken-Lichtbögen, Atrium-Kronleuchter, LED-Galeriekanten, Mall-Bänke, Wegweiser-Stelen, Absperrband & Polizei-Streifenwagen draußen vor der Glasfront sowie detailreichere 3D-Laden-Interieurs für alle 7 Läden.
- **Schwebende `+€`-Popups & Grafik-Preset:** 3D-projizierte `+€`-Ausgaben-Popups über den Läden (für Spieler & Bots) sowie umschaltbare Grafik-Qualität im Pause-Menü (`Hoch: Bloom & Schatten` / `Leistung`).
- **Lebendige Mall-NPCs:** 7 individuell gestaltete Laden-Verkäufer (mit Jubel-Animation bei Käufen), 14 bummelnde Mall-Besucher auf EG & OG (mit Einkaufstüten & dynamischen Sprechblasen-Reaktionen) sowie 2 Polizisten an der Eingangs-Absperrung.
- **Desktop-App (Electron) & Multi-Plattform-Releases:** Standalone-App für macOS (Apple Silicon & Intel), Windows (NSIS-Installer & Portable) und Linux (AppImage & deb) inkl. eigenem App-Icon und GitHub-Actions-Release-Pipeline.

### Geändert
- **Polizei-Timer erhöht:** Basis-Timer von `90 Sek.` auf `150 Sek. (2:30 Min.)` und `Polizei-Verzögerung` von `+15 Sek.` auf `+25 Sek.` pro Prestige-Level angehoben.

## 1.0 – 2026-12-15

### Neu
- **2-Etagen-3D-Mall mit Rampen & Atrium:** Begehbares Erdgeschoss (Tier 1–4), zentraler Atrium-Brunnen, zwei beleuchtete Express-Rampen mit Laufpfeilen ins Obergeschoss (Tier 5–7) und verunglückter Geldtransporter mit blinkenden Warnlichtern am Eingang.
- **7 individuell gestaltete Läden mit Freischalt-Barrieren:** Kiosk & Süßigkeiten, Sneaker-Store, Elektronik-Markt, Gucci-Boutique (EG) sowie Supersportwagen-Showroom, Privatinsel-Makler und Raumfahrt-Kiosk (OG) inkl. Canvas-Schildern und animierten 3D-Ausstellungsstücken.
- **Klassischer Core-Loop mit `[E]`-Steuerung:** First-Person-Bewegung (`WASD`, `Shift`-Sprint, PointerLock-Maus), `[E]` gedrückt halten zum Bargeld-Aufnehmen und Ausgeben sowie wachsender 3D-Geldstapel in der Hand und fliegende Geldschein-Partikel.
- **Run-Upgrades & Prestige-System:** 20 % Cashback für temporäre Upgrades (`Tab`/`U` oder Schnell-Tasten `1`–`3`), Polizei-Countdown mit Sirene & roter Warn-Vignette ab 15 Sekunden, Hype-Berechnung (`floor(sqrt(Run-Ausgaben / 1.000))`) und 4 permanente Prestige-Upgrades inkl. `localStorage`-Speicherung.
- **Mitläufer-Bots:** Bis zu 12 autonome 3D-NPCs, die selbstständig zwischen Geldtransporter und dem höchsten freigeschalteten Laden (auch über die Rampen ins OG) pendeln und Cashback generieren.
- **Siegbedingung & Endlos-Modus:** Sieg-Screen bei 50 Mrd. € Ausgaben innerhalb eines einzigen Runs mit wahlweisem Endlos-Modus oder direktem Prestige.
- **Prozedurales Web-Audio-System:** Geld-Aufnahme, gestaffelte Kassen-Pings, Freischalt-Fanfare, Countdown-Ticks, Polizei-Sirene und Sieges-Fanfare ohne externe Audiodateien (per `M` stummschaltbar).
