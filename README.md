# 50-Milliarden-Mall (3D Incremental)

Ein First-Person 3D Incremental & Prestige-Runner-Spiel mit **Three.js**, **Vite** und **Electron** – **direkt im Browser spielbar** oder als native Desktop-App für macOS, Windows & Linux. Ein Geldtransporter kracht direkt von der Straße durch die Glasfront einer zweigeschossigen Luxus-Mall – gib **50.000.000.000 Huebenthaler (50 Mrd.)** innerhalb eines einzigen Runs aus, bevor die Polizei eintrifft!

## Direkt im Browser spielen & Downloads

- **Web-Version (GitHub Pages):** https://moinhallo12045.github.io/50-milliarden-mall/
- **Desktop-Apps (macOS Apple Silicon & Intel, Windows Setup & Portable, Linux AppImage & deb):** [GitHub Releases](https://github.com/Moinhallo12045/50-milliarden-mall/releases)

## Features (Version 3.4)

- **Edler Banknoten-Darkmode + Theme-Wahl (`Dunkel / Hell / System`), Performance-Optionen & gestaltete Desktop-Installer:** Handgemachtes Tannengrün-Anthrazit-/Messing-Gold-UI inkl. Loading Screen, vollwertigem Hauptmenü, **Credits mit echter KI-Token-Statistik**, **Einstellungen** (Lautstärke-Slider, Maus-Empfindlichkeit, Theme, **FPS-Limit `30 / 60 / Max`**, optimierte Grafik-Modi & Bot-Namen), schlankem HUD mit DOM-Caching, dem echten **`ue`-Logo** als Huebenthaler-Währungssymbol sowie passenden Banknoten-Darkmode-Installern für **macOS (`.dmg`)** und **Windows (`Setup.exe`)**.
- **Breitere 2-Etagen-Mall, hohler Van & kaputte Glasfront:** Ausbalanciertes Tageslicht, 7 individuell gestaltete Markenschilder, echte mechanisch laufende **3D-Rolltreppen** mit Sicherheits-Kammplatten, hohler beleuchteter Banktransporter mit sichtbarem 50-Mrd.-Geldberg, zersprungene Glasfront an der Einschlagsstelle, animiertes Crash-Intro mit Glassplittern & Camera-Shake, realistisches Draußen und Polizei, die erst in den letzten 16 Sekunden anrückt.
- **Schwarze `ue`-Caps & `ue clothing`-Merch:** Alle Mall-Besucher, Mitläufer-Bots und Laden-Verkäufer tragen schwarze `ue`-Caps und authentische `ueclothing.de`-Streetwear-Drops (mit nahtlosem Hüft-/Knie-Rig).
- **2D-Kronkorken-Skilltree (14 Knoten):** Gezackte Sunset-Wellen-Kronkorken als Prestige-Währung, **Start-Level für alle 5 Run-Upgrades**, *Geld-Staubsauger (Auto-[F])*, *Smartphone-Banking*, *Goldkoffer (5×)*, *Turbo-Taste `[Q]` (3×)* und **„↺ Skilltree zurücksetzen“** (100 % Erstattung).
- **4-Stufen-Automatisierung (Selbstkauf bei Run-Upgrades):** Handarbeit → Helfer-Bots (Bot #1 ist fest **Thomas** mit Spezi-Pausen!) → EG-Fließbänder & gläserner 1.-Stock-Geld-Aufzug → **Vollautomatik-Rohrpost & 6 fliegende 3D-Geld-Drohnen**.
- **Geheime Hinterkammer & Slotmachine:** Versteckt hinter dem durchlaufbaren *„Huebenthaler werden hier akzeptiert!“*-Poster im Erdgeschoss – nur mit Cashback spielbar, spannende Varianz bei langfristig positiver Auszahlungsquote (`> 130 %`) + Bonus-Kronkorken.
- **QoL, Updates, Feedback & Sicherheit:** **MAX-Kauf** im Upgrade-Terminal, **Event-Richtungs-Pfeil** im HUD, **Auto-Pause** bei Tab-Wechsel, stabilisiertes PointerLock, **In-App-Update-Hinweis** im Hauptmenü (GitHub-Release-Check für alle Plattformen), **In-Game-Feedback- & GitHub-Issue-Webhook-Modal** (Hybrid: sicherer Cloudflare-Worker-Proxy in `worker/` + automatischer GitHub-Prefill-Fallback), automatischer **Token-Sync** (`npm run sync:tokens`), Electron-Sandbox/CSP/XSS-Schutz & Savegame-Integritätsschutz.

## Steuerung

| Taste | Aktion |
| --- | --- |
| `W` `A` `S` `D` / Pfeiltasten | Laufen |
| `Shift` | Sprinten |
| Maus (PointerLock) | Umsehen (Empfindlichkeit in den Einstellungen anpassbar) |
| `F` | Huebenthaler aufnehmen / ausgeben (entfällt mit *Geld-Staubsauger*), **3D-Terminal** oder **geheime Slotmachine** öffnen |
| `Tab` oder `U` | Run-Upgrades öffnen (am 3D-Terminal oder überall mit *Smartphone-Banking*) |
| `1`–`5` | Schnell-Kauf: Kapazität / Lauftempo / Kassier-Tempo / Maschinen / Aufhebe-Tempo |
| `Q` | **Turbo-Boost** (`6 s` lang `3×` Kassier-Tempo) |
| `Leertaste` | Crash-Intro überspringen |
| `M` | Sound stumm / aktiv |
| `Esc` | Pause-Menü |

## Lokal entwickeln, testen & kompilieren

```bash
npm install
npm run dev             # Web-Entwicklungsserver starten
npm test                # Vitest-Tests für Balancing, Skilltree, Slotmachine & Sicherheit
npm run sync:tokens       # Lokale KI-Token-Statistik in src/creditsData.js aktualisieren
npm run build             # Web-Production-Build erstellen (inkl. automatischem Token-Sync)
npm run electron:start  # Desktop-App lokal starten
npm run dist:mac        # macOS Apple-Silicon .app & .dmg in release/ bauen
npm run install:mac     # macOS-App bauen, verifizieren & direkt nach /Applications installieren
```
