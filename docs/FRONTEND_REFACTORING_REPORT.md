# WoodzyHome — گزارش بازسازی فرانت‌اند

پایهٔ مقایسه `db0aeac6ad74a9faf9652d510c71bbe3306b1a46` از شاخهٔ `performance/phase-1-optimization` است. تمام Buildها، داده‌ها و تست‌های عملیاتی این گزارش در محیط محلی جدا اجرا شدند.

## 1. ساختار اولیه

دو اپ مستقل App Router وجود داشت. storefront در `frontend` و پنل مدیریت در `admin-frontend` قرار داشتند. کاتالوگ و SEO با Server Components، فرم‌ها با Server Actions، و مسیرهای پیشنهاد جست‌وجو و داشبورد با RTK Query کار می‌کردند. همان adapter متمرکز عملیات login، register، session، logout و cart را نیز dispatch می‌کرد. فایل‌های `features/customer.tsx` و `features/checkout.tsx` موارد استفاده، خواندن upstream و نمایش را کنار هم داشتند.

## 2. ساختار نهایی

- `frontend/src/app` هنوز نقطهٔ ورود URLها و Server Actions است. دو BFF موجود، پیشنهادها و داشبورد را ارائه می‌کنند.
- `features/{auth,account,addresses,cart,checkout,dashboard,search}` منطق نشست، نمایش حساب، فرم آدرس، سبد، قراردادهای checkout و داده‌های تعاملی را در ماژول‌های موضوعی نگه می‌دارند. Featureهای کاتالوگ، محصول، دسته و علاقه‌مندی مسیرهای موجود خود را دارند.
- `shared/ui` همان واحدهای ارائهٔ چندبارمصرف مانند جدول و پنل را دارد. ترکیب صفحه، فرم و navigation در لایهٔ feature و route انجام می‌شود.
- `infrastructure/api` transport مرورگر و سرور را جدا می‌کند. `infrastructure/query` به هر AppProvider یک QueryClient و کلیدهای نوع‌دار می‌دهد. اسکریپت `admin-frontend/scripts/prepare.mjs` منبع مشترک موردنیاز Build جداگانهٔ پنل را آماده می‌کند.

## 3. مشکلات معماری پیدا شده

adapter قبلی قراردادهای HTTP، Server Action و نگه‌داری گذرای credentials را یک‌جا مدیریت می‌کرد. parsing داشبورد با type assertion انجام می‌شد و payload ناقص می‌توانست در render شکست بخورد. دادهٔ suggestions بدون کنترل عناصر وارد کش می‌شد. Checkout به ساختار ضمنی cart متکی بود. خطای اولیهٔ نشست می‌توانست سبد مهمان را در loading نگه دارد. پراکندگی tenant/auth بین query و thunk تغییر محدودهٔ cache را پیچیده می‌کرد.

## 4. اصلاحات انجام‌شده

| تغییر | مرجع |
|---|---|
| سیاست query، جلوگیری از refetch روی focus و reconnect، cancellation و timeout | `frontend/src/infrastructure/query/{client,keys}.ts` و `frontend/src/infrastructure/api/browser-api.ts` |
| مرز server transport و timeout همراه signal | `frontend/src/infrastructure/api/server-api.ts` و `frontend/src/app/api/search/route.ts` |
| دادهٔ پیشنهادها با parsing و debounce موجود | `frontend/src/features/search/{api.ts,header-search.tsx}` |
| DTO داشبورد، تطبیق هویت و جداسازی پاسخ ناقص preview | `frontend/src/features/dashboard/{api.ts,dashboard.tsx}` |
| نشست با Server Actions، قفل تب‌ها، پاک‌شدن cache خصوصی و بدون نگه‌داری credentials در mutation cache | `frontend/src/features/auth/state.ts` و `frontend/src/state/{store.ts,provider.tsx}` |
| سبد با React Query Mutation و retry دستی نشست مهمان در خطا | `frontend/src/features/cart/{api.ts,guest-cart.tsx}` |
| API خواندن سبد و پرداخت، screen حساب و checkout، فیلدهای آدرس و pagination | `frontend/src/features/{account,checkout,addresses}` و `frontend/src/lib/pagination.ts` |

