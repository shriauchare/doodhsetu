# DoodhSetu — GPS Milk & Farm-Fresh Marketplace

Full-stack web + mobile application connecting local dairy farmers, gaushalas, and farm providers with nearby customers.

## Architecture

| Folder | Stack | Port |
|---|---|---|
| `backend/` | Java 17 · Spring Boot 3.4 · Spring Security (JWT) · JPA · **SQL Server 2022** | `8080` |
| `web/` | Next.js 15 · React 19 · Tailwind CSS · EN / हिंदी / मराठी | `3000` |
| `mobile/` | React Native (Expo 52) · Android & iPhone · GPS (`expo-location`) | Expo Go |
| `db/` | SQL Server Express setup script (`setup-sqlserver.ps1`) | `1433` |

## Quick Start (Local Development)

### 1. Backend (Spring Boot + SQL Server)
Database `doodhsetu` and login `doodhsetu_app` are already configured on `localhost:1433`.
```powershell
cd backend
$env:Path = "$env:USERPROFILE\tools\apache-maven-3.9.9\bin;" + $env:Path
mvn spring-boot:run
```
*(Optional quick run without SQL Server: `mvn spring-boot:run -Dspring-boot.run.profiles=h2`)*

### 2. Web App (Next.js)
```powershell
cd web
npm.cmd run dev
```
Open **http://localhost:3000**.

### 3. Mobile App (Android & iOS via Expo)
```powershell
cd mobile
npm.cmd install
npx.cmd expo start
```
Scan the QR code in the **Expo Go** app on Android or iPhone. For a physical phone on Wi-Fi, set `EXPO_PUBLIC_API_URL=http://<YOUR_PC_IP>:8080`.

## Demo Logins (Dev OTP: `123456`)

| Role | Mobile Number | Name |
|---|---|---|
| **Customer** | `9822000010` | Aarav Kulkarni (Kothrud, Pune) |
| **Customer** | `9822000011` | Priya Joshi (Baner, Pune) |
| **Provider** | `9822000001` | Sahyadri Gir Gaushala (A2 Gir Cow Milk, Bilona Ghee, Paneer) |
| **Provider** | `9822000002` | Patil Murrah Buffalo Dairy |
| **Provider** | `9822000003` | Deshmukh Country Farm (Milk, Gavran Eggs, Desi Chicken) |
| **Admin** | `9000000001` | DoodhSetu Platform Owner |

## Going Live (Production Environment Variables)

Set these before deploying to production:
- `DB_URL`, `DB_USER`, `DB_PASSWORD` — production SQL Server credentials
- `JWT_SECRET` — strong 64+ char random secret
- `OTP_DEV_MODE=false`, `SEED_DEMO=false`
- **SMS (MSG91):** `SMS_PROVIDER=msg91`, `MSG91_AUTH_KEY`, `MSG91_OTP_TEMPLATE`, `MSG91_FLOW_TEMPLATE`
- **WhatsApp Cloud API:** `WHATSAPP_PROVIDER=meta`, `WA_PHONE_NUMBER_ID`, `WA_ACCESS_TOKEN`, `WA_VERIFY_TOKEN`
- **Razorpay (with 2% Route Commission Split):** `RAZORPAY_MODE=live`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
