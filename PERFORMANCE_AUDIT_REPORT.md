# ممیزی عملکرد و Refresh فروشگاه WoodzyHome V2

۲۹ نوامبر ۲۰۲۶ · مخزن `ilia131/Woodzy4AzarVersion2` · commit `1c1fa50d5f6297c1e8d1e04c5187e336cc0aab09`

## 1. Executive Summary

- **Refresh ناخواسته در کد** پس از چرخش موفق توکن، Bootstrap روی هر مسیر فروشگاه یک `router.refresh()` صریح اجرا می‌کند. بازگشت به تب برای حساب واردشده حتی با توکن سالم بررسی نشست انجام می‌دهد. مسیرهای سبد، خروج و تمدید دستی هم Refresh صریح دارند. در تست مهمان، سند صفحهٔ نخست یک بار دریافت شد و رفتن به محصولات فقط درخواست RSC داشت.
- **کندی آغاز صفحه** Hero مستقل از دادهٔ فروشگاه است ولی JSX آن بعد از انتظار برای هشت شاخهٔ داده برمی‌گردد. metadata هم برای همهٔ User-Agentها به‌صورت مسدودکننده تنظیم شده است. بعد از رسیدن HTML، CSS، فونت و تصویر هنوز برای نمایش رقابت می‌کنند. در Production عمومی، ترافیک پیش‌واکشی RSC، انتقال قابل‌توجه تصاویر و جابه‌جایی چیدمان ثبت شد.
- **حد شواهد** مسیر اجرای کد و رفتار مهمان بررسی شد. نرخ وقوع چرخش توکن در Production، سهم شبکه در برابر Nginx و Django، و کندترین endpoint بدون trace سمت سرور یا نشست آزمایشی قابل تعیین نیست. Build تولیدی روی کپی محلی موفق بود. فایل‌های منبع، تنظیمات Production و پایگاه داده دست‌نخورده‌اند.

### معماری

| حوزه | مشاهده |
|---|---|
| Frontend | Next.js **16.4.6**، React/React DOM **19.2.4** طبق lockfile. App Router در `frontend/src/app`، بخش مدیریت پروژهٔ جداگانه در `admin-frontend`. |
| مرز Server/Client | RootLayout و routeهای اصلی Server Component هستند. `AppProvider` مرز Client است و JSX فرزندان سروری را دریافت می‌کند. جست‌وجوی هدر، منوی حساب، نگهبان مسیر، سبد مهمان، دایرکتوری و گالری کد Client دارند. |
| API و state | Next به‌عنوان BFF با `DJANGO_API_URL` سروری به Django REST Framework متصل می‌شود. RTK Query از Server Action برای نشست و سبد و از route handler هم‌مبدأ برای suggestions و داشبورد استفاده می‌کند. Redux state نشست و سبد را نگه می‌دارد. سبد مهمان در localStorage ذخیره می‌شود. `frontend/src/state/provider.tsx:15–48`، `frontend/src/infrastructure/api/base-api.ts:20–58`. |
| Auth | کوکی HttpOnly، SameSite=Lax، Secure در Production، access ده دقیقه و refresh هفت روز. Django refresh را می‌چرخاند و نسخهٔ قبلی را blacklist می‌کند. guard فروشگاه در Client قرار دارد. middleware/proxy فروشگاه در checkout ممیزی‌شده یافت نشد. `frontend/src/lib/session.ts:4–35`، `config/settings.py:85–86`. |
| Cache و SEO | HTTP صفحهٔ اصلی خصوصی و no-store، برخی GETهای عمومی Data Cache سی‌ثانیه‌ای، پروفایل و دادهٔ شخصی uncached. SEO از Django، canonical و JSON-LD، robots و sitemap از route handler. `frontend/src/lib/seo.tsx:5–30`، `frontend/src/lib/catalog.ts:19–33,206–224`. |
| استقرار | Compose شامل Django/Gunicorn، gateway داخلی Nginx، Postgres، Redis، Celery worker/beat است. Next جداگانه مستقر می‌شود. مسیرهای واقعی hooks/services در `features`، `lib` و `infrastructure` توزیع شده‌اند. |
| تصویر و فونت | Hero با next/image و preload، کارت‌ها عمدتاً img معمولی، گالری اصلی و thumbnailها eager، Vazirmatn Variable محلی از Fontsource. `frontend/src/app/page.tsx:26`، `frontend/src/app/layout.tsx:3–7`. |

## 2. Root Cause of Frequent Refreshes

