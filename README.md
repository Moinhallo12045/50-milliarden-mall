# 50-Milliarden-Mall (3D Incremental)

Ein First-Person 3D Incremental & Prestige-Runner mit **Three.js**, **Vite** und **Electron** – **direkt im Browser spielbar** oder als native Desktop-App für macOS, Windows & Linux. Ein Geldtransporter kracht direkt von der Straße durch die Glasfront einer zweigeschossigen Luxus-Mall – gib **50.000.000.000 Huebenthaler (50 Mrd.)** innerhalb eines einzigen Runs aus, bevor die Polizei eintrifft!

## Direkt im Browser spielen & Downloads

- **Web-Version (GitHub Pages):** https://moinhallo12045.github.io/50-milliarden-mall/
- **Desktop-Apps (macOS Apple Silicon & Intel, Windows Setup & Portable, Linux AppImage & deb):** [GitHub Releases](https://github.com/Moinhallo12045/50-milliarden-mall/releases)

## Features

- **Banknoten-UI, 3-Slot-Multisave, scrollfreie Menüs & Geräte-Weiche:** Tannengrün-Anthrazit-/Messing-Gold-Design mit **3 getrennten Speicher-Slots** (globale Einstellungen bleiben über Slots & Wipes hinweg erhalten), Theme-Wahl (`Dunkel / Hell / System`), **FPS-Limit (`30 / 60 / Max`)**, Grafik-Modi (*Hoch / Leistung*), **Geräte-Weiche (`Auto / Desktop / Touch`)** für PC, Mac, Tablets & Smartphones (inkl. Querformat-Overlay & Touch-HUD), **Euro-Banknoten-Farben** für alle Schein-Stufen, Erst-Event-Erklär-Modals und dem **`ue`-Logo** als Huebenthaler-Symbol.
- **2-Etagen-Luxus-Mall, Crash-Intro & Polizei-Einsatz:** Tageslicht-Atrium mit 7 individuell gestalteten Markenschildern, mechanisch laufenden **Rolltreppen** mit abgedichteten Balustraden, Banktransporter mit präziser OBB-Hitbox und schrumpfendem 50-Mrd.-Geldberg, zersprungener Glasfront, animiertem Crash-Intro samt Glassplittern & Camera-Shake, Außenwelt sowie 2 Streifenwagen mit drehenden Rädern, Brems-Nicken, öffnenden Türen und 4 sprintenden Polizisten, die in den letzten 16 Sekunden in die Mall stürmen (inkl. kurzer, überspringbarer Zugriffs-Sequenz bei `00:00.0`; im **Endlos-Modus** nach dem 50-Mrd.-Sieg pausiert).
- **`ue`-Caps & `ue clothing`-Merch:** Mall-Besucher, Mitläufer-Bots und Laden-Verkäufer tragen schwarze `ue`-Caps und `ueclothing.de`-Streetwear-Drops.
- **Interaktiver 39-Knoten-Skilltree (Pan & Zoom, 4 Synergie-Brücken, Dual-Währung) & Speedrun-Endgame:** Am **Terminal** beim Eingang, im **Hauptmenü**, über *Smartphone-Banking* (`[U]`/`[Tab]`) sowie nach Run-Ende oder Sieg erkundest du per Ziehen, Mausrad-Zoom und Ast-Fokus 4 tiefe Zweige mit 4 bis 5 Stufen, 4 Ast-übergreifende **Synergie-Brücken** (*Magnet-Flash-Deal*, *Turbo-Kassensturm*, *Thomas’ Spezi-Hype*, *Express-Logistik*) und 4 Endgame-Meilensteine (*Mall-Phantom*, *Platin-Schwarz-Karte*, *Goldene Hände*, *Quanten-Logistik*). Cashback (Basis 10 %, ausbaubar bis 20 % zzgl. Flash-Sale-Bonus) ist jederzeit im Run einsetzbar, Kronkorken-Perks & **100-%-Respec** (inkl. Laden-Logistik) zwischen den Runs – bis zur **👑 Sub-30-Legende (`00:30.0`)**.
- **Aktive VIP-Flash-Sales, 3-Stufen-Laden-Logistik & Crew-Kontrolle:** Regelmäßige **VIP-Flash-Sales** (`4×` Ausgabetempo & Extra-Cashback mit 3D-Lichtstrahl und Richtungs-Pfeil) belohnen schnelles Sprinten zu freigeschalteten Läden. Im Terminal-Tab **Laden-Logistik** schaltest du für jeden der 7 Läden einzeln abgerundete Kurven-Fließbänder (**1. Band → 3D-Puffer ohne Kauf**), ausbaubare **Puffer**, **2. 3D-Kaufmaschine am Band-Ende** und **3. Vollautomatik ab Van** frei (je Lv. 1–5). Der Skilltree-Knoten **Crew-Kontrolle** schaltet zusätzlich den Terminal-Tab zur direkten Aufgaben- & Namensverwaltung für alle 12 Bots inkl. **Thomas** frei.
- **Geheime Hinterkammer, 5 lesbare Mall-Akten, 2. Ending & spoilerfreies Trophäen-Buch (`[C]`):** Hinter dem durchlaufbaren *„Huebenthaler werden hier akzeptiert!“*-Poster im Erdgeschoss stehen die **Cashback-Slotmachine** (**max. 10 Spins pro Run**) und ein **Vertragspult**. Über EG & OG sind **5 leuchtende Mall-Akten** versteckt (je `+5 %` Ausgabetempo & `+3` Kronkorken, beim Fund und jederzeit in `[C]` als Dokument lesbar), die das **geheime 2. Ending („Mall-Übernahme“)** freischalten. Das **Trophäen- & Sammel-Buch (`[C]`)** verfolgt Endings, Akten, Läden, Schein-Stufen und Meilensteine bis `100 %` – unentdeckte Geheimnisse bleiben spoilerfrei hinter `???`.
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
