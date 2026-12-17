# SHEHAB STORE — Individual Student Documentation (CS425 Service-Oriented System)

> **System Name:** SHEHAB STORE (E-Commerce & Live Order Tracking Platform)  
> **Real-Time Method:** WebSockets (`Socket.IO` via `@nestjs/websockets`)  
> **Student Services:** `orders-service` (Port 3002) & `notifications-service` (Port 3003)  
> **Teammate Integration Service:** `inventory-service` (Port 3004)  
> **Shared Team Infrastructure:** `api-gateway` (Port 3000), `auth-service` (Port 3001), `frontend` (Next.js App Router, Port 3100)

---

## 1. Overview of Student's Microservices

My individual contribution consists of two independent NestJS microservices—each backed by its own isolated MongoDB database—along with the WebSocket real-time tracking/notification system, Next.js pages spanning CSR/SSR/SSG/ISR, and synchronous HTTP integration with the teammate's Inventory Service:

1. **Orders Service (`services/orders-service`) — Database: `novacart_orders`**
   - **Purpose:** Manages the complete lifecycle of customer orders (`PENDING` → `CONFIRMED` → `PACKING` → `SHIPPED` → `DELIVERED`, or `CANCELLED`), calculates totals from verified catalog prices, persists an immutable status timeline per order, provides admin order analytics, and orchestrates cross-service workflows with both the teammate's `inventory-service` and my `notifications-service`.
2. **Notifications Service (`services/notifications-service`) — Database: `novacart_notifications`**
   - **Purpose:** Persists user notification history and order event logs in its dedicated MongoDB database and operates a **Socket.IO WebSocket Gateway** (`NotificationsGateway`). Whenever an order is created, updated, or cancelled, `orders-service` pushes an authenticated internal event to `notifications-service`, which stores the notification and immediately broadcasts real-time updates to connected clients over WebSockets.

---

## 2. Architecture Diagram

```mermaid
flowchart LR
    Client["Next.js Frontend (:3100)<br/>SSG / ISR / SSR / CSR"]
    GW["API Gateway (:3000)<br/>Shared Team Component"]
    Auth["Auth Service (:3001)<br/>Shared Team Component"]
    Orders["Orders Service (:3002)<br/>Student Service 1"]
    Notif["Notifications Service (:3003)<br/>Student Service 2 + WebSocket Gateway"]
    Inv["Inventory Service (:3004)<br/>Teammate Service"]

    DB_Auth[("MongoDB<br/>novacart_auth")]
    DB_Orders[("MongoDB<br/>novacart_orders")]
    DB_Notif[("MongoDB<br/>novacart_notifications")]
    DB_Inv[("MongoDB<br/>novacart_inventory")]

    Client -- "HTTP REST (/api/*)" --> GW
    Client <-- "WebSockets (Socket.IO)" --> Notif
    GW --> Auth
    GW --> Orders
    GW --> Notif
    GW --> Inv

    Orders -- "POST /inventory/reserve & /release" --> Inv
    Orders -- "POST /notifications/events<br/>(x-internal-service-key)" --> Notif

    Auth --> DB_Auth
    Orders --> DB_Orders
    Notif --> DB_Notif
    Inv --> DB_Inv
```

---

## 3. API Endpoints Table

All HTTP responses from `orders-service` and `notifications-service` pass through `TransformLoggingInterceptor`, wrapping payloads in `{ success, service, timestamp, durationMs, data }`. External clients reach these endpoints via the API Gateway prefix `/api/...`.

### 3.1 Orders Service (`services/orders-service`, Gateway prefix `/api/orders`)