| محرک و محل | مسیر اجرا و اثر | روش اثبات |
|---|---|---|
| Bootstrap در `frontend/src/state/provider.tsx:19–28` و `features/auth/state.ts:32–54` | هنگام hydration برای همه یک Server Action. مهمان بدون کوکی از `currentUser` زود برمی‌گردد. کاربر واردشده با هر visible شدن تب، تا وقتی در Redux authenticated باشد، بررسی نشست دارد. access سالم → `auth/me/`، پایان بدون Refresh صریح. access غایب → refresh و سپس me. access نامعتبر با 401 → me/401، refresh، me. فقط rotated=true باعث `router.refresh()` می‌شود. تغییر کوکی در Server Action هم می‌تواند RSC و invalidation ایجاد کند. | در staging با access معتبر و منقضی، Network و correlation ID را ثبت کنید. document، POST action، RSC پاسخ action، GET RSC و backend spans را جدا بشمارید. تعداد دقیق دورهای render Production هنوز اندازه‌گیری نشده است. |
| خطای auth در `features/auth/state.ts:44–51` و `features/auth/customer-auth.tsx:19–28` | خطای موقت session باعث user=null، پاک شدن RTK cache در صورت وجود user، تغییر منو و نمایش خطا در route محافظت‌شده می‌شود. خطای شبکه از این شاخه کوکی را حذف نمی‌کند. refresh مردود با 400/401 کوکی را پاک می‌کند و می‌تواند guard را به login ببرد. پس از خطای موقت، شرط authenticated برای retry خودکار هنگام visible شدن برقرار نیست. | در staging به‌صورت جداگانه timeout، 401 و 5xx را بازسازی کنید. URL، وضعیت Redux و وجود کوکی را بدون ثبت مقدار آن بررسی کنید. |
| خروج و تمدید دستی در `features/auth/customer-auth.tsx:31–39,86–92` | خروج cookie mutation و reset state، سپس replace و refresh؛ احتمال دوباره‌کاری در ناوبری. دکمهٔ تمدید بدون بررسی نتیجه refresh می‌کند. چرخش توکن Dashboard tag را هم invalidate می‌کند. | روی نشست تست، POST/RSC و درخواست dashboard را به ترتیب ثبت کنید. |
| سبد و علاقه‌مندی‌ها، `features/cart/guest-cart.tsx:26–49,99–109`، `app/cart-actions.ts:8–12`، `app/actions.ts:24–33` | ذخیرهٔ سبد کاربر واردشده دو مسیر checkout را revalidate می‌کند و Client هم refresh می‌زند. انتقال سبد پس از POSTهای ترتیبی refresh می‌زند، حتی اگر بعضی ردیف‌ها خطا دهند. ثبت علاقه‌مندی layout ریشه را revalidate می‌کند. عملیات مهمان سبد state محلی را تغییر می‌دهد. | در staging برای هر کلیک، action، RSC و navigation را ثبت کنید. UI سبد و state را پس از موفقیت و خطای میانی مقایسه کنید. |
| Redirect و فرم، `features/auth/customer-auth.tsx:19–28,65–74`، `components/catalog-view.tsx:27–42`، `features/search/header-search.tsx:13–29` | guard با replace سمت Client عمل می‌کند. فرم‌های جست‌وجو و فیلتر next/form هستند. ورود و AddToCart پیش‌فرض submit را لغو می‌کنند. سایر فرم‌های فروشگاه Server Action هستند و مسیر fallback پیش از hydration یا با JS غیرفعال ممکن است متفاوت باشد. فرم HTML با URL در `admin-frontend/src/features/admin.tsx:17,194` می‌تواند سند مدیریت را دوباره بار کند. | با Playwright نوع document و fetch را برای submit و redirect مقایسه کنید. Admin را جدا بسنجید. |
| prefetch، `components/storefront.tsx:23–41` | لینک‌های هدر و فوتر و برخی CTAها prefetch پیش‌فرض دارند. درخواست RSC در حالت idle می‌تواند در Network شبیه Refresh دیده شود. | headerهای Next prefetch و نبود درخواست document را در Network بررسی کنید. |

جست‌وجوی storefront و admin هیچ فراخوانی `location.reload`، انتساب `location.href` یا `router.push` نشان نداد. استفادهٔ `window.location.search` در guard فقط خواندن URL است. در storefront تایمرهای debounce و toast cleanup دارند و listener مربوط به visibility نیز حذف می‌شود. polling، تنظیم refetch-on-focus/mount سراسری یا چرخهٔ render خودکار در مسیرهای بررسی‌شده پیدا نشد. `Gallery key={item.slug}` به‌عمد هنگام تغییر محصول state را reset می‌کند. تغییرات Redux پس از hydration می‌توانند بازنمایی منوی حساب یا شمارنده را ایجاد کنند. محدودکنندهٔ isLoading و Web Locks در صورت پشتیبانی مرورگر، تلاش‌های هم‌زمان session را مهار می‌کنند.

