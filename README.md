# 50-Milliarden-Mall (3D Incremental)

Ein First-Person 3D Incremental & Prestige-Runner-Spiel mit **Three.js**, **Vite** und **Electron** (Desktop-App für macOS, Windows & Linux sowie direkt im Browser spielbar). Ein Geldtransporter kracht direkt in den Eingang einer zweigeschossigen Luxus-Mall – gib **50.000.000.000 € (50 Mrd. €)** innerhalb eines einzigen Runs aus, bevor die Polizei eintrifft!

## Features

- **2-Etagen-Luxus-Mall mit gegenläufigen Rolltreppen:** Reflektierender Marmor-Boden (`RoomEnvironment`), Echtzeit-Schatten (`PCFSoftShadowMap`), selektives Bloom-Post-Processing, gewölbte Deckenbögen, Atrium-Kronleuchter, gegenläufige Rolltreppen (**rechts hoch**, **links runter** mit `+4,5 m/s` Boost / `-4,5 m/s` Gegenwind), Polizei-Streifenwagen vor dem Eingang sowie dezente Easter-Eggs (goldene `UE`-Brunnen-Münze, Spezi-Pyramide & -Automaten, Spezi-Kästen und Monopoly-Geld-Poster).
- **7 detailreiche Läden mit Freischalt-Barrieren:** Vom *Kiosk & Süßigkeiten* (50 €/s) bis zum *Raumfahrt-Kiosk* (1 Mrd. €/s) mit dynamischen Barrieren, 3D-Exponaten und schwebenden `+€`-Popups.
- **Lebendige Mall-NPCs:** 7 thematisch gestaltete Laden-Verkäufer (jubeln bei jedem Kauf), 14 bummelnde Mall-Besucher auf EG & OG mit Einkaufstüten und Sprechblasen-Reaktionen sowie 2 Polizisten an der Absperrung.
- **Automatisierung (Fließbänder & Geld-Aufzug):** Temporäres Run-Upgrade (`[4]`) baut sichtbare 3D-Fließbänder zu den Läden sowie einen gläsernen **Geld-Aufzug** zwischen den Rolltreppen in den 1. Stock inkl. Auto-Abladezone – dauerhaft skalierbar per Prestige-Upgrades für **Tempo** und **Kapazität**.
- **Timer, Run- & Prestige-Upgrades:** `150 Sek. (2:30 Min.)` Basis-Timer (`+25 Sek.` pro `Polizei-Verzögerung`-Level), 20 % Cashback für temporäre Upgrades (`Tragekapazität`, `Lauftempo`, `Kassier-Tempo`, `Fließbänder & Aufzug`) und Hype (`floor(sqrt(Umsatz / 1.000))`) für 6 permanente Prestige-Upgrades inkl. bis zu 12 autonomen **Mitläufer-Bots**.
- **Game Feel & Web-Audio:** Wachsender 3D-Geldstapel in der First-Person-Hand, fliegende Geldschein-Partikel, umschaltbare Grafik-Qualität (`Hoch` / `Leistung`) und komplett prozedurale Web-Audio-Sounds.
- **Sieg & Endlos-Modus:** Sieg-Screen bei 50 Mrd. € in einem Run mit Option zum Endlos-Weiterspielen oder Prestige.

## Download (Desktop-App)

Fertige Downloads für **macOS (Apple Silicon & Intel)**, **Windows (x64 Installer & Portable)** und **Linux (AppImage & deb)** findest du unter [GitHub Releases](https://github.com/Moinhallo12045/50-milliarden-mall/releases).

## Steuerung

| Taste | Aktion |
| --- | --- |
| `W` `A` `S` `D` / Pfeiltasten | Laufen |
| `Shift` | Sprinten |
| Maus (PointerLock) | Umsehen |
| `E` gedrückt halten | Bargeld am Transporter aufnehmen / im Laden ausgeben |
| `Tab` oder `U` | Run-Upgrade-Menü öffnen & schließen (Timer pausiert) |
| `1` / `2` / `3` | Schnell-Kauf für Kapazität / Lauftempo / Kassier-Tempo |
| `M` | Sound stumm / aktiv |
| `Esc` | Pause-Menü (inkl. Grafik-Preset-Umschalter) |

## Lokal entwickeln, testen & kompilieren

```bash
npm install
npm run dev             # Web-Entwicklungsserver starten
npm test                # Vitest-Tests für Balancing & Spielzustand
npm run build           # Web-Production-Build erstellen
npm run electron:start  # Desktop-App lokal im Electron-Fenster starten
npm run dist:mac        # macOS Apple-Silicon .app & .dmg in release/ bauen
```

## Projektstruktur

```text
electron/
├── main.cjs            # Electron Hauptprozess, Fenster & Menü
└── preload.cjs         # Sichere Preload-Bridge
src/
├── main.js             # Three.js-Setup, Bloom/Schatten, Game-Loop & Input
├── state.js            # Zentraler Spielzustand, Save/Load (localStorage)
├── world.js            # 2-Etagen-Mall, Rampen, Transporter, 7 Läden & Partikel
├── npcs.js             # 7 Laden-Verkäufer, 14 Mall-Besucher & 2 Polizisten
├── bots.js             # Autonome 2-Etagen-Mitläufer-Bots
├── player.js           # First-Person-Steuerung, Kollision & Geldstapel-Hand
├── economy.js          # Balancing-Formeln, Upgrades, Hype & Formatierung
├── audio.js            # Prozedurale Web-Audio-API-Sounds
├── ui.js               # HUD, +€-Popups, Run-Upgrades, Prestige- & Sieg-Screen
└── style.css           # HUD- & Modal-Styling
```