| Method | Path (Service / Gateway) | Purpose | Auth / Guard |
| :--- | :--- | :--- | :--- |
| `POST` | `/orders/validate-promo` (`/api/orders/validate-promo`) | Validate promotional discount codes (`SHEHAB10`, `GAMER20`, `VIP15`) against subtotal | `JwtAuthGuard` |
| `POST` | `/orders` (`/api/orders`) | Create order, apply promo discount, reserve stock in Inventory Service, emit WS event | `JwtAuthGuard` |
| `GET` | `/orders` (`/api/orders`) | List logged-in customer's orders (or all orders for `admin`/`staff`/`delivery`/`customer_service`) | `JwtAuthGuard` |
| `GET` | `/orders/stats` (`/api/orders/stats`) | Aggregate total orders, revenue, and counts by status | `JwtAuthGuard` + `RolesGuard('admin','staff','delivery','customer_service')` |
| `GET` | `/orders/:id` (`/api/orders/:id`) | Get single order details & timeline (validates `ObjectId` via pipe) | `JwtAuthGuard` + `ParseObjectIdPipe` |
| `PATCH` | `/orders/:id/status` (`/api/orders/:id/status`) | Update order status (`CONFIRMED`, `PACKING`, `SHIPPED`, `DELIVERED`, `CANCELLED`) | `JwtAuthGuard` + `RolesGuard('admin','staff','delivery','customer_service')` |
| `POST` | `/orders/:id/advance-demo` (`/api/orders/:id/advance-demo`) | Advance own order to next fulfillment stage for live WebSocket demo | `JwtAuthGuard` + `ParseObjectIdPipe` |
| `DELETE` | `/orders/:id` (`/api/orders/:id`) | Cancel order and release reserved stock back to teammate Inventory Service | `JwtAuthGuard` + `ParseObjectIdPipe` |
| `GET` | `/health` | Health check for `orders-service` | Public |

**Request Example (`POST /api/orders`):**
```json
{
  "items": [
    { "sku": "NC-LAPTOP-01", "quantity": 1 }
  ],
  "shippingAddress": "Building 4, Smart Village Tech Campus, Giza"
}
```

**Response Example (`201 Created`):**
```json
{
  "success": true,
  "service": "orders-service",
  "timestamp": "2026-12-04T15:30:00.000Z",
  "durationMs": 28,
  "data": {
    "_id": "67507a1b2f4e9c0012ab3456",
    "orderNumber": "NC-823412-419",
    "userId": "675079802f4e9c0012ab3001",
    "customerEmail": "shehab.customer@gmail.com",
    "items": [
      {
        "sku": "NC-LAPTOP-01",
        "name": "AeroBook Pro 14\"",
        "unitPrice": 1299,
        "quantity": 1
      }
    ],
    "totalAmount": 1299,
    "shippingAddress": "Building 4, Smart Village Tech Campus, Giza",
    "status": "PENDING",
    "timeline": [
      {
        "status": "PENDING",
        "note": "Order placed and inventory reserved via teammate Inventory Service",
        "timestamp": "2026-12-04T15:30:00.000Z"
      }
    ]
  }
}
```

### 3.2 Notifications Service (`services/notifications-service`, Gateway prefix `/api/notifications`)

| Method | Path (Service / Gateway) | Purpose | Auth / Guard |
| :--- | :--- | :--- | :--- |
| `POST` | `/notifications/events` | Internal webhook/event receiver called by `orders-service` to persist & push WS event | `InternalServiceGuard` (`x-internal-service-key`) |
| `GET` | `/notifications` (`/api/notifications`) | Fetch recent notifications for authenticated user (`?unreadOnly=true` optional) | `JwtAuthGuard` |
| `GET` | `/notifications/unread-count` | Return `{ unreadCount }` for the authenticated user | `JwtAuthGuard` |
| `GET` | `/notifications/support/messages` | Fetch persisted real-time support chat history for customer thread or support desk | `JwtAuthGuard` |
| `POST` | `/notifications/support/messages` | Persist customer/agent support message and broadcast live via Socket.IO `support:message` | `JwtAuthGuard` |
| `PATCH` | `/notifications/:id/read` | Mark a single notification as read | `JwtAuthGuard` + `ParseObjectIdPipe` |
| `PATCH` | `/notifications/read-all` | Mark all unread notifications for user as read | `JwtAuthGuard` |
| `DELETE` | `/notifications/:id` | Delete a notification owned by the user | `JwtAuthGuard` + `ParseObjectIdPipe` |
| `GET` | `/health` | Health check for `notifications-service` | Public |