## 3. Root Cause of Slow Initial Loading

1. **Hero پشت داده‌های بخش‌های پایین صفحه.** `frontend/src/app/page.tsx:10–35` ابتدا searchParams و سپس Promise.all را منتظر می‌ماند. شش فید محصول، دستهٔ پیشنهادشده و SEO هم‌زمان شروع می‌شوند. شاخهٔ کند یا صف upstream زمان اولین Hero را تعیین می‌کند. timeout هر fetch تا ۶ ثانیه است و خطای یک شاخه می‌تواند payload کل Home را رد کند.
2. **رندر پویا و metadata مسدودکننده.** `frontend/next.config.ts:3–5` همهٔ User-Agentها را در htmlLimitedBots می‌گنجاند. Home علاوه بر این، SEO را برای JSON-LD در همان Promise.all قرار می‌دهد. `loading.tsx:1–2` یک fallback سراسری دارد. JSX Hero و بخش‌های ثانویه از طریق مرز مستقل stream نمی‌شوند.
3. **انتقال و نمایش پس از HTML.** تصویر Hero بهینه‌سازی و preload دارد، ولی مرورگر preload را پس از دریافت پاسخ کشف می‌کند. تصاویر خام دیگر، CSS و دو فایل فونت در تست دریافت شدند. مشاهدهٔ جابه‌جایی در بخش ۱۲ مستند شده است. هزینهٔ CPU hydration تفکیک نشده است.

تأخیر مسیر عمومی در اندازه‌گیری محرز است. برای انتساب آن به proxy، render یا DB نیاز به زمان‌سنجی هم‌بسته داریم. فید پرفروش به‌علت subquery جمع سفارش تکمیل‌شده، و پیشنهاد دسته‌ها به‌علت رتبه‌بندی و مسیر uncached، نقاط مناسب برای trace هستند.

## 4. API Request Analysis

### Homepage

| درخواست Next → Django | نقش و رفتار |
|---|---|
| `categories/suggested/?page_size=6` | زیر Hero، همیشه uncached، برای کاربر واردشده Bearer دارد و روی 401 یک درخواست عمومی پس از آن صادر می‌شود. |
| `products/popular/`، `products/?ordering=-newest` | دو shelf پایین Hero، از helper عمومی با revalidate سی ثانیه. |
| `products/most-viewed/`، `products/best-discounts/`، `products/best-selling/`، `products/most-favorited/` | shelfهای اختیاری. حتی اگر خروجی خالی باشد، render اولیه منتظر جواب می‌ماند. چهار مورد بعد از دریافت در Next انتخاب می‌شوند. |
| `seo/site/?page=home&filtered=0` | JSON-LD و metadata، `React.cache` در همان render ورودی یکسان را اشتراک می‌دهد. query فیلترشده می‌تواند کلید دوم تولید کند. |
| `favorites/status/?ids=…` | برای کاربر دارای کوکی و هر shelf غیرخالی بعد از مرحلهٔ اصلی. مهمان این backend call را ندارد. هر grid یک batch دارد و هم‌پوشانی IDها میان shelfها ممکن است. `features/products/cards.tsx:18–22`، `lib/catalog.ts:36–47`. |
| POST نشست بعد از hydration | در مرورگر مهمان یک بار روی URL صفحه دیده شد. طبق کد، بدون کوکی به Django نمی‌رسد. شرایط نشست واردشده در بخش ۲. |

هشت مورد بالا پیش از JSX، **هشت خواندن منطقی در مسیر سرد بدون query فیلتر** هستند. تعداد درخواست واقعی Django به وضعیت Data Cache نسخهٔ مستقر، کوکی و نتیجهٔ 401 وابسته است. داخل مرورگر هیچ درخواست مستقیمی به این endpointهای Django دیده نمی‌شود. درخواست‌های تصاویر، فونت‌ها و prefetch در کنار این جریان هستند. هیچ endpoint داده‌ای برای متن و تصویر بالای Hero ضروری نیست. SEO، پیشنهادها و وضعیت علاقه‌مندی برای قابلیت‌های پایین صفحه و metadata اهمیت دارند.

### سایر مسیرها

