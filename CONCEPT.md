# Game Design Document: 50-Milliarden-Mall (3D Incremental)

## 1. Übersicht & Ziel

- **Genre:** First-Person 3D Incremental / Prestige-Runner.
- **Prämisse:** Ein Geldtransporter kracht direkt von der Straße durch die Glasfront einer Luxus-Mall. Du musst **50.000.000.000 Huebenthaler (50 Mrd.)** ausgeben, bevor die Polizei eintrifft.
- **Siegbedingungen:** 50 Mrd. Huebenthaler innerhalb eines einzigen Runs ausgeben (anschließend optionaler **Endlos-Modus** ohne Polizei-Limit sowie Speedrun-Ziele **Sub-60s** und **👑 Sub-30s**) sowie das **geheime 2. Ending („Mall-Übernahme“)** nach Fund aller 5 Mall-Akten und Unterschrift am Vertragspult in der Geheimkammer.
- **Tech-Stack:** Browser-basiert mit Three.js (3D-Rendering), Vite + ES-Modules, HTML/CSS für HUD & Menüs, `localStorage` (mit Integritäts-Signatur) für Savegames, Web Audio API für Sounds, Vitest für Tests und Electron für Desktop-Builds.

## 2. Core Loop

1. **Start:** Nach dem überspringbaren Crash-Intro spawnt der Spieler am Mall-Eingang mit Blick auf Geldtransporter (links), Upgrade-Terminal (rechts), Kiosk und Rolltreppen. Der Polizei-Timer startet (Basis: `150 s` / `2:30 Min.`).
2. **Aufnehmen:** Am Transporter `[F]` gedrückt halten (oder automatisch mit *Geld-Staubsauger*), um Huebenthaler gemäß Aufhebe-Tempo bis zur maximalen Tragekapazität aufzunehmen.
3. **Ausgeben:** Zu einem freigeschalteten Laden laufen (EG oder nach Reparatur der Rolltreppen über die rechte Hoch-Rolltreppe ins OG) und in der Kaufzone `[F]` halten (oder per Band-Einwurf / Geld-Aufzug abladen).
4. **Upgraden:** Am **Terminal** neben dem Transporter (oder überall mit *Smartphone-Banking* über `[U]`) die interaktive **Skilltree-Karte** öffnen und Cashback sowie Kronkorken in die 4 tiefen Äste investieren.
5. **Run-Ende (Timer = 0):** In den letzten 16 Sekunden rückt die Polizei an; bei `00:00.0` stürmen Polizisten in die Mall und jagen den Spieler aktiv (bis zu 8 Einsatzkräfte inkl. 1. OG, Geheimkammer und Pausenraum), bis er geschnappt wird und die Run-Abrechnung öffnet.
6. **Prestige:** Der Run-Umsatz wird in **Kronkorken** umgewandelt; im Skilltree werden weitere Stufen, Spezial-Perks, Crew-Mitglieder und Endgame-Meilensteine freigeschaltet, bevor der nächste Run startet.

## 3. Mathematik & Balancing

### Prestige-Währung (Kronkorken)

- Formel pro Run: `Kronkorken = floor(sqrt(Ausgegebenes Geld im Run / 1.000))`
- Beispiele: `1.000` = `1` KK | `10.000` = `3` KK | `1.000.000` = `31` KK | `1 Mrd.` = `1.000` KK | `50 Mrd.` = `7.071` KK.

### Upgrade-Kostenformel

- `Kosten(Level) = round(Basis * Faktor^Level)`

### Tiefer 41-Knoten-Skilltree (4 Äste + 4 Synergie-Brücken, 4–5 Tiefenstufen, max. Lv. 1–5)

Alle 4 Äste entspringen mit einem Cashback-Einstiegsknoten am zentralen Kronkorken-Kern und verzweigen über spezialisierte Cashback- und Kronkorken-Knoten bis zu 4 Endgame-Meilensteinen (`✦`). Zusätzlich verknüpfen **4 goldene Synergie-Brücken (`🔗`)** jeweils zwei benachbarte Äste. Gleichartige Stufenupgrades werden ab `maxLevel - 1` als Vorschau sichtbar und erst mit dem Vorgänger auf `maxLevel` kaufbar; alle übrigen noch nicht sichtbaren Knoten und Linien bleiben verborgen.