## 5. تعداد APIهای شناسایی‌شده

۱۳۰ عملیات method/path در ۱۰۱ مسیر schema واقعی Django، به‌اضافهٔ دو endpoint مستقل robots و sitemap. دو API داخلی Next در گزارش به‌صورت BFF توضیح داده شده‌اند. شمارش schema شامل مسیر schema است.

## 6. تعداد APIهای متصل‌شده

۱۱۰ عملیات schema با مصرف‌کنندهٔ مشخص در storefront یا admin و دو endpoint SEO بیرون از schema. اتصال و ردیف‌های مشاهده‌شدهٔ HTTP در `FRONTEND_API_COVERAGE_REPORT.md` تفکیک شده‌اند. Endpoint جدیدی لازم نشد.

## 7. تعداد APIهای ناقص

۲۰ عملیات backend مصرف مستقیم UI ندارند. برای صفحه‌های موجود هیچ endpoint ضروری غایب در schema پیدا نشد. پرداخت واقعی به آماده‌بودن ارائه‌دهنده نیاز دارد. مسیر mock پرداخت مخصوص fixture است.

## 8. تعداد صفحات بررسی‌شده

۱۹ فایل page در storefront و ۴ فایل page در admin، با الگوهای پارامتری جدا از URLهای concrete. suite اصلی ۲۷ سناریوی هندسه و RTL برای routeهای concrete دارد. چهار viewport برای هفت صفحهٔ عمومی در مقایسهٔ پیکسلی استفاده شد.

## 9. تعداد کامپوننت‌های Refactor شده

۶ کامپوننت تعاملی و composition root که پیاده‌سازی مصرف دادهٔ آن‌ها تغییر کرد، شامل AppProvider، HeaderSearch، Dashboard، AddToCart، GuestCart و ReconcileCart. چهار مؤلفهٔ Checkout و بخش‌های حساب به featureها منتقل شدند. markup عادی و CSS برنامه تغییر نکردند.

## 10. وضعیت مهاجرت به React Query

تمام مصرف‌کنندگان اجرایی RTK Query در React هر دو اپ حذف شدند. Redux برای نشست برنامه و سبد مهمان باقی ماند. دادهٔ عمومی کاتالوگ و SEO در Next Server Components رندر می‌شود. انتقال آن داده‌ها به query مرورگر باعث fetch دوباره و تغییر گراف SSR می‌شد. Client caches فقط از TanStack استفاده می‌کنند. اطلاعات خصوصی در cache اشتراکی HTTP قرار نمی‌گیرد. cache حساب به کاربر و revision محدود است و در logout و تغییر حساب حذف می‌شود. فرم‌های سروری و idempotency سفارش/پرداخت مسیر قبلی را حفظ کرده‌اند.

## 11. تعداد Unit Tests

۵ سناریوی اجراشده. نتیجهٔ هرکدام در جدول پایین گزارش آمده است.

## 12. تعداد Component Tests

۲ سناریوی React Testing Library اجراشده. نتیجهٔ هرکدام در جدول پایین گزارش آمده است.

## 13. تعداد Integration Tests

۱۶ سناریوی غیرهندسیِ مجموعهٔ E2E روی Django واقعی با SQLite جدا اجرا شدند. یک سناریوی تکمیلی خطای 503 نشست نیز روی پاسخ کنترل‌شدهٔ proxy محلی اجرا شد. این سناریوها با E2E همپوشانی دارند. تست‌های transport در Node از fetch کنترل‌شده استفاده می‌کنند. این تست‌ها جدا از تعامل واقعی Django در شمارش Unit لحاظ شده‌اند.

## 14. تعداد E2E Tests