| مسیر | توالی، تکرار یا انتظار |
|---|---|
| Products | `app/products/page.tsx:4–7` و `components/catalog-view.tsx:10–12,44`، فهرست محصولات و پیمایش صفحه‌های دسته در کنار metadata. سپس وضعیت علاقه‌مندی برای حساب دارای کوکی. |
| Product Details | `app/products/[slug]/page.tsx:12–35,48–56`، detail ابتدا و سپس category، related، similar، favorite و review فقط برای تب reviews. metadata همان product memoized را می‌خواند. تغییر query تب RSC navigation ایجاد می‌کند. related و detail uncached هستند. Django detail view tracking دارد، بنابراین جداسازی analytics پیش‌نیاز cache عمومی امن است. |
| Categories | `app/categories/page.tsx:5–12`، dynamic با خواندن کل صفحات دسته پشت سر هم در `lib/catalog.ts:84–95`. دایرکتوری Client کل دادهٔ ارسالی را filter می‌کند. |
| Category Details | `app/categories/[slug]/page.tsx:7–14`، detail قبل از CatalogView. معمولاً metadata با ورودی یکسان memoize می‌شود. با فیلتر، `?filtered=1` درخواست مجزا می‌گیرد. alias نشیمن ممکن است پس از 404 فهرست و detail دوم بخواهد. CatalogView دسته‌ها را حتی در حالت selected درخواست می‌کند، با وجود پنهان بودن select دسته. |
| Search | `app/search/page.tsx:4–7`، catalog به‌همراه دسته، پیشنهادها، popular و recent برای حساب. query نامعتبر fetch نتایج محصول را حذف می‌کند ولی سایر شاخه‌ها را نه. جست‌وجوی هدر ۲۵۰ms debounce دارد و تا حداقل دو کاراکتر fetch نمی‌کند. `search/api.py:18–37` را برای هزینهٔ ثبت جست‌وجو زیر trace بگیرید. |
| Cart و Checkout | `app/checkout/[section]/page.tsx:14–22` و `features/checkout.tsx:15–25`، cart خصوصی سروری، سپس UI مهمان پس از auth و restore. checkout/details cart و addresses را موازی می‌خواند. انتقال سبد یک POST ترتیبی به‌ازای هر ردیف دارد. |
| Login و Register | `features/auth/customer-auth.tsx:57–74`، ابتدا hydration و guard. ورود POST login سپس GET me. ثبت‌نام POST register و replace به login پس از موفقیت. سنجش Production روی حساب واقعی انجام نشد. |
| User Account | `app/account/[section]/page.tsx:14–19`، کار سرور قبل از render نگهبان Client انجام می‌شود. Profile می‌تواند هم‌زمان me و addresses بخواند، علاوه بر me مربوط به bootstrap. Dashboard پس از شناخته‌شدن user یک GET به BFF می‌زند و BFF هشت درخواست موازی می‌فرستد و منتظر همه می‌ماند. `features/customer.tsx:25,39,79–83`، `app/api/dashboard/route.ts:8–28`. |

## 5. Rendering & Caching Analysis

- `force-dynamic` صریح فقط در Home و Categories پیدا شد. Build مسیرهای Products، Details، Search، Account، Cart، Login و Register را نیز dynamic نشان داد. مصرف searchParams/cookies در تصمیم render مهم است.
- `lib/catalog.ts:14–23,84–119,137–170,206–208` برای GET عمومی به‌طور انتخابی `force-cache` + `revalidate:30` می‌گذارد. روی routeهای دارای `force-dynamic` باید cache hit واقعی همین نسخه را از شمارندهٔ Django/Next اثبات کرد. header عمومی private/no-store دربارهٔ پاسخ HTML است و به‌تنهایی وضعیت Data Cache داخلی را نمی‌گوید. React.cache فقط طی همان render memoization می‌دهد و Router Cache/prefetch در مرورگر لایه‌ای جداست.
- در پاسخ HTML اصلی Full Route Cache یا ISR مشترک قابل اتکا نیست. ابتدا مشترک و شخصی را در مرز component و API جدا کنید. قیمت نمایشی و موجودی را با قرارداد TTL اعتبارسنجی کنید. checkout و حساب همچنان به دادهٔ دقیق و خصوصی نیاز دارند.
- `app/actions.ts:33` favorite را با revalidate ریشه به کل layout مرتبط می‌کند. `cart-actions.ts:10–11` checkout را revalidate می‌کند. `account-actions.ts:38–49` revision داشبورد و مسیر هدف را تغییر می‌دهد. افزودن refresh صریح بعد از همین مسیرها را در trace اندازه بگیرید.
- Django در `products/selectors.py:11–31` از select_related و prefetch_related استفاده می‌کند و چند aggregate و subquery دارد. این شواهد هزینهٔ بالقوهٔ SQL است و N+1 را اثبات نمی‌کند. `categories/selectors.py:9–54` و ranking و BestSellers را با تعداد query، rows و execution plan روی دادهٔ نماینده بررسی کنید. از اجرای عملیات DB در این ممیزی خودداری شد.