#### Ast 1 – Komfort & Tempo (9 Knoten, Tiefe 5)
| Stufe | Knoten | Währung | Effekt | Basis | Faktor | Max |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Laufschuhe | Cashback | +15 % Lauftempo pro Level | 70 | 2,3 | 4 |
| 2 | Geld-Staubsauger | Kronkorken | Automatisches Aufnehmen & Ausgeben | 2 | 1,0 | 1 |
| 3 | Smartphone-Banking | Kronkorken | Skilltree (`[U]`) von überall öffnen | 3 | 1,0 | 1 |
| 3 | Rolltreppen-Reparatur | Kronkorken | Öffnet die Rolltreppen & das 1. OG (nach allen 4 EG-Läden) | 35 | 1,0 | 1 |
| 4 | Rolltreppen-Express | Kronkorken | +65 % Rolltreppen-Schub & +18 % Lauftempo | 11 | 1,0 | 1 |
| 2 | Sprint-Sohlen | Cashback | +16 % Lauftempo & +10 % `[Shift]`-Sprint | 900 | 2,8 | 4 |
| 3 | Polizei-Verzögerung | Kronkorken | +35 s Run-Zeit pro Level | 3 | 2,0 | 4 |
| 4 | Innenstadt-Stau | Kronkorken | +55 s Run-Zeit pro Level | 20 | 2,35 | 3 |
| 5 ✦ | Mall-Phantom | Kronkorken | +60 s Zeit, +38 % Lauftempo & +12 % Sprint | 85 | 1,0 | 1 |

#### Ast 2 – Kasse & Bonus (9 Knoten, Tiefe 4)
| Stufe | Knoten | Währung | Effekt | Basis | Faktor | Max |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Schnellkasse | Cashback | +25 % Ausgabetempo pro Level | 150 | 2,35 | 4 |
| 2 | Große Scheine | Kronkorken | Scheinwert & Aufhebe-Rate ×2 (`5er→200er`) | 3 | 2,1 | 5 |
| 3 | Goldkoffer | Kronkorken | Alle 20–30 s Goldkoffer am Van (10 s 5× Tempo) | 4 | 1,0 | 1 |
| 4 | Goldkoffer-Magnet | Kronkorken | Alle 14–22 s, 14 s Dauer & 3,8 m Sammel-Radius | 24 | 1,0 | 1 |
| 3 | Edel-Scheine | Kronkorken | Scheinwert & Aufhebe-Rate ×4 (`500er→Platin`) | 30 | 2,5 | 5 |
| 4 ✦ | Platin-Schwarz-Karte | Kronkorken | ×2 Scheinwert, +50 % Kasse & +4 % Cashback | 150 | 1,0 | 1 |
| 2 | Express-Scanner | Cashback | +40 % Ausgabetempo pro Level | 1.800 | 3,0 | 4 |
| 3 | VIP-Cashback-Karte | Cashback | +2 % Cashback-Quote pro Level (10 % → 16 %) | 25.000 | 3,5 | 3 |
| 4 | VIP-Privatkasse | Cashback | +80 % Ausgabetempo pro Level | 550.000 | 3,8 | 3 |

#### Ast 3 – Kraft & Turbo (8 Knoten, Tiefe 4)
| Stufe | Knoten | Währung | Effekt | Basis | Faktor | Max |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Einkaufskorb | Cashback | +50 % Tragekapazität pro Level | 50 | 2,2 | 5 |
| 2 | Schnell-Greifer | Cashback | +55 % Aufhebe-Tempo pro Level | 120 | 2,2 | 5 |
| 3 | Turbo-Taste `[Q]` | Kronkorken | 6 s lang 3× Kassier-Tempo (25 s Cooldown) | 5 | 1,0 | 1 |
| 4 | Turbo-Overclock | Kronkorken | +2 s Dauer, +0,5× Stärke & −4 s Cooldown | 18 | 2,5 | 2 |
| 3 | Saug-Greifer | Cashback | ×2,4 Aufhebe-Tempo pro Level | 3.500 | 3,3 | 4 |
| 2 | Geld-Trolley | Cashback | ×2,1 Tragekapazität pro Level | 2.000 | 3,2 | 4 |
| 3 | Hubwagen-Palette | Cashback | ×3,0 Kapazität & ×2,4 Aufhebe-Tempo | 120.000 | 4,0 | 4 |
| 4 ✦ | Goldene Hände | Kronkorken | ×2,5 Tragekapazität & ×3,0 Aufhebe-Tempo | 110 | 1,0 | 1 |

