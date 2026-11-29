# WoodzyHome — گزارش پوشش API فرانت‌اند

مبنای ممیزی، schema واقعی Django از fixture مجزا، URLconf، serializerها و فراخوانی‌های هر دو اپ است. واحد شمارش، جفت HTTP method و path است. اتصال از مسیر کد تا قرارداد اثبات شده است. مشاهدات HTTP از trace تست محلی‌اند و به‌تنهایی صحت همهٔ payloadها، نقش‌ها یا شاخه‌های پاسخ را تأیید نمی‌کنند.

## قراردادهای مصرف‌شده

- BFF پیشنهادها GET به `/api/search?q=` و upstream `search/suggestions/?q=&limit=4` دارد. اصطلاح اعتبارسنجی می‌شود، درخواست جایگزین abort می‌شود و پاسخ پیش از cache متناسب با DTO map می‌شود.
- BFF داشبورد GET به `/api/dashboard?section=overview|previews` دارد. کوکی سمت سرور به Bearer در Django تبدیل می‌شود. خروجی private/no-store است. Query Key از شناسه و revision استفاده می‌کند و پاسخ با هویت بررسی می‌شود.
- Catalog و SEO دریافت عمومی Next را روی سرور نگه می‌دارند. autocomplete و dashboard تنها خواندن‌های مرورگری React Query هستند. درخواست‌های سرور خصوصی no-store هستند. `page`، filter، ordering و جست‌وجو از URL می‌آیند.
- Server Actions فرم‌ها را بر اساس فهرست فیلد مجاز به JSON یا multipart تبدیل می‌کنند. اعتبارسنجی مرجع و کنترل access در Django اجرا می‌شوند. mutation سبد و صفحات فروشگاه revalidate دارند. تغییر dashboard revision و invalidate هنگام احیای نشست cache خصوصی را تازه می‌کنند.
- پیش‌نمایش نمایشی فقط با opt-in در Development قابل استفاده است. هیچ endpoint جدید Django یا دادهٔ mock برای Production اضافه نشد. پرداخت Production به provider عملیاتی نیاز دارد. نسخهٔ فعلی مسیر mock را فقط برای fixture فعال می‌کند.

## فهرست عملیات

مسیرهای v1 نسبت به `/api/v1/` هستند. «بدون UI» یعنی عملیات در Backend ثبت است ولی مصرف مستقیم در صفحات پیدا نشد. عملیات callback، گزارش API، حذف‌های غیردرمعرض و refund را در این دسته می‌بینید.