## 6. Frontend Bundle & Asset Analysis

- Hero منبع JPEG با اندازهٔ **420,645 B** دارد. کل JPEGهای موجود در `frontend/public/images` برابر **1,300,878 B** است. در مرورگر یک مشتق hero در نمونهٔ اول **43,554 B** transfer داشت. این دو اندازه مربوط به اصل فایل و پاسخ مشتق هستند.
- `shared/ui/storefront.tsx:11–12` کارت، lookbook و بخش‌های داستان را از img خام lazy استفاده می‌دهد. `features/categories/directory.tsx:17–18` مشابه آن است. `features/products/gallery.tsx:10–11` تصویر اصلی و thumbnailها را بدون variant responsive قابل مشاهده می‌کند. CSS فضای بعضی ظرف‌ها را رزرو می‌کند. برای نسبت تصویر و CLS مسیر محصول تست جدا لازم است.
- `app/layout.tsx:3–7` Vazirmatn Variable را از بستهٔ محلی می‌آورد. در مشاهدهٔ عمومی Arabic و Latin بار شدند. RTL به‌تنهایی Latin را حذف نمی‌کند، چون برند و SKU می‌توانند لاتین باشند. `components/storefront.tsx:42–55` تصویر نماد اعتماد بیرونی در فوتر eager است. زمانش را جدا از LCP و onload حساب کنید.
- Redux/RTK Query و هدر تعاملی در هر route حاضرند. `frontend/src/state/provider.tsx:43–48` store پایدار می‌سازد. server children با context به‌طور خودکار به bundle Client منتقل نمی‌شوند. برای تصمیم lazy loading، اندازهٔ chunk برحسب route و CPU parse/evaluate را از coverage/trace جدا کنید.

## 7. Server & Nginx Analysis

- `deploy/nginx.conf:1–17` gateway Docker روی 8080 را برای Django تعریف می‌کند. media/static با alias و API با proxy_pass به web:8000 عرضه می‌شوند. gzip، HTTP/2، cache-control برای assetها، upstream keepalive و سیاست buffering در این فایل تعریف نشده‌اند. فایل Nginx دامنهٔ اصلی و unit `woodzy-frontend` در checkout موجود نیستند. نمونهٔ `deploy/admin-nginx.conf.example` مربوط به پنل مدیریت است.
- `docker-compose.yml:49–132` برای سرویس‌های اصلی حد صریح حافظه/CPU تعیین نمی‌کند و gateway را به loopback میزبان publish می‌کند. `Dockerfile:13` دستور Gunicorn بدون worker/thread صریح دارد. محیط واقعی ممکن است override داشته باشد. بر مبنای مقدار ۲GB گزارش‌شده، contention ممکن است. CPU throttling، swapping، OOM، تعداد worker فعال و queue depth اندازه‌گیری نشدند.
- HTTP/2 و gzip برای GET عمومی با curl مشاهده شدند. cache-control سند `private, no-cache, no-store, max-age=0, must-revalidate` و Vary شامل RSC و headerهای Router است. مسیر خروجی ابزار از Envoy عبور کرد. این مشاهده تنظیم مؤثر Nginx مبدأ یا کیفیت مسیر کاربران ایران را تعیین نمی‌کند.
- دادهٔ لازم از میزبان: خروجی پالایش‌شدهٔ vhost مؤثر `nginx -T`، نسخه و گزینه‌های Nginx، unit بدون Environment/secret، محدودیت و restart/OOM سرویس‌ها، `docker stats --no-stream` و memory/CPU/IO pressure در بازهٔ درخواست. از لاگ هم‌بستهٔ request_time/upstream_connect_time/upstream_header_time/upstream_response_time استفاده کنید. اندازه‌گیری جفتی loopback Next، loopback gateway و HTTPS عمومی را با زمان سرور Django و query count مقایسه کنید. URIهای دارای شناسهٔ کاربر و مقادیر Cookie/Authorization را ثبت نکنید.

## 8. Critical Issues

در نمونهٔ مهمان هیچ Reload Loop یا خرابی ناوبری تکرارشونده مشاهده نشد. مدارک فعلی فراوانی Refresh حساب و وقوع خرابی جدی در Production را تعیین نمی‌کنند. مسیر وابستگی Hero از نظر شدت **High** است. اگر trace نشان دهد یک endpoint اختیاری مکرراً تا timeout کل Home را به error boundary می‌برد، این یافته به **Critical** ارتقا می‌یابد.

