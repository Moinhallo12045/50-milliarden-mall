# Feedback-Issue-Webhook (Cloudflare Worker Proxy)

Der Cloudflare Worker läuft produktiv unter:
`https://mall50b-feedback-webhook.22144.workers.dev`

## Endpunkte

- `GET /` oder `GET /health` – Minimaler Gesundheits-Check (`{ "ok": true, "service": "mall50b-feedback-webhook" }`).
- `POST /` – Validiert Eingaben, baut Titel, Label und Markdown serverseitig, erstellt ein GitHub Issue über `GITHUB_TOKEN` und liefert `issueNumber`, `issueUrl` und einen zustandslosen `HMAC-SHA256`-`replyToken`.
- `POST /status` – Ruft Status und Kommentare (bis 100 pro Issue) für bis zu 15 eigene Meldungen gebündelt ab (`STATUS_RATE_LIMITER`).
- `POST /reply` – Verifiziert `replyToken` serverseitig und hängt eine Spieler-Antwort an das zugehörige Issue an (`FEEDBACK_RATE_LIMITER`).

Unbekannte `POST`-Pfade liefern `404`, nicht erlaubte Origins (einschließlich `Origin: null`) `403`. Ist der Worker nicht erreichbar, fällt das Spiel im Browser auf ein vorausgefülltes GitHub-Issue-Formular zurück.

## Secrets & Bindings

1. **Fine-Grained GitHub Personal Access Token (`GITHUB_TOKEN`):**
   - GitHub → *Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token*
   - Repository access: **Only select repositories** → `Moinhallo12045/50-milliarden-mall`
   - Repository permissions: **Issues → Read and write** (alle anderen Rechte auf *No access* lassen)

2. **Eigenes HMAC-Secret für Spieler-Antworten (`REPLY_TOKEN_SECRET`):**
   - Zufälliger 256-Bit-Schlüssel, getrennt von `GITHUB_TOKEN`.
   - Bei einer späteren Rotation kann der vorherige Schlüssel vorübergehend als `REPLY_TOKEN_SECRET_PREV` hinterlegt werden; ältere Tokens bleiben nahtlos prüfbar.

3. **Secrets in Cloudflare hinterlegen:**
   - Dashboard: *Workers & Pages → `mall50b-feedback-webhook` → Settings → Variables and Secrets → Add* (Type: **Secret** für `GITHUB_TOKEN` und `REPLY_TOKEN_SECRET`)
   - Oder per Wrangler CLI:
     ```bash
     cd worker
     npx wrangler secret put GITHUB_TOKEN
     npx wrangler secret put REPLY_TOKEN_SECRET
     ```

4. **Rate-Limiter-Bindings (`worker/wrangler.toml`):**
   - `FEEDBACK_RATE_LIMITER` (`namespace_id = "1001"`, 5 Schreib-Anfragen / 60 s)
   - `STATUS_RATE_LIMITER` (`namespace_id = "1002"`, 30 Status-Abfragen / 60 s)

5. **Gesundheitscheck prüfen:**
   - `curl -sS https://mall50b-feedback-webhook.22144.workers.dev/health` liefert `{"ok":true,"service":"mall50b-feedback-webhook"}`.
