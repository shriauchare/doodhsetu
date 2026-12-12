# GavranSetu — Production Deployment Guide

## 1. Push Code to GitHub
1. Create an empty repository named `doodhsetu` at https://github.com/new.
2. Push your local `main` branch:
   ```powershell
   cd C:\Users\shrip\.gemini\antigravity\scratch\doodhsetu
   git remote add origin https://github.com/<YOUR_USERNAME>/doodhsetu.git
   git push -u origin main
   ```
   GitHub Actions (`.github/workflows/ci.yml`) will automatically verify the Spring Boot and Next.js builds on every push.

---

## 2. Deploy Backend + SQL Server (2 Options)

### Option A — Single Cloud VPS with Docker (Recommended for MVP, ~₹800–₹1,500/mo)
Works on AWS Lightsail (Mumbai), DigitalOcean (Bangalore), or Hostinger VPS (4 GB RAM recommended for SQL Server 2022).
```bash
git clone https://github.com/<YOUR_USERNAME>/doodhsetu.git
cd doodhsetu
cp .env.example .env
# Edit .env with strong DB_PASSWORD, JWT_SECRET, Razorpay, MSG91, WhatsApp keys
docker compose up -d --build
```
Point `api.gavransetu.in` to your VPS IP (port 8080 behind Nginx/Caddy with free Let's Encrypt HTTPS).

### Option B — Managed Cloud
- **Database:** Azure SQL Database (Free tier available) or AWS RDS SQL Server Express (Mumbai `ap-south-1`).
- **Backend API:** Deploy `backend/Dockerfile` to Render, Railway, or Azure Container Apps with the env vars from `.env.example`.

---

## 3. Deploy Web App on Vercel (Free Tier)
1. Go to https://vercel.com/new and import your `doodhsetu` GitHub repo.
2. Set **Root Directory** to `web`.
3. Add Environment Variable:
   - `NEXT_PUBLIC_API_URL` = `https://api.gavransetu.in`
4. Click **Deploy** and attach your custom domain `gavransetu.in`.

---

## 4. Build Android (Play Store) & iPhone (App Store) Apps
Expo EAS builds both Android and iOS in the cloud (no Mac required for iPhone builds!):
```powershell
cd C:\Users\shrip\.gemini\antigravity\scratch\doodhsetu\mobile
npm.cmd install -g eas-cli
eas login
eas build:configure
# Test Android APK to install directly on phones:
eas build --platform android --profile preview
# Production Play Store (.aab) & App Store (.ipa):
eas build --platform all --profile production
```

---

## 5. Production Checklist Before Launch
- [ ] Set `OTP_DEV_MODE=false` and `SEED_DEMO=false`
- [ ] Set a strong random 64-char `JWT_SECRET`
- [ ] Configure `CORS_ORIGINS=https://gavransetu.in,https://www.gavransetu.in`
- [ ] Enable **Razorpay Route** and add each provider's linked account ID (`acc_xxx`) in Admin Panel for automatic 2% commission split
- [ ] Complete **TRAI DLT** template registration in **MSG91** for OTP & payment reminders
- [ ] Connect **Meta WhatsApp Cloud API** webhook to `https://api.gavransetu.in/api/webhooks/whatsapp`
