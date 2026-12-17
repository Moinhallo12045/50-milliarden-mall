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
4. **Upgraden:** Am **Terminal** neben dem Transporter (oder überall mit *Smartphone-Banking* über `[Tab]`/`[U]`) die interaktive **Skilltree-Karte** öffnen und Cashback sowie Kronkorken in die 4 tiefen Äste investieren.
5. **Run-Ende (Timer = 0):** In den letzten 16 Sekunden rückt die Polizei an; bei `00:00.0` ertönt die Sirene und die Run-Abrechnung öffnet sich.
6. **Prestige:** Der Run-Umsatz wird in **Kronkorken** umgewandelt; im Skilltree werden weitere Stufen, Spezial-Perks, Crew-Mitglieder und Endgame-Meilensteine freigeschaltet, bevor der nächste Run startet.

## 3. Mathematik & Balancing

### Prestige-Währung (Kronkorken)

- Formel pro Run: `Kronkorken = floor(sqrt(Ausgegebenes Geld im Run / 1.000))`
- Beispiele: `1.000` = `1` KK | `10.000` = `3` KK | `1.000.000` = `31` KK | `1 Mrd.` = `1.000` KK | `50 Mrd.` = `7.071` KK.

### Upgrade-Kostenformel

- `Kosten(Level) = round(Basis * Faktor^Level)`

### Tiefer 34-Knoten-Skilltree (4 Äste, 4–5 Tiefenstufen, max. Lv. 1–5)

Alle 4 Äste entspringen mit einem Cashback-Einstiegsknoten am zentralen Kronkorken-Kern und verzweigen über spezialisierte Cashback- und Kronkorken-Knoten bis zu 4 Endgame-Meilensteinen (`✦`).

#### Ast 1 – Komfort & Tempo (8 Knoten, Tiefe 5)
| Stufe | Knoten | Währung | Effekt | Basis | Faktor | Max |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Laufschuhe | Cashback | +15 % Lauftempo pro Level | 80 | 2,4 | 4 |
| 2 | Geld-Staubsauger | Kronkorken | Automatisches Aufnehmen & Ausgeben | 2 | 1,0 | 1 |
| 3 | Smartphone-Banking | Kronkorken | Skilltree (`[Tab]`/`[U]`) von überall öffnen | 4 | 1,0 | 1 |
| 4 | Rolltreppen-Express | Kronkorken | +65 % Rolltreppen-Schub & +18 % Lauftempo | 14 | 1,0 | 1 |
| 2 | Sprint-Sohlen | Cashback | +16 % Lauftempo & +10 % `[Shift]`-Sprint | 1.400 | 3,2 | 4 |
| 3 | Polizei-Verzögerung | Kronkorken | +35 s Run-Zeit pro Level | 3 | 2,1 | 4 |
| 4 | Innenstadt-Stau | Kronkorken | +55 s Run-Zeit pro Level | 26 | 2,6 | 3 |
| 5 ✦ | Mall-Phantom | Kronkorken | +60 s Zeit, +38 % Lauftempo & +12 % Sprint | 120 | 1,0 | 1 |

#### Ast 2 – Kasse & Bonus (9 Knoten, Tiefe 4)
| Stufe | Knoten | Währung | Effekt | Basis | Faktor | Max |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Schnellkasse | Cashback | +25 % Ausgabetempo pro Level | 180 | 2,5 | 4 |
| 2 | Große Scheine | Kronkorken | Scheinwert & Aufhebe-Rate ×2 (`5er→200er`) | 4 | 2,3 | 5 |
| 3 | Goldkoffer | Kronkorken | Alle 20–30 s Goldkoffer am Van (10 s 5× Tempo) | 6 | 1,0 | 1 |
| 4 | Goldkoffer-Magnet | Kronkorken | Alle 14–22 s, 14 s Dauer & 3,8 m Sammel-Radius | 35 | 1,0 | 1 |
| 3 | Edel-Scheine | Kronkorken | Scheinwert & Aufhebe-Rate ×4 (`500er→Platin`) | 45 | 2,9 | 5 |
| 4 ✦ | Platin-Schwarz-Karte | Kronkorken | ×2 Scheinwert, +50 % Kasse & +4 % Cashback | 240 | 1,0 | 1 |
| 2 | Express-Scanner | Cashback | +40 % Ausgabetempo pro Level | 2.800 | 3,4 | 4 |
| 3 | VIP-Cashback-Karte | Cashback | +2 % Cashback-Quote pro Level (10 % → 16 %) | 45.000 | 4,0 | 3 |
| 4 | VIP-Privatkasse | Cashback | +80 % Ausgabetempo pro Level | 1,2 Mio. | 4,5 | 3 |