## 9. High Priority Issues

| فایل و الگو | شواهد و اثر | اصلاح پیشنهادی و ریسک |
|---|---|---|
| `app/page.tsx:10–35`، `next.config.ts:4` | انتظار اجباری Hero برای فیدهای ثانویه و metadata، از build هم dynamic بودن تأیید شد. | Hero را زود برگردانید و shelfها و شخصی‌سازی را با Suspense و fallback مستقل stream کنید. streaming metadata را با crawlerهای واقعی بسنجید. ریسک متوسط برای SEO و layout fallback. |
| `state/provider.tsx:19–28`، `app/session-actions.ts:13–37` | visible شدن تب هزینهٔ session دارد. چرخش موفق به refresh صریح می‌رسد. | TTL اعتبارسنجی visible و حذف refresh تکراری پس از اثبات update پاسخ action. ریسک متوسط/بالا برای session consistency. ماتریس login/logout، انقضا، چند تب و JWT rotation لازم است. |
| `features/auth/state.ts:44–51` | خطای شبکه هویت نمایشی را پاک می‌کند و verification visible بعدی را خاموش می‌کند. | وضعیت unavailable را مستقل مدل کنید، کنترل دسترسی سرور را حفظ کنید و retry کنترل‌شده ارائه دهید. ریسک بالا برای UX و نمایش اطلاعات در نشست منقضی. |
| `lib/catalog.ts:26–47,113–120,163–170` و `features/products/cards.tsx:20` | GETهای شخصی uncached، fallback ترتیبی 401 و favorite-status مجزا برای هر shelf. | cache مهمان/دادهٔ عمومی را از احراز هویت جدا و favorite IDها را یک‌جا dedupe کنید. ریسک بالا برای نشت داده اگر cache مشترک روی پاسخ شخصی اعمال شود. |
| `app/products/[slug]/page.tsx:17–35` و `app/api/dashboard/route.ts:15–26` | Product Details تصویر/عنوان را تا پایان related/similar منتظر نگه می‌دارد. Dashboard برای previewهای اختیاری منتظر همه است. | detail/overview را مستقل از پیشنهادها و previewها تحویل دهید. ریسک متوسط برای هماهنگی حالت‌ها و مدیریت خطا. |
| `shared/ui/storefront.tsx:11–12` و `features/products/gallery.tsx:10–11` | انتقال تصویر محسوس و گالری فاقد نسخه‌های responsive. CLS مشاهده‌شده در بخش سنجش. | variant متناسب، dimensions/aspect ratio، thumbnail واقعی و lazy برای تصویرهای ثانویه. ریسک متوسط برای کیفیت و کانفیگ media. |

## 10. Medium Priority Issues

| فایل و الگو | شواهد و اثر | اصلاح پیشنهادی و ریسک |
|---|---|---|
| `components/storefront.tsx:23–55` | ترافیک RSC پیش‌واکشی در idle و درخواست eager نماد اعتماد. | prefetch لینک‌های کم‌استفاده و lazy-load نماد را جدا A/B کنید. ریسک پایین تا متوسط برای navigation warm یا الزامات نماد. |
| `components/catalog-view.tsx:10–12,38` و `lib/catalog.ts:84–95` | در دستهٔ انتخابی یک فهرست مصرف‌نشده و پیمایش ترتیبی دسته‌ها. | خواندن دسته‌ها را به مسیر واقعاً مصرف‌کننده محدود کنید. ریسک پایین برای فیلتر و taxonomy. |
| `products/selectors.py:20–31`، `products/serializers.py:20–36` و `products/api.py:64–69` | گالری و aggregateها در پاسخ list، انتخاب چهار محصول پس از انتقال. DB hotspot هنوز رتبه‌بندی نشده است. | پس از trace page_size کوچک یا serializer سبک برای shelfها. ریسک متوسط برای سایر مصرف‌کنندگان API و ترتیب محصولات. |
| `app/actions.ts:33`، `app/cart-actions.ts:10–11` و `features/cart/guest-cart.tsx:99–108` | invalidation سراسری favorite، refresh صریح سبد و انتقال ترتیبی. | حداقل scope لازم و batch idempotent برای merge پس از طراحی خطای جزئی. ریسک متوسط/بالا برای قیمت، inventory و تکرار انتقال. |
| `deploy/nginx.conf:2–15`، `Dockerfile:13` | observability محدود gateway، worker/keepalive واقعی نامشخص. | ابتدا زمان‌ها و فشار منابع را ثبت کنید. بعد ظرفیت و reuse اتصال را با همان بار آزمایشی تنظیم کنید. ریسک متوسط برای RAM و صف. |

