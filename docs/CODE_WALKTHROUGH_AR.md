# دليل شرح الكود وتقسيم الملفات — مشروع SHEHAB STORE (CS425 SOA)

> الدليل ده بيشرح **هيكل المجلدات (Architecture & Monorepo Structure)** ووظيفة **كل ملف في المشروع** من أول الباك إند (الـ 5 خدمات) لحد الفرونت إند (Next.js) والـ Scripts، عشان تبقى فاهم كل تفصيلة وقت المناقشة.

---

## 1. التقسيمة العامة للمشروع (Project Directory Structure)

المشروع مقسوم بنظام **Monorepo** داخل `D:\cs425-soa-project` إلى 4 مجلدات رئيسية:

```text
cs425-soa-project/
├── services/                    # خدمات الباك إند الخمسة (NestJS Microservices)
│   ├── api-gateway/             # بوابة العبور الموحدة (Port 3000)
│   ├── auth-service/            # خدمة التسجيل والصلاحيات JWT + RBAC (Port 3001)
│   ├── orders-service/          # [خدمة الطالب 1] إدارة الطلبات (Port 3002)
│   ├── notifications-service/   # [خدمة الطالب 2] الإشعارات + WebSockets (Port 3003)
│   └── inventory-service/       # [خدمة زميل التكامل] المخزون والكتالوج (Port 3004)
├── apps/
│   └── frontend/                # واجهة المتجر Next.js 15 App Router (Port 3100)
├── docs/                        # التوثيق الرسمي (Documentation + Code Guide PDFs)
├── scripts/                     # سكريبتات التثبيت، البناء، التشغيل، واختبار الـ E2E
├── docker-compose.yml           # تشغيل جميع الحاويات مع MongoDB محلياً
└── package.json                 # أوامر الـ Workspace الرئيسية
```

---

## 2. شرح خدمات الطالب (Student Microservices)

### أ) خدمة الطلبات `services/orders-service` — [Student Service 1]
مسؤولة عن إنشاء الطلبات، حساب الفواتير، حفظ سجل المراحل (`timeline`) في قاعدة بيانات `novacart_orders`، وحجز/استرجاع المخزون من خدمة زميلك `inventory-service`.

| الملف | وظيفته في الكود |
| :--- | :--- |
| `src/main.ts` | نقطة البداية؛ بتشغل السيرفر على Port `3002` وبتفعل الـ CORS و`ValidationPipe` العام (`whitelist: true, transform: true`) لفلترة أي مدخلات غلط. |
| `src/app.module.ts` | الموديول الرئيسي للخدمة؛ بيربط MongoDB (`novacart_orders`) عبر `mongo-uri.ts` ويجمع `OrdersModule`, `IntegrationModule`, و`HealthController`. |
| `src/db/mongo-uri.ts` | Helper ذكي: لو متوفر `MONGODB_URI` (زي Atlas) بيتصل بيه، ولو شغال بوضع `--memory` بيفتح `MongoMemoryServer` للتجربة من غير قاعدة بيانات خارجية. |
| `src/health.controller.ts` | بيرد على `GET /health` للتأكد إن الخدمة صاحية. |
| `src/orders/orders.module.ts` | بيعرّف موديول الطلبات (`OrderSchema` + `JwtModule` + `OrdersController` + `OrdersService` + `IntegrationModule`). |
| `src/orders/orders.controller.ts` | بيستقبل طلبات الـ REST API (`/orders`, `/orders/stats`, `/orders/:id`, `/orders/:id/status`, `/orders/:id/advance-demo`, `DELETE /orders/:id`) ويربطها بالـ Guards والـ Pipes والـ Interceptor. |
| `src/orders/orders.service.ts` | **المخ المدبّر للطلبات**: في `createOrder` بيحجز المخزون أولاً من `InventoryClientService`، ولو فشل الحفظ في DB بيعمل Rollback؛ وبعد النجاح بيبعت حدث لـ `NotificationsClientService`. وبيدعم صلاحيات `admin`, `staff`, `delivery`, `customer_service`. |
| `src/orders/schemas/order.schema.ts` | تعريف جدول `orders` في MongoDB: رقم الطلب (`orderNumber`)، `userId`، العناصر (`items`)، الإجمالي (`totalAmount`)، العنوان (`shippingAddress`)، الحالة (`status`)، والـ `timeline`. |
| `src/orders/dto/create-order.dto.ts` | DTO بيتحقق من صحة مصفوفة المنتجات (`sku`, `quantity >= 1`) وعنوان الشحن. |
| `src/orders/dto/update-order-status.dto.ts` | DTO للتحقق من الحالات المسموحة (`PENDING`, `CONFIRMED`, `PACKING`, `SHIPPED`, `DELIVERED`, `CANCELLED`). |
| `src/orders/dto/order-query.dto.ts` | DTO لفلترة الطلبات بالـ `status`. |
| `src/integration/integration.module.ts` | بيجمع عملاء التواصل مع الخدمات التانية (`InventoryClientService` و`NotificationsClientService`). |
| `src/integration/inventory-client.service.ts` | بيبعت HTTP `POST /inventory/reserve` عند إنشاء الطلب و`POST /inventory/release` عند الإلغاء أو الـ Rollback. |
| `src/integration/notifications-client.service.ts` | بيبعت HTTP `POST /notifications/events` لخدمة الإشعارات مع الهيدر السري `x-internal-service-key`. |
| `src/common/guards/jwt-auth.guard.ts` | Guard بيفحص التوكن `Bearer <JWT>` قبل تنفيذ أي Route. |
| `src/common/guards/roles.decorator.ts` & `roles.guard.ts` | RBAC Guard بيتحقق إن دور المستخدم (`role`) ضمن الأدوار المسموح لها (مثل منع العميل العادي يرجع `403 Forbidden`). |
| `src/common/pipes/parse-object-id.pipe.ts` | Custom Pipe بيرفض أي ID غلط في الرابط ويرجع `400 Bad Request` قبل الوصول للداتابيز. |
| `src/common/interceptors/transform-logging.interceptor.ts` | Interceptor بيحسب وقت تنفيذ الطلب (`durationMs`) ويغلف كل الردود في شكل JSON موحد: `{ success, service, timestamp, durationMs, data }`. |