۴۳ سناریو در اجرای یک‌جای Playwright ثبت شدند. ۴۲ مورد پاس شدند. تست توکن نامعتبر با 429 از Django fixture و timeout پایان یافت. اجرای جداگانهٔ همان تست پاس شد. ۲۷ سناریوی هندسهٔ route و ۱۶ سناریوی عملیاتی در این شمارش قرار دارند. suite شامل مسیرهای storefront، admin، ورود، سبد، آدرس‌ها، سفارش، پرداخت داخلی آزمایشی، نشست و SEO است.

## 15. نتایج واقعی Build

Build تولیدی هر دو اپ با Next.js 16.4.6 موفق بود. الگوهای route موجود در خروجی Build باقی ماندند. `npm --prefix frontend run build` و `npm --prefix admin-frontend run build` روی workspace محلی اجرا شدند.

## 16. نتایج Type Check و Lint

نوع‌سنجی و ESLint هر دو اپ و بررسی فاصله‌های Git جداگانه اجرا شدند. وضعیت نهایی آن‌ها در جدول تست آمده است.

## 17. نتایج Performance

سه context تازهٔ Chromium دسکتاپ برای هر طرف روی fixture یکسان، با ابعاد ۱۳۶۶×۷۶۸ اندازه‌گیری شدند. نماد اعتماد خارجی در هر دو طرف مسدود شد. نتایج اندازه‌گیری آزمایشگاهی‌اند.

| معیار Home | پایه | نسخهٔ جدید |
|---|---:|---:|
| میانهٔ TTFB | ۲۰۱ ms | ۸۳ ms |
| میانهٔ FCP / LCP | ۶۴۸ / ۶۴۸ ms | ۶۱۲ / ۶۱۲ ms |
| میانهٔ زمان Hero | ۵۲۸ ms | ۵۳۳ ms |
| CLS | ۰٫۰۰۳۳ | ۰٫۰۰۳۳ |
| JavaScript منتقل‌شده | ۱۷۸٬۹۰۱ B | ۱۷۰٬۲۰۵ B |
| CSS / تصویر / فونت | ۶٬۰۲۱ / ۹۱٬۷۸۳ / ۸۰٬۸۳۲ B | ۶٬۰۲۱ / ۹۱٬۷۸۳ / ۸۰٬۸۳۲ B |
| سند / RSC / Action نشست مهمان | ۱ / ۱۴ / ۱ | ۱ / ۱۴ / ۱ |

مقایسهٔ visual روی Home، Products، Product Details، Categories، Search، Login و Cart در عرض‌های ۱۴۴۰، ۱۲۸۰، ۷۶۸ و ۳۹۰ انجام شد. ۲۱ تصویر از ۲۸ تصویر همسان بودند. هفت اختلاف کوچک، از ۰٫۰۰۱۴٪ تا ۰٫۰۱۵۵٪، در متن/رندر پیکسلی Chromium دیده شدند. CSS و هندسهٔ تأییدشدهٔ صفحات حفظ شدند.

Lighthouse 13.6.0، یک نمونهٔ mobile simulated برای هر Build، بدون نماد اعتماد خارجی، نتیجهٔ زیر را ثبت کرد.

| Lighthouse | پایه | نسخهٔ جدید |
|---|---:|---:|
| Performance | ۶۹ | ۷۷ |
| FCP | ۹۳۴ ms | ۱٬۴۳۸ ms |
| LCP | ۳٬۵۷۰ ms | ۳٬۵۴۶ ms |
| TBT | ۹۲۸ ms | ۵۱۰ ms |
| CLS | ۰ | ۰ |

FCP Lighthouse در این یک نمونه بیشتر شد. نمونه برای انتساب علت یا اثبات تغییر پایدار کافی نیست. اندازهٔ JS Heap در یک snapshot Chromium موبایل بعد از بارگذاری **6,221,852 B → 6,189,652 B** بود. حافظهٔ سرویس و INP میدانی اندازه‌گیری نشدند. Build همچنان chunk جدا برای routeها می‌سازد. بررسی چرخهٔ import ایستا با resolver TypeScript در ۸۴ ماژول storefront و ۵۸ ماژول admin چرخه‌ای گزارش نکرد.

