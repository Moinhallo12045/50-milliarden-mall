# IDEAS & Feedback-Handoff – 50-Milliarden-Mall

Alle gesammelten Punkte aus der Test-Session (inkl. der konsistenten Euro-Banknoten-Farben) wurden vollständig in **v3.10** umgesetzt!

---

## Aus GitHub-Issues umgesetzt in v3.12 ✅

- ✅ **[#4 – Balancing] Balance nach dem ersten Abschluss:** Weicher Deckel (ab ×3) auf das Kassier-Tempo, damit Late-Game-Runs nicht unter 30 Sekunden fallen.
- ✅ **[#5 – Idee] Rumgestehe am Trichter:** Skilltree-Knoten **Trichter-Zubringer** (Lv. 1–5) befüllt den Trichter automatisch, zusätzlich als Crew-Aufgabe für Bots (v3.13).
- ✅ **[#6 – Bug] Run-starten-Button im Skilltree:** Fußzeile bleibt immer sichtbar, das Board schrumpft flexibel.

---

## Vollständig umgesetzt in v3.10 ✅

- ✅ **1.1 Multisave (3 Slots) & vollständiger Spielstand-Wipe:** 3 isolierte Speicher-Slots im Hauptmenü, globale Settings (Audio, Grafik, FPS, Empfindlichkeit, Eingabe-Modus, Theme) getrennt persistiert, vollständiger Slot-Wipe inkl. `foundRelics`, `secretEndingUnlocked`, `discoveredShopIds`, `botRoles` und `seenEvents`.
- ✅ **1.2 Erstmal-Event-Pause-Modals, lesbare Mall-Akten & spoilerfreie Geheimnisse:** Einmalige Pause-Erklär-Modals pro Slot, lesbares Akten-Dokument-Modal beim Einsammeln & jederzeit aus `[C]` heraus sowie konsequent spoilerfreie Geheimnisse (`???`).
- ✅ **1.3 Konsistente Scheinfarben nach Euro-Banknoten:** Einheitliche Euro-Palette (5er Grau → 500er Violett + Gold/Diamant/Platin) synchron in Hand-Bündel, Transporter-Paletten, Partikeln, Bot-Stapeln, Fließband-/Aufzug-/Drohnen-Kisten, HUD & Trophäen-Buch.
- ✅ **2.1 Rolltreppen-Boden-Hitbox im EG abdichten:** Seitliche Balustraden-Wände inkl. Anti-Tunneling, lückenlose Unterbau-Hitbox und strenger Frontal-Einstieg im EG & OG.
- ✅ **2.2 Truck-Hitbox anpassen:** Präzise gedrehte 2D-OBB-Hitbox passend zu Position, Winkel (`-0.75 rad`) und Karosserie des Geldtransporters.
- ✅ **3.1 Keine scrollbaren Menüs:** Alle `overflow-y: auto`-Container eliminiert; inhaltsreiche Modals nutzen kompakte Tabs & Seiten-Navigation (`[C]` 3 Tabs, Einstellungen 2 Tabs + 3-Spalten-Namensgrid, Feedback-Inbox Seiten, Hauptmenü/Pause 2-Spalten-Grids, ultrakompakte Phone-Landscape-Media-Queries).
- ✅ **3.2 Geräte-Weiche (Phone / Tablet / Desktop):** Automatische Erkennung + manuelle Umschaltung (`Auto / Desktop / Touch`), Querformat-Pause-Overlay auf Phones im Hochformat, virtueller Joystick mit Auto-Sprint, rechtes Touch-Look-Pad und Direkt-Buttons (`[F]`, `[Q]`, `[U]`, `[C]`, Pause).
- ✅ **3.3 Fließbänder & 3-Stufen-Laden-Logistik (pro Laden, je Lv. 1–5) + runde Kurven:** Kontinuierliche abgerundete Kurven-Bänder mit Messing-Umlenkrollen sowie individueller Ausbau je Laden im scrollfreien **Laden-Logistik**-Tab (1. Band Trichter → 3D-Laden-Puffer ohne Kauf, 2. 3D-Kaufmaschine am Band-Ende, 3. Vollautomatik ab Geldtransporter – jede Stufe inkrementell Lv. 1–5).
- ✅ **3.4 Thomas (Bot #1) weniger zuverlässig:** Häufigere & längere Spezi-Pausen, kurzes Zögern am Transporter und gelegentliche Trödel-Umwege mit Sprechblase.
- ✅ **3.5 Bot-Aufgaben per Skilltree-Knoten „Crew-Kontrolle“ direkt im Terminal:** Neuer Knoten **📋 Crew-Kontrolle** (hinter *Thomas & Starter-Crew*) schaltet den 3. Tab direkt im Terminal frei (4 Rollen *Allrounder*, *Nur EG*, *Nur OG*, *Flash-Sale-Jäger* für alle 12 Bots inkl. Thomas + Namens-Inputs ab #2, kein Pausieren nötig; vorher Allrounder).
- ✅ **3.6 Skilltree-Kauf-UX & Kronkorken-Regel:** 1. Klick wählt aus, 2. Klick auf denselben ausgewählten Knoten kauft direkt `+1` (strenger `8 px`-Drag-Schwellenwert) plus Kauf-Puls-Animation; Kronkorken-Upgrades & Respec sind ausschließlich außerhalb eines laufenden Runs nutzbar (Cashback & Laden-Logistik weiterhin im Run).