---

### ب) خدمة الإشعارات والـ WebSockets `services/notifications-service` — [Student Service 2]
مسؤولة عن حفظ سجل الإشعارات في `novacart_notifications` وبث التحديثات لحظياً للمتصفح عبر `Socket.IO`.

| الملف | وظيفته في الكود |
| :--- | :--- |
| `src/main.ts` | نقطة البداية على Port `3003` مع CORS (مظبوط للـ Vercel origin) و`ValidationPipe`. |
| `src/app.module.ts` | يربط MongoDB (`novacart_notifications`) ويستدعي `NotificationsModule`. |
| `src/notifications/notifications.module.ts` | يجمع Controller, Service, Gateway (`NotificationsGateway`), Guards, و`NotificationSchema`. |
| `src/notifications/notifications.controller.ts` | يستقبل `POST /notifications/events` (محمي بـ `InternalServiceGuard`)، وطلبات المستخدم `GET /notifications`, `/unread-count`, `PATCH /:id/read`, `read-all`, `DELETE /:id`. |
| `src/notifications/notifications.service.ts` | يحفظ الإشعار في MongoDB ويستدعي `notificationsGateway.emitOrderEvent(...)` لنشر الحدث لحظياً. |
| `src/notifications/notifications.gateway.ts` | **Socket.IO WebSocket Gateway**: عند اتصال المتصفح (`handleConnection`) يفحص `auth.token`، ويدخل المستخدم في Room خاصة بيه `user:<userId>`. وعند اشتراكه في تتبع طلب (`subscribeOrder`) يدخله Room `order:<orderId>` ويرسل له `notification:new` و`order:update`. |
| `src/notifications/schemas/notification.schema.ts` | Schema لجدول `notifications`: `userId`, `orderId`, `orderNumber`, `eventType`, `status`, `title`, `message`, `read`. |
| `src/notifications/dto/create-notification-event.dto.ts` & `query-notifications.dto.ts` | DTOs للتحقق من بيانات الأحداث والاستعلامات (`unreadOnly`). |
| `src/common/guards/internal-service.guard.ts` | Guard يمنع أي طرف خارجي من ضرب `/notifications/events` ويشترط وجود مفتاح `x-internal-service-key`. |
| `src/common/guards/jwt-auth.guard.ts`, `parse-object-id.pipe.ts`, `transform-logging.interceptor.ts` | نفس مكونات الأمان والتحقق وتوحيد الردود على مستوى خدمة الإشعارات. |

---

## 3. الخدمات المشتركة وخدمة زميل التكامل

