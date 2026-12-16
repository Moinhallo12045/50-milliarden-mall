# 50-Milliarden-Mall (3D Incremental)

Ein First-Person 3D Incremental & Prestige-Runner-Spiel mit **Three.js**, **Vite** und **Electron** – **direkt im Browser spielbar** oder als native Desktop-App für macOS, Windows & Linux. Ein Geldtransporter kracht direkt von der Straße durch die Glasfront einer zweigeschossigen Luxus-Mall – gib **50.000.000.000 Huebenthaler (50 Mrd.)** innerhalb eines einzigen Runs aus, bevor die Polizei eintrifft!

## Direkt im Browser spielen & Downloads

- **Web-Version (GitHub Pages):** https://moinhallo12045.github.io/50-milliarden-mall/
- **Desktop-Apps (macOS Apple Silicon & Intel, Windows Setup & Portable, Linux AppImage & deb):** [GitHub Releases](https://github.com/Moinhallo12045/50-milliarden-mall/releases)

## Features (Version 3.7)

- **Edler Banknoten-Darkmode + Theme-Wahl (`Dunkel / Hell / System`), barrierefreie Kontraste & gestaltete Desktop-Installer:** Handgemachtes Tannengrün-Anthrazit-/Messing-Gold-UI inkl. Loading Screen, vollwertigem Hauptmenü, **Credits mit echter KI-Token-Statistik**, **Einstellungen** (Lautstärke-Slider inkl. `0 %`, Maus-Empfindlichkeit, Theme, **FPS-Limit `30 / 60 / Max`**, Grafik-Modi *Hoch / Leistung* & Bot-Namen), schlankem HUD mit DOM-Caching, dem echten **`ue`-Logo** als Huebenthaler-Währungssymbol sowie passenden Banknoten-Installern für **macOS (`.dmg`)** und **Windows (`Setup.exe`)**.
- **Breitere 2-Etagen-Mall, hohler Van & kaputte Glasfront:** Ausbalanciertes Tageslicht, 7 individuell gestaltete Markenschilder, mechanisch laufende **3D-Rolltreppen** mit Sicherheits-Kammplatten, hohler Banktransporter mit sichtbarem 50-Mrd.-Geldberg, zersprungene Glasfront an der Einschlagsstelle, animiertes Crash-Intro mit Glassplittern & Camera-Shake, realistisches Draußen und Polizei, die erst in den letzten 16 Sekunden anrückt (im **echten Endlos-Modus** nach dem 50-Mrd.-Sieg dauerhaft pausiert).
- **Schwarze `ue`-Caps & `ue clothing`-Merch:** Alle Mall-Besucher, Mitläufer-Bots und Laden-Verkäufer tragen schwarze `ue`-Caps und authentische `ueclothing.de`-Streetwear-Drops (mit nahtlosem Hüft-/Knie-Rig).
- **Vereinheitlichter 2D-Skilltree (14 dauerhafte Knoten, Dual-Währung) & Langzeit-Endgame:** Im selben 2D-Skilltree (kontextsensitiv erreichbar aus dem **Hauptmenü**, am **3D-Terminal**, per *Smartphone-Banking* `[U]`/`[Tab]`, nach dem **Sieg** & bei **Run-Ende**) kaufst du die **5 Basis-Stats (`[1]`–`[5]`: Kapazität, Tempo, Kasse, Maschinen, Aufheben)** dauerhaft mit **10 %-Cashback** (inkl. **MAX-Kauf**) und **9 Perks, Multiplikatoren & Bots** (*Geld-Staubsauger (Auto-[F])*, *Smartphone-Banking*, *Polizei-Verzögerung*, *Schein-Größe*, *Goldkoffer (5×)*, *Turbo-Taste `[Q]` (3×)*, *Maschinen-Tempo*, *Maschinen-Kapazität*, *Thomas & Crew*) mit gezackten Sunset-Wellen-**Kronkorken** – plus **100-%-Respec** für beide Währungen. Kalibriert für mehrstündige Progression bis zur **👑 Sub-30-Legende (`00:30.0`)** ohne 0,01-s-Instant-Win.
- **4-Stufen-Automatisierung:** Handarbeit → Helfer-Bots (Bot #1 ist fest **Thomas** mit Spezi-Pausen!) → Teilautomatik (Lv. 1 EG-Fließbänder mit Einwurf, Lv. 2 gläserner 1.-Stock-Geld-Aufzug) → ab Lv. 3 **Vollautomatik-Rohrpost & 6 fliegende 3D-Geld-Drohnen** (mit 2,0-s-/1,0-s-Ramp-up).
- **Geheime Hinterkammer & Slotmachine:** Versteckt hinter dem durchlaufbaren *„Huebenthaler werden hier akzeptiert!“*-Poster im Erdgeschoss – nur mit dauerhaftem Cashback spielbar (**max. 10 Spins pro Run**), spannende Varianz bei langfristig positiver Auszahlungsquote (`> 130 %`) + gedeckelten Bonus-Kronkorken.
- **High-Efficiency 3D-Engine (`v3.4` + `v3.7`):** `InstancedMesh`-Rendering für Cash-Partikel, Rolltreppenstufen, Truck-Paletten, Hand-Geldstapel & Förderband-Kisten, geteilte Charakter-Geometrien/-Materialien, 0 Shader-Recompiles bei 16 s, Lazy-`UnrealBloomPass` (0 Bloom-VRAM in *Leistung*), 0-%-GPU-Idle in Menüs & Hintergrund-Tabs sowie `three`-Vendor-Chunk-Splitting für schnelles Web-Caching.
- **Sicherheit, Updates & Feedback:** Aktuelle **Electron-45-Sandbox** (ohne Prod-DevTools/Dev-URL, enge `file://`-Navigations- & IPC-Sender-Prüfung, Main-Process-Feedback-IPC), strenge Produktions-CSP, **Cloudflare-Worker-Feedback-Proxy** mit nativem `[[ratelimits]]`-Binding, Streaming-Byte-Limit & serverseitigem Markdown-Sanitizing (`@mention`- & Bild-Schutz), signierter Savegame-Integritätsschutz, **In-App-Update-Hinweis** im Hauptmenü sowie SHA-gepinnte Release-Workflows mit `SHA256SUMS`.

## Steuerung

| Taste | Aktion |
| --- | --- |
| `W` `A` `S` `D` / Pfeiltasten | Laufen |
| `Shift` | Sprinten |
| Maus (Auto-Capturing / PointerLock) | Umsehen (Empfindlichkeit in den Einstellungen anpassbar) |
| `F` | Huebenthaler aufnehmen / ausgeben (entfällt mit *Geld-Staubsauger*), **3D-Terminal** oder **geheime Slotmachine** öffnen |
| `Tab` oder `U` | Vereinheitlichten 2D-Skilltree öffnen (am 3D-Terminal oder überall mit *Smartphone-Banking*) |
| `1`–`5` | Dauerhafter Schnell-Kauf (Cashback): Kapazität / Lauftempo / Kassier-Tempo / Maschinen / Aufhebe-Tempo |
| `Q` | **Turbo-Boost** (`6 s` lang `3×` Kassier-Tempo) |
| `Leertaste` | Crash-Intro überspringen |
| `M` | Sound stumm / aktiv |
| `Esc` | Pause-Menü |

## Lokal entwickeln, testen & kompilieren

```bash
npm install
npm run dev             # Web-Entwicklungsserver starten
npm test                # Vitest-Tests für Balancing, Skilltree, Endlos-Modus, Worker & Sicherheit
npm run sync:tokens       # Lokale KI-Token-Statistik in src/creditsData.js aktualisieren
npm run build             # Web-Production-Build erstellen (inkl. strict Prod-CSP & Vendor-Chunks)
npm run electron:start  # Desktop-App lokal starten
npm run dist:mac        # macOS Apple-Silicon .app & .dmg in release/ bauen
npm run install:mac     # macOS-App bauen, atomar verifizieren & direkt nach /Applications installieren
```
