# 50-Milliarden-Mall (3D Incremental)

Ein First-Person 3D Incremental & Prestige-Runner mit **Three.js**, **Vite** und **Electron** – **direkt im Browser spielbar** oder als native Desktop-App für macOS, Windows & Linux. Ein Geldtransporter kracht direkt von der Straße durch die Glasfront einer zweigeschossigen Luxus-Mall – gib **50.000.000.000 Huebenthaler (50 Mrd.)** innerhalb eines einzigen Runs aus, bevor die Polizei eintrifft!

## Direkt im Browser spielen & Downloads

- **Web-Version (GitHub Pages):** https://moinhallo12045.github.io/50-milliarden-mall/
- **Desktop-Apps (macOS Apple Silicon & Intel, Windows Setup & Portable, Linux AppImage & deb):** [GitHub Releases](https://github.com/Moinhallo12045/50-milliarden-mall/releases)

## Features

- **Banknoten-UI, 3-Slot-Multisave, scrollfreie Menüs & Geräte-Weiche:** Tannengrün-Anthrazit-/Messing-Gold-Design mit **3 getrennten Speicher-Slots** (globale Einstellungen bleiben über Slots & Wipes hinweg erhalten), Theme-Wahl (`Dunkel / Hell / System`), **FPS-Limit (`30 / 60 / Max`)**, Grafik-Modi (*Leistung / Hoch / Ultra*), **Geräte-Weiche (`Auto / Desktop / Touch`)** für PC, Mac, Tablets & Smartphones (inkl. Querformat-Overlay & Touch-HUD), **Euro-Banknoten-Farben** für alle Schein-Stufen, Erst-Event-Erklär-Modals und dem **`ue`-Logo** als Huebenthaler-Symbol.
- **2-Etagen-Luxus-Mall, Crash-Intro & Polizei-Einsatz:** Tageslicht-Atrium mit 7 individuell gestalteten Markenschildern, mechanisch laufenden **Rolltreppen** mit abgedichteten Balustraden, Banktransporter mit präziser OBB-Hitbox und schrumpfendem 50-Mrd.-Geldberg, zersprungener Glasfront, animiertem Crash-Intro samt Glassplittern & Camera-Shake, Außenwelt sowie 2 Streifenwagen mit drehenden Rädern, Brems-Nicken, öffnenden Türen und 4 sprintenden Polizisten, die in den letzten 16 Sekunden in die Mall stürmen (inkl. kurzer, überspringbarer Zugriffs-Sequenz bei `00:00.0`; im **Endlos-Modus** nach dem 50-Mrd.-Sieg pausiert).
- **`ue`-Caps & `ue clothing`-Merch:** Mall-Besucher, Mitläufer-Bots und Laden-Verkäufer tragen schwarze `ue`-Caps und `ueclothing.de`-Streetwear-Drops.
- **Interaktiver Skilltree (Pan & Zoom, Synergien, Dual-Währung) & Speedrun-Endgame:** Am **Terminal** beim Eingang, im **Hauptmenü**, mobil über *Smartphone-Banking* (`[U]`/`[Tab]`) sowie nach Run-Ende oder Sieg erkundest du per Ziehen, Mausrad-Zoom und Ast-Fokus 4 tiefe Zweige samt Ast-übergreifenden **Synergien** und Endgame-Meilensteinen. Cashback ist jederzeit im Run einsetzbar, Kronkorken-Perks & **100-%-Respec** zwischen den Runs.
- **Aktive Events, Laden-Logistik & Crew-Kontrolle:** Dynamische **VIP-Flash-Sales** und Events belohnen schnelles Sprinten zu den Läden. Im Terminal-Tab **Laden-Logistik** baust du jeden Laden Schritt für Schritt aus – von abgerundeten Fließbändern und Puffer-Stationen über automatische Kaufmaschinen bis hin zur Vollautomatik. Deine **Helfer-Crew** rund um **Thomas** lässt sich nach Freischaltung direkt im Terminal steuern.
- **Trophäen- & Sammel-Buch (`[C]`) & versteckte Geheimnisse:** Die Mall steckt voller kleiner Überraschungen, versteckter Entdeckungen und Meilensteine. Im **Trophäen- & Sammel-Buch (`[C]`)** siehst du deinen Fortschritt – alles Unentdeckte bleibt dabei komplett spoilerfrei.
- **Performante 3D-Engine:** `InstancedMesh`-Rendering für Cash-Partikel, Rolltreppenstufen, Truck-Paletten, Hand-Geldstapel & Förderband-Kisten, geteilte Charakter-Geometrien/-Materialien, Lazy-`UnrealBloomPass`, 0-%-GPU-Idle in Menüs & Hintergrund-Tabs sowie `three`-Vendor-Chunk-Splitting.
- **Sicherheit, Updates & 2-Wege-Feedback:** Gehärtete **Electron-Sandbox**, strenge Produktions-CSP, **2-Wege-Feedback im Spiel** (**„Meine Meldungen“** mit Ungelesen-Badge, Status, Support-Antworten & direkter Antwort-Box per zustandslosem `HMAC-SHA256`-Issue-Token über den Cloudflare-Worker-Proxy), signierter Savegame-Integritätsschutz, **In-App-Update-Hinweis** sowie SHA-gepinnte Release-Workflows mit `SHA256SUMS`.

## Steuerung

| Taste | Aktion |
| --- | --- |
| `W` `A` `S` `D` / Pfeiltasten | Laufen |
| `Shift` | Sprinten |
| Maus (Auto-Capturing / PointerLock) | Umsehen (Empfindlichkeit in den Einstellungen anpassbar) |
| `F` | Interagieren (Huebenthaler aufnehmen / ausgeben, **Terminal** & Objekte in der Mall nutzen) |
| `Tab` oder `U` | Skilltree öffnen (am Terminal oder überall mit *Smartphone-Banking*) |
| `C` | **Trophäen- & Sammel-Buch** (Fortschritt, Läden, Scheine & Meilensteine) |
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