## 11. Recommended Fix Plan

1. در staging رفتار نشست و تعداد دورهای RSC را با دسترسی آزمایشی trace کنید. اگر POST چرخش RSC تازه را دارد، refresh صریح تکراری و سپس اعتبارسنجی هر بار visible شدن را بررسی کنید.
2. Hero و محتوای بالای صفحه را از هشت شاخه و SEO مسدودکننده خارج کنید. fallback محلی برای shelfها بگذارید و cache عمومی را برای مهمان با حفظ حریم دادهٔ شخصی به‌کار بگیرید. favorites را batch کنید.
3. با trace واقعی CLS و تصویر بهینه‌سازی کنید. سپس prefetch و assetهای ثانویه را برحسب ترافیک مشاهده‌شده تنظیم کنید.
4. با timing هم‌بسته، گلوگاه backend را رتبه‌بندی کنید، بعد payload فیدها، هزینهٔ query و ظرفیت Gunicorn/Nginx را بر همان اساس تغییر دهید.

## 12. Before/After Benchmark Plan

### دادهٔ واقعی این ممیزی

نمونه‌های مرورگر Chromium دسکتاپ 1366×768 با سه context تازه، بدون throttling مصنوعی، حساب مهمان و مسیر خروجی این محیط اجرا شدند. مرورگر sandbox خطای trust مربوط به مسیر آزمایش داد و برای برداشت داده در همین context از ignore_https_errors استفاده شد. این آزمایش مبنای قضاوت دربارهٔ گواهی مبدأ نیست. اعداد زمان برحسب ms و انتقال body برحسب byte هستند.

| نمونه | TTFB | FCP | LCP | مجموع layout shift بدون تعامل در پنجرهٔ ثبت | JS | تصویر | CSS | فونت |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| ۱ | 1244 | 2064 | 2428 | 0.4929 | 179176 | 560236 | 6031 | 81003 |
| ۲ | 502 | 1004 | 1040 | 0.0033 | 179112 | 263743 | 6097 | 81008 |
| ۳ | 845 | 1176 | 1340 | 0.0031 | 179106 | 263742 | 6098 | 81008 |

- FCP اولین paint محتواست و زمان دقیق ظاهر شدن Hero را مشخص نمی‌کند. مشتق Hero میان تقریباً **445 تا 857 ms** پس از شروع درخواست خود کامل شد، و درخواست آن در حدود **567 تا 1282 ms** از ابتدای navigation شروع شد. دو فونت Arabic و Latin به‌ترتیب حدود **391–575 ms** و **461–582 ms** زمان resource داشتند. اندازهٔ transfer شامل headerها برای این دو فونت تقریباً **46.6 KB** و **34.8 KB** بود.
- metric ثبت‌شده برای shift حاصل جمع غیرتعاملی در پنجرهٔ کوتاه است. CLS نهایی کل بازدید یا دادهٔ میدانی نیست. برداشت تکمیلی shift تقریباً **0.490** را در **1348 ms** با FOOTER به‌عنوان node جابه‌جا‌شده ثبت کرد. این node منبع attribution است. تغییر DOM یا CSS آغازکننده باید با filmstrip و timeline جدا شود. یک shift کوچک جداگانه روی متن و اجزای هدر دیده شد.
- هر برداشت مهمان **یک GET سند**، **یک POST نشست** و **۱۶ GET پیش‌واکشی** داشت. هشت مسیر هرکدام دو بار در سطح path دیده شدند و در برداشت header، یکی با `next-router-segment-prefetch: /_tree` و دیگری بدون آن بود. این هشت جفت دو نوع prefetch هستند. شمار تکرار واقعی Django مجهول است. کلیک Home → Products یک GET fetch/RSC و صفر document جدید ثبت کرد.
- در برداشت header جداگانه فایل‌های fingerprinted JS، CSS و فونت `public, max-age=31536000, immutable` داشتند. پاسخ hero optimizer `public, max-age=14400, must-revalidate` داشت. اندازهٔ body سند در نمونه‌های مرورگر **16,991 B** بود.
- curl عادی **TTFB 1.531s**، total **1.748s**، body **76,679 B** و HTTP/2 ثبت کرد. curl با درخواست فشرده‌سازی در آزمایش جدا **TTFB 1.237s**، total **1.239s** و body **16,709 B** با gzip ثبت کرد. مقادیر قبلی کاربر برای loopback **71ms / 202ms / حدود 76KB** و عمومی **339ms / 1.288s** و **897ms / 1.141s** نمونه‌های مستقل‌اند. تفاضل این مجموعه‌ها تخمین قابل اتکای سهم Nginx نیست.
- INP و تعداد درخواست/duplicate سمت Django اندازه‌گیری نشدند. اندازهٔ JS جدول مجموع body فایل‌های دریافتی از deployment عمومی است. Build محلی با lockfile موفق بود. runtime محلی به منبع واقعی دادهٔ Production متصل نشد. هفت نام chunk تولیدی محلی با نام‌های HTML عمومی تطبیق داشتند. مجموع اندازهٔ خام همان هفت فایل محلی 570,187 B بود. این تطبیق نسخهٔ commit مستقر را تثبیت نمی‌کند.