#### Ast 3 – Kraft & Turbo (8 Knoten, Tiefe 4)
| Stufe | Knoten | Währung | Effekt | Basis | Faktor | Max |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Geld-Rucksack | Cashback | +50 % Tragekapazität pro Level | 50 | 2,2 | 5 |
| 2 | Schnell-Greifer | Cashback | +55 % Aufhebe-Tempo pro Level | 140 | 2,3 | 5 |
| 3 | Turbo-Taste `[Q]` | Kronkorken | 6 s lang 3× Kassier-Tempo (25 s Cooldown) | 7 | 1,0 | 1 |
| 4 | Turbo-Overclock | Kronkorken | +2 s Dauer, +0,5× Stärke & −4 s Cooldown | 28 | 3,0 | 2 |
| 3 | Saug-Greifer | Cashback | ×2,4 Aufhebe-Tempo pro Level | 6.000 | 3,8 | 4 |
| 2 | Geld-Trolley | Cashback | ×2,1 Tragekapazität pro Level | 3.500 | 3,6 | 4 |
| 3 | Hubwagen-Palette | Cashback | ×3,0 Kapazität & ×2,4 Aufhebe-Tempo | 250.000 | 4,8 | 4 |
| 4 ✦ | Goldene Hände | Kronkorken | ×2,5 Tragekapazität & ×3,0 Aufhebe-Tempo | 160 | 1,0 | 1 |

#### Ast 4 – Automation & Crew (9 Knoten, Tiefe 5)
| Stufe | Knoten | Währung | Effekt | Basis | Faktor | Max |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | EG-Fließbänder | Cashback | EG-Fließbänder & Band-Einwurfstation | 1.000 | 1,0 | 1 |
| 2 | 1.-OG-Geld-Aufzug | Cashback | Gläserner Aufzug & OG-Bänder | 8.000 | 1,0 | 1 |
| 3 | Vollautomatik ab Van | Cashback | Rohrpost & Drohnen liefern ab Van (22 % Basis) | 45.000 | 1,0 | 1 |
| 4 | Turbo-Rohrpost | Kronkorken | +45 % Tempo für Bänder, Aufzug & Drohnen | 10 | 2,4 | 5 |
| 4 | Drohnen-Schwarm | Kronkorken | +65 % Logistik-Kapa & +12 % Vollauto-Basis | 14 | 2,6 | 5 |
| 5 ✦ | Quanten-Logistik | Kronkorken | +18 % Vollauto-Basis & halbe Laden-Umschaltzeit | 220 | 1,0 | 1 |
| 2 | Thomas & Starter-Crew | Kronkorken | +1 NPC-Helfer (Thomas + bis zu 3 Bots) | 10 | 2,2 | 4 |
| 3 | Spezi-Koffein | Kronkorken | +25 % Bot-Stats & kürzere Thomas-Pausen | 38 | 2,8 | 3 |
| 3 | Profi-Crew | Kronkorken | +2 weitere Helfer pro Level (bis 12 Bots) | 95 | 2,6 | 4 |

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

- **Steuerung:** `WASD` (Laufen), Maus via PointerLock (Umsehen), `Shift` (Sprint), `F` (Interagieren), `Tab` oder `U` (Skilltree), `Q` (Turbo), `Leertaste` (Intro überspringen), `M` (Audio stumm), `Esc` (Pause).
- **HUD:** Polizei-Timer, 50-Mrd.-Fortschritt & Event-Pfeil oben Mitte, Run-Status & Live-Rate oben links, Terminal-/Banking-Status & Hotkeys oben rechts, Bargeld/Kapazität unten links, `[Q]`-Turbo unten Mitte, dynamisches Cashback & Kronkorken unten rechts.
- **Feedback:** Wachsender Huebenthaler-Geldstapel mit `ue`-Logo in der First-Person-Hand, fliegende Schein-Partikel, schwebende Umsatz-Popups, NPC-Reaktionen, Thomas-Pausen und Web-Audio-API-Sounds.