**Request Example (`POST /notifications/events` — Internal Service-to-Service):**
```json
{
  "userId": "675079802f4e9c0012ab3001",
  "orderId": "67507a1b2f4e9c0012ab3456",
  "orderNumber": "NC-823412-419",
  "eventType": "ORDER_STATUS_UPDATED",
  "status": "SHIPPED",
  "title": "Order NC-823412-419: SHIPPED",
  "message": "Fulfillment step advanced to SHIPPED"
}
```

**Response Example (`201 Created`):**
```json
{
  "success": true,
  "service": "notifications-service",
  "timestamp": "2026-12-04T15:32:10.000Z",
  "durationMs": 9,
  "data": {
    "_id": "67507a9a8b123c0015cd9876",
    "userId": "675079802f4e9c0012ab3001",
    "orderId": "67507a1b2f4e9c0012ab3456",
    "orderNumber": "NC-823412-419",
    "eventType": "ORDER_STATUS_UPDATED",
    "status": "SHIPPED",
    "title": "Order NC-823412-419: SHIPPED",
    "message": "Fulfillment step advanced to SHIPPED",
    "read": false
  }
}
```

---

## 4. Database Schemas

Each student microservice owns a completely separate MongoDB database:

### 4.1 `novacart_orders` → Collection: `orders`
Defined in `services/orders-service/src/orders/schemas/order.schema.ts`:

| Field | Type | Constraints / Default | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto-generated | Primary key |
| `orderNumber` | `String` | `required`, `unique` | Human-readable code (`NC-xxxxxx-xxx`) |
| `userId` | `String` | `required`, `index` | JWT `sub` of customer from Auth Service |
| `customerEmail` | `String` | `required` | Customer email snapshot |
| `items` | `Array<OrderLineItem>` | `required` | Embedded `{ sku, name, unitPrice, quantity }` |
| `totalAmount` | `Number` | `required`, `min: 0` | Computed sum of `unitPrice * quantity` |
| `shippingAddress` | `String` | `required` | Delivery address |
| `status` | `String` | `enum`: `PENDING`, `CONFIRMED`, `PACKING`, `SHIPPED`, `DELIVERED`, `CANCELLED` | Current lifecycle state |
| `timeline` | `Array<TimelineEntry>` | `default: []` | Array of `{ status, note, timestamp }` |
| `createdAt` / `updatedAt` | `Date` | Mongoose `timestamps: true` | Audit timestamps |

### 4.2 `novacart_notifications` → Collection: `notifications`
Defined in `services/notifications-service/src/notifications/schemas/notification.schema.ts`:

| Field | Type | Constraints / Default | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto-generated | Primary key |
| `userId` | `String` | `required`, `index` | Target user ID |
| `orderId` | `String` | `required`, `index` | Related order ID |
| `orderNumber` | `String` | `required` | Related order number |
| `eventType` | `String` | `enum`: `ORDER_CREATED`, `ORDER_STATUS_UPDATED`, `ORDER_CANCELLED` | Event classification |
| `status` | `String` | `required` | Order status snapshot |
| `title` | `String` | `required` | Notification headline |
| `message` | `String` | `required` | Human-readable event message |
| `read` | `Boolean` | `default: false` | Read/unread indicator |
| `createdAt` / `updatedAt` | `Date` | Mongoose `timestamps: true` | Audit timestamps |

---

## 5. Real-Time Feature: WebSockets (`Socket.IO`)

- **Method Used:** **WebSockets** via `@nestjs/websockets`, `@nestjs/platform-socket.io`, and `socket.io` (client: `socket.io-client`).
- **Why WebSockets Were Chosen:**
  1. Order tracking and live notification badges benefit from **bi-directional communication**: the browser sends room-subscription messages (`subscribeOrder`, `unsubscribeOrder`) and authenticates on handshake (`auth.token`), while the server immediately pushes status transitions without polling overhead.
  2. Compared to HTTP short polling, WebSockets eliminate wasted empty requests; compared to SSE, WebSockets natively support client-to-server room switching when a user selects different orders on `/track`.