#### Ast 4 – Automation & Crew (11 Knoten, Tiefe 5)
| Stufe | Knoten | Währung | Effekt | Basis | Faktor | Max |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | EG-Einwurf-Trichter | Cashback | Einwurf-Trichter inkl. Kiosk-Band & Band-/Kaufmaschinen-Infrastruktur EG; ×3 Abgabetempo pro Level | 650 | 2,8 | 5 |
| 2 | 1.-OG-Geld-Aufzug | Cashback | Gläserner Aufzug & OG-Bänder | 4.500 | 1,0 | 1 |
| 3 | Van-Ansaugbrücke | Cashback | Rohrpost & Drohnen liefern ab Van (18 % Basis) | 24.000 | 1,0 | 1 |
| 4 | Turbo-Rohrpost | Kronkorken | +45 % Tempo für Bänder, Aufzug & Drohnen | 7 | 2,15 | 5 |
| 5 | Trichter-Zubringer | Kronkorken | Befüllt den Einwurf-Trichter automatisch ab Van (+6 % Tempo pro Level) | 9 | 2,2 | 5 |
| 4 | Drohnen-Schwarm | Kronkorken | +65 % Logistik-Kapa & +8,5 % Vollauto-Basis | 10 | 2,3 | 5 |
| 5 ✦ | Quanten-Logistik | Kronkorken | +14 % Vollauto-Basis & halbe Laden-Umschaltzeit | 140 | 1,0 | 1 |
| 2 | Thomas & Starter-Crew | Kronkorken | +1 NPC-Helfer (Thomas + bis zu 3 Bots) | 6 | 2,05 | 4 |
| 3 | Crew-Kontrolle | Cashback | Schaltet den Tab „Crew-Kontrolle“ im Terminal frei (Aufgaben & Namen) | 3.200 | 1,0 | 1 |
| 3 | Spezi-Koffein | Kronkorken | +25 % Bot-Stats & kürzere Thomas-Pausen | 24 | 2,4 | 3 |
| 3 | Profi-Crew | Kronkorken | +2 weitere Helfer pro Level (bis 12 Bots) | 55 | 2,3 | 4 |

#### 4 Goldene Synergie-Brücken (`🔗`, Multi-Parent)
| Knoten | Eltern-Äste | Währung | Effekt | Kosten |
| --- | --- | --- | --- | --- |
| Magnet-Flash-Deal | Geld-Staubsauger × Große Scheine | Kronkorken | Flash-Sales alle 17–26 s, +60 % Cashback & +2 KK je Sale | 14 |
| Turbo-Kassensturm | Express-Scanner × Schnell-Greifer | Kronkorken | Aktives Ausgeben halbiert Turbo-Cooldown & +35 % Kasse bei Buff/Sale | 18 |
| Thomas’ Spezi-Hype | Thomas & Starter-Crew × Geld-Trolley | Kronkorken | Thomas’ Spezi-Pausen lösen 8 s `+50 %` Kasse & `+35 %` Tempo aus | 22 |
| Express-Logistik | Sprint-Sohlen × 1.-OG-Geld-Aufzug | Kronkorken | 40 % des Lauftempo-Bonus verstärken Bänder, Aufzug & Drohnen | 20 |

### Aktive VIP-Flash-Sales, Geheimkammer & 5 Mall-Akten

- **VIP-Flash-Sales:** Alle `24–36 s` (`17–26 s` mit *Magnet-Flash-Deal*) leuchtet einer der stärksten freigeschalteten Läden 14 Sekunden lang mit einem 3D-Beacon auf (`4×` Ausgabetempo, `+25 %` bzw. `+60 %` Extra-Cashback).
- **Geheime Slotmachine & Kaufvertrag-Pult:** Hinter dem durchlaufbaren Huebenthaler-Poster im Erdgeschoss stehen die Cashback-Slotmachine (`max. 10 Spins pro Run`) und das Vertragspult für das **geheime 2. Ending („Mall-Übernahme“)**.
- **5 Mall-Akten & Trophäen-Buch (`[C]`):** 5 leuchtende 3D-Akten in EG & OG gewähren jeweils dauerhaft `+5 %` Ausgabetempo, `+3` Kronkorken beim Erstfund und schalten bei `5/5` zusammen mit der Notar-Anzahlung (`1 Mio. HT` Run-Umsatz oder `50.000` Cashback) die Mall-Übernahme (`+25 %` Ausgabetempo) frei.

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

- **Steuerung:** `WASD` (Laufen), Maus via PointerLock (Umsehen), `Shift` (Sprint), `F` (Interagieren), `U` (Skilltree), `E` (Träger abstellen/aufnehmen), `C` (Trophäen- & Sammel-Buch), `Q` (Turbo), `Leertaste` (Intro überspringen), `M` (Audio stumm), `Esc` (Pause).
- **HUD:** Polizei-Timer, 50-Mrd.-Fortschritt & Event-Pfeil oben Mitte, Run-Status & Live-Rate oben links, Terminal-/Banking-Status & Hotkeys oben rechts, Bargeld/Kapazität unten links, `[Q]`-Turbo unten Mitte, dynamisches Cashback & Kronkorken unten rechts.
- **Feedback:** Wachsender Huebenthaler-Geldstapel mit `ue`-Logo in der First-Person-Hand, fliegende Schein-Partikel, schwebende Umsatz-Popups, NPC-Reaktionen, Thomas-Pausen und Web-Audio-API-Sounds.
