# SaihanaaMind

Монголын зах зээлд зориулсан цахилгаан барааны онлайн дэлгүүр (утас, компьютер, таблет, чихэвч, ухаалаг цаг, тоглоомын хэрэгсэл, дагалдах хэрэгсэл).

> **Төлөв:** Үе шат 1–5 дууссан: нэвтрэлт, каталог, сагс, checkout, QPay төлбөр, захиалгын түүх, удирдлагын самбар.
> Гар утасны апп (iOS, Android — `apps/mobile`) нэмэгдсэн. Дараагийнх нь: Docker ба deploy (6).

### Хуудсууд

| Зам | Хуудас |
|---|---|
| `/` | Нүүр: banner slider, ангилал, онцлох / хямдралтай / шинэ / их зарагдсан бараа, брэнд |
| `/category/:slug` | Ангилал: шүүлт (брэнд, үнэ, санах ой, RAM, өнгө, нөөц, хямдрал), эрэмбэлэлт, хуудаслалт |
| `/search?q=` | Хайлт (header-ийн autocomplete-аас) |
| `/products/:slug` | Бараа: zoom-той gallery, variant сонголт, үзүүлэлт, сэтгэгдэл, төстэй бараа |
| `/cart` | Сагс: тоо өөрчлөх, купон, үнэгүй хүргэлт хүртэлх дүн |
| `/checkout` | Хаяг сонгох, тэмдэглэл, QPay-ээр төлөх |
| `/account/orders`, `/account/orders/:orderNumber` | Захиалгын түүх, төлөв, дахин төлөх, цуцлах |
| `/wishlist` | Хадгалсан бараа (нэвтрэх шаардлагатай) |
| `/compare` | 2–4 бараа харьцуулах |
| `/categories` | Утсан дээрх ангиллын жагсаалт |
| `/login`, `/register`, `/forgot-password`, `/account`, `/account/addresses` | Нэвтрэлт, профайл |

| `/admin/login`, `/admin` | Удирдлагын самбар (зөвхөн ADMIN, тусдаа нэвтрэлттэй) — доорх "Удирдлагын самбар" хэсгийг үзнэ үү |

Зочин сагсандаа бараа нэмж болно: бараа localStorage-д хадгалагдаж, нэвтрэх үед серверийн сагс руу автоматаар нэгтгэгдэнэ.

## Технологи

| Хэсэг | Стек |
|---|---|
| Frontend | React 18, Vite 7, TypeScript, Tailwind CSS 4, shadcn/ui загварын компонент (Radix), TanStack Query, Zustand, React Hook Form, Framer Motion, Sonner |
| Backend | Node.js 20+, Express 5, TypeScript, Zod 4, Pino |
| Database | PostgreSQL 16, Prisma 7 (`@prisma/adapter-pg`, Rust engine-гүй) |
| Auth | JWT access token (15 мин) + opaque refresh token (30 хоног, rotation + reuse detection), httpOnly cookie, bcrypt |
| Shared | `@volt/shared` — Zod схем, төрлүүд, `formatMNT()` (front, back хоёулаа ашиглана) |

## Бүтэц

```
volt-store/
├── docker-compose.yml       # PostgreSQL (dev)
├── packages/shared/         # Zod схем, төрөл, формат функцууд
└── apps/
    ├── backend/
    │   ├── prisma/          # schema.prisma, migrations/, seed.ts
    │   ├── prisma.config.ts
    │   └── src/
    │       ├── config/env.ts        # .env-г Zod-оор шалгана
    │       ├── lib/                 # prisma, jwt, cookies, crypto, mailer, logger, errors
    │       ├── middleware/          # auth, validate, rateLimit, error
    │       └── modules/             # auth, users, addresses (+ дараагийн үе шатууд)
    └── frontend/
        └── src/
            ├── components/{ui,layout}
            ├── features/{auth,addresses}   # TanStack Query hooks
            ├── pages/{auth,account}
            ├── stores/                     # Zustand (theme; сагс 2-р үе шатанд)
            └── lib/api.ts                  # axios + автомат refresh
```

## Шинэ компьютер дээр ажиллуулах

### 1. Шаардлагатай програмууд (нэг удаа)

| Програм | Татах | Тэмдэглэл |
|---|---|---|
| **Node.js 22 LTS** | https://nodejs.org | "LTS" товчийг сонгоно. Шалгах: `node -v` |
| **PostgreSQL 16 эсвэл 17** | https://www.postgresql.org/download/windows/ | Суулгах үед өгсөн **postgres нууц үгээ санаж аваарай**. Port 5432 хэвээр. Stack Builder хэрэггүй. |