| Endpoint | Method | وضعیت / صفحه | محل مصرف | Query یا نوع Body در schema | HTTP در تست محلی |
|---|---|---|---|---|---|
| `/api/schema/` | GET | بدون UI | — | format, lang | مشاهده نشد |
| `addresses/` | GET | حساب، Checkout، Dashboard | account/screen, checkout/screen, operations | page, page_size | 200 |
| `addresses/` | POST | حساب، Checkout، Dashboard | account/screen, checkout/screen, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | 201 |
| `addresses/{id}/` | GET | بدون UI | — | — | مشاهده نشد |
| `addresses/{id}/` | PATCH | حساب | operations | application/json, application/x-www-form-urlencoded, multipart/form-data | 200 |
| `addresses/{id}/` | DELETE | حساب | operations | — | 204 |
| `admin/audit-logs/` | GET | Admin / Overview | admin-frontend/src/features/admin.tsx | action, actor, model_label, object_id, page, page_size | 200 |
| `admin/audit-logs/{id}/` | GET | بدون UI | — | — | مشاهده نشد |
| `admin/categories/` | GET | Admin / Categories | admin-frontend/src/features/admin.tsx, operations | ordering, page, page_size, search | 200 |
| `admin/categories/` | POST | Admin / Categories | admin-frontend/src/features/admin.tsx, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | 201 |
| `admin/categories/{id}/` | GET | بدون UI | — | — | مشاهده نشد |
| `admin/categories/{id}/` | PATCH | Admin / Categories | admin-frontend/src/features/admin.tsx, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `admin/categories/{id}/` | DELETE | بدون UI | — | — | مشاهده نشد |
| `admin/category-seo/` | GET | Admin / Categories | admin-frontend/src/features/admin.tsx, operations | category, ordering, page, page_size, search | مشاهده نشد |
| `admin/category-seo/` | POST | Admin / Categories | admin-frontend/src/features/admin.tsx, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `admin/category-seo/{id}/` | GET | بدون UI | — | — | مشاهده نشد |
| `admin/category-seo/{id}/` | PATCH | Admin / Categories | admin-frontend/src/features/admin.tsx, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `admin/category-seo/{id}/` | DELETE | بدون UI | — | — | مشاهده نشد |
| `admin/category-seo/{id}/regenerate/` | POST | Admin / Categories | admin-frontend/src/features/admin.tsx, operations | — | مشاهده نشد |
| `admin/inventory/movements/` | GET | Admin / Inventory | admin-frontend/src/features/admin.tsx | kind, order, page, page_size, product_id_snapshot | 200 |
| `admin/inventory/products/{id}/adjust/` | POST | Admin / Inventory | admin-frontend/src/features/admin.tsx, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | 200 |
| `admin/orders/` | GET | Admin / Orders | admin-frontend/src/features/admin.tsx | created_from, created_to, order_number, page, page_size, status, user | 200 |
| `admin/orders/{id}/` | GET | Admin / Orders | admin-frontend/src/features/admin.tsx | — | 200 |
| `admin/orders/{id}/status/` | PATCH | Admin / Orders | admin-frontend/src/features/admin.tsx, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | 200 |
| `admin/payments/` | GET | Admin / Payments | admin-frontend/src/features/admin.tsx | created_from, created_to, page, page_size, provider, search, status | 200 |
| `admin/payments/providers/` | GET | Admin / Payments | admin-frontend/src/features/admin.tsx | page, page_size | 200 |
| `admin/payments/reconciliation/` | GET | Admin / Payments | admin-frontend/src/features/admin.tsx | created_from, created_to, page, page_size, provider, search, status | 200 |
| `admin/payments/transactions/` | GET | Admin / Payments | admin-frontend/src/features/admin.tsx | page, page_size, payment, provider, status, transaction_type | 200 |
| `admin/payments/{id}/` | GET | Admin / Payments | admin-frontend/src/features/admin.tsx | — | مشاهده نشد |
| `admin/payments/{id}/refunds/` | POST | بدون UI | — | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `admin/payments/{id}/refunds/{refund_id}/simulate/` | PATCH | بدون UI | — | — | مشاهده نشد |
| `admin/product-history/` | GET | Admin / Editor | admin-frontend/src/features/admin.tsx | page, page_size, product | 200 |
| `admin/product-history/{id}/` | GET | بدون UI | — | — | مشاهده نشد |
| `admin/product-images/` | GET | Admin / Editor | admin-frontend/src/features/admin.tsx, operations | page, page_size, product | 200 |
| `admin/product-images/` | POST | Admin / Editor | admin-frontend/src/features/admin.tsx, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `admin/product-images/{id}/` | GET | بدون UI | — | — | مشاهده نشد |
| `admin/product-images/{id}/` | PATCH | Admin / Editor | admin-frontend/src/features/admin.tsx, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `admin/product-images/{id}/` | DELETE | Admin / Editor | admin-frontend/src/features/admin.tsx, operations | — | مشاهده نشد |
| `admin/products/` | GET | Admin / Products / Editor / Inventory | admin-frontend/src/features/admin.tsx, operations | ordering, page, page_size, search | 200 |
| `admin/products/` | POST | Admin / Products / Editor / Inventory | admin-frontend/src/features/admin.tsx, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | 201 |
| `admin/products/{id}/` | GET | Admin / Products / Editor / Inventory | admin-frontend/src/features/admin.tsx, operations | — | 200 |
| `admin/products/{id}/` | PATCH | Admin / Products / Editor / Inventory | admin-frontend/src/features/admin.tsx, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `admin/products/{id}/` | DELETE | بدون UI | — | — | مشاهده نشد |
| `admin/products/{id}/views/` | GET | Admin / Products / Editor / Inventory | admin-frontend/src/features/admin.tsx | — | 200 |
| `admin/ranking-weights/` | GET | Admin / Settings | admin-frontend/src/features/admin.tsx | ordering, page, page_size, search | 200 |
| `admin/ranking-weights/{id}/` | GET | بدون UI | — | — | مشاهده نشد |
| `admin/ranking-weights/{id}/` | PATCH | Admin / Settings | admin-frontend/src/features/admin.tsx, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `admin/recommendation-settings/` | GET | Admin / Settings | admin-frontend/src/features/admin.tsx, operations | — | 200 |
| `admin/recommendation-settings/` | PATCH | Admin / Settings | admin-frontend/src/features/admin.tsx, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `admin/reports/most-viewed-products/` | GET | Admin / Settings | admin-frontend/src/features/admin.tsx | page, page_size | 200 |
| `admin/reports/popular-categories/` | GET | Admin / Settings | admin-frontend/src/features/admin.tsx | page, page_size | 200 |
| `admin/reports/popular-products/` | GET | Admin / Settings | admin-frontend/src/features/admin.tsx | page, page_size | 200 |
| `admin/reviews/` | GET | Admin / Settings | admin-frontend/src/features/admin.tsx | is_approved, ordering, page, page_size, product, rating | 200 |
| `admin/reviews/{id}/` | GET | بدون UI | — | — | مشاهده نشد |
| `admin/reviews/{id}/` | PATCH | Admin / Settings | admin-frontend/src/features/admin.tsx, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | 200 |
| `admin/reviews/{review_id}/replies/` | POST | Admin / Settings | admin-frontend/src/features/admin.tsx, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `admin/seo-audit/` | GET | Admin / Settings | admin-frontend/src/features/admin.tsx | page, page_size, search, status | 200 |
| `admin/seo/` | GET | Admin / Editor | admin-frontend/src/features/admin.tsx, operations | ordering, page, page_size, product, search | 200 |
| `admin/seo/` | POST | Admin / Editor | admin-frontend/src/features/admin.tsx, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `admin/seo/{id}/` | GET | بدون UI | — | — | مشاهده نشد |
| `admin/seo/{id}/` | PATCH | Admin / Editor | admin-frontend/src/features/admin.tsx, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | 200 |
| `admin/seo/{id}/` | DELETE | بدون UI | — | — | مشاهده نشد |
| `admin/seo/{id}/regenerate/` | POST | Admin / Editor | admin-frontend/src/features/admin.tsx, operations | — | مشاهده نشد |
| `admin/users/` | GET | Admin / Customers | admin-frontend/src/features/admin.tsx | is_active, ordering, page, page_size, search | 200 |
| `admin/users/{id}/` | GET | بدون UI | — | — | مشاهده نشد |
| `admin/users/{id}/` | PATCH | Admin / Customers | admin-frontend/src/features/admin.tsx, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `auth/login/` | POST | Login و پنل مدیریت | session-actions | application/json, application/x-www-form-urlencoded, multipart/form-data | 200, 401 |
| `auth/logout/` | POST | خروج کاربر و مدیر | lib/session | application/json, application/x-www-form-urlencoded, multipart/form-data | 204 |
| `auth/me/` | GET | نشست، پروفایل، Dashboard | session-actions, account/screen, operations, api/dashboard | — | 200, 503 |
| `auth/me/` | PATCH | نشست، پروفایل، Dashboard | session-actions, account/screen, operations, api/dashboard | application/json, application/x-www-form-urlencoded, multipart/form-data | 200 |
| `auth/password/change/` | POST | Account Recovery | operations | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `auth/password/recovery/` | POST | Forgot Password | store-actions | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `auth/password/recovery/confirm/` | POST | Reset Password | store-actions | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `auth/password/recovery/email/` | POST | Account Recovery | store-actions | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `auth/password/recovery/email/confirm/` | POST | Account Recovery | store-actions | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `auth/register/` | POST | Register | session-actions | application/json, application/x-www-form-urlencoded, multipart/form-data | 201 |
| `auth/token/refresh/` | POST | احیای نشست | lib/session | application/json, application/x-www-form-urlencoded, multipart/form-data | 200, 401, 429 |
| `cart/` | GET | Cart و Checkout | checkout/api | page, page_size | 200 |
| `cart/items/` | POST | افزودن کالا | cart-actions | application/json, application/x-www-form-urlencoded, multipart/form-data | 201 |
| `cart/items/{id}/` | PATCH | ویرایش و حذف سبد | operations | application/json, application/x-www-form-urlencoded, multipart/form-data | 200 |
| `cart/items/{id}/` | DELETE | ویرایش و حذف سبد | operations | — | مشاهده نشد |
| `cart/merge-item/` | POST | انتقال سبد مهمان | cart-actions | application/json, application/x-www-form-urlencoded, multipart/form-data | 200 |
| `categories/` | GET | Categories و فیلتر کاتالوگ | lib/catalog | page, page_size | 200 |
| `categories/suggested/` | GET | Home و Search | lib/catalog | page, page_size | 200 |
| `categories/{slug}/` | GET | Category Details و Product Details | lib/catalog | filtered | 200 |
| `categories/{slug}/children/` | GET | Category Details | lib/catalog | page, page_size | 200 |
| `dashboard/favorites/` | GET | Dashboard | api/dashboard | page, page_size | 200 |
| `dashboard/notifications/` | GET | Dashboard | api/dashboard | page, page_size | 200 |
| `dashboard/overview/` | GET | Dashboard | api/dashboard | — | 200 |
| `dashboard/reviews/` | GET | Account Activity | account/screen | page, page_size | 200 |
| `dashboard/searches/` | GET | Dashboard | api/dashboard | page, page_size | 200 |
| `dashboard/views/` | GET | Dashboard | api/dashboard | page, page_size | 200 |
| `favorites/` | GET | Favorites | lib/catalog | page, page_size | 200 |
| `favorites/status/` | GET | کارت‌ها و جزئیات محصول | lib/catalog, favorites/lookup | ids | 200 |
| `favorites/{product_id}/` | POST | دکمهٔ علاقه‌مندی | actions | — | 201 |
| `favorites/{product_id}/` | DELETE | دکمهٔ علاقه‌مندی | actions | — | 204 |
| `orders/` | GET | Account، Dashboard و Checkout | account/screen, api/dashboard, operations | page, page_size | 200 |
| `orders/` | POST | Account، Dashboard و Checkout | account/screen, api/dashboard, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | 201 |
| `orders/{id}/` | GET | مشاهده سفارش و پرداخت | account/screen, checkout/api | — | 200 |
| `orders/{id}/cancel/` | POST | لغو سفارش | operations | — | مشاهده نشد |
| `payments/` | GET | Dashboard و Account Activity | api/dashboard, account/screen | page, page_size | 200 |
| `payments/callback/{provider}/` | POST | بدون UI | — | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `payments/initiate/` | POST | Checkout آزمایشی | operations | application/json, application/x-www-form-urlencoded, multipart/form-data | 201 |
| `payments/mock/{id}/simulate/` | GET | بدون UI | — | — | مشاهده نشد |
| `payments/mock/{id}/simulate/` | POST | درگاه داخلی آزمایشی | operations | application/json, application/x-www-form-urlencoded, multipart/form-data | 200 |
| `payments/{id}/` | GET | بدون UI | — | — | مشاهده نشد |
| `payments/{id}/status/` | GET | نتیجهٔ پرداخت | checkout/api | — | 200 |
| `products/` | GET | Products، دسته و Home | lib/catalog | category, featured, in_stock, max_price, min_price, ordering, page, page_size | 200 |
| `products/best-discounts/` | GET | Home / فید | lib/catalog, app/page | category, featured, in_stock, max_price, min_price, ordering, page, page_size | 200 |
| `products/best-selling/` | GET | Home / فید | lib/catalog, app/page | category, featured, in_stock, max_price, min_price, ordering, page, page_size | 200 |
| `products/most-favorited/` | GET | Home / فید | lib/catalog, app/page | category, featured, in_stock, max_price, min_price, ordering, page, page_size | 200 |
| `products/most-viewed/` | GET | Home / فید | lib/catalog, app/page | category, featured, in_stock, max_price, min_price, ordering, page, page_size | 200 |
| `products/popular/` | GET | Home / فید | lib/catalog, app/page | page, page_size | 200 |
| `products/recommended/` | GET | Favorites | lib/catalog | page, page_size | 200 |
| `products/{product_id}/reviews/` | GET | Product Details و Account Activity | lib/catalog, operations | ordering, page, page_size, rating | 200 |
| `products/{product_id}/reviews/` | POST | Product Details و Account Activity | lib/catalog, operations | application/json, application/x-www-form-urlencoded, multipart/form-data | 201 |
| `products/{slug}/` | GET | Product Details و SEO | lib/catalog | — | 200 |
| `products/{slug}/related/` | GET | Product Details | lib/catalog | page, page_size | 200 |
| `products/{slug}/similar/` | GET | Product Details | lib/catalog | page, page_size | 200 |
| `recommendations/from-favorites/` | GET | Favorites | lib/catalog | page, page_size | 200 |
| `reviews/{id}/` | PATCH | Account Activity | operations | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `reviews/{id}/` | DELETE | Account Activity | operations | — | مشاهده نشد |
| `search/popular/` | GET | Search | lib/catalog | page, page_size | 200 |
| `search/products/` | GET | Search | lib/catalog | category, featured, in_stock, max_price, min_price, ordering, page, page_size, q | 200 |
| `search/recent/` | GET | Search واردشده | lib/catalog | page, page_size | 200 |
| `search/suggestions/` | GET | Autocomplete | api/search, search/api | limit, q | 200 |
| `seo/site/` | GET | Home، About، Products، Categories، Search | lib/seo, lib/catalog | filtered, page | 200 |
| `store/contact/` | POST | About / تماس | store-actions | application/json, application/x-www-form-urlencoded, multipart/form-data | 201 |
| `store/newsletter/` | POST | Home / خبرنامه | store-actions | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |
| `store/newsletter/confirm/` | POST | Home / تأیید کد خبرنامه | store-actions | application/json, application/x-www-form-urlencoded, multipart/form-data | مشاهده نشد |

## APIهای دیگر و موارد ناقص

- دو endpoint خارج از schema با نام‌های `GET /robots.txt` و `GET /sitemap.xml` از Next به Django proxy می‌شوند. Swagger/ReDoc و Django Admin مسیرهای زیرساختی مستقل‌اند.
- برای مسیرهای UI موجود هیچ مسیر v1 غایب از schema پیدا نشد. checkout واقعی بدون ارائه‌دهندهٔ پرداخت آماده باقی می‌ماند. عملیات refund و شبیه‌سازی refund در Backend وجود دارد و فرم متناظر در UI فعلی پیدا نشد.
- شماره‌های 401، 403 و 4xx در ردیف تست می‌توانند نتیجهٔ یک سناریوی منفی مورد انتظار باشند. درخواست‌های پرداخت واقعی، SMTP فعال و callback خارجی آزمایش نشدند.

جمع schema: **130 عملیات** در **101 مسیر**، **110 عملیات متصل** و **20 عملیات بدون مصرف مستقیم UI**. دو سند SEO خارج از این شمارش‌اند.
