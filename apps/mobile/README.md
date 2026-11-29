# SaihanaaMind — гар утасны апп (iOS, Android)

React Native + Expo (SDK 58) + Expo Router. Вэб дэлгүүртэй ижил боломжтой, ижил backend API-г ашиглана.

## Боломжууд

- **Нүүр:** banner (тоолууртай), Anker / IQMeet онцлох брэнд, ангилал, онцлох / хямдралтай / шинэ / их борлуулалттай бараа, урамшуулал, брэндүүд, давуу талууд
- **Ангилал:** зүүн талд үндсэн, баруун талд дэд ангилал
- **Хайлт:** санал болгох (бараа, ангилал, брэнд), сүүлд хайсан, шүүлтүүр (брэнд, RAM, багтаамж, өнгө, үнэ), эрэмбэ, доош гүйлгэхэд дараагийн хуудас
- **Бараа:** зургийн цомог, өнгө / санах ой / RAM сонголт, нөөц, сагсанд / шууд авах, хадгалах, харьцуулах, хуваалцах, үзүүлэлт, сэтгэгдэл (унших, бичих)
- **Сагс:** зочин ч ашиглана (утсан дээр хадгалагдана), нэвтрэхэд серверийн сагстай нэгтгэнэ, купон, үнэгүй хүргэлт хүртэлх үлдэгдэл
- **Захиалга:** хаяг сонгох / нэмэх, тэмдэглэл, 6 төлбөрийн хэрэгсэл
- **Төлбөр:**
  - QPay — банкны апп руу шууд шилжинэ (эсвэл QR)
  - SocialPay, карт — Голомтын хуудас апп дотор нээгдэж, төлсний дараа апп руу автоматаар буцна
  - MonPay — QR
  - StorePay — апп руу хүсэлт
  - Дансаар — данс, дүн, гүйлгээний утгыг нэг товчоор хуулна
  - Төлөвийг 3 секунд тутам шалгана; хэрэгсэл солих, нэхэмжлэх дахин үүсгэх, захиалга цуцлах
- **Миний:** захиалгын түүх, явц, хаягууд, хувийн мэдээлэл, нууц үг солих, бидний тухай / холбоо барих / сошиал (админ → Тохиргоо-оос)
- Бараан горим (утасны тохиргоогоор), Монгол хэл

## Компьютер дээр харах (утасгүй)

Repo-ийн root-оос:

```bash
npm run dev:all
```

API, вэб сайт, апп гурвыг зэрэг асаана. Браузерт:

- `http://localhost:5173`: вэб сайт
- `http://localhost:8081/phone.html`: апп Android утасны хүрээн дотор (360×780)
- `http://localhost:8081`: апп бүтэн цонхоор

Кодоо засахад апп өөрөө шинэчлэгдэнэ. Хөгжүүлэлтийн горимд backend нь компьютер дээрх бүх `localhost` портыг (5173, 8081 г.м.) өөрөө зөвшөөрнө, `CORS_ORIGINS`-д нэмэх шаардлагагүй.

"Сервертэй холбогдож чадсангүй" гэж гарвал:
- backend асаалттай эсэхийг шалгана (`npm run dev:all` терминалд `[api]` мөр гарсан байх).
- `apps/mobile/.env`-ийн `EXPO_PUBLIC_API_URL`-ийг шалгана. Компьютер дээр `http://localhost:4000` байхад хангалттай. Алдааны мессежид апп аль хаяг руу хандаж байгаа нь харагдана.
- `.env`-ийг өөрчилсний дараа `npm run dev:all`-ийг зогсоож (Ctrl+C) дахин асаана. Банкны апп руу шилжих, утас чичрэх зэрэг утасны онцлог боломжууд зөвхөн жинхэнэ утсан дээр ажиллана. Зөвхөн аппыг асаах бол `npm run mobile:web`.

## Ажиллуулах (жинхэнэ утсан дээр)

