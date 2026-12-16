# Game Design Document: 50-Milliarden-Mall (3D Incremental)

## 1. Übersicht & Ziel

- **Genre:** First-Person 3D Incremental / Prestige-Runner.
- **Prämisse:** Ein Geldtransporter kracht direkt von der Straße durch die Glasfront einer Luxus-Mall. Du musst **50.000.000.000 Huebenthaler (50 Mrd.)** ausgeben, bevor die Polizei eintrifft.
- **Siegbedingung:** 50 Mrd. Huebenthaler innerhalb eines einzigen Runs ausgeben (anschließend optionaler **Endlos-Modus** ohne Polizei-Limit sowie Speedrun-Ziele **Sub-60s** und **👑 Sub-30s**).
- **Tech-Stack:** Browser-basiert mit Three.js (3D-Rendering), Vite + ES-Modules, HTML/CSS für HUD & Menüs, `localStorage` (mit Integritäts-Signatur) für Savegames, Web Audio API für Sounds, Vitest für Tests und Electron für Desktop-Builds.

## 2. Core Loop

1. **Start:** Nach dem überspringbaren Crash-Intro spawnt der Spieler am Mall-Eingang mit Blick auf Geldtransporter (links), Upgrade-Terminal (rechts), Kiosk und Rolltreppen. Der Polizei-Timer startet (Basis: `150 s` / `2:30 Min.`).
2. **Aufnehmen:** Am Transporter `[F]` gedrückt halten (oder automatisch mit *Geld-Staubsauger*), um Huebenthaler gemäß Aufhebe-Tempo bis zur maximalen Tragekapazität aufzunehmen.
3. **Ausgeben:** Zu einem freigeschalteten Laden laufen (EG oder über die rechte Hoch-Rolltreppe ins OG) und in der Kaufzone `[F]` halten (oder per Band-Einwurf / Geld-Aufzug abladen).
4. **Upgraden:** Am **Terminal** neben dem Transporter (oder überall mit *Smartphone-Banking* über `[Tab]`/`[U]` bzw. `[1]`–`[5]`) den **Skilltree** öffnen und Cashback sowie Kronkorken investieren.
5. **Run-Ende (Timer = 0):** In den letzten 16 Sekunden rückt die Polizei an; bei `00:00.0` ertönt die Sirene und die Run-Abrechnung öffnet sich.
6. **Prestige:** Der Run-Umsatz wird in **Kronkorken** umgewandelt; im Skilltree werden Perks, Multiplikatoren und Bots freigeschaltet, bevor der nächste Run startet.

## 3. Mathematik & Balancing

### Prestige-Währung (Kronkorken)

- Formel pro Run: `Kronkorken = floor(sqrt(Ausgegebenes Geld im Run / 1.000))`
- Beispiele: `1.000` = `1` KK | `10.000` = `3` KK | `1.000.000` = `31` KK | `1 Mrd.` = `1.000` KK | `50 Mrd.` = `7.071` KK.

### Upgrade-Kostenformel

- `Kosten(Level) = round(Basis * Faktor^Level)`

### Skilltree – Cashback-Basis-Upgrades (10 % Cashback auf alle Ausgaben)

| Hotkey | Upgrade | Effekt pro Level | Basis-Kosten | Faktor | Max-Level |
| --- | --- | --- | --- | --- | --- |
| `1` | Tragekapazität | +38 % Kapazität (Start: 500) | 50 | 2,2 | 30 |
| `2` | Lauftempo | +12 % Speed (Start: 6 m/s) | 180 | 2,25 | 20 |
| `3` | Kassier-Tempo | +20 % Ausgabetempo (bis ×6,0) | 250 | 2,35 | 25 |
| `4` | Maschinen & Logistik | Lv. 1 EG-Bänder • Lv. 2 + 1.-OG-Aufzug • Lv. 3+ Vollautomatik ab Van | 1.200 | 4,8 | 12 |
| `5` | Aufhebe-Tempo | +42 % Aufhebe-Rate (Start: 260/s) | 140 | 2,2 | 30 |

### Skilltree – Kronkorken-Perks & Crew