### Event Flow
1. User logs in on `/login` and opens `/track` (or any page with `Navbar`).
2. Browser connects to `notifications-service` (`NEXT_PUBLIC_WS_URL`) with `{ auth: { token } }`.
3. `NotificationsGateway.handleConnection` verifies the JWT and joins the socket to room `user:<userId>`.
4. On `/track`, the client emits `subscribeOrder` with `{ orderId }` to join room `order:<orderId>`.
5. When an order is created (`POST /api/orders`) or updated (`PATCH /api/orders/:id/status` or `POST /api/orders/:id/advance-demo`), `orders-service` calls `POST /notifications/events` on `notifications-service`.
6. `NotificationsService` saves the document to `novacart_notifications` and calls `NotificationsGateway.emitOrderEvent(...)`, emitting:
   - `notification:new` → room `user:<userId>` (updates Navbar bell counter & dropdown instantly)
   - `order:update` → room `order:<orderId>` (updates `/track` progress stepper & live feed instantly)

### How to Test WebSockets
1. Open `/login`, click **Customer** (`shehab.customer@gmail.com`) → **Sign In**.
2. Add any product on `/catalog` and complete checkout on `/checkout`. You are redirected to `/track?orderId=...`.
3. Verify the **Live Tracking Active** status pill appears at the top right (backed by an authenticated `socket.io-client` connection).
4. Click **Simulate Next Step** (or update the order from `/delivery` / `/support` / `/admin`) — observe the progress stepper jump from `PENDING` → `CONFIRMED` → `PACKING` → `SHIPPED` → `DELIVERED`, the Live Status Feed populate immediately, and the Navbar notification bell increment with zero page reload.

---

## 6. Next.js Pages & Rendering Methods

| Route | File Path | Rendering Method | Reason |
| :--- | :--- | :--- | :--- |
| `/about` | `apps/frontend/src/app/about/page.tsx` | **SSG** (`export const dynamic = 'force-static'`) | Brand story, fulfillment hubs, and contact policy rarely change; pre-rendering at build time gives maximum performance and zero runtime server cost. |
| `/`, `/catalog`, `/catalog/[id]` | `apps/frontend/src/app/page.tsx`, `catalog/page.tsx`, `catalog/[id]/page.tsx` | **ISR** (`export const revalidate = 60`) | Storefront catalog and stock counts update periodically; ISR serves fast cached HTML while revalidating live inventory every 60 seconds. |
| `/orders` | `apps/frontend/src/app/orders/page.tsx` | **SSR** (`export const dynamic = 'force-dynamic'`) | Order history is user-specific and requires reading the `novacart_token` cookie on the server per request with `cache: 'no-store'` so users always see live persisted status. |
| `/track`, `/checkout`, `/login`, `/admin`, `/delivery`, `/support` | `apps/frontend/src/app/track/page.tsx`, `checkout/page.tsx`, `login/page.tsx`, `admin/page.tsx`, `delivery/page.tsx`, `support/page.tsx` | **CSR** (`'use client'`) | Requires browser-only APIs (`localStorage`, `document.cookie`, GPS Geolocation, interactive cart state, role dashboards, and persistent `socket.io-client` WebSocket connections). |

---

## 7. NestJS Building Blocks & File Mapping

Every required NestJS building block is implemented in **both** student microservices:

| Building Block | `orders-service` File(s) | `notifications-service` File(s) | Purpose |
| :--- | :--- | :--- | :--- |
| **Module** | `src/app.module.ts`, `src/orders/orders.module.ts`, `src/integration/integration.module.ts` | `src/app.module.ts`, `src/notifications/notifications.module.ts` | Organizes Mongoose schemas, JWT config, DI providers, and controllers |
| **Controller** | `src/orders/orders.controller.ts`, `src/health.controller.ts` | `src/notifications/notifications.controller.ts`, `src/health.controller.ts` | Defines REST route handlers and binds guards/pipes/interceptors |
| **Service** | `src/orders/orders.service.ts`, `src/integration/inventory-client.service.ts`, `src/integration/notifications-client.service.ts` | `src/notifications/notifications.service.ts`, `src/notifications/notifications.gateway.ts` | Encapsulates business logic, MongoDB persistence, HTTP integration, and WebSocket emission |
| **Pipes** | `src/main.ts` (`ValidationPipe`), `src/common/pipes/parse-object-id.pipe.ts` (`ParseObjectIdPipe`) | `src/main.ts` (`ValidationPipe`), `src/common/pipes/parse-object-id.pipe.ts` (`ParseObjectIdPipe`) | Validates DTO payloads and rejects malformed MongoDB `ObjectId` route params (`400 Bad Request`) |
| **Interceptor** | `src/common/interceptors/transform-logging.interceptor.ts` | `src/common/interceptors/transform-logging.interceptor.ts` | Measures execution duration, logs requests, and wraps responses in a standard JSON envelope |
| **DTO** | `src/orders/dto/create-order.dto.ts` (includes `ValidatePromoDto`), `update-order-status.dto.ts`, `order-query.dto.ts` | `src/notifications/dto/create-notification-event.dto.ts`, `query-notifications.dto.ts`, `support-message.dto.ts` | Enforces strict input validation (`class-validator`) and Swagger `@ApiProperty` metadata |
| **Exception Filter** | `src/common/filters/all-exceptions.filter.ts` | `src/common/filters/all-exceptions.filter.ts` | Catches all HTTP & runtime errors globally into a unified JSON error envelope |
| **OpenAPI / Swagger** | `src/main.ts` (`/docs`) | `src/main.ts` (`/docs`) | Exposes interactive Swagger API Explorer with JWT Bearer auth on `/docs` |
| **Guard** | `src/common/guards/jwt-auth.guard.ts`, `roles.guard.ts`, `roles.decorator.ts` | `src/common/guards/jwt-auth.guard.ts`, `internal-service.guard.ts` | Authenticates JWT Bearer tokens, enforces RBAC (`admin`/`staff`/`delivery`/`customer_service`), and secures internal service-to-service event webhooks |

---

## 8. Integration with Teammate's Service (`inventory-service`)

- **Integrated Service:** `inventory-service` (`services/inventory-service`, Port `3004`, DB `novacart_inventory`).
- **Integration Client:** `services/orders-service/src/integration/inventory-client.service.ts`.
- **Workflow & Compensation Pattern:**
  1. **Catalog Display (ISR):** Next.js `/catalog` fetches product listings via `GET /api/inventory/products`.
  2. **Order Placement (`POST /orders`):** Before writing an order to `novacart_orders`, `OrdersService` synchronously calls `POST {INVENTORY_SERVICE_URL}/inventory/reserve` with `[{ sku, quantity }]`.
     - If stock is insufficient (`400 Bad Request`), `orders-service` aborts order creation so no invalid order is persisted.
     - If MongoDB persistence fails after reservation, `orders-service` invokes `POST /inventory/release` as a compensating rollback.
  3. **Order Cancellation (`DELETE /orders/:id`):** `OrdersService` calls `POST {INVENTORY_SERVICE_URL}/inventory/release` to restore stock in `novacart_inventory`.

---

## 9. Deployment Guide & Environment Variables

### Platform Architecture
Because **Vercel Serverless Functions** do not support long-lived stateful WebSocket connections (`Socket.IO`), the online deployment topology is:
- **Next.js Frontend (`apps/frontend`)** → **Vercel**
- **NestJS Microservices & API Gateway** (`api-gateway`, `auth-service`, `orders-service`, `notifications-service`, `inventory-service`) → **Railway** (supports persistent Node.js servers & WebSockets natively)
- **Databases** → **MongoDB Atlas** (4 separate databases: `novacart_auth`, `novacart_orders`, `novacart_notifications`, `novacart_inventory`).

### Online Service URLs
| Component | Platform | Online URL |
| :--- | :--- | :--- |
| Frontend (Next.js) | Vercel | `https://shehabproject.vercel.app` |
| API Gateway | Railway | `https://novacart-api-gateway-production-5080148a.up.railway.app` |
| Auth Service | Railway | `https://novacart-auth-service-production.up.railway.app` |
| Orders Service | Railway | `https://novacart-orders-service-production.up.railway.app` |
| Notifications Service (HTTP + WebSockets) | Railway | `https://novacart-notifications-service-production.up.railway.app` |
| Inventory Service (Teammate Integration) | Railway | `https://novacart-inventory-service-production.up.railway.app` |

