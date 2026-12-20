# AGENTS.md – Projektrichtlinien für 50-Milliarden-Mall

Diese Hinweise ergänzen die globalen Nutzerregeln (`arbeitsweise.md`, `projektstandards.md`) für alle zukünftigen Chats in diesem Repository.

## 1. Projekt & Tech-Stack
- **Spiel:** First-Person 3D Incremental / Prestige-Runner (*50-Milliarden-Mall*) mit **Three.js**, **Vite**, **Vitest**, **Electron 45** und einem **Cloudflare-Worker-Feedback-Proxy** (`worker/`).
- **Wichtige Einstiegspunkte:**
  - Spiel-Logik & Balancing: `src/economy.js`, `src/state.js`
  - 3D-Welt, Läden, Rolltreppen & 2 Polizei-Streifenwagen: `src/world.js`, `src/automation.js`, `src/characterRig.js`, `src/npcs.js`, `src/bots.js`, `src/player.js`
  - UI, 2-Wege-Feedback & Menü-Steuerung: `index.html`, `src/style.css`, `src/ui.js`, `src/feedback.js`, `src/menuController.js`, `src/main.js`
  - Desktop-App & IPC: `electron/main.cjs`, `electron/preload.cjs`
  - 2-Wege-Feedback-Worker: `worker/feedback-worker.js`, `worker/wrangler.toml`

## 2. Datenschutz & Git-Autor (Pflicht)
- Verwende in Commits, Credits, Paket-Metadaten und Doku **ausschließlich** das Pseudonym `Moinhallo12045` (`176918285+Moinhallo12045@users.noreply.github.com`).
- Niemals Klarnamen, private lokale Benutzerpfade oder Geheimnisse (`.env.local`, `.dev.vars*`, API-Tokens) einchecken oder ausgeben.

## 3. Stil & In-Game-Texte
- Kommuniziere im Spiel und in der Projektdokumentation (`README.md`, `CONCEPT.md`) **wie aus einem Guss**: keine nachträglichen Änderungs- oder Rechtfertigungs-Floskeln (wie „Vereinheitlichter 2D-Skilltree“, „dauerhaft!“, „Optimiert“, „echte 3D-Rolltreppen“, „nie Kronkorken!“, „kein Token im Client“).
- Bot #1 der Mitläufer-Crew ist fest **Thomas** (mit Spezi-Pausen); erst ab Bot #2 sind Namen editierbar.
- Spielwährung sind **Huebenthaler** (mit dem `ue`-Logo als Symbol) und **Kronkorken** (Sunset-Wellen-SVG) für Prestige-Perks.

## 4. Tests, Releases & lokale macOS-App
- Vor jedem Commit/Release immer prüfen:
  ```bash
  npm test         # Vitest-Suite (Economy, State, MenuController, Feedback, Updates, Worker)
  npm run build    # Synchronisiert Token-Statistik (prebuild) & baut das Web-Bundle
  ```
- **Lokale macOS-App aktuell halten:** Nach jedem Release die Desktop-App direkt mit `npm run install:mac` neu bauen, signieren (`codesign OK`) und nach `/Applications/50-Milliarden-Mall.app` installieren.
- **Versionierung & GitHub Releases:**
  - `CHANGELOG.md` (Schema `OVERHAUL.MAJOR.MINOR.PATCH` ohne abschließende `.0`), `package.json` und bei Bedarf `README.md` / `CONCEPT.md` synchron pflegen.
  - Bei jedem neuen Release-Tag (`vX.Y.Z`) bauen GitHub Actions automatisch GitHub Pages (`deploy-pages.yml`) sowie alle Desktop-Installer inkl. SHA-256-Prüfsummen und Release-Notes aus `CHANGELOG.md` (`release.yml` + `scripts/build-release-notes.mjs`).

## 5. Cloudflare Feedback-Worker & 2-Wege-Pipeline
- Der Live-Worker `mall50b-feedback-webhook` bedient `GET /health`, `POST /` (Issue anlegen + zustandsloses `HMAC-SHA256`-`replyToken`), `POST /status` (Status & Kommentare) und `POST /reply` (HMAC-verifizierte Spieler-Antworten).
- Bei Änderungen an `worker/feedback-worker.js` bevorzugt direkt über den Cloudflare-MCP deployen (`keep_bindings: ["secret_text"]`, damit `GITHUB_TOKEN` erhalten bleibt) und anschließend die Live-Endpunkte per `curl` verifizieren.
- Die Desktop-App leitet alle Worker-Aufrufe sicher über den Electron-Main-Process (`desktop:submitFeedback` & `desktop:feedbackRequest`) ohne `Origin: null`.

## 6. Menü- & Performance-Regeln
- Alle Menü- und Tastenkürzel-Übergänge (`Esc`, `[F]`, `[Tab]`, `[U]`, PointerLock-Schutz) laufen zentral über `src/menuController.js` – neue Menüs immer dort sauber integrieren und in `tests/menuController.test.js` absichern.
- Performance-Standards beibehalten: `InstancedMesh` für wiederkehrende 3D-Objekte, 0-%-GPU-Idle in statischen Menüs & Hintergrund-Tabs, DOM-Caching im HUD und Lazy-`UnrealBloomPass`.

## 7. GitHub-Issues & Support-Bot-Kontext
- Zu Vorschlägen und Meldungen aus GitHub-Issues (inkl. Einträgen in `IDEAS.md`) können bei Bedarf kurze **Kommentare zum „Warum“** (Hintergrund, Design-Entscheidung oder geplante Umsetzung) ergänzt werden, damit der Support-Bot dem Spieler fundiertere und hilfreichere Antworten geben kann.

### Zusammenarbeit Entwicklung ↔ Support-Automation (`mall50b-issue-support`)
- **Übergabe über `IDEAS.md`:** Nach einer Umsetzung wird das Issue im Abschnitt „Aus GitHub-Issues umgesetzt“ in diesem Format eingetragen. Der Support-Bot erkennt daran, dass er das Issue schließen darf:
  ```markdown
  - ✅ **[#<Nr> – <Kategorie>] <Titel des Issues>** *(umgesetzt in v<Version>)*
    - **Was geändert wurde:** <1–2 Sätze>
    - **Warum:** <Hintergrund / Design-Entscheidung>
    - **Hinweis:** <optional, z. B. offene Punkte oder Rückmelde-Bitte>
  ```
  Nur Issues mit ✅ in diesem Abschnitt werden geschlossen. Noch nicht umgesetzte Meldungen gehören in „Offene Meldungen & Ideen aus GitHub-Issues“.
- **Abschluss durch den Support-Bot:** `gh issue close <Nr> --reason completed --comment "**✅ Umgesetzt** in Version <Version>: <Erklärung aus „Was geändert wurde“ und „Warum“>. …"`. Dieser Kommentar ist die finale Antwort und beginnt immer exakt mit `**✅ Umgesetzt**`. So schreibt der Bot ihn nur einmal.
- **Worker-Sicht:** `POST /status` liefert Status (`open`/`closed`), `stateReason` und die Kommentare. Der Spieler sieht die finale Antwort daher direkt im Spiel unter „Meine Meldungen“. Antworten des Spielers kommen weiter mit `**💬 Rückmeldung vom Spieler (In-Game):**` an.
- **Reihenfolge beim Release:** Erst Version veröffentlichen, dann `IDEAS.md` mit ✅ und Versionsnummer committen und pushen, damit der Bot nichts als „umgesetzt“ schließt, was noch nicht ausgeliefert ist.
