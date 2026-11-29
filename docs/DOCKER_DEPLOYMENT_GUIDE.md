# راهنمای اجرای Docker برای WoodzyHome

## سرویس‌ها و مسیر شبکه

| سرویس Compose | وظیفه | پورت روی میزبان | داده |
|---|---|---|---|
| `storefront` | Next.js standalone فروشگاه | `127.0.0.1:3002` | بدون volume برنامه |
| `admin-frontend` | Next.js standalone پنل مدیریت، با کوکی‌های مستقل | `127.0.0.1:3001` | بدون volume برنامه |
| `gateway` | Nginx برای Django، media و static | `127.0.0.1:8000` پیش‌فرض، داخلی 8080 | `media` و `static` فقط‌خواندنی |
| `web` | Django و Gunicorn | داخلی 8000 | `media` و `static` |
| `db` | PostgreSQL 17 | داخلی 5432 | volume فعلی `postgres` |
| `redis` | Django cache و broker Celery، در DBهای Redis جداگانه | داخلی 6379 | سیاست image موجود |
| `worker` و `beat` | کارهای Celery و زمان‌بندی | داخلی | همان image Django و بروکر Redis |
| `init` | migration، provision نقش‌های Django و collectstatic | هیچ | فقط با اجرای صریح، profile `deploy` |

در حالت یکپارچه Next از `http://gateway:8080/api/v1` به Django می‌رسد. مرورگر URL عمومی رسانه را از `DJANGO_MEDIA_URL` می‌گیرد. شبکهٔ Compose مسیر ارتباط سرویس‌هاست. PostgreSQL، Redis و Gunicorn پورت عمومی منتشر نمی‌کنند. TLS در reverse proxy میزبان خاتمه می‌یابد و تنظیمات Nginx و SSL میزبان خارج از این انتشار است.

## نصب و تنظیم محیط

Docker Engine و افزونهٔ Compose v2 را از راهنمای رسمی متناسب با سیستم نصب کنید. دسترسی به daemon و فضای آزاد Build را بررسی کنید.

```sh
docker version
docker compose version
docker system df
```