Docker Desktop байгаа бол PostgreSQL суулгахын оронд `npm run db:up` ашиглаж болно (хэрэглэгч `volt`, нууц үг `volt`).

### 2. Project-оо байрлуулах

Zip-ийг **OneDrive / Desktop биш** хавтас руу задлана. OneDrive синк хийхдээ `node_modules`-ийн файлуудыг түгжиж `EPERM` алдаа үүсгэдэг.

```powershell
# Жишээ: C:\dev\volt-store
cd C:\dev\volt-store
```

### 3. Нэг команд

```powershell
npm run setup
```

Энэ команд:
1. `npm install` хийнэ (хэрэв хийгдээгүй бол)
2. PostgreSQL-ийн нууц үгийг асууна, бусад асуултад Enter дарахад болно
3. Database байхгүй бол үүсгэнэ
4. `apps/backend/.env`, `apps/frontend/.env` үүсгэнэ (JWT secret автоматаар)
5. Migration + seed хийнэ

### 4. Ажиллуулах

```powershell
npm run dev
```

Нээх: http://localhost:5173

| Хэрэглэгч | Имэйл | Нууц үг |
|---|---|---|
| Админ (http://localhost:5173/admin/login) | `admin@volt.mn` | `Admin12345` |
| Худалдан авагч | `bat@example.mn` | `Customer123` |

Нууц үг сэргээх имэйл: `SMTP_HOST` хоосон бол имэйл илгээхгүй, харин **холбоосыг backend-ийн console-д хэвлэнэ**.

### Бусад командууд

```bash
npm run typecheck              # shared + backend + frontend
npm run build                  # production build
npm run db:migrate             # schema өөрчилсний дараа шинэ migration үүсгэнэ (dev)
npm run db:reset               # DB-г цэвэрлээд migration + seed дахин ажиллуулна
npm run db:studio -w @volt/backend   # Prisma Studio
```

### Гар утасны апп

React Native + Expo (`apps/mobile`). Вэбтэй ижил боломжтой, ижил API ашиглана. Дэлгэрэнгүйг [`apps/mobile/README.md`](apps/mobile/README.md)-ээс үзнэ үү.

```bash
npm run mobile:install         # нэг удаа

# Компьютер дээр — вэб сайт, апп хоёрыг зэрэг (утас хэрэггүй):
npm run dev:all                # API + вэб (5173) + апп (8081)
#   http://localhost:5173            → вэб сайт
#   http://localhost:8081/phone.html → апп, утасны хүрээтэй

# Жинхэнэ утсан дээр:
# apps/mobile/.env → EXPO_PUBLIC_API_URL=http://<компьютерийн LAN IP>:4000
npm run mobile                 # QR-ыг утасны Expo Go аппаар уншуулна
```

## API

Бүх endpoint `/api/v1`-ээр эхэлнэ. Алдааны хэлбэр: `{ "error": { "code", "message", "details?" } }` (мессеж монголоор).
🔒 = нэвтрэх шаардлагатай.

### Auth, хэрэглэгч

| Method | Path | Тайлбар |
|---|---|---|
| GET | `/health` | Сервер + DB шалгах |
| GET | `/auth/channels` | Утас / имэйлээр бүртгүүлэх боломжтой эсэх |
| POST | `/auth/otp` | Баталгаажуулах код илгээх (`purpose`: `register` \| `reset`, `channel`: `phone` \| `email`) |
| POST | `/auth/register` | Нэр, нууц үг, утас эсвэл имэйл + ирсэн код → бүртгэл үүсч нэвтэрнэ |
| POST | `/auth/login` | `login` = имэйл эсвэл утасны дугаар, `password` |
| POST | `/auth/refresh` · `/auth/logout` | Cookie-д token тохируулна |
| POST | `/admin/auth/login` · `/admin/auth/refresh` · `/admin/auth/logout`, GET `/admin/auth/me` | Админы тусдаа session (`volt_admin_*` cookie). `/auth/*` нь зөвхөн худалдан авагч |
| POST | `/auth/logout-all` 🔒 | Бүх төхөөрөмжөөс гарах |
| GET | `/auth/me` 🔒 | Одоогийн хэрэглэгч |
| POST | `/auth/reset-password` | Ирсэн код + шинэ нууц үг (кодыг `/auth/otp` `purpose: reset`-ээр авна) |
| GET / PATCH | `/users/me` 🔒 | Профайл (нэр) |
| POST | `/users/me/contact/code` · `/users/me/contact/verify` 🔒 | Утас / имэйл нэмэх, солих, баталгаажуулах |
| PATCH | `/users/me/password` 🔒 | Нууц үг солих |
| GET / POST / PATCH / DELETE | `/addresses`, `/addresses/:id`, `/addresses/:id/default` 🔒 | Хаягууд |

### Каталог

| Method | Path | Тайлбар |
|---|---|---|
| GET | `/home` | Нүүр хуудсанд хэрэгтэй бүгдийг нэг дор: banner, онцлох / шинэ / хямдралтай / их зарагдсан бараа, ангилал, брэнд |
| GET | `/categories` | Ангиллын мод (барааны тоотой) |
| GET | `/brands` | Брэндүүд |
| GET | `/banners?position=HERO\|PROMO` | Banner |
| GET | `/products` | Жагсаалт + facet (доорх параметрүүд) |
| GET | `/products/search/suggest?q=` | Autocomplete (бараа, ангилал, брэнд) |
| GET | `/products/compare?ids=a,b,c` | 2–4 бараа харьцуулах (үзүүлэлтийн хүснэгт) |
| GET | `/products/:slug` | Дэлгэрэнгүй: зураг, variant, үзүүлэлт, breadcrumb |
| GET | `/products/:slug/related` | Төстэй бараа |
| GET | `/products/:slug/reviews?sort=newest\|highest\|lowest&page=` | Сэтгэгдэл + үнэлгээний тархалт |
| POST | `/products/:slug/reviews` 🔒 | Сэтгэгдэл бичих (админ батлах хүртэл нийтлэгдэхгүй) |

`GET /products` параметрүүд:

| Параметр | Жишээ | Тайлбар |
|---|---|---|
| `q` | `айфон про` | Нэр, монгол/латин түлхүүр үг, брэнд, ангиллаар хайна |
| `category` | `phones` | Эцэг ангилал бол дэд ангиллын барааг ч оруулна |
| `brand` | `apple,samsung` | |
| `minPrice`, `maxPrice` | `1000000` | Төгрөг |
| `ram`, `storage`, `color` | `12GB`, `256GB,512GB`, `Deep Blue` | Variant-ын шинж |
| `inStock`, `onSale`, `featured` | `true` | |
| `sort` | `newest` · `popular` · `price_asc` · `price_desc` · `rating` · `discount` | |
| `page`, `limit` | `1`, `24` | `limit` ≤ 48 |

### Сагс, купон, wishlist

| Method | Path | Тайлбар |
|---|---|---|
| POST | `/cart/quote` | Үнийг **сервер** тооцоолно. Зочин: `{ items, couponCode?, city? }`. Нэвтэрсэн бол `items`-гүй илгээвэл серверийн сагсыг ашиглана |
| GET | `/cart?couponCode=&city=` 🔒 | Серверийн сагс |
| POST | `/cart/items` 🔒 | `{ variantId, quantity }` — байгаа бол тоог нэмнэ |
| PATCH / DELETE | `/cart/items/:variantId` 🔒 | Тоо өөрчлөх / хасах |
| DELETE | `/cart` 🔒 | Сагс хоослох |
| POST | `/cart/merge` 🔒 | Нэвтрэх үед зочны сагсыг нэгтгэнэ |
| POST | `/coupons/validate` | `{ code, items? }` |
| GET | `/wishlist` · `/wishlist/ids` 🔒 | Хадгалсан бараа |
| POST / DELETE | `/wishlist/:productId` 🔒 | Нэмэх / хасах |

Сагсны дүрэм: нэг бараанаас ≤ 5 ширхэг, нөөцөөс хэтрэхгүй, ≤ 30 төрөл. Хүргэлт: Улаанбаатар ₮5,000, орон нутаг ₮15,000. Хөнгөлөлтийн дараах дүн ₮500,000-аас дээш бол хүргэлт үнэгүй (`.env`-ээр тохируулна). Худалдаанаас гарсан, дууссан, нөөцөөс хэтэрсэн мөр `issue` талбартай буцах ба тийм мөр байвал `canCheckout: false` болно.

## QPay төлбөр

### Горимууд (`apps/backend/.env` → `QPAY_MODE`)

| Горим | Юунд | Тайлбар |
|---|---|---|
| `mock` (default) | Local хөгжүүлэлт | QPay-д холбогдохгүй. QR код, банкны товчнууд үүснэ. Төлбөрийн цонхонд **"Төлсөн болгох"**, **"Дутуу төлөх"** товч гарч бүх урсгалыг туршина. Production орчинд (`NODE_ENV=production`) туршилтын endpoint идэвхгүй болно. |
| `sandbox` | QPay-ийн туршилтын орчин | `merchant-sandbox.qpay.mn` |
| `production` | Жинхэнэ төлбөр | `merchant.qpay.mn` |

### Sandbox тохируулах

1. QPay-ээс merchant эрх авна: username, password, invoice code. Sandbox эрхийг QPay-ийн борлуулалтын албанаас авна.
2. `apps/backend/.env`:
   ```env
   QPAY_MODE=sandbox
   QPAY_USERNAME=таны_username
   QPAY_PASSWORD=таны_password
   QPAY_INVOICE_CODE=таны_invoice_code
   PUBLIC_API_URL=https://таны-нийтэд-нээлттэй-api-хаяг
   ```
3. Backend-ийг дахин асаана. Log-д `💳 QPay горим: sandbox` гарна.

**Callback local дээр:** QPay таны компьютер руу шууд хандаж чадахгүй. Хоёр сонголт бий:
- Тохиргоо хэрэггүй: frontend 3 секунд тутам `/payments/:orderNumber/status` дууддаг бөгөөд сервер QPay-ийн `payment/check`-ээр шалгадаг тул callback-гүйгээр ч төлбөр баталгаажна.
- Callback-ийг туршихыг хүсвэл [ngrok](https://ngrok.com) эсвэл Cloudflare Tunnel-ээр `localhost:4000`-ийг нийтэд нээгээд `PUBLIC_API_URL`-д тэр хаягийг өгнө.

### Урсгал

1. **`POST /orders`:** серверийн сагснаас үнийг дахин тооцно. Нэг transaction дотор нөөцийг `stock >= qty` нөхцөлтэйгээр хасаж, купоны хэрэглээг атомаар нэмж, захиалга үүсгэж, сагсыг хоослоно. Дараа нь QPay `POST /v2/invoice` дуудна (`sender_invoice_no` = захиалгын дугаар).
2. **Төлбөрийн цонх:** QR код, банкны аппуудын deeplink (утсан дээр эхэнд харагдана), хугацааны тоолуур харуулна. 3 секунд тутам төлөвийг шалгана.
3. **Callback (`/payments/qpay/callback?order=…&token=…`):** HMAC token-оор шалгана. Агуулгад нь **итгэхгүй**, заавал `POST /v2/payment/check` хийнэ. Төлсөн дүн захиалгын дүнтэй тэнцүү буюу их байвал PAID болгоно.
4. **Idempotent:** `PENDING → PAID` шилжилтийг нөхцөлтэй UPDATE-ээр хийдэг. Давхар callback ирэх эсвэл callback, polling зэрэг ирэхэд ганцхан удаа бүртгэгдэнэ, бусад нь `DUPLICATE_IGNORED` болно.
5. **Хугацаа дуусах:** `PAYMENT_TTL_MINUTES` (default 15) өнгөрөхөд background job захиалгыг цуцалж, нөөц болон купоныг буцааж, QPay нэхэмжлэхийг цуцална. Цуцлахын өмнө төлбөр орсон эсэхийг дахин шалгадаг. Хэрэглэгч "Шинэ QR үүсгэх"-ээр хугацааг сунгаж болно.
6. **Log:** бүх үйл явдал `PaymentEvent` хүснэгтэд бичигдэнэ: `INVOICE_CREATED`, `CALLBACK_RECEIVED`, `CHECK_PAID`, `AMOUNT_MISMATCH`, `DUPLICATE_IGNORED`, `INVOICE_EXPIRED`, `ERROR` гэх мэт.

| Method | Path | Тайлбар |
|---|---|---|
| POST | `/orders` 🔒 | `{ addressId, note?, couponCode? }` |
| GET | `/orders` · `/orders/:orderNumber` 🔒 | Захиалгын жагсаалт / дэлгэрэнгүй (сүүлийн нэхэмжлэх, QR-тай) |
| POST | `/orders/:orderNumber/cancel` 🔒 | Зөвхөн PENDING төлөвтэй захиалга |
| GET | `/payments/:orderNumber/status` 🔒 | Polling (QPay-ийг 3 секундэд нэгээс олон шалгахгүй) |
| POST | `/payments/:orderNumber/regenerate` 🔒 | Хугацаа дууссан бол шинэ QR |
| GET/POST | `/payments/qpay/callback` | QPay callback |
| POST | `/payments/mock/:orderNumber/pay` 🔒 | Зөвхөн `mock` горимд, production-д идэвхгүй |

### Онцлох брэндүүд

`apps/backend/.env` дахь `SPOTLIGHT_BRANDS=anker,iqmeet` (таслалаар, дээд тал нь 4) нь эдгээр брэндийг сайт даяар онцолно, бичсэн дарааллаар:
- header цэсний эхэнд тод товч, дарахад брэндийн ангиллууд (бараа тоотой) задарна;
- тэдний бараатай ангиллууд (Дагалдах хэрэгсэл, Хурлын төхөөрөмж) цэсэнд эхэнд;
- нүүр хуудасны banner-ийн доор брэнд бүрийн тусгай хэсэг (ангиллууд, их зарагдсан бараа);
- брэндийн жагсаалтын эхэнд;
- утасны "Ангилал" хуудасны дээд хэсэгт брэнд бүрийн карт.

Seed нь Anker, IQMeet banner-уудыг slider-ийн эхэнд тавина. Бараагүй брэндийг автоматаар алгасна. Хувьсагчийг огт бичихгүй бол анхдагч `anker,iqmeet`, хоосон (`SPOTLIGHT_BRANDS=`) өгвөл онцлох хэсэг унтарна. Хуучин `SPOTLIGHT_BRAND` хувьсагч ч ажиллана.

### Seed өгөгдөл

`npm run db:seed` дараахыг үүсгэнэ:
- 20 ангилал (2 түвшин), 16 брэнд
- 74 бараа (Anker-ийн 23, ClassVR, IQMeet-ийн бүтээгдэхүүн, багцуудыг оруулаад): variant (өнгө × санах ой × RAM), үзүүлэлт, ~115 демо сэтгэгдэл
- 7 banner
- Купонууд: `VOLT10` (10%, ₮300,000-аас дээш захиалгад), `WELCOME20K`, `BIGSALE15`, `SUMMER25` (хугацаа нь дууссан, туршилтад)

Барааны зургийг seed үед `apps/backend/uploads/seed/`-д SVG дүрслэл болгон үүсгэнэ. Admin panel-аас (5-р үе шат) жинхэнэ зургаар солино. Seed-ийг дахин ажиллуулахад байгаа барааг дарж бичихгүй.

## Бүртгэл ба баталгаажуулах код (OTP)

Хэрэглэгч **утасны дугаар** эсвэл **имэйлээр** бүртгүүлнэ:

1. Нэр, утас (эсвэл имэйл), нууц үгээ оруулж "Код авах" дарна.
2. Утсанд SMS-ээр, имэйлд захидлаар 6 оронтой код очно.
3. Кодоо оруулмагц бүртгэл үүсч шууд нэвтэрнэ.

- **Нэвтрэх:** имэйл эсвэл утасны дугаар + нууц үг. Утсаар зөвхөн баталгаажсан дугаартай бүртгэл нэвтэрнэ.
- **Нууц үг сэргээх:** утас эсвэл имэйл рүү код очиж, кодоо оруулаад шинэ нууц үг тохируулна. Бүх төхөөрөмжөөс гарна.
- **Профайл → "Утас ба имэйл":** утас, имэйл нэмэх, солих, баталгаажаагүйг баталгаажуулах. Шинэ хаяг руу код очно.

**Хамгаалалт:**

- Код 10 минут хүчинтэй, 5 удаа буруу оруулбал хүчингүй болно.
- Дахин код 60 секундын дараа авна. Нэг хаяг руу цагт 5-аас олон код илгээхгүй, нэг IP-ээс 15 минутад 8 хүсэлт.
- Кодыг DB-д HMAC-аар хадгална (ил хадгалахгүй). Шинэ код авахад өмнөх нь хүчингүй болно.
- Нууц үг сэргээх үед бүртгэл байгаа эсэхийг ил гаргахгүй.
- Дээрх тоонуудыг `.env`-ийн `OTP_*` утгаар тохируулна.

**SMS тохируулах (CallPro MessagePro):**

```env
SMS_PROVIDER=messagepro
MESSAGEPRO_API_KEY=...      # CallPro-оос авна
MESSAGEPRO_FROM=...         # MessagePro-д бүртгэлтэй илгээгч дугаар
```

SMS-ийг латин үсгээр илгээнэ (1 SMS-д багтана).

**Хөгжүүлэлтийн горим:** `SMS_PROVIDER=console` эсвэл `SMTP_HOST` хоосон бол код backend-ийн console-д хэвлэгдэж, бүртгэлийн хуудсанд "Туршилтын горим" гэж харагдана. Production-д код хэзээ ч хариунд ирэхгүй. SMS тохируулаагүй бол утсаар бүртгүүлэх сонголт нуугдана.

## Төлбөрийн хэрэгслүүд

Checkout дээр худалдан авагч сонгоно. Захиалгын дараа ч төлбөрийн цонхны **"Өөр хэрэгслээр төлөх"**-өөр сольж болно.

| Хэрэгсэл | Яаж төлөх | Гэрээ | Тохиргоо (`apps/backend/.env`) |
|---|---|---|---|
| **QPay** | QR / банкны аппын товч | QPay | `QPAY_MODE`, `QPAY_*` |
| **SocialPay** | Голомтын хуудас эсвэл SocialPay апп | Голомт банк (e-commerce) | `GOLOMT_MODE`, `GOLOMT_SECRET`, `GOLOMT_BEARER_TOKEN` |
| **Банкны карт** | Голомтын аюулгүй картын хуудас (Visa, Mastercard, UnionPay) | Голомт банк (ижил гэрээ) | ижил |
| **MonPay** | MonPay аппаар QR уншуулах | MonPay | `MONPAY_MODE`, `MONPAY_USERNAME`, `MONPAY_ACCOUNT_ID` |
| **StorePay** | Хувааж төлөх: хэрэглэгч StorePay аппдаа баталгаажуулна. Лимит хүрэлцэхгүй бол урьдчилан мэдэгдэнэ | StorePay | `STOREPAY_MODE`, `STOREPAY_*` |
| **Дансаар шилжүүлэх** | Дансны мэдээлэл + гүйлгээний утга (захиалгын дугаар). Админ хуулгаас шалгаж **"Төлбөр орсныг баталгаажуулах"** дарна | Шаардлагагүй | `BANK_TRANSFER_BANK`, `BANK_TRANSFER_ACCOUNT`, `BANK_TRANSFER_NAME` |

- **Хэрэгслүүдийг асаах, унтраах:** `PAYMENT_METHODS` дээр таслалаар, харуулах дарааллаар нь бичнэ. Жишээ нь `PAYMENT_METHODS=QPAY,BANK_TRANSFER`.
- **Туршилтын (mock) горим:** анхдагч тохиргоо. Гэрээний эрх оруулаагүй хэрэгсэл бүр туршилтын горимд ажиллана. Төлбөрийн цонхонд **"Төлсөн болгох"** товч гарч, бүх урсгалыг жинхэнэ мөнгөгүйгээр шалгана.
- **Production дээр:** mock горимтой хэрэгсэл худалдан авагчид **харагдахгүй**. Гэрээ байгуулсан хэрэгслийнхээ `*_MODE=production`-ийг тохируулахад л идэвхжинэ.
- **Хугацаа:** QPay, карт, SocialPay, MonPay `PAYMENT_TTL_MINUTES` (15 мин), StorePay `STOREPAY_TTL_MINUTES` (60 мин), данс `BANK_TRANSFER_TTL_HOURS` (24 цаг). Дуусвал захиалга цуцлагдаж нөөц буцна.

**Аюулгүй байдал (бүх хэрэгсэлд ижил):**
- **Баталгаажуулалт:** callback болон буцаж ирэх хүсэлтэд итгэхгүй. Төлбөрийг заавал тухайн системийн API-аас шалгана (QPay `payment/check`, Голомт `inquiry`, MonPay `qrpurchase/check`, StorePay `loan/check`).
- **Дүн:** төлсөн дүн захиалгын дүнгээс бага бол захиалга баталгаажихгүй (`AMOUNT_MISMATCH`).
- **Голомт:** бүх хүсэлт, хариуг HMAC-SHA256 checksum-аар шалгана.
- **Callback:** URL бүр захиалга тус бүрийн HMAC token-той.
- **Давхар бүртгэл:** нэг төлбөр хоёр удаа бүртгэгдэхгүй (нөхцөлт update + төлбөрийн системийн гүйлгээний дугаарын unique).
- **Бүртгэл:** бүх үйл явдал (нэхэмжлэх, callback, шалгалт, хэрэгсэл солих, гар баталгаажуулалт) админы захиалгын дэлгэрэнгүйд харагдана.

> MonPay, StorePay-ийн API хаяг, хариуны хэлбэрийг нийтэд нээлттэй SDK-уудаас авсан. Гэрээ байгуулахдаа тэдний өгсөн баримт бичигтэй тулгаж, шаардлагатай бол `*_ENDPOINT` / `*_URL`-ыг тохируулна уу.

## Удирдлагын самбар (`/admin`)

Админ хэсэг дэлгүүрээс **тусдаа**: дэлгүүрийн цэсэнд холбоос байхгүй, хаягийг гараар бичиж орно.

- **Нэвтрэх:** http://localhost:5173/admin/login (production дээр `https://таны-домэйн/admin/login`)
- Дэлгүүрийн `/login` хуудсаар **зөвхөн худалдан авагч** нэвтэрнэ. Админ бүртгэл тэнд нэвтэрч чадахгүй, мөн `/admin/login`-оор худалдан авагч нэвтэрч чадахгүй. Аль ч тохиолдолд "имэйл эсвэл нууц үг буруу" гэж хариулдаг тул бүртгэл аль төрлийнх болохыг ил гаргахгүй.
- **Session тусдаа:** админ `volt_admin_at` / `volt_admin_rt` cookie-тэй бөгөөд эдгээр нь зөвхөн `/api/v1/admin` руу илгээгддэг (`SameSite=Strict`). Тиймээс админ нэвтэрсэн ч дэлгүүр дээр "нэвтэрсэн" харагдахгүй. Нэг браузер дээр дэлгүүрт худалдан авагчаар, админ хэсэгт админаар зэрэг нэвтэрч болно. Нэгээс нь гарахад нөгөө нь хэвээр үлдэнэ.
- Админ нэвтрэх оролдлого 15 минутад 10 удаа хүртэл хязгаартай (IP-аар).
- Админ биш хүн `/admin/...` хаяг руу орвол админ нэвтрэх хуудас гарна. API бүр эрхийг DB-ээс дахин шалгана.
- Админ нууц үгээ мартвал дэлгүүрийн `/forgot-password` хуудсаар сэргээж болно (имэйл/console-д ирсэн холбоосоор).

| Хэсэг | Боломж |
|---|---|
| Хянах самбар | 7/30/90 хоногийн орлого, захиалга, дундаж захиалга, шинэ хэрэглэгч (өмнөх үетэй харьцуулсан); өдөр бүрийн борлуулалтын график (Recharts); захиалгын төлөв; их зарагдсан бараа; нөөц бага бараа (шууд нөөц нэмэх товчтой); анхаарах зүйлс |
| Бараа | Хайлт (нэр, slug, SKU), ангилал/брэнд/төлөвөөр шүүх; идэвхтэй, онцлох эсэхийг шууд солих; нэмэх/засах: зураг (олноор оруулж, дараалал солих), хувилбар (өнгө, санах ой, RAM, үнэ, хямдрал, нөөц, бага нөөцийн босго), техникийн үзүүлэлт, SEO |
| Захиалга | Төлөв, огноо, хайлтаар шүүх; дансаар шилжүүлсэн төлбөрийг баталгаажуулах; дэлгэрэнгүй (бараа, хаяг, төлбөр, үйл явдлын бүртгэл); төлөв шилжүүлэх: Төлөгдсөн → Бэлтгэж буй → Хүргэлтэнд → Хүргэгдсэн; цуцлах; QPay төлбөрийг гараар шалгах |
| Ангилал, Брэнд | Мод бүтэцтэй ангилал (дэд ангилал, дүрс тэмдэг, дараалал), брэндийн лого. Бараатай бол устгахгүй |
| Купон | Хувь / тогтмол дүн, доод дүн, дээд хөнгөлөлт, нийт болон хүн бүрийн хязгаар, хугацаа |
| Banner | Нүүрний slider (дэлгэцийн бүтэн өргөн): **"Гэрлийн тайз"** загвар — ар талгүй бараа зураг гэрэлтсэн тайз дээр, эсвэл **"Бүтэн зураг"**; тодруулах өнгө, гарчигт `[[49%]]` гэж бичвэл тэр хэсэг тодорно, дуусах огноо 30 хоногоос бага үлдвэл тоолуур гарна. Мөн жижиг banner, хуваарь, дараалал |
| Сэтгэгдэл | Батлах / татгалзах / устгах — үнэлгээ автоматаар дахин тооцоологдоно |
| Тохиргоо | Сайтын доод хэсэг (footer): танилцуулга, утас, имэйл, хаяг, цагийн хуваарь, сошиал хаяг. Урьдчилан харж засна |
| Хэрэглэгч | Худалдан авалтын дүн; бүртгэл хаах/нээх (бүх сессийг дуусгана), админ эрх олгох/хасах (сүүлийн админыг хасахгүй) |

**Нөөц хамгаалалт.** Барааг засах үед нөөцийг *зөрүүгээр* хадгална: та хуудсыг нээснээс хойш 2 ширхэг зарагдсан бол таны оруулсан өөрчлөлт дээр тэр нь тооцогдоно. Нөөц хасахад 0-ээс доош оруулахгүй.

**Төлөгдсөн захиалга цуцлах.** Нөөц, купон, борлуулсан тоо буцна. Төлбөр автоматаар буцаагдахгүй: захиалга **"Буцаан олголт"** жагсаалтад орж, самбар дээр улаанаар анхааруулна. Мөнгийг банкаар/QPay-ээр буцаан шилжүүлсний дараа **"Буцаан олгосон"** товчоор тэмдэглэнэ. Цуцлагдсан захиалгад QPay-ээс хожуу төлбөр орвол мөн энэ жагсаалтад орно.

**Зураг оруулах.** JPG, PNG, WEBP, AVIF, GIF, 8MB хүртэл. Төрлийг файлын агуулгаар шалгадаг (SVG хүлээж авахгүй). Файлууд `apps/backend/uploads/{products,banners,brands,categories}/YYYYMM/` хавтсанд хадгалагдана, тиймээс энэ хавтсыг backup хийнэ үү.

Дэлгүүрийн нийтийн хуудсууд 1–5 минутын cache-тэй тул өөрчлөлт хэрэглэгчдэд хэдэн минутын дотор харагдана.

### Админ API (`/api/v1/admin`, бүгд ADMIN)

| Арга | Зам | Тайлбар |
|---|---|---|
| GET | `/dashboard?days=7\|30\|90` | KPI, график, топ бараа, нөөц бага, сүүлийн захиалга |
| GET | `/low-stock` | Нөөц бага бүх хувилбар |
| POST | `/uploads?folder=products` | Body: зургийн түүхий байт → `{ url }` |
| GET/POST | `/products` | Жагсаалт (`q, categoryId, brandId, status, sort, page`) / шинэ |
| GET/PUT/PATCH/DELETE | `/products/:id` | Дэлгэрэнгүй / бүтнээр засах / идэвхтэй, онцлох / устгах (захиалгад орсон бол 409) |
| POST | `/variants/:id/stock` | `{ mode: "set"\|"add", value }` |
| GET/POST, PUT/DELETE | `/categories`, `/categories/:id` | |
| GET/POST, PUT/DELETE | `/brands`, `/brands/:id` | |
| GET | `/orders` | `q, status, attention, from, to, page` |
| GET | `/orders/:orderNumber` | Төлбөр, үйл явдлын бүртгэлтэй |
| POST | `/orders/:orderNumber/status` | `{ status, reason? }` — зөвшөөрөгдсөн шилжилт л |
| POST | `/orders/:orderNumber/check-payment` | QPay-ээс шалгах |
| POST | `/orders/:orderNumber/refund` | Буцаан олголтыг бүртгэх |
| GET/POST, PUT/DELETE | `/coupons`, `/coupons/:id` | |
| GET/POST, PUT/DELETE | `/banners`, `/banners/:id`; PUT `/banners/reorder` | |
| GET, PATCH/DELETE | `/reviews`, `/reviews/:id` | `{ status }` |
| GET, PATCH | `/users`, `/users/:id` | `{ isActive?, role? }` |
| GET, PUT | `/settings/footer` | Footer-ийн мэдээлэл (нийтэд: `GET /api/v1/site`) |

## Аюулгүй байдал (хийгдсэн)

- Access болон refresh token хоёулаа **httpOnly, SameSite=Lax** cookie-д байна; refresh cookie зөвхөн `/api/v1/auth` руу илгээгдэнэ.
- Refresh token DB-д зөвхөн **sha256 hash** хэлбэрээр хадгалагдана. Rotation хийгдэх бөгөөд ашиглагдсан token дахин ирвэл бүх session цуцлагдана (хоёр таб зэрэг refresh хийхэд зориулж 30 секундын grace байгаа).
- Нууц үг солих эсвэл сэргээхэд бусад session-ууд цуцлагдана.
- Нэвтрэх үед хэрэглэгч олдоогүй байсан ч bcrypt ажилладаг тул хариу өгөх хугацаагаар имэйлийг таах боломжгүй. Нууц үг сэргээх хүсэлт имэйл бүртгэлтэй эсэхийг ил гаргахгүй.
- helmet, CORS whitelist, rate limit (ерөнхий / нэвтрэх / нууц үг сэргээх), Zod validation, нэгдсэн error handler, log дахь нууц мэдээллийг нуудаг (redact).
- ADMIN эрхийг JWT-ээс гадна DB-ээс дахин шалгана. Админ төлөв өөрчилсөн бүрийг (хэн, хэзээ, юунаас юу руу) захиалгын бүртгэлд хадгална.
- Frontend: `?redirect=` нь зөвхөн дотоод зам байх ёстой (open redirect хамгаалалт).
