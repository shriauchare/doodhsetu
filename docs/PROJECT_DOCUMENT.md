# DoodhSetu — Project Documentation

![DoodhSetu Logo](../web/public/logo.jpg)

**DoodhSetu** (*"Milk Bridge"*) is a full-stack, GPS-based **Web + Android + iPhone** marketplace connecting local milk providers, dairy farmers, and gaushalas directly with nearby customers for fresh milk, ghee, paneer, curd, butter, buttermilk, country eggs, and farm chicken.

- **Supported Languages:** English · हिंदी (Hindi) · मराठी (Marathi)
- **Platforms:** Web Application (Next.js 15) · Android & iPhone Mobile App (React Native / Expo SDK 58) · REST API (Java 17 Spring Boot + SQL Server 2022)

---

## 1. System Architecture

```mermaid
flowchart LR
  WEB["Web App (Next.js 15)"] --> API["Spring Boot 3.4 REST API (Java 17)"]
  MOB["Android & iPhone App (React Native / Expo)"] --> API
  API --> DB[("Microsoft SQL Server 2022")]
  API --> RZ["Razorpay Route (2% Commission Split)"]
  API --> SMS["MSG91 (DLT SMS & OTP)"]
  API --> WA["Meta WhatsApp Cloud API Bot"]
  API --> FS["Media Storage (/uploads)"]
```

---

## 2. Application Screenshots

### Web — Home, Promo Carousel & Nearby Farms
![Web Home](./screenshots/01_web_home.png)
![Nearby Farms Grid](./screenshots/02_web_farms_grid.png)

### Web — Provider & Products Catalog
![Provider Detail](./screenshots/03_web_provider_detail.png)

### Web — Customer Panel & Monthly Milk Calendar
![Customer Milk Calendar](./screenshots/04_web_customer_calendar.png)

### Web — Provider Dashboard
![Provider Dashboard](./screenshots/05_web_provider_dashboard.png)

### Web — Admin Panel (2% Revenue & Promo Banners)
![Admin Panel](./screenshots/06_web_admin_panel.png)

### Mobile Application (Android & iPhone — React Native Expo)
| Explore & Promo Carousel | Provider & Products |
|---|---|
| ![Mobile Explore](./screenshots/08_mobile_app_explore.png) | ![Mobile Provider](./screenshots/09_mobile_app_provider.png) |

| Plan / Order Popup Modal | Cart & Final Submit |
|---|---|
| ![Mobile Plan Modal](./screenshots/10_mobile_app_plan_modal.png) | ![Mobile Cart Submit](./screenshots/11_mobile_app_cart_submit.png) |

| My Plans & Next-Day Orders | Digital Khata & Pay Online |
|---|---|
| ![Mobile Plans](./screenshots/12_mobile_app_plans.png) | ![Mobile Khata](./screenshots/13_mobile_app_khata.png) |

**Printable PDF Version:** [DoodhSetu_Project_Document.pdf](./DoodhSetu_Project_Document.pdf)

---

## 3. Core Capabilities
- **Mobile OTP Login & JWT Auth** (`CUSTOMER`, `PROVIDER`, `ADMIN`)
- **GPS Provider Discovery** with radius filtering, verified badges, farm photos, and animal listings
- **Flexible Plans & Next-Day Orders:** One-Day, Weekly, Monthly, Yearly plans + next-day orders requiring provider stock confirmation + Mobile Plan/Order modal with Cart checkout
- **Digital Khata & 2% Revenue Split:** Cash ledger + Razorpay Route online payment split (₹2 per ₹100) + Printable monthly bills
- **SMS (MSG91) & WhatsApp Bot:** EN/HI/MR notifications + interactive WhatsApp bot (`1` pause tomorrow, `2` check dues, `3` today's deliveries)
- **Admin Promotional Banners:** Dynamic promo carousel managed directly from `/admin`

For setup & production deployment steps, see [../README.md](../README.md) and [../DEPLOYMENT.md](../DEPLOYMENT.md).
