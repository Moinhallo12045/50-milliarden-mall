# Feedback-Issue-Webhook (Cloudflare Worker Proxy)

Das In-Game-Feedback-Formular funktioniert im **Hybrid-Modus**:
- **Ohne Webhook-URL (sofort einsatzbereit):** Öffnet ein fertig vorausgefülltes GitHub-Issue im Browser (inkl. Kategorie, Label & optionaler anonymer Technik-Infos).
- **Mit diesem Cloudflare Worker (vollautomatische GitHub Issues ohne Token im Client):** Sendet einen sicheren `POST`-Request an deinen Worker, der das geheime `GITHUB_TOKEN` ausschließlich serverseitig nutzt und direkt ein GitHub Issue anlegt.

## Einrichtung in 3 Minuten

1. **Fine-Grained GitHub Personal Access Token erstellen:**
   - GitHub → *Settings → Developer settings → Personal access tokens → Fine-grained tokens*
   - Repository access: **Only select repositories** → `Moinhallo12045/50-milliarden-mall`
   - Repository permissions: **Issues → Read and write** (alle anderen Rechte aus lassen!)

2. **Cloudflare Worker deployen:**
   ```bash
   cd worker
   npx wrangler login
   npx wrangler secret put GITHUB_TOKEN   # hier den GitHub-Token einfügen
   npx wrangler deploy
   ```
   Cloudflare gibt dir danach deine HTTPS-URL aus, z. B. `https://mall50b-feedback-webhook.<dein-subdomain>.workers.dev`.

3. **Webhook-URL in GitHub Actions hinterlegen:**
   - GitHub-Repo → *Settings → Secrets and variables → Actions → Variables → New repository variable*
   - Name: `VITE_FEEDBACK_WEBHOOK_URL`
   - Value: deine Cloudflare-Worker-URL aus Schritt 2
   - Beim nächsten Web-Deploy oder Desktop-Release wird die Webhook-URL automatisch einkompiliert!
