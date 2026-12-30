# External Security Tools Guide (SafeLine, OWASP ZAP, MobSF)

All three tools are **external Docker / CI tools** — they cannot be embedded as npm libraries inside Next.js or Express, and Docker is not installed on this machine. Here is how each applies to Qorvexa:

## 1. SafeLine WAF (`chaitin/SafeLine`)
- **What it is:** A self-hosted Docker reverse-proxy Web Application Firewall (WAF) placed in front of your server.
- **How Qorvexa handles it now:**
  - Lightweight in-app WAF middleware added at `backend/src/middleware/wafGuard.js` (blocks null bytes, path traversal, script probes in URLs, JNDI probes, `/etc/passwd`, dotfile probes, disallowed HTTP methods, and oversized URLs `> 2048` chars).
- **For Render deployment:** Render's managed PaaS does not run SafeLine as a kernel/Docker sidecar directly. Place **Cloudflare WAF (Free/Pro)** in front of your custom domain for edge WAF + DDoS + bot protection.
- **If moving to a VPS later:** Run SafeLine via Docker Compose in front of port `3000` (frontend) and port `5000` (backend) as your reverse proxy.

## 2. OWASP ZAP (`zaproxy/zaproxy`)
- **What it is:** Automated web app security scanner (DAST) that inspects running URLs for missing headers, cookie flags, XSS, and misconfigurations.
- **Already wired into this repo:** `.github/workflows/zap-baseline.yml`
  - Push to GitHub → **Actions → OWASP ZAP Baseline (Passive Staging Scan) → Run workflow** → enter your **own staging URL**.
  - Runs a safe **passive-only** baseline scan and attaches the report artifact without installing Docker locally.

## 3. MobSF (`MobSF/Mobile-Security-Framework-MobSF`)
- **What it is:** Security analyzer for compiled **mobile binaries** (`.apk`, `.ipa`, `.appx`).
- **Status for Qorvexa:** **N/A right now** — Qorvexa is a Next.js + Express web app (PWA), with no Android `.apk` or iOS `.ipa` binary.
- **When to use it:** Only if you later wrap Qorvexa into a mobile app (e.g., Capacitor, TWA, or Flutter), run MobSF against the built `.apk`/`.ipa` before uploading to Google Play / App Store.