### Environment Variable Names (Names Only — No Secrets)

| Service | Required Environment Variables |
| :--- | :--- |
| `auth-service` | `PORT`, `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGINS`, `SMTP_USER` / `SMTP_PASS` (or `RESEND_API_KEY`) |
| `api-gateway` | `PORT`, `JWT_SECRET`, `AUTH_SERVICE_URL`, `ORDERS_SERVICE_URL`, `NOTIFICATIONS_SERVICE_URL`, `INVENTORY_SERVICE_URL`, `CORS_ORIGINS` |
| `orders-service` | `PORT`, `MONGODB_URI`, `JWT_SECRET`, `INTERNAL_SERVICE_KEY`, `INVENTORY_SERVICE_URL`, `NOTIFICATIONS_SERVICE_URL`, `CORS_ORIGINS` |
| `notifications-service` | `PORT`, `MONGODB_URI`, `JWT_SECRET`, `INTERNAL_SERVICE_KEY`, `CORS_ORIGINS` |
| `inventory-service` | `PORT`, `MONGODB_URI`, `JWT_SECRET`, `INTERNAL_SERVICE_KEY`, `CORS_ORIGINS` |
| `frontend` | `NEXT_PUBLIC_API_GATEWAY_URL`, `NEXT_PUBLIC_WS_URL`, `API_GATEWAY_INTERNAL_URL` |

---

## 10. How to Run and Test Locally

### Option A: Zero-Dependency Local Run (Using Built-in In-Memory MongoDB)
```powershell
cd D:\cs425-soa-project
npm run install:all
npm run build:all
npm run start:memory
```

### Option B: With Local MongoDB or Docker Compose
```powershell
cd D:\cs425-soa-project
docker compose up --build
```

### Automated Unit Tests & E2E Verification
Run NestJS service unit tests (with `.github/workflows/ci.yml` executing on every push):
```powershell
npm --prefix services/orders-service test
npm --prefix services/notifications-service test
```

With the full stack running (`npm run start:memory` or `docker compose up`):
```powershell
cd D:\cs425-soa-project
npm run verify:e2e
```
This script verifies API Gateway routing, JWT login, Teammate Inventory stock reservation & release, `ParseObjectIdPipe` (`400`), `RolesGuard` (`403` vs `200`), real-time WebSocket `order:update` & `notification:new` delivery, and all Next.js rendering routes (`/about`, `/catalog`, `/orders`, `/track`).

### Live Production Screenshots (`https://shehabproject.vercel.app`)

| Storefront Home (Hero & Consoles) | 14-Item Gaming & Studio Catalog (ISR) |
| :---: | :---: |
| ![SHEHAB STORE Home](./screenshots/01-home.png) | ![SHEHAB STORE Catalog](./screenshots/02-catalog.png) |

| Product Detail & Verified Reviews (`/catalog/SH-PS5-07`) | Multi-Role Sign-In Portal (`/login`) |
| :---: | :---: |
| ![PlayStation 5 Product Detail](./screenshots/03-product-ps5.png) | ![Role Login Portal](./screenshots/04-login.png) |

![About Us SSG Page](./screenshots/05-about.png)

### Browser Walkthrough & Demo Checklist
1. Open `https://shehabproject.vercel.app/login` → Sign in with your account credentials.
2. Browse **PS5, Xbox Series X, Nintendo Switch OLED, Wii, PSP & Games** on `/catalog` (**ISR**), open `/catalog/SH-PS5-07` to submit a **Verified Customer Review**, and test GPS Country/Currency switching (Egypt `ج.م` / USA `$`).
3. On `/checkout` (**CSR**), apply promo code **`SHEHAB10`** or **`GAMER20`** and complete your order.
4. On `/track` (**CSR + WebSockets**), verify **Live Tracking Active**, click **Simulate Next Step** (triggers live stepper + bottom-left **Live Toast** + Navbar bell), and click **PDF Invoice** to print/save receipt.
5. Open `/orders` (**SSR**) and `/about` (**SSG**), and test real-time chat between the storefront **Customer Service Widget** and `/support` (**Customer Service**).
