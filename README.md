# 50-Milliarden-Mall (3D Incremental)

Ein First-Person 3D Incremental & Prestige-Runner mit **Three.js**, **Vite** und **Electron** – **direkt im Browser spielbar** oder als native Desktop-App für macOS, Windows & Linux. Ein Geldtransporter kracht direkt von der Straße durch die Glasfront einer zweigeschossigen Luxus-Mall – gib **50.000.000.000 Huebenthaler (50 Mrd.)** innerhalb eines einzigen Runs aus, bevor die Polizei eintrifft!

## Direkt im Browser spielen & Downloads

- **Web-Version (GitHub Pages):** https://moinhallo12045.github.io/50-milliarden-mall/
- **Desktop-Apps (macOS Apple Silicon & Intel, Windows Setup & Portable, Linux AppImage & deb):** [GitHub Releases](https://github.com/Moinhallo12045/50-milliarden-mall/releases)

## Features

- **Banknoten-UI & Theme-Wahl (`Dunkel / Hell / System`):** Stilvolles Tannengrün-Anthrazit-/Messing-Gold-Design mit Loading Screen, Hauptmenü, **Credits & Token-Statistik**, **Einstellungen** (Lautstärke, Maus-Empfindlichkeit, Theme, **FPS-Limit `30 / 60 / Max`**, Grafik-Modi *Hoch / Leistung* & Crew-Namen), schlankem HUD, dem **`ue`-Logo** als Huebenthaler-Währungssymbol sowie gestalteten Desktop-Installern für **macOS (`.dmg`)** und **Windows (`Setup.exe`)**.
- **2-Etagen-Luxus-Mall, Crash-Intro & Polizei-Einsatz:** Tageslicht-Atrium mit 7 individuell gestalteten Markenschildern, mechanisch laufenden **Rolltreppen** mit Sicherheits-Kammplatten, Banktransporter mit schrumpfendem 50-Mrd.-Geldberg, zersprungener Glasfront, animiertem Crash-Intro samt Glassplittern & Camera-Shake, Außenwelt sowie 2 Streifenwagen mit drehenden Rädern, Brems-Nicken, öffnenden Türen und 4 sprintenden Polizisten, die in den letzten 16 Sekunden in die Mall stürmen (inkl. kurzer, überspringbarer Zugriffs-Sequenz bei `00:00.0`; im **Endlos-Modus** nach dem 50-Mrd.-Sieg pausiert).
- **`ue`-Caps & `ue clothing`-Merch:** Mall-Besucher, Mitläufer-Bots und Laden-Verkäufer tragen schwarze `ue`-Caps und `ueclothing.de`-Streetwear-Drops.
- **Interaktiver 38-Knoten-Skilltree (Pan & Zoom, 4 Synergie-Brücken, Dual-Währung) & Speedrun-Endgame:** Am **Terminal** beim Eingang, im **Hauptmenü**, über *Smartphone-Banking* (`[U]`/`[Tab]`) sowie nach Run-Ende oder Sieg erkundest du per Ziehen, Mausrad-Zoom und Ast-Fokus 4 tiefe Zweige mit 4 bis 5 Stufen, 4 Ast-übergreifende **Synergie-Brücken** (*Magnet-Flash-Deal*, *Turbo-Kassensturm*, *Thomas’ Spezi-Hype*, *Express-Logistik*) und 4 Endgame-Meilensteine (*Mall-Phantom*, *Platin-Schwarz-Karte*, *Goldene Hände*, *Quanten-Logistik*). Cashback (Basis 10 %, ausbaubar bis 20 % zzgl. Flash-Sale-Bonus) und Kronkorken greifen nahtlos ineinander – inklusive **100-%-Respec** und Langzeit-Progression bis zur **👑 Sub-30-Legende (`00:30.0`)**.
- **Aktive VIP-Flash-Sales, Logistik & Crew:** Regelmäßige **VIP-Flash-Sales** (`4×` Ausgabetempo & Extra-Cashback mit 3D-Lichtstrahl und Richtungs-Pfeil) belohnen schnelles Sprinten zu freigeschalteten Läden. Parallel skalierst du von Handarbeit über **EG-Fließbänder**, den **1.-Stock-Geld-Aufzug** und die **Vollautomatik ab Van** samt **Turbo-Rohrpost**, **Drohnen-Schwarm** und **Quanten-Logistik** bis zu deiner **Helfer-Crew** rund um **Thomas** (inkl. *Spezi-Koffein*, *Thomas’ Spezi-Hype* & *Profi-Crew* bis 12 Bots).
- **Geheime Hinterkammer, 5 Mall-Akten, 2. Ending & Trophäen-Buch (`[C]`):** Hinter dem durchlaufbaren *„Huebenthaler werden hier akzeptiert!“*-Poster im Erdgeschoss stehen die **Cashback-Slotmachine** (**max. 10 Spins pro Run**) und ein **Vertragspult**. Über EG & OG sind **5 leuchtende Mall-Akten** versteckt (je `+5 %` Ausgabetempo & `+3` Kronkorken), die das **geheime 2. Ending („Mall-Übernahme“)** freischalten. Das **Trophäen- & Sammel-Buch (`[C]`)** verfolgt Endings, Akten-Hinweise, Läden, Schein-Stufen und Meilensteine bis `100 %`.
- **Performante 3D-Engine:** `InstancedMesh`-Rendering für Cash-Partikel, Rolltreppenstufen, Truck-Paletten, Hand-Geldstapel & Förderband-Kisten, geteilte Charakter-Geometrien/-Materialien, Lazy-`UnrealBloomPass`, 0-%-GPU-Idle in Menüs & Hintergrund-Tabs sowie `three`-Vendor-Chunk-Splitting.
- **Sicherheit, Updates & 2-Wege-Feedback:** Gehärtete **Electron-Sandbox**, strenge Produktions-CSP, **2-Wege-Feedback im Spiel** (**„Meine Meldungen“** mit Ungelesen-Badge, Status, Support-Antworten & direkter Antwort-Box per zustandslosem `HMAC-SHA256`-Issue-Token über den Cloudflare-Worker-Proxy), signierter Savegame-Integritätsschutz, **In-App-Update-Hinweis** sowie SHA-gepinnte Release-Workflows mit `SHA256SUMS`.

## Steuerung

| Taste | Aktion |
| --- | --- |
| `W` `A` `S` `D` / Pfeiltasten | Laufen |
| `Shift` | Sprinten |
| Maus (Auto-Capturing / PointerLock) | Umsehen (Empfindlichkeit in den Einstellungen anpassbar) |
| `F` | Huebenthaler aufnehmen / ausgeben (entfällt mit *Geld-Staubsauger*), **Terminal**, **Slotmachine** oder **Kaufvertrag-Pult** öffnen |
| `Tab` oder `U` | Skilltree öffnen (am Terminal oder überall mit *Smartphone-Banking*) |
| `C` | **Trophäen- & Sammel-Buch** (Endings, Akten-Hinweise, Läden, Scheine & Meilensteine) |
| `Q` | **Turbo-Boost** (`6–10 s` lang `3×–4×` Kassier-Tempo) |
| `Leertaste` | Crash-Intro überspringen |
| `M` | Sound stumm / aktiv |
| `Esc` | Pause-Menü |

## Lokal entwickeln, testen & kompilieren

```bash
npm install
npm run dev             # Web-Entwicklungsserver starten
npm test                # Vitest-Tests für Balancing, Skilltree, Endlos-Modus, Worker & Sicherheit
npm run sync:tokens     # KI-Token-Statistik in src/creditsData.js aktualisieren
npm run build           # Web-Production-Build erstellen
npm run electron:start  # Desktop-App lokal starten
npm run dist:mac        # macOS Apple-Silicon .app & .dmg in release/ bauen
npm run install:mac     # macOS-App bauen, verifizieren & direkt nach /Applications installieren
```
