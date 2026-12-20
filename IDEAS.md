# IDEAS & Feedback-Handoff – 50-Milliarden-Mall

Alle gesammelten Punkte aus der Test-Session (inkl. der konsistenten Euro-Banknoten-Farben) wurden vollständig in **v3.10** umgesetzt!

---

## Offene Meldungen & Ideen aus GitHub-Issues

_Aktuell keine offenen Meldungen._

---

## Aus GitHub-Issues umgesetzt (v3.12 & v3.13) ✅

- ✅ **[#4 – Balancing] Nach erstem erfolgreichem Abschluss ist Balance weg** *(umgesetzt in v3.12)*
  - **Was geändert wurde:** Das Kassier-Tempo steigt ab ×3 nur noch mit abnehmenden Erträgen (Soft-Cap, Exponent 0,55). Boni darüber wirken weiter, aber deutlich schwächer.
  - **Warum:** Nach dem ersten Abschluss stapelten sich die Prestige-Multiplikatoren so stark, dass Run 19 unter 30 Sekunden lag. Unter 30 Sekunden soll nur mit nahezu allem Ausbau und aktivem Spiel möglich sein.
  - **Hinweis:** Ein Late-Game-Run soll jetzt spürbar länger dauern. Der genaue Wert ist nicht simuliert. Wenn sich Runs weiterhin zu schnell oder zu zäh anfühlen, bitte mit Run-Nummer und Zeit melden, dann wird der Faktor nachgestellt.

- ✅ **[#5 – Idee] Viel Rumgestehe am Trichter** *(umgesetzt in v3.13)*
  - **Was geändert wurde:** Neuer Skilltree-Knoten **Trichter-Zubringer** (Lv. 1–5, hinter *Turbo-Rohrpost*). Er befüllt den Trichter automatisch vom Geldtransporter aus. Zusätzlich gibt es die Crew-Aufgabe **Zubringer 🚚** für Bots (inkl. Thomas), die das automatische Einwerfen verstärkt.
  - **Warum:** Im Late-Game musste man sonst dauernd selbst am Trichter stehen. Die Automatisierung nimmt diese Wartezeit ab, ohne den Run zu trivialisieren (Tempo ist gedeckelt).
  - **Hinweis:** Zuerst gab es in v3.12 einen Schnell-Einwurf. Er wurde in v3.13 wieder entfernt und durch den levelbaren Zubringer ersetzt.

- ✅ **[#6 – Bug] Skilltree-Seite / Run-starten-Button** *(umgesetzt in v3.12)*
  - **Was geändert wurde:** Das Skilltree-Fenster ist jetzt flexibel aufgebaut: Das Board schrumpft bei kleinen Fenstern, die Fußzeile mit **Run starten** bleibt immer sichtbar.
  - **Warum:** Das Board hatte eine feste Höhe, dadurch wurde der Button am unteren Rand abgeschnitten und war nicht mehr erreichbar.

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