## 18. مشکلات باقی‌مانده

- ماتریس کامل نقش‌ها، مرورگرها و دادهٔ میدانی مرورگر کاربران در این محیط امکان‌پذیر نبود. پایگاه محلی SQLite جای PostgreSQL، Redis و Nginx production را در تست عملیاتی نمی‌گیرد.
- برخی endpointها هنوز از serializer به‌صورت record عمومی در جدول‌های admin و account نمایش داده می‌شوند. مسیرهای DTO جدید برای checkout، dashboard و autocomplete مرزبندی صریح‌تری دارند.
- timeoutهای کوتاه transport و قفل در مرورگر باقی‌اند. آزمایش چندتب روی Chromium بود. پوشش مرورگرهای بدون Web Locks و بار هم‌زمان باید مستقل بررسی شود.
- تصاویر قبل/بعد مربوط به هفت مسیر عمومی هستند. visual پیکسلی کامل همهٔ صفحات admin، نشست‌های خصوصی و تمام modalها اجرا نشد.

## 19. مواردی که نیازمند اصلاح Backend هستند

آماده‌سازی provider واقعی و تأیید callbacks در محیط کنترل‌شده، به زیرساخت پرداخت وابسته است. SMTP خارجی برای جریان کامل token recovery و کد خبرنامه باید در fixture اختصاصی تأیید شود. عملیات backend بدون UI در گزارش پوشش آمده‌اند. این بازسازی کد Django، قراردادهای endpoint، یا تنظیمات Production را تغییر نداد.

## نتیجهٔ هر آزمون

