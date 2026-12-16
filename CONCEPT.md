# Game Design Document: 50-Milliarden-Mall (3D Incremental)

> **Historischer Stand (`v1.0`-Ursprungskonzept):** Dieses Dokument bewahrt das anfängliche Start-Briefing (damals noch mit `€`, `[E]`, `Hype` und temporären 20-%-Run-Upgrades). Die aktuelle Spielfassung (**v3.7** – mit Huebenthalern/`ue`-Logo, `[F]`, Kronkorken, dauerhaftem 10-%-Cashback im vereinheitlichten 2D-Skilltree, 4-Stufen-Automatisierung, geheimer Slotmachine und Sub-30s-Endgame) ist in [README.md](./README.md) und [CHANGELOG.md](./CHANGELOG.md) dokumentiert.

## 1. Übersicht & Ziel

- **Genre:** First-Person 3D Incremental / Prestige-Runner.
- **Prämisse:** Ein Geldtransporter verunglückt direkt vor einer Mall. Du musst 50.000.000.000 € (50 Mrd. €) ausgeben, bevor die Polizei eintrifft.
- **Siegbedingung:** 50 Mrd. € innerhalb eines einzigen Runs ausgeben (mit anschließendem optionalem Endlos-Modus).
- **Tech-Stack:** Browser-basiert mit Three.js (3D-Rendering), Vite + ES-Modules, HTML/CSS für HUD & Menüs, `localStorage` für Savegames, Vitest für Logik-/Balancing-Tests. Keine externen 3D-Assets nötig (Low-Poly-Geometrien mit Canvas-Schildern und Web-Audio-API-Sounds).

## 2. Core Loop

1. **Start:** Spieler spawnt am Geldtransporter (Mall-Eingang). Polizei-Timer startet (Basis: 150 Sekunden / 2:30 Min.).
2. **Aufnehmen:** Am Transporter `E` gedrückt halten, um Bargeld bis zur maximalen Tragekapazität aufzunehmen.
3. **Ausgeben:** Zu einem freigeschalteten Laden laufen (EG oder über die Rampen ins OG) und in der Kaufzone `E` gedrückt halten. Geld fließt gemäß Kauf-Tempo aus dem Inventar in den Laden.
4. **Upgraden:** Über ein schnelles Overlay (`Tab` oder `U`) oder Schnell-Tasten (`1`–`3`) temporäre Run-Upgrades mit Cashback kaufen.
5. **Run-Ende (Timer = 0):** Sirenen-Sound, Bildschirm friert ein, Prestige-Auswertung erscheint.
6. **Prestige:** Das im Run ausgegebene Geld wird in Hype-Punkte (permanente Währung) umgewandelt. Spieler kauft permanente Upgrades und startet Run +1.

## 3. Mathematik & Balancing

### Prestige-Währung (Hype)

- Formel pro Run: `Hype = floor(sqrt(Ausgegebenes Geld im Run / 1.000))`
- Beispiele: 10.000 € = 3 Hype | 1.000.000 € = 31 Hype | 1 Mrd. € = 1.000 Hype | 50 Mrd. € = 7.071 Hype.

### Upgrade-Kostenformel

- `Kosten(Level) = round(Basis * Faktor^Level)`

### Temporäre Run-Upgrades (Bezahlt mit Cashback = 20 % des ausgegebenen Geldes)

| Upgrade | Effekt pro Level | Basis-Kosten | Faktor |
| --- | --- | --- | --- |
| Tragekapazität | +50 % Kapazität (Start: 500 €) | 100 € | 1,6 |
| Lauftempo | +15 % Speed (Start: 6 m/s) | 150 € | 1,8 |
| Kassier-Tempo | +25 % Ausgaben/Sek. | 200 € | 1,7 |

### Permanente Prestige-Upgrades (Bezahlt mit Hype)

| Upgrade | Effekt pro Level | Basis-Kosten | Faktor |
| --- | --- | --- | --- |
| Schein-Größe | Multipliziert Geldwert pro Trage-Slot (×2) | 5 Hype | 2,5 |
| Polizei-Verzögerung | +25 Sekunden Timer pro Level | 3 Hype | 1,8 |
| Start-Kapazität | Erhöht Basis-Tragekapazität (×2) | 4 Hype | 2,0 |
| Mitläufer (Bots) | Spawnt 1 NPC, der selbstständig Geld trägt & ausgibt | 10 Hype | 2,2 |

## 4. Mall-Struktur & Laden-Progression

Die Mall besteht aus 2 Etagen (EG + OG) mit zwei breiten Rampen und einem zentralen Atrium. Läden schalten sich automatisch frei, sobald der Spieler die jeweilige Gesamtausgabe im Run erreicht (Barriere öffnet sich).

| Tier | Etage | Laden-Name | Ausgaben / Sekunde (Basis) | Freischaltung (Run-Umsatz) | Farbe / Optik |
| --- | --- | --- | --- | --- | --- |
| 1 | EG | Kiosk & Süßigkeiten | 50 € | 0 € (Start) | Hellblau |
| 2 | EG | Sneaker-Store | 500 € | 2.000 € | Orange |
| 3 | EG | Elektronik-Markt | 5.000 € | 25.000 € | Blau |
| 4 | EG | Gucci-Boutique | 50.000 € | 300.000 € | Gold / Schwarz |
| 5 | OG | Supersportwagen-Showroom | 1.000.000 € | 5.000.000 € | Rot |
| 6 | OG | Privatinsel-Makler | 50.000.000 € | 250.000.000 € | Türkis |
| 7 | OG | Raumfahrt-Kiosk | 1.000.000.000 € | 5.000.000.000 € | Lila / Neon |

## 5. Steuerung, UI & Game Feel

- **Steuerung:** `WASD` (Bewegung), Maus via PointerLock (Umsehen), `Shift` (Sprint), `E` gedrückt halten (Aufnehmen & Kaufen), `Tab` oder `U` (Upgrade-Menü), `1`–`3` (Schnell-Upgrade), `M` (Audio stumm), `Esc` (Pause).
- **HUD:** Polizei-Timer & 50-Mrd.-Fortschritt oben Mitte, Bargeld/Kapazität unten links, Cashback & Hype unten rechts, Fadenkreuz + kontextbezogener Aktionshinweis in der Mitte.
- **Feedback:** Wachsender Geldstapel in der First-Person-Hand, fliegende Geldschein-Partikel beim Aufnehmen & Ausgeben, Web-Audio-API-Sounds ohne externe MP3s.
