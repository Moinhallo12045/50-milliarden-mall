# 50-Milliarden-Mall (3D Incremental)

Ein First-Person 3D Incremental & Prestige-Runner-Spiel mit **Three.js**, **Vite** und **Electron** (Desktop-App für macOS, Windows & Linux sowie direkt im Browser spielbar). Ein Geldtransporter kracht direkt in den Eingang einer sonnendurchfluteten zweigeschossigen Luxus-Mall – gib **50.000.000.000 € (50 Mrd. €)** innerhalb eines einzigen Runs aus, bevor die Polizei eintrifft!

## Features (Version 2.0)

- **Sonnige 2-Etagen-Luxus-Mall mit gegenläufigen Rolltreppen:** Heller Tageshimmel mit Wolken, reflektierender Marmor-Boden (`RoomEnvironment`), Echtzeit-Schatten (`PCFSoftShadowMap`), selektives Bloom-Post-Processing, gegenläufige Rolltreppen (**rechts hoch**, **links runter** mit `+4,5 m/s` Boost / `-4,5 m/s` Gegenwind), physisches **3D-Upgrade-Terminal** am Van sowie dezente Easter-Eggs (goldene `UE`-Brunnen-Münze, Spezi-Pyramide & -Automaten, Spezi-Kästen und Monopoly-Geld-Poster).
- **7 detailreiche Läden mit Freischalt-Barrieren:** Vom *Kiosk & Süßigkeiten* (50 €/s) bis zum *Raumfahrt-Kiosk* (1 Mrd. €/s) mit dynamischen Barrieren, Higher-Poly 3D-Exponaten und schwebenden `+€`-Popups.
- **Interaktiver 2D-Hype-Skilltree & 100-%-Respec:** 10 permanente Upgrades über 4 vernetzte Skill-Äste (*Komfort & Zeit*, *Kasse & Gamba*, *Kraft & Active Skill*, *Automation & Crew*), inkl. **Geld-Staubsauger (Auto-[E])**, **Smartphone-Banking**, Vorher/Nachher-Inspektor und kostenlosem **100-%-Respec**.
- **Action & Eskalation („Gamba“-Drops & Turbo `[Q]`):** Goldene Bonus-Koffer am Transporter (10 Sek. **5× Ausgabetempo**) und aktive `[Q]`-Fähigkeit (6 Sek. **3× Kassier-Tempo**, `25 s` Cooldown – kombinierbar auf **15×**!).
- **Umbenennbare Mitläufer-Bots & „Thomas“-Gag:** Bis zu 12 autonome Bots mit schwebenden 3D-Nametags, frei editierbaren Namen im Pause-Menü und dem eingebauten **Thomas-Gag** (kurze Pausen mit Sprechblasen).
- **Automatisierung (Fließbänder & Geld-Aufzug):** Temporäres Run-Upgrade (`[4]`) baut sichtbare 3D-Fließbänder zu den Läden sowie einen gläsernen **Geld-Aufzug** zwischen den Rolltreppen in den 1. Stock inkl. Auto-Abladezone – dauerhaft skalierbar im Skilltree.
- **Inszenierung, Onboarding & Speedrun:** Überspringbare **Intro- & Outro-Cutscenes** (Transporter-Crash & 50-Mrd.-Raketenstart mit Geldregen), kompaktes **How-to-Play-Modal**, **Live-`€/s`-Anzeige** im HUD sowie **Personal Best (PB)** mit Sub-60-Speedrun-Anreiz (`< 01:00.0`).
- **Web-Audio & Desktop-Apps:** Komplett prozedurale Web-Audio-Sounds (inkl. Gamba-Jackpot, Turbo-Boost & Raketenstart) sowie native Downloads für macOS, Windows & Linux.

## Download (Desktop-App)

Fertige Downloads für **macOS (Apple Silicon & Intel)**, **Windows (x64 Installer & Portable)** und **Linux (AppImage & deb)** findest du unter [GitHub Releases](https://github.com/Moinhallo12045/50-milliarden-mall/releases).

## Steuerung

| Taste | Aktion |
| --- | --- |
| `W` `A` `S` `D` / Pfeiltasten | Laufen |
| `Shift` | Sprinten |
| Maus (PointerLock) | Umsehen |
| `E` | Bargeld aufnehmen / ausgeben (entfällt mit **Geld-Staubsauger**) oder **3D-Terminal** öffnen |
| `Tab` oder `U` | Run-Upgrades öffnen (am 3D-Terminal oder überall mit **Smartphone-Banking**) |
| `1` / `2` / `3` / `4` | Schnell-Kauf: Kapazität / Lauftempo / Kassier-Tempo / Fließbänder & Aufzug |
| `Q` | **Turbo-Boost** auslösen (`6 s` lang `3×` Kassier-Tempo, wenn freigeschaltet) |
| `Leertaste` | Intro- / Outro-Cutscene überspringen |
| `M` | Sound stumm / aktiv |
| `Esc` | Pause-Menü (inkl. Bot-Namen-Editor, How-to-Play & Grafik-Preset) |

## Lokal entwickeln, testen & kompilieren

```bash
npm install
npm run dev             # Web-Entwicklungsserver starten
npm test                # Vitest-Tests für Balancing, Skilltree & Spielzustand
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
├── main.js             # Three.js-Setup, Tageslicht-Bloom, Cutscenes, Game-Loop & Input
├── state.js            # Zentraler Spielzustand, Respec, Buffs, Bot-Namen & Save/Load
├── world.js            # Tageslicht-Mall, 3D-Terminal, Gamba-Koffer, 7 Läden & Raketenstart
├── automation.js       # 3D-Fließbänder (EG/OG) & gläserner Geld-Aufzug
├── characterRig.js     # Hierarchisches Higher-Poly Charakter-Rig (Hüft-/Knie-Animation)
├── npcs.js             # 7 Laden-Verkäufer, 14 Mall-Besucher & 2 Polizisten
├── bots.js             # Autonome Mitläufer-Bots mit 3D-Nametags & Thomas-Gag
├── player.js           # First-Person-Steuerung, Kollision & Geldstapel-Hand
├── economy.js          # Balancing, 2D-Skilltree-Graph, Gamba/Turbo-Buffs & Formatierung
├── audio.js            # Prozedurale Web-Audio-API-Sounds & Jingles
├── ui.js               # HUD, Live-€/s, 2D-Skilltree, How-to-Play, Bot-Editor & Cutscenes
└── style.css           # HUD-, Skilltree- & Modal-Styling
```
