# SaihanaaMind-ийг GitHub + Render дээр үнэгүй байршуулах

Вэб сайт, апп (вэб хувилбар) ба API нь **нэг үнэгүй Render сервер** дээр ажиллана:

| Хаяг | Юу |
| --- | --- |
| `https://<нэр>.onrender.com/` | Вэб сайт |
| `https://<нэр>.onrender.com/app/` | Аппын вэб хувилбар |
| `https://<нэр>.onrender.com/app/phone.html` | Апп утасны хүрээнд |
| `https://<нэр>.onrender.com/admin` | Админ |

Мэдээллийн сан: **Neon** (үнэгүй, хугацаагүй, 1 GB).

## 1. Neon — мэдээллийн сан

1. https://neon.com → GitHub-аараа бүртгүүлнэ (карт шаардахгүй).
2. **New project** → нэр `saihanaamind`, бүс **AWS Asia Pacific (Singapore)**.
3. **Connect** → *Connection string*-ийг хуулна (`postgresql://...neon.tech/neondb?sslmode=require`).

## 2. GitHub — кодоо байршуулах

1. https://github.com/new → нэр `saihanaamind`, **Private**, README-гүй үүсгэнэ.
2. Компьютер дээрээ (төслийн хавтаст):

```bash
npm run setup            # жишээ барааны зургууд (apps/backend/uploads/seed) үүснэ
git init -b main
git add .
git commit -m "SaihanaaMind"
git remote add origin https://github.com/<таны-нэр>/saihanaamind.git
git push -u origin main
```

`.env` файлууд Git-д орохгүй (нууц мэдээлэл хамгаалагдана).

## 3. Render — сервер

1. https://render.com → GitHub-аараа бүртгүүлнэ.
2. **New → Blueprint** → `saihanaamind` репогоо сонгоно. Render `render.yaml`-ийг уншина.
3. **DATABASE_URL**-д Neon-оос хуулсан хаягаа буулгаад **Apply** дарна.
4. Анхны build 5–10 минут. Дуусахад:
   - Migration автоматаар ажиллана.
   - DB хоосон тул жишээ бараа, админ үүснэ.
5. Админы нууц үг: Render → сервис → **Environment** → `SEED_ADMIN_PASSWORD`. Имэйл: `admin@saihanaamind.mn`.
   Нэвтэрсний дараа нууц үгээ солино уу.

Дараа нь `git push` хийх бүрт Render автоматаар шинэчилнэ.

## Анхаарах зүйлс (үнэгүй хувилбар)

- **Унтдаг:** 15 минут хандалтгүй бол сервер унтаж, дараагийн нээлт ~1 минут хүлээнэ.
- **Админаас оруулсан зураг** сервер дахин асахад устана (Render-ийн үнэгүй диск түр зуурын).
  Жишээ барааны зургууд Git-ээр очдог тул хэвээр үлдэнэ. Жинхэнэ худалдаанд Cloudinary г.м. зураг хадгалах үйлчилгээ холбоно.
- **DEMO_MODE=true:** төлбөр туршилтын (mock), OTP код дэлгэцэнд харагдана. Жинхэнэ худалдаанд:
  `DEMO_MODE=false` болгож QPay, CallPro (SMS), SMTP (имэйл)-ийн тохиргоог Environment-д нэмнэ (`apps/backend/.env.example`-ийг харна уу).

## Утасны апп (Android APK) — сонголтоор

1. `apps/mobile/eas.json` → `preview` → `EXPO_PUBLIC_API_URL`-ийг `https://<нэр>.onrender.com` болгоно.
2. Дараа нь:

```bash
cd apps/mobile
npm i -g eas-cli && eas login
eas build -p android --profile preview
```

Expo-ийн үнэгүй build-ээр APK үүсч, татах линк өгнө.