| Ast | Upgrade | Effekt | Basis-Kosten | Faktor | Max-Level |
| --- | --- | --- | --- | --- | --- |
| Komfort & Tempo | Geld-Staubsauger | Automatisches Aufnehmen & Ausgeben | 2 KK | 1,0 | 1 |
| Komfort & Tempo | Smartphone-Banking | Skilltree & `[1]`–`[5]` von überall nutzbar | 4 KK | 1,0 | 1 |
| Komfort & Tempo | Polizei-Verzögerung | +25 Sekunden Timer pro Level | 3 KK | 1,85 | 12 |
| Kasse & Bonus | Schein-Größe | Geldwert pro Trage-Slot & Aufhebe-Rate ×2 | 5 KK | 2,5 | 16 |
| Kasse & Bonus | Goldkoffer | Alle 20–30 s Bonus-Koffer am Van (10 s 5× Tempo) | 6 KK | 1,0 | 1 |
| Kraft & Turbo | Turbo-Taste `[Q]` | 6 s lang 3× Kassier-Tempo (25 s Cooldown) | 7 KK | 1,0 | 1 |
| Automation & Crew | Maschinen-Tempo | +15 % Tempo für Bänder, Aufzug & Drohnen | 8 KK | 2,05 | 15 |
| Automation & Crew | Maschinen-Kapazität | +22 % Förder-Kapazität für Logistik | 12 KK | 2,2 | 15 |
| Automation & Crew | Mitläufer (Bots) | +1 NPC-Helfer (angeführt von Thomas) | 10 KK | 2,45 | 12 |

### Geheime Slotmachine

- Versteckt hinter dem durchlaufbaren Huebenthaler-Poster im Erdgeschoss.
- Spielbar mit Cashback (`max. 10 Spins pro Run`), ausgewogene Mischung aus Nieten, Treffern und Jackpots inklusive Bonus-Kronkorken.

## 4. Mall-Struktur & Laden-Progression

Die Mall besteht aus 2 Etagen (EG + OG), verbunden über zwei gegenläufige Rolltreppen (rechts hoch, links runter) und einen zentralen Geld-Aufzug. Läden schalten sich automatisch bei Erreichen der jeweiligen Run-Umsatzschwelle frei.

| Tier | Etage | Laden-Name | Ausgaben / Sekunde (Basis) | Freischaltung (Run-Umsatz) | Farbe / Optik |
| --- | --- | --- | --- | --- | --- |
| 1 | EG | Kiosk & Süßigkeiten | 40 | 0 (Start) | Hellblau |
| 2 | EG | Sneaker-Store | 280 | 2.000 | Orange |
| 3 | EG | Elektronik-Markt | 2.200 | 25.000 | Blau |
| 4 | EG | Gucci-Boutique | 20.000 | 300.000 | Gold / Schwarz |
| 5 | OG | Supersportwagen-Showroom | 360.000 | 5.000.000 | Rot |
| 6 | OG | Privatinsel-Makler | 14.000.000 | 250.000.000 | Türkis |
| 7 | OG | Raumfahrt-Kiosk | 185.000.000 | 5.000.000.000 | Lila / Neon |

## 5. Steuerung, UI & Game Feel

- **Steuerung:** `WASD` (Laufen), Maus via PointerLock (Umsehen), `Shift` (Sprint), `F` (Interagieren), `Tab` oder `U` (Skilltree), `1`–`5` (Schnell-Kauf), `Q` (Turbo), `Leertaste` (Intro überspringen), `M` (Audio stumm), `Esc` (Pause).
- **HUD:** Polizei-Timer, 50-Mrd.-Fortschritt & Event-Pfeil oben Mitte, Run-Status & Live-Rate oben links, Terminal-/Banking-Status & Schnell-Kauf oben rechts, Bargeld/Kapazität unten links, `[Q]`-Turbo unten Mitte, Cashback & Kronkorken unten rechts.
- **Feedback:** Wachsender Huebenthaler-Geldstapel mit `ue`-Logo in der First-Person-Hand, fliegende Schein-Partikel, schwebende Umsatz-Popups, NPC-Reaktionen, Thomas-Pausen und Web-Audio-API-Sounds.