### أ) خدمة المخزون والكتالوج `services/inventory-service` (Teammate Integration)
- `src/inventory/inventory.service.ts`: عند التشغيل (`onModuleInit`) يزرع 6 منتجات أساسية (`NC-LAPTOP-01` إلخ) إذا كانت قاعدة البيانات فارغة، ويوفر `reserveStock()` (حجز ذري بشرط `stock >= quantity` مع Rollback تلقائي)، و`releaseStock()`, وعمليات الأدمن (`createProduct`, `updateProduct`, `deleteProduct`).
- `src/inventory/inventory.controller.ts`: يعرض `GET /inventory/products` و`POST /reserve` و`POST /release`، بالإضافة لمسارات الأدمن (`POST/PATCH/DELETE /inventory/products`) المحمية بـ `AdminJwtGuard`.
- `src/inventory/guards/admin-jwt.guard.ts`: Guard خفيف يتحقق من توقيع JWT (`HS256` باستخدام `node:crypto`) وصلاحية `admin` أو `manage_products`.

### ب) خدمة المصادقة والصلاحيات `services/auth-service` (Port 3001 — `novacart_auth`)
- `src/auth/schemas/user.schema.ts`: جدول `users` بيحتوي على `fullName`, `email`, `passwordHash`, `role` (`customer`, `staff`, `admin`, `delivery`, `customer_service`)، ومصفوفة `permissions`.
- `src/auth/auth.service.ts`: يشفر الباسورد بـ `bcryptjs`، يصدر توكن JWT لمدة 7 أيام، يزرع الحسابات التجريبية (`shehab.customer@gmail.com`, `shehab.admin@outlook.com`, `shehab.delivery@yahoo.com`, `shehab.support@hotmail.com`)، ويوفر إدارة المستخدمين والصلاحيات للأدمن (`listUsers`, `createUserByAdmin`, `updateUserAccess`, `deleteUserByAdmin`).
- `src/auth/auth.controller.ts` & `guards/roles.guard.ts`: مسارات `/auth/register`, `/auth/login`, `/auth/profile`، ومسارات الأدمن `/auth/users`.

### ج) البوابة الموحدة `services/api-gateway` (Port 3000)
- `src/proxy/proxy.controller.ts` & `src/proxy/proxy.service.ts`: تستقبل كل طلبات `/api/*` وتوزعها على الخدمة المناسبة (`/api/auth` → 3001، `/api/orders` → 3002، `/api/notifications` → 3003، `/api/inventory` → 3004)، وتفك التوكن وتضيف هيدرز `x-user-id`, `x-user-email`, `x-user-role`. كما توفر `GET /api/health` لفحص صحة جميع الخدمات.

---

## 4. شرح الفرونت إند `apps/frontend/src` (Next.js App Router)

### أ) الملفات المساعدة (`src/lib/`)
| الملف | الوظيفة |
| :--- | :--- |
| `src/lib/config.ts` | روابط الـ API Gateway (`API_GATEWAY_URL`, `API_GATEWAY_INTERNAL_URL`, `WS_URL`) + بيانات الصور والمواصفات الإضافية لكل SKU (`PRODUCT_VISUALS`) + `FALLBACK_PRODUCTS`. |
| `src/lib/client-auth.ts` | إدارة جلسة المستخدم (`localStorage` للـ WebSockets + Cookie `novacart_token` عشان صفحات SSR تقدر تقرأه) وسلة التسوق (`getCart`, `saveCart`, `addToCart`). |
| `src/lib/location.ts` | كاشف الموقع عبر **GPS (`navigator.geolocation`)** أو الـ Timezone لتحديد الدولة (**Egypt 🇪🇬** أو **United States 🇺🇸**) + دالة `formatStorePrice()` لتحويل الأسعار تلقائياً بين الجنيه المصري (**ج.م**) والدولار (**$**) + Hook `useStoreLocation()`. |

