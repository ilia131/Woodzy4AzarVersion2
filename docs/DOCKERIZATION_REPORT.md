# گزارش Dockerization پروژهٔ WoodzyHome

## قبل و بعد

مبنای بررسی `97a385eb8ee66acfd7166fbe82503e067af93c73` در شاخهٔ `performance/phase-1-optimization` بود. در آن revision، Compose اصلی شامل Django/Gunicorn، PostgreSQL، Redis، Celery Worker/Beat و Nginx بود. پنل مدیریت Dockerfile و Compose مستقل داشت. Dockerfile و Compose مستقل storefront و گزینهٔ standalone در تنظیمات Next آن revision ثبت نشده بودند. در نسخهٔ جدید، هر دو اپ Next با runtime standalone و Compose یکپارچه قابل ساخت هستند. پورت‌های loopback پنل ۳۰۰۱، storefront ۳۰۰۲ و gateway ۸۰۰۰ تعریف شده‌اند.

| فایل | تغییر |
|---|---|
| `Dockerfile` و `Dockerfile.dockerignore` | builder و virtualenv مجزا برای Django، با runtime غیر root و بدون سورس فرانت‌اند |
| `frontend/Dockerfile` و `admin-frontend/Dockerfile` | مرحلهٔ development و build جدا از runtime غیر root. image نهایی فقط standalone و assetهای موردنیاز را دارد |
| `frontend/next.config.ts` و `admin-frontend/next.config.ts` | خروجی standalone |
| `docker-compose.yml` | دو اپ Next، شبکهٔ مشترک، health check و ترتیب وابستگی، گزینهٔ برچسب image نسخه‌دار |
| `docker-compose.dev.yml` | Django autoreload و Next Hot Reload با source mountهای فقط‌خواندنی |
| `docker-compose.frontend.yml` | اجرای مستقل storefront. فایل مستقل admin موجود حفظ شده است |
| `.dockerignore` و نمونه‌های env | فیلتر credentialها و خروجی‌های محلی. پوشهٔ UI مشترک واقعی storefront وارد context می‌شود |
| `frontend/src/app/healthz/route.ts` | health endpoint جدید storefront، مشابه پنل |
| `frontend/src/infrastructure/api/server-api.ts` و `frontend/src/lib/catalog.ts` | اتصال اختیاری HTTPS forwarding برای gateway داخلی مورد اعتماد و اصلاح بازنویسی URL رسانه در همان میزبان |
| `start` | ساخت کل stack، bootstrap صریح، انتظار health و توقف bootstrap در صورت فعال‌بودن اپ‌ها |
| `docs/DOCKER_DEPLOYMENT_GUIDE.md` | اجرای محلی، migration، backup/restore، ارتقا و rollback |

نام volumeهای PostgreSQL، media و static، نسخه‌های اصلی PostgreSQL و Redis، نقش‌های جداگانهٔ runtime و migration و فایل تنظیمات Nginx حفظ شدند. Migration فعلی تغییر نکرده است. همهٔ اجراها در پروژهٔ محلی `woodzy-docker-qa` انجام شدند. کانتینرهای fixture در صورت نیاز حذف شدند و volumeهای آن نگه داشته شدند. هیچ دستوری روی سرور Production اجرا نشد.

## شواهد اعتبارسنجی

| بررسی | نتیجه |
|---|---|
| Docker Build برای Django، storefront و admin | موفق. اندازه‌های مشاهده‌شده ۲۰۹، ۲۷۷ و ۲۷۵ MB بودند |
| Build تولیدی و TypeScript داخل Docker برای دو اپ Next | موفق |
| TypeScript و ESLint مستقل هر دو اپ و تست‌های Unit/Component | موفق، ۷ تست |
| اعتبارسنجی Compose اصلی، overlay توسعه و هر دو Compose مستقل | موفق با تنظیمات fixture |
| PostgreSQL 17 و Redis 7 | هر دو healthy و پاسخ Redis برابر `PONG` |
| provision و Migration محلی | موفق. ۶۰ migration ثبت شد و ۱۵۴ فایل static با `collectstatic` جمع‌آوری شد |
| نقش runtime PostgreSQL | آزمون DML در تراکنش و آزمون‌های رد DDL موفق بودند. بخش پایانی اسکریپت که به کانتینر web نیاز دارد تکمیل نشد |
| Celery Worker و Beat | هر دو جداگانه کنار Redis به وضعیت healthy رسیدند. Worker پاسخ `pong` داد و Beat فایل زمان‌بندی ساخت |
| static و media | Nginx با تنظیمات موجود و volume آزمایشی CSS را با 200 سرو کرد. backend image با UID 10001 برای فایل آزمایشی مجوز نوشتن داشت و بایت‌های رسانه از Nginx دقیقاً تطابق داشت |
| راه‌اندازی یک‌جای stack و E2E کانتینری | محدود به فضای Docker. روی درایور `vfs` ساخت snapshot کانتینر با `no space left on device` متوقف شد. در نتیجه سلامت HTTP end-to-end، اتصال زندهٔ Next به API و Playwright روی stack یکپارچه تأیید نشدند |
| Development Hot Reload و restore کامل | Compose توسعه اعتبارسنجی شد. اجرای Hot Reload و restore عملی کامل در این محیط انجام نشد |

در Build اولیه، CA proxy محیط و فضای دیسک مانع شدند. CA به‌صورت BuildKit secret فقط هنگام نصب dependency ارائه شد. خروجی standalone در همان لایه منتقل و dependencyهای Build پاک شدند. برای اعتبارسنجی کامل پیش از deploy، stack را در staging با ظرفیت کافی بالا بیاورید و آزمون‌های HTTP، مسیرهای احراز هویت، image optimizer و اتصال API را طبق راهنما اجرا کنید. rollout روی میزبان فعلی نیازمند تطبیق پورت‌ها، نام پروژه، volumeهای موجود، origin رسانه و reverse proxy است.