### پروتکل مقایسه

- baseline و candidate را با همان نسخهٔ داده، cache سرد و گرم جدا، viewport موبایل و دسکتاپ، مسیر ایران و loopback میزبان، و نشست مهمان/معتبر/منقضی بسنجید. اجرای تکراری و p50/p75/p95 گزارش کنید. TTFB، FCP، LCP، CLS استاندارد، INP، زمان نمایش Hero، bytes JS/CSS/image/font و هزینهٔ hydration را ثبت کنید. INP نیاز به تعامل‌های تعریف‌شده و دادهٔ میدانی کافی دارد.
- برای Home، Products، Product Details، Categories، Category Details، Search، Cart، Login، Register و Account، آبشار DevTools و spans Django را کنار هم قرار دهید. درخواست سند، action، RSC prefetch، RSC navigation و endpoint backend را براساس نوع و کلید cache دسته‌بندی کنید. hit/miss و زمان هر endpoint را به‌ازای render گزارش دهید. برای کنترل regression روی metadata، robots، JSON-LD و خصوصی ماندن سبد و حساب تست بگذارید.
- برای Refresh، تعداد document و RSC را هنگام mount مهمان، تب مجدد با access سالم، چرخش، ورود/خروج، خطای نشست و mutation ثبت کنید. معیار موفقیت حذف کار تکراری RSC و حفظ state و صحت داده پس از mutation است.

### پاسخ‌های مستقیم

- **چرا زیاد Refresh دیده می‌شود؟** کد روی انقضا و چرخش نشست، عملیات سبد و چند کنش حساب Refresh سروری را درخواست می‌کند. در حالت مهمان نیز bootstrap و prefetch چند درخواست ایجاد می‌کنند.
- **Full Page Reload یا React re-render؟** در برداشت مهمان بار دوم سند وجود نداشت. مسیر صریح اصلی RSC refresh است و hydration و Redux می‌توانند re-render محلی داشته باشند. تست واردشده برای تعیین نرخ رویداد لازم است.
- **router.refresh یا Authentication درخواست مجدد می‌دهند؟** بله. Auth هنگام mount و visible شدن واجد شرایط session action دارد و در صورت rotation، refresh صریح هم اضافه می‌شود.
- **چرا صفحهٔ نخست دیر نمایش داده می‌شود؟** Hero بعد از Promise.all ساخته می‌شود و metadata هم مسدودکننده است. بعد از رسیدن پاسخ، CSS، فونت و تصویر هنوز زمان نیاز دارند.
- **Backend یا Frontend؟** گلوگاه معماری قابل اثبات، وابستگی Frontend به تکمیل فیدهای Backend پیش از Hero است. کندترین API و سهم هر لایه با دادهٔ فعلی قابل تعیین نیست.
- **سه علت مهم** قرار گرفتن فیدها روی مسیر بحرانی، metadata مسدودکننده همراه با render پویا و دادهٔ uncached، و زمان انتقال و نمایش assets پس از HTML.
- **بیشترین اثر مورد انتظار** جداکردن Hero و SEO از فیدهای غیرضروری، محدود کردن Refresh پس از rotation و اعتبارسنجی visibility، و رفع CLS مشاهده‌شده همراه با کاهش انتقال تصویر. میزان صرفه‌جویی باید در مقایسه اندازه‌گیری شود.

### وضعیت بررسی محلی

Build تولیدی و TypeScript موفق بودند. اجرای اولیهٔ مجموعهٔ تست به باینری پیش‌فرض Playwright دسترسی نداشت. در تلاش دوم با Chromium سیستم و Showcase محلی، تست‌های RTL و هندسهٔ Home، Products، Product Details، Categories، Category Details، Search، Favorites، About و Account Auth قبول شدند. اجرای کامل در حالت Showcase هنگام مسیرهای محافظت‌شده متوقف شد. این محیط نشست یا backend معتبر برای تأیید مسیرهای خصوصی نداشت. فایل موقت ساخته‌شده توسط Next dev به خارج از checkout منتقل شد.