### ب) المكونات المشتركة (`src/components/`)
| المكون | الوظيفة |
| :--- | :--- |
| `BrandLogo.tsx` | شعار **SHEHAB STORE** المرسوم بالـ SVG بحرف `S` متدرج الألوان (Royal Violet → Electric Cyan). |
| `AnimatedBackground.tsx` | خلفية تفاعلية بتشتغل على `<canvas>` (جزيئات وخطوط متصلة تتفاعل مع حركة الماوس) + هالات ألوان متحركة (`Aurora`). |
| `Navbar.tsx` | الهيدر العلوي: الشعار، الروابط، البحث، أداة تحديد الدولة بالـ GPS + العملة، السلة، جرس الإشعارات (متصل بـ `Socket.IO`)، ورابط لوحة الدور (`/admin` أو `/delivery` أو `/support`). |
| `ProductCard.tsx` & `AddToCartButton.tsx` | كارت عرض المنتج بالصورة والتقييم والسعر المحوّل بالعملة (`PriceDisplay`) وزرار الإضافة للسلة. |
| `CatalogBrowser.tsx` | فلترة الكتالوج بالأقسام والبحث والترتيب بالسعر والتقييم (Client Component جوه `<Suspense>`). |
| `PriceDisplay.tsx` | مكون تفاعلي يعرض السعر تلقائياً بـ `ج.م` أو `$` بناءً على دولة المستخدم الحالية. |
| `SupportChatWidget.tsx` | نافذة الشات العائمة لخدمة العملاء على يمين الشاشة مع استعلام فوري عن آخر طلب ومعلومات الشحن والضمان. |
| `Footer.tsx` | الفوتر التجاري: بيانات التواصل (Contact Us)، روابط الكتالوج، خدمة العملاء، ونموذج الاشتراك في النشرة البريدية (Newsletter). |

### ج) الصفحات (`src/app/`) وتوزيع طرق الـ Rendering
| المسار (Route) | الملف | نوع الـ Rendering | الوظيفة |
| :--- | :--- | :---: | :--- |
| `/` | `app/page.tsx` | **ISR** (`revalidate = 60`) | الصفحة الرئيسية: Bento Hero، بطاقة Spotlight، الأقسام، والمنتجات المميزة. |
| `/catalog` | `app/catalog/page.tsx` | **ISR** (`revalidate = 60`) | صفحة الكتالوج الكاملة مع البحث والفلترة. |
| `/catalog/[id]` | `app/catalog/[id]/page.tsx` | **ISR** (`revalidate = 60`) | صفحة تفاصيل المنتج ومواصفاته وسعره وحالة المخزون. |
| `/orders` | `app/orders/page.tsx` | **SSR** (`force-dynamic`) | سجل طلبات المستخدم؛ تقرأ كوكي `novacart_token` على السيرفر في كل طلب لجلب أحدث الحالات بدون كاش. |
| `/about` | `app/about/page.tsx` | **SSG** (`force-static`) | صفحة تعريف المتجر، مراكز التوزيع في مصر وأمريكا، وبيانات التواصل. |
| `/login` | `app/login/page.tsx` | **CSR** | تسجيل الدخول أو إنشاء حساب، مع أزرار دخول سريعة للـ 4 أدوار وتوجيه كل دور للوحته. |
| `/checkout` | `app/checkout/page.tsx` | **CSR** | السلة وتأكيد الطلب مع ملء العنوان وتحديد الدولة بالـ GPS. |
| `/track` | `app/track/page.tsx` | **CSR + WebSockets** | متابعة الشحنة لحظياً عبر `Socket.IO` مع شريط المراحل (`PENDING` → `DELIVERED`) وسجل التحديثات. |
| `/admin` | `app/admin/page.tsx` | **CSR (Admin Only)** | لوحة تحكم الأدمن: إحصائيات، إضافة/حذف/تعديل المنتجات، إدارة المستخدمين والأدوار والصلاحيات، وإدارة كل الطلبات. |
| `/delivery` | `app/delivery/page.tsx` | **CSR (Delivery/Admin)** | بوابة مندوبي التوصيل لتجهيز وتوصيل الشحنات لحظياً. |
| `/support` | `app/support/page.tsx` | **CSR (Support/Admin)** | مكتب خدمة العملاء لتأكيد الطلبات، إضافة ملاحظات، أو إلغاء وإرجاع المخزون. |

---

## 5. سكريبتات التشغيل والاختبار (`scripts/`)
- `scripts/install-all.mjs`: يثبت `node_modules` في جميع المجلدات الـ 6.
- `scripts/build-all.mjs`: يبني جميع خدمات NestJS (`tsc`) ومشروع Next.js (`next build`).
- `scripts/start-all.mjs`: يشغّل جميع الخدمات والفرونت إند معاً محلياً (مع دعم `--memory`).
- `scripts/verify-e2e.mjs`: اختبار شامل تلقائي (`End-to-End`) يفحص البوابة، تسجيل الدخول، الكتالوج، WebSockets، حجز/إرجاع المخزون، الـ Guards والـ Pipes، وصفحات Next.js.
- `scripts/run-e2e.mjs`: يشغّل السيرفرات محلياً ثم ينفذ `verify-e2e.mjs` ويغلقها تلقائياً.