1. Backend ажиллаж байх ёстой (repo-ийн root-оос `npm run dev`).
2. Апп-ын хамаарлыг суулгана (нэг удаа):

   ```bash
   npm run mobile:install        # repo-ийн root-оос
   ```

3. `apps/mobile/.env` файлд backend-ийн хаягийг бичнэ:

   ```
   EXPO_PUBLIC_API_URL=http://192.168.1.20:4000
   ```

   Утсан дээр `localhost` ажиллахгүй, компьютерийнхээ LAN IP-г бичнэ. Android эмулятор бол `http://10.0.2.2:4000`.

4. Эхлүүлнэ:

   ```bash
   npm run mobile                # repo-ийн root-оос
   ```

   Гарч ирсэн QR-ыг утасныхаа **Expo Go** аппаар (App Store / Google Play) уншуулна. Утас, компьютер нэг Wi-Fi-д байх ёстой.

Шалгах: `npm run mobile:typecheck` (TypeScript + ESLint).

## App Store, Google Play-д гаргах (EAS)

1. [expo.dev](https://expo.dev) дээр бүртгэл үүсгээд `npx eas-cli@latest login`.
2. `eas.json` доторх `EXPO_PUBLIC_API_URL`-ийг жинхэнэ серверийн хаягаар (https) солино.
3. Build:

   ```bash
   cd apps/mobile
   npx eas-cli@latest build --platform android --profile preview      # туршилтын .apk
   npx eas-cli@latest build --platform all --profile production       # дэлгүүрт гаргах
   npx eas-cli@latest submit --platform all                           # App Store / Google Play руу илгээх
   ```

   Apple Developer болон Google Play Console бүртгэл шаардлагатай.

Апп-ын нэр, багцын нэр (`mn.saihanaamind.app`), deep link scheme (`saihanaamind`) нь `app.json`-д бий.

## Backend-тэй холбогдох

- Апп нь `X-Client: mobile` header илгээнэ. Нэвтрэх / бүртгүүлэх / refresh хийхэд сервер token-уудыг хариуны body-д буцаана. Апп нь тэдгээрийг утасны нууц санд (iOS Keychain, Android Keystore) хадгалж `Authorization: Bearer` header-ээр илгээнэ. Вэб нь cookie-гоо хэвээр ашиглана.
- Карт / SocialPay төлбөрийн дараа сервер хэрэглэгчийг `saihanaamind://orders/<дугаар>?payment=return` руу буцаана (`MOBILE_APP_SCHEME`, backend `.env`).
- Үнэ, сагс, захиалга, төлбөрийн бүх шалгалт сервер дээр хийгдэнэ. Апп зөвхөн харуулна.

## Бүтэц

```
apps/mobile
├── app.json, eas.json, metro.config.js
├── assets/                 апп-ын дүрс, splash
└── src/
    ├── app/                дэлгэцүүд (Expo Router — файл бүр нэг дэлгэц)
    │   ├── (tabs)/         Нүүр, Ангилал, Сагс, Хадгалсан, Миний
    │   ├── product/[slug]  бараа
    │   ├── orders/         захиалгын жагсаалт, дэлгэрэнгүй + төлбөр
    │   ├── addresses/      хаяг
    │   └── search, checkout, login, register, profile, compare, info …
    ├── components/         UI (ProductCard, PaymentSheet, HeroCarousel …)
    ├── features/           API hook-ууд (TanStack Query)
    ├── stores/             зочны сагс, харьцуулах (zustand + AsyncStorage)
    └── lib/                API client, token, өнгө, тохиргоо
```

`@volt/shared` (шалгалтын дүрэм, үнэ форматлах, төрлүүд) вэб, backend-тэй ижил багцаас ирнэ. Апп нь React 19 ашигладаг тул npm workspace-ийн гадна, тусдаа суулгагдана (вэб React 18).
