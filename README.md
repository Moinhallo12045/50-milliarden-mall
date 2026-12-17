# 50-Milliarden-Mall (3D Incremental)

Ein First-Person 3D Incremental & Prestige-Runner mit **Three.js**, **Vite** und **Electron** – **direkt im Browser spielbar** oder als native Desktop-App für macOS, Windows & Linux. Ein Geldtransporter kracht direkt von der Straße durch die Glasfront einer zweigeschossigen Luxus-Mall – gib **50.000.000.000 Huebenthaler (50 Mrd.)** innerhalb eines einzigen Runs aus, bevor die Polizei eintrifft!

## Direkt im Browser spielen & Downloads

- **Web-Version (GitHub Pages):** https://moinhallo12045.github.io/50-milliarden-mall/
- **Desktop-Apps (macOS Apple Silicon & Intel, Windows Setup & Portable, Linux AppImage & deb):** [GitHub Releases](https://github.com/Moinhallo12045/50-milliarden-mall/releases)

## Features

- **Banknoten-UI & Theme-Wahl (`Dunkel / Hell / System`):** Stilvolles Tannengrün-Anthrazit-/Messing-Gold-Design mit Loading Screen, Hauptmenü, **Credits & Token-Statistik**, **Einstellungen** (Lautstärke, Maus-Empfindlichkeit, Theme, **FPS-Limit `30 / 60 / Max`**, Grafik-Modi *Hoch / Leistung* & Crew-Namen), schlankem HUD, dem **`ue`-Logo** als Huebenthaler-Währungssymbol sowie gestalteten Desktop-Installern für **macOS (`.dmg`)** und **Windows (`Setup.exe`)**.
- **2-Etagen-Luxus-Mall, Crash-Intro & Polizei-Einsatz:** Tageslicht-Atrium mit 7 individuell gestalteten Markenschildern, mechanisch laufenden **Rolltreppen** mit Sicherheits-Kammplatten, Banktransporter mit schrumpfendem 50-Mrd.-Geldberg, zersprungener Glasfront, animiertem Crash-Intro samt Glassplittern & Camera-Shake, Außenwelt sowie 2 Streifenwagen mit drehenden Rädern, Brems-Nicken, öffnenden Türen und 4 sprintenden Polizisten, die in den letzten 16 Sekunden in die Mall stürmen (inkl. kurzer, überspringbarer Zugriffs-Sequenz bei `00:00.0`; im **Endlos-Modus** nach dem 50-Mrd.-Sieg pausiert).
- **`ue`-Caps & `ue clothing`-Merch:** Mall-Besucher, Mitläufer-Bots und Laden-Verkäufer tragen schwarze `ue`-Caps und `ueclothing.de`-Streetwear-Drops.
- **Skilltree (14 Knoten, Dual-Währung) & Speedrun-Endgame:** Am **Terminal** beim Eingang, im **Hauptmenü**, über *Smartphone-Banking* (`[U]`/`[Tab]`) sowie nach Run-Ende oder Sieg investierst du **10 %-Cashback** in die **5 Basis-Stats (`[1]`–`[5]`: Kapazität, Lauftempo, Kassier-Tempo, Maschinen, Aufhebe-Tempo inkl. MAX-Kauf)** und **Kronkorken** in **9 Perks, Multiplikatoren & Bots** (*Geld-Staubsauger*, *Smartphone-Banking*, *Polizei-Verzögerung*, *Schein-Größe*, *Goldkoffer (5×)*, *Turbo-Taste `[Q]` (3×)*, *Maschinen-Tempo*, *Maschinen-Kapazität*, *Thomas & Crew*) – inklusive **100-%-Respec** und Langzeit-Progression bis zur **👑 Sub-30-Legende (`00:30.0`)**.
- **Logistik & Automatisierung:** Von Handarbeit über **Helfer-Bots** (angeführt von **Thomas** samt Spezi-Pausen) sowie **EG-Fließbänder** (Lv. 1) und den **1.-Stock-Geld-Aufzug** (Lv. 2) bis zur **Vollautomatik** ab Lv. 3 mit Rohrpost & 6 fliegenden Geld-Drohnen.
- **Geheime Hinterkammer & Slotmachine:** Versteckt hinter dem durchlaufbaren *„Huebenthaler werden hier akzeptiert!“*-Poster im Erdgeschoss – mit Cashback spielbar (**max. 10 Spins pro Run**) und Chance auf hohe Cashback-Gewinne sowie Bonus-Kronkorken.
- **Performante 3D-Engine:** `InstancedMesh`-Rendering für Cash-Partikel, Rolltreppenstufen, Truck-Paletten, Hand-Geldstapel & Förderband-Kisten, geteilte Charakter-Geometrien/-Materialien, Lazy-`UnrealBloomPass`, 0-%-GPU-Idle in Menüs & Hintergrund-Tabs sowie `three`-Vendor-Chunk-Splitting.
- **Sicherheit, Updates & 2-Wege-Feedback:** Gehärtete **Electron-Sandbox**, strenge Produktions-CSP, **2-Wege-Feedback im Spiel** (**„Meine Meldungen“** mit Ungelesen-Badge, Status, Support-Antworten & direkter Antwort-Box per zustandslosem `HMAC-SHA256`-Issue-Token über den Cloudflare-Worker-Proxy), signierter Savegame-Integritätsschutz, **In-App-Update-Hinweis** sowie SHA-gepinnte Release-Workflows mit `SHA256SUMS`.

## Steuerung

| Taste | Aktion |
| --- | --- |
| `W` `A` `S` `D` / Pfeiltasten | Laufen |
| `Shift` | Sprinten |
| Maus (Auto-Capturing / PointerLock) | Umsehen (Empfindlichkeit in den Einstellungen anpassbar) |
| `F` | Huebenthaler aufnehmen / ausgeben (entfällt mit *Geld-Staubsauger*), **Terminal** oder **geheime Slotmachine** öffnen |
| `Tab` oder `U` | Skilltree öffnen (am Terminal oder überall mit *Smartphone-Banking*) |
| `1`–`5` | Schnell-Kauf (Cashback): Kapazität / Lauftempo / Kassier-Tempo / Maschinen / Aufhebe-Tempo |
| `Q` | **Turbo-Boost** (`6 s` lang `3×` Kassier-Tempo) |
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
