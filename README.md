# SHEHAB STORE — Service-Oriented E-Commerce Platform

Complete Service-Oriented Architecture (SOA) E-Commerce & Live Order Tracking platform (**SHEHAB STORE**) built for **CS425: Service-Oriented Computing**.

## Live Deployment

- **Storefront (Vercel):** https://shehabproject.vercel.app
- **API Gateway (Railway):** https://novacart-api-gateway-production-5080148a.up.railway.app

## Features

- **Modern Animated Storefront (`SHEHAB STORE`):** Interactive Aurora + Canvas particle backdrop, **14-item Gaming & Studio Catalog** (PS5 Slim, Xbox Series X, Nintendo Switch OLED, Nintendo Wii, PSP Collector, physical games, controllers & workstations), GPS-based country detection (**Egypt 🇪🇬** / **United States 🇺🇸**) with automatic **EGP (ج.م) / USD ($)** currency conversion, and verified product reviews.
- **Promo Codes, PDF Invoices & Live Toasts:** Server-validated promo codes (`SHEHAB10`, `GAMER20`, `VIP15`) at checkout, one-click printable **PDF Invoice**, and global floating **Live WebSocket Toast** notifications across all pages.
- **Real-Time WebSocket Tracking & Live Support Chat:** Instant `Socket.IO` shipment status updates (`/track` & Navbar bell) plus live bidirectional **Customer Service Chat** (`SupportChatWidget` ↔ `/support` Inbox).
- **NestJS Swagger (`/docs`), Global Exception Filter & CI:** Interactive OpenAPI `/docs` on `orders-service`, `notifications-service`, and `inventory-service`, unified `AllExceptionsFilter`, Node unit tests (`orders-service` + `notifications-service`), and GitHub Actions CI (`.github/workflows/ci.yml`).
- **Role-Based Dashboards:**
  - **Customer:** Shop, review products, apply promo codes, download PDF invoices, and track deliveries live.
  - **Admin (`/admin`):** Add/remove products, manage stock, create users, and assign roles & granular permissions.
  - **Delivery (`/delivery`):** Courier dispatch queue and milestone updates.
  - **Customer Service (`/support`):** Real-time WebSocket Customer Chat Inbox + order resolution and refunds.

## System Components

| Component | Port | Database | Role |
| :--- | :--- | :--- | :--- |
| `apps/frontend` | `3100` | — | Next.js 15 App Router (SSG `/about`, ISR `/catalog`, SSR `/orders`, CSR + WS `/track`) |
| `services/api-gateway` | `3000` | — | Shared API Gateway (`/api/*` proxy + `/api/health`) |
| `services/auth-service` | `3001` | `novacart_auth` | Shared JWT Auth, RBAC & Granular Permissions service |
| `services/orders-service` | `3002` | `novacart_orders` | **Student Service 1** — Order orchestration + Teammate Inventory integration |
| `services/notifications-service` | `3003` | `novacart_notifications` | **Student Service 2** — Persistent alerts + **WebSockets** (`Socket.IO`) |
| `services/inventory-service` | `3004` | `novacart_inventory` | Teammate integration service (Catalog + stock reserve/release) |

## Quick Start (Local)

```powershell
# 1. Install dependencies across all 6 packages
npm run install:all

# 2. Build all NestJS services & Next.js frontend
npm run build:all

# 3. Start full stack (with in-memory MongoDB fallback if no local mongod is running)
npm run start:memory
```

Then open **http://localhost:3100**.

Demo accounts:
- **Customer:** `shehab.customer@gmail.com` / `Customer123!`
- **Admin:** `shehab.admin@outlook.com` / `Admin123!`
- **Delivery:** `shehab.delivery@yahoo.com` / `Delivery123!`
- **Customer Service:** `shehab.support@hotmail.com` / `Support123!`

## Automated E2E Verification

With the stack running (`npm run start:memory` or `docker compose up`):
```powershell
npm run verify:e2e
```

## Full Documentation

See [docs/DOCUMENTATION.md](./docs/DOCUMENTATION.md) for all 10 required CS425 documentation sections (architecture diagram, endpoints, schemas, WebSocket flow, Next.js rendering matrix, NestJS building blocks table, integration details, deployment guide, and testing steps).
