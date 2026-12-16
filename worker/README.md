# Feedback-Issue-Webhook (Cloudflare Worker Proxy)

Der Cloudflare Worker läuft produktiv unter:
`https://mall50b-feedback-webhook.22144.workers.dev`

Das In-Game-Feedback-Formular funktioniert im **Hybrid-Modus**:
- **Mit `GITHUB_TOKEN`-Secret im Cloudflare Worker:** Sendet einen sicheren `POST`-Request an den Worker, der das geheime `GITHUB_TOKEN` ausschließlich serverseitig nutzt und direkt ein GitHub Issue anlegt.
- **Fallback (ohne Token oder bei Netzwerkfehler):** Bietet per 1 Klick ein fertig vorausgefülltes GitHub Issue im Browser an (kein Token im Client!).

## `GITHUB_TOKEN`-Secret sicher hinterlegen (einmalig)

1. **Fine-Grained GitHub Personal Access Token erstellen:**
   - GitHub → *Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token*
   - Repository access: **Only select repositories** → `Moinhallo12045/50-milliarden-mall`
   - Repository permissions: **Issues → Read and write** (alle anderen Rechte auf *No access* lassen!)

2. **Secret im Cloudflare Dashboard hinterlegen (ohne CLI):**
   - Öffne im Cloudflare Dashboard: *Workers & Pages → `mall50b-feedback-webhook` → Settings → Variables and Secrets → Add*
   - Type: **Secret**, Variable name: `GITHUB_TOKEN`, Value: dein Fine-Grained Token → **Deploy**
   - *(Alternativ im eigenen Terminal: `cd worker && npx wrangler login && npx wrangler secret put GITHUB_TOKEN`)*

3. **Gesundheitscheck prüfen:**
   - `GET https://mall50b-feedback-webhook.22144.workers.dev/health` zeigt `"tokenConfigured": true`, sobald das Secret aktiv ist.