| گروه | آزمون | نتیجه |
|---|---|---|
| Unit | DTO و encoding پیشنهادهای جست‌وجو | PASS |
| Unit | هویت داشبورد و payload ناقص preview | PASS |
| Unit | dedup و حذف cache خصوصی | PASS |
| Unit | HTTP mapping و AbortSignal | PASS |
| Unit | pagination، آدرس و سبد مهمان | PASS |
| RTL Component | empty state جدول | PASS |
| RTL Component | پنل، وضعیت فارسی و کلیک action جدول | PASS |
| Playwright | `Home SEO is preserved in HTML and the browser DOM` | PASS |
| Playwright | `Real Django session rotates once across tabs and updates RSC in the action response` | PASS |
| Playwright | `RTL, route and responsive geometry /` | PASS |
| Playwright | `RTL, route and responsive geometry /products` | PASS |
| Playwright | `RTL, route and responsive geometry /products/qa-sofa` | PASS |
| Playwright | `RTL, route and responsive geometry /categories` | PASS |
| Playwright | `RTL, route and responsive geometry /categories/living` | PASS |
| Playwright | `RTL, route and responsive geometry /search?q=مبل` | PASS |
| Playwright | `RTL, route and responsive geometry /favorites` | PASS |
| Playwright | `RTL, route and responsive geometry /about` | PASS |
| Playwright | `RTL, route and responsive geometry /account/auth` | PASS |
| Playwright | `RTL, route and responsive geometry /account/recovery` | PASS |
| Playwright | `RTL, route and responsive geometry /account/dashboard` | PASS |
| Playwright | `RTL, route and responsive geometry /account/profile` | PASS |
| Playwright | `RTL, route and responsive geometry /account/orders` | PASS |
| Playwright | `RTL, route and responsive geometry /account/activity` | PASS |
| Playwright | `RTL, route and responsive geometry /checkout/cart` | PASS |
| Playwright | `RTL, route and responsive geometry /checkout/details` | PASS |
| Playwright | `RTL, route and responsive geometry /checkout/payment` | PASS |
| Playwright | `RTL, route and responsive geometry /checkout/result` | PASS |
| Playwright | `RTL, route and responsive geometry /admin/overview` | PASS |
| Playwright | `RTL, route and responsive geometry /admin/products` | PASS |
| Playwright | `RTL, route and responsive geometry /admin/editor` | PASS |
| Playwright | `RTL, route and responsive geometry /admin/categories` | PASS |
| Playwright | `RTL, route and responsive geometry /admin/inventory` | PASS |
| Playwright | `RTL, route and responsive geometry /admin/orders` | PASS |
| Playwright | `RTL, route and responsive geometry /admin/customers` | PASS |
| Playwright | `RTL, route and responsive geometry /admin/payments` | PASS |
| Playwright | `RTL, route and responsive geometry /admin/settings` | PASS |
| Playwright | `RTL category filters and autocomplete` | PASS |
| Playwright | `favorite is added then removed` | PASS |
| Playwright | `isolated Django checkout and verified mock payment` | PASS |
| Playwright | `Django profile edit and inventory ledger adjustment` | PASS |
| Playwright | `Django prevents customer access to admin catalog` | PASS |
| Playwright | `Django admin category, product and SEO creation` | PASS |
| Playwright | `Django registration, address CRUD and review moderation` | PASS |
| Playwright | `Django contact form stores a message` | PASS |
| Playwright | `Django rotates the browser session and logout revokes its refresh token` | PASS |
| Playwright | `SEO metadata is server-rendered from Django with public discovery files` | PASS |
| Playwright | `Guest cart survives reload and login resumes protected checkout` | PASS |
| Playwright | `Login rejects invalid credentials and normalizes an unsafe destination` | PASS |
| Playwright | `An invalid refresh token clears the session and allows a fresh login` | FAIL در اجرای یک‌جا، timeout پس از 429. PASS در اجرای مستقل |
| Playwright | `Dashboard is lazy, private and reuses its TanStack Query cache across navigation` | PASS |
| HTTP smoke | `/register 200` | PASS |
| HTTP smoke | `/forgot-password 200` | PASS |
| HTTP smoke | `/reset-password 200` | PASS |
| HTTP smoke | `/dashboard 307` | PASS |
| HTTP smoke | `/orders 307` | PASS |
| HTTP smoke | `/addresses 307` | PASS |
| HTTP smoke | `/checkout 307` | PASS |
| HTTP smoke | `/account 307` | PASS |
| HTTP smoke | `/robots.txt 200` | PASS |
| HTTP smoke | `/sitemap.xml 200` | PASS |
| Integration | بازیابی سبد از 503 نشست بدون پاک‌شدن کوکی | PASS |
| Production Build | storefront | PASS |
| Production Build | admin | PASS |
| TypeScript و lint | storefront و admin | PASS |
| Git | diff --check | PASS |
| Benchmark | Chromium دسکتاپ و Lighthouse موبایل هر دو نسخه | اجرا شد |
| Visual | ۲۸ مقایسه در چهار viewport | اجرا شد، ۲۱ تصویر همسان و ۷ اختلاف کمتر از ۰٫۰۲٪ |

فایل‌های آزمایش محلی شامل `work/refactor-e2e.log`، `work/refactor-e2e-retry.log`، `work/refactor-runtime.log`، `work/refactor-perf.jsonl` و گزارش‌های JSON Lighthouse هستند. این فایل‌ها کنار مخزن نگه داشته شدند. دستورهای پایهٔ تست از داخل `frontend`، `npm run test:unit` و اجرای Node test برای `tests/storefront.test.mjs` و `tests/performance.test.mjs` با URL، حساب fixture و Chromium تنظیم‌شده هستند. هیچ حساب یا محیط Production برای این تست به کار نرفت.

### بررسی نهایی پیش از انتشار در GitHub

Build تولیدی، TypeScript و ESLint هر دو اپ و ۷ تست واحد و کامپوننت پاس شدند. در اجرای اول Playwright، تست هندسهٔ `/account/auth` هنگام redirect نشست واردشده شکست خورد. سناریوی هندسه با نشست مهمان اجرا شد تا همان صفحه اندازه‌گیری شود. اجرای نهایی هر ۴۳ تست Playwright پاس شد. در fixture جداگانهٔ انتشار، سقف throttle احراز هویت برای مجموعهٔ یک‌جای تست افزایش داده شد. این تنظیم صرفاً برای اجرای محلی بود.