[نصب Docker Engine](https://docs.docker.com/engine/install/) · [نصب افزونهٔ Compose](https://docs.docker.com/compose/install/linux/)

در میزبان موجود از همان مسیر و همان نام پروژهٔ Compose و volumeهای قبلی استفاده کنید. موجودی را قبل از rollout ثبت کنید. از نام پروژهٔ آزمایشی متفاوت برای اولین اجرای محلی استفاده کنید. برای محیط تازه از `.env.example` یا bootstrap استفاده کنید. مقادیر واقعی در فایل محلی با مجوز محدود نگه داشته شوند. در پروژهٔ موجود رمز PostgreSQL و رمز نقش‌ها را به مقادیر قبلی نگه دارید.

| متغیر | کاربرد |
|---|---|
| `DJANGO_SECRET_KEY`، `POSTGRES_PASSWORD`، `AKSORIA_RUNTIME_PASSWORD`، `AKSORIA_MIGRATION_PASSWORD` | اسرار جداگانه. bootstrap تازه می‌تواند آن‌ها را تولید کند |
| `POSTGRES_DB` و `POSTGRES_USER` | نام پایگاه و صاحب اولیهٔ PostgreSQL، مطابق volume فعلی |
| `SITE_URL`، `DJANGO_ALLOWED_HOSTS`، `CORS_ALLOWED_ORIGINS`، `CSRF_TRUSTED_ORIGINS` | origin و دامنه‌های واقعی. در Production از HTTPS واقعی استفاده کنید |
| `SECURE_COOKIES`، `SECURE_SSL_REDIRECT`، `TRUST_PROXY_HTTPS` | مطابق reverse proxy موجود. proxy جلویی باید هدر scheme معتبر را تنظیم کند |
| `PUBLIC_PORT`، `STOREFRONT_PORT`، `ADMIN_FRONTEND_PORT` | فقط پورت‌های loopback میزبان. پیش از تغییر، وابستگی proxy را بررسی کنید |
| `DOCKER_DJANGO_API_URL` | API سروری برای Compose یکپارچه. Compose مستقل از `DJANGO_API_URL` استفاده می‌کند |
| `DJANGO_MEDIA_URL` و `SEO_MEDIA_URL` | URL عمومی رسانه برای مرورگر و SEO. در Production URL واقعی HTTPS را تنظیم کنید |
| `DJANGO_API_FORWARDED_PROTO` | روی شبکهٔ داخلی مورد اعتماد، اگر Django HTTP را به HTTPS redirect می‌کند، همراه `TRUST_PROXY_HTTPS=1` روی `https` بگذارید. برای URL HTTPS بیرونی و Local HTTP خالی بماند |
| `DJANGO_IMAGE`، `STOREFRONT_IMAGE`، `ADMIN_FRONTEND_IMAGE` | برچسب image نسخه‌دار برای rollout یا rollback |
| `PAYMENT_MODE` و `WOODZY_TEST_PAYMENTS` | در Production، `production` و `0`. mock فقط برای محیط تست جداگانه |
| SMTP، پرداخت و تنظیمات دیگر | کلیدهای اختیاری در `.env.example` باقی‌اند. فقط provider عملیاتی و محیط تأییدشده را فعال کنید |

## اجرای Development

برای پروژهٔ محلی تازه، bootstrap دیتابیس و state را ایجاد می‌کند و تمام سرویس‌ها را راه می‌اندازد. سپس همان overlay را در دستورات بعدی نگه دارید.

```sh
COMPOSE_PROJECT_NAME=woodzy-dev COMPOSE_FILE=docker-compose.yml:docker-compose.dev.yml ./start
export COMPOSE_PROJECT_NAME=woodzy-dev
export COMPOSE_FILE=docker-compose.yml:docker-compose.dev.yml
docker compose ps
docker compose logs -f web storefront admin-frontend
docker compose exec storefront npm run test:unit
docker compose exec storefront npm run typecheck
docker compose exec admin-frontend npm run typecheck
```

Django با autoreload و Next با Hot Reload اجرا می‌شوند. source mountها فقط‌خواندنی‌اند. هنگام تغییر کد مشترک storefront که پنل آن را در `prepare` کپی می‌کند، پنل را restart کنید. تغییر پکیج یا lockfile به بازسازی image Development نیاز دارد. برای Playwright، مرورگر را روی میزبان جداگانه با URLهای loopback و کاربران fixture اجرا کنید.

## اولین اجرا، Build و Production

برای stack تازه `./start` همهٔ imageها را می‌سازد، PostgreSQL و Redis را آماده می‌کند، نقش‌های مجزا را provision می‌کند، migration و collectstatic را اجرا می‌کند و منتظر health می‌ماند. اگر یکی از برنامه‌های همان Compose در حال اجرا باشد، bootstrap متوقف می‌شود. برای ارتقای stack موجود از فرایند ارتقای پایین استفاده کنید.

```sh
docker compose config --quiet
docker compose build
docker compose up -d --build --wait
```

دستور آخر برای پایگاه **از قبل آماده‌شده** است. migration عمداً جزو startup برنامه نیست. برای Compose موجود backend-only یا در صورت وجود سرویس خارجی روی ۳۰۰۱/۳۰۰۲، فقط سرویس‌های backend فعلی را انتخاب کنید و مهاجرت به Compose یکپارچه را جداگانه برنامه‌ریزی کنید.

```sh
docker compose up -d --build --wait web gateway worker beat
docker compose -f docker-compose.frontend.yml up -d --build --wait
docker compose -f docker-compose.admin.yml up -d --build --wait
```

دو فرمان آخر حالت مستقل‌اند. فایل محلی `frontend/.env.production` یا `admin-frontend/.env.production` باید URL قابل دسترس از داخل کانتینر را داشته باشد. حالت مستقل و یکپارچه را با پورت‌های یکسان هم‌زمان اجرا نکنید.

Imageهای Node در runtime فقط خروجی standalone، assetهای build و public فروشگاه دارند. Django از virtualenv کپی‌شده از builder استفاده می‌کند. اگر محیط Build به CA سازمانی نیاز دارد، از BuildKit secretهای اختیاری `pip_ca` و `npm_ca` استفاده کنید. CA و فایل‌های env در image قرار نمی‌گیرند.

## لاگ، Restart و بررسی Health

```sh
docker compose ps
docker compose logs --tail=100 web gateway storefront admin-frontend worker beat
docker compose restart storefront
curl -fsS http://localhost:3002/healthz
curl -fsS http://localhost:3001/healthz
curl -fsS 'http://localhost:8000/api/v1/products/?page_size=1'
docker compose exec -T redis redis-cli ping
docker compose exec -T worker celery -A config.celery inspect ping
docker compose exec -T web python manage.py migrate --check
```

Health اپ‌های Next وضعیت پروسه و تنظیم API را بررسی می‌کند. endpointهای واقعی، از جمله robots، محصولات و داشبورد، باید جداگانه smoke test شوند. پروب Django اتصال PostgreSQL و وجود جدول migration را بررسی می‌کند. پروب worker پاسخ به ping بروکر و پروب Beat وجود فایل زمان‌بندی محلی را بررسی می‌کنند. Beat را فقط یک نمونه نگه دارید.

## Migration و نقش‌های پایگاه داده

پیش از هر تغییر schema، Backup و بازهٔ کار را مشخص کنید. نسخهٔ فعلی را با `migrate --check` بررسی کنید و فقط پس از تأیید، container یک‌بارهٔ init را اجرا کنید. برای پایگاه تازه، نقش‌ها با `./deploy/provision-db` ایجاد می‌شوند. در ارتقای معمول نقش‌های موجود را بدون بررسی دوباره provision نکنید.

```sh
docker compose run --rm init
docker compose exec -T web python manage.py migrate --check
```

[جزئیات نقش‌های PostgreSQL](./../deploy/POSTGRESQL.md)

## Backup و Restore

فایل‌های خروجی، از جمله media و تنظیمات، بیرون از checkout با مجوز محدود نگه داشته شوند. محیط و رسانهٔ خصوصی را در لاگ کپی نکنید.

```sh
umask 077
mkdir -p "$HOME/woodzy-backups"
backup="$HOME/woodzy-backups/woodzy-$(date -u +%Y%m%dT%H%M%SZ).dump"
docker compose exec -T db sh -ec 'exec pg_dump -Fc -U "$POSTGRES_USER" "$POSTGRES_DB"' > "$backup"
test -s "$backup"
docker compose exec -T db pg_restore --list < "$backup" >/dev/null
docker compose exec -T gateway tar -C /media -cf - . > "${backup%.dump}-media.tar"
```

بازیابی را روی یک **پروژهٔ Compose جدا با پایگاه تازه** تمرین کنید. نقش‌های برنامه را ابتدا provision کنید. سپس dump را به‌عنوان کاربر migration در همان پایگاه تازه restore کنید و مالکیت/دسترسی runtime را با اسکریپت پروژه تأیید کنید. archive رسانه را پس از بررسی در volume تازه استخراج کنید.

```sh
# فقط در پروژهٔ بازیابی جداگانه، پس از ایجاد نقش‌ها و روی پایگاه خالی
docker compose exec -T db sh -ec 'exec pg_restore --exit-on-error --no-owner -U "$POSTGRES_USER" --role=aksoria_migration -d "$POSTGRES_DB"' < "$backup"
./deploy/verify-db-roles
```

اگر schema و media باید در یک لحظه سازگار باشند، snapshot هماهنگ ذخیره‌سازی یا توقف کنترل‌شدهٔ نوشتن توسط اپراتور لازم است. این راهنما هیچ volume قبلی را حذف نمی‌کند.

## به‌روزرسانی و Rollback

نام پروژه، شبکه و volumeهای موجود را حفظ کنید. قبل از ساخت، روی imageهای سالم برچسب نسخه‌ای بگذارید و SHA و پورت‌ها را ثبت کنید. نسخهٔ جدید را با برچسب متفاوت بسازید. Frontendها را فقط پس از health مسیرها و بدون بازسازی سرویس‌های داده جایگزین کنید.

```sh
export STOREFRONT_IMAGE=woodzyhome-storefront:release-new
export ADMIN_FRONTEND_IMAGE=woodzyhome-admin:release-new
docker compose build storefront admin-frontend
docker compose up -d --no-build --no-deps --wait storefront admin-frontend
```

برای rollback، متغیرهای image را به برچسب سالم قبلی برگردانید و همان فرمان `up` را با `--pull never` اجرا کنید. اگر rollout شامل migration باشد، سازگاری image قبلی با schema جدید را پیش از rollback بسنجید. rollback image نمی‌تواند schema یا داده را برگرداند. مسیر مهاجرت داده نیازمند تأیید جداگانه است. روی میزبان فعال هیچ reset، حذف volume یا پاک‌کردن orphan انجام ندهید.

## عیب‌یابی

- `502` یا health ناموفق را از `docker compose ps` و لاگ gateway و web پیگیری کنید. در stack تازه، نبود جدول migration با bootstrap یا اجرای صریح init برطرف می‌شود.
- اگر داخلی API به HTTPS redirect می‌شود، trust proxy و مقصد BFF را با جدول متغیرها تطبیق دهید. localhost API را به اشتباه از داخل Node به‌عنوان loopback Django انتخاب نکنید.
- تصاویر شکسته با URL مرورگر، `DJANGO_MEDIA_URL`، مسیر Nginx و اتصال volume رسانه بررسی می‌شوند.
- کمبود منابع Build را با `docker system df` و ظرفیت میزبان بررسی کنید. Build سری یا در ماشین جدا انجام شود. حذف volume راه آزادسازی فضای Build نیست.
