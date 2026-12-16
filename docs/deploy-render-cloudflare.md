# Atlas — deploy lên Render (API) + Cloudflare Pages (frontend) + TiDB Cloud Starter (DB)

Phương án thay thế cho VPS ở `docs/deploy.md` (mục 1, "Phương án thay thế"). Kiểm tra hành vi Render/Cloudflare ngày 16/12/2026.

```
https://atlas.example.com/            → Cloudflare Pages: frontend_client (trang công khai)
https://atlas.example.com/admin/      → Cloudflare Pages: frontend_admin (CMS), cùng project Pages
https://api.atlas.example.com/api/v1  → Render: Laravel (Docker)
                                         └─ TiDB Cloud Starter (TLS)
```

Thay `atlas.example.com` bằng domain thật ở mọi chỗ bên dưới.

## 0. Điều kiện trước khi bắt đầu

**Cần một domain riêng** (mua ở Cloudflare Registrar hoặc nơi khác, rồi chuyển DNS về Cloudflare).

Lý do: CMS dùng Sanctum SPA (cookie session + cookie `XSRF-TOKEN` mà JavaScript phải đọc được). `*.pages.dev` và `*.onrender.com` đều nằm trong Public Suffix List, nên `xxx.pages.dev` và `yyy.onrender.com` là **hai site khác nhau**: trình duyệt coi cookie của API là cookie bên thứ ba, và JS trên `pages.dev` không đọc được `XSRF-TOKEN` do API đặt. Kết quả: trang công khai vẫn chạy, nhưng **đăng nhập CMS sẽ lỗi 419/401**. Khi frontend và API là hai subdomain của cùng một domain (`atlas.example.com` và `api.atlas.example.com`), chúng cùng site, cookie dùng `SameSite=Lax` bình thường, và `SESSION_DOMAIN=.atlas.example.com` cho JS đọc được `XSRF-TOKEN`.

Chưa có domain thì vẫn deploy được trang công khai với URL `pages.dev`/`onrender.com` để thử; CMS chờ có domain.

### Cấu hình hiện tại: chưa có domain (chọn ngày 16/12/2026)

Làm theo các mục bên dưới, nhưng thay giá trị theo bảng này và **bỏ qua mục 3.4, 4.3**. Thay `atlas-api` và `atlas` bằng tên service/project thật mà Render và Pages cấp.

| Biến | Nơi đặt | Giá trị khi chưa có domain |
| --- | --- | --- |
| `APP_URL` | Render | `https://atlas-api.onrender.com` |
| `FRONTEND_URL` | Render | `https://atlas.pages.dev` |
| `SANCTUM_STATEFUL_DOMAINS` | Render | `atlas.pages.dev` |
| `SESSION_DOMAIN` | Render | *không đặt (xóa dòng này)* |
| `VITE_API_BASE_URL` | Pages | `https://atlas-api.onrender.com/api/v1` |
| Website của CARTO key | CARTO | `atlas.pages.dev` |

Trang công khai (bản đồ, địa điểm, bài viết, tìm kiếm) chạy đầy đủ. CMS `/admin/` vẫn được deploy nhưng đăng nhập sẽ lỗi; nhập nội dung tạm thời ở môi trường local rồi đưa vào TiDB, hoặc chờ có domain (khi đó đổi các biến trên theo mục 3.2, 4.2 rồi redeploy cả hai). URL preview của từng lần deploy Pages (`<hash>.atlas.pages.dev`) là origin khác, nên bị CORS chặn: chỉ dùng URL production.

## 1. Giới hạn gói free cần biết

| | Render Free | Ảnh hưởng tới Atlas |
| --- | --- | --- |
| Ngủ sau 15 phút không có request, đánh thức mất khoảng 1 phút | Lượt truy cập đầu tiên sau khi ngủ sẽ chờ API ~1 phút |
| 750 giờ chạy/tháng/workspace | Đủ cho 1 service chạy liên tục (744 giờ/tháng 31 ngày) |
| Không có persistent disk; file ghi ra đĩa mất khi redeploy, restart **hoặc ngủ** | **Ảnh tải lên CMS sẽ mất** (xem mục 6). Session để ở DB, không để file |
| Không có Shell, không có Pre-Deploy Command (chỉ gói trả phí) | Migration chạy trong `docker/start.sh` mỗi lần container khởi động; tạo admin chạy từ máy local (mục 4.4) |
| Không có runtime PHP native | Dùng Docker (`backend/Dockerfile`) |

Cloudflare Pages free: 500 build/tháng, băng thông tĩnh không giới hạn.

## 2. TiDB Cloud Starter

Làm theo `docs/deploy.md` mục 9 (tạo cluster region Singapore, database `atlas` collation `utf8mb4_0900_ai_ci`, lấy host/port 4000/user `<prefix>.root`/mật khẩu). Nếu bật danh sách IP được phép, thêm dải IP outbound của Render (Render dashboard → service → **Connect** → tab **Outbound**).

## 3. Render: backend

### 3.1 Tạo Web Service

Render Dashboard → **New → Web Service** → chọn repo `dungtienbui/atlas`, rồi đặt:

| Trường | Giá trị |
| --- | --- |
| Name | `atlas-api` |
| Region | **Singapore** (cùng vùng với TiDB) |
| Branch | `main` |
| Language / Runtime | **Docker** |
| Root Directory | `backend` |
| Dockerfile Path | `./Dockerfile` (tương đối với Root Directory) |
| Docker Build Context | `.` |
| Instance Type | Free |
| Health Check Path (Advanced) | `/api/v1/health` |
| Auto-Deploy | On Commit (mặc định) |

Không cần Build Command/Start Command: image tự `composer install`, `CMD` chạy `docker/start.sh` (cache config/route/view → `migrate --force` → seed nếu `RUN_SEED=true` → Apache nghe `$PORT`, mặc định 10000).

### 3.2 Biến môi trường (Environment)

Tạo `APP_KEY` trên máy local: `php -r 'echo "base64:".base64_encode(random_bytes(32)).PHP_EOL;'`. Không ghi giá trị thật vào Git hay Notion.

```dotenv
APP_NAME=Atlas
APP_ENV=production
APP_KEY=base64:<tạo ở trên>
APP_DEBUG=false
APP_URL=https://api.atlas.example.com

# Render kết thúc TLS ở proxy: tin header X-Forwarded-* để IP (rate limit) và URL https đúng.
TRUSTED_PROXIES=*

LOG_CHANNEL=stderr
LOG_LEVEL=warning

DB_CONNECTION=mysql
DB_HOST=<host từ TiDB Connect>
DB_PORT=4000
DB_DATABASE=atlas
DB_USERNAME=<prefix>.root
DB_PASSWORD=<mật khẩu TiDB>
DB_COLLATION=utf8mb4_0900_ai_ci
MYSQL_ATTR_SSL_CA=/etc/ssl/certs/ca-certificates.crt

# CORS + Sanctum: origin của frontend (có https://), host không có scheme.
FRONTEND_URL=https://atlas.example.com
SANCTUM_STATEFUL_DOMAINS=atlas.example.com

# Session ở DB (đĩa Render mất khi ngủ). Cookie dùng chung cho atlas.example.com và api.atlas.example.com.
SESSION_DRIVER=database
SESSION_LIFETIME=120
SESSION_ENCRYPT=true
SESSION_DOMAIN=.atlas.example.com
SESSION_SECURE_COOKIE=true
SESSION_SAME_SITE=lax

CACHE_STORE=file
QUEUE_CONNECTION=sync
FILESYSTEM_DISK=local
MAIL_MAILER=log

# Chỉ lần deploy đầu: seed Region + Category, rồi xóa biến này.
RUN_SEED=true
```

Khi chưa có domain: dùng giá trị ở bảng "Cấu hình hiện tại" (mục 0).

### 3.3 Deploy lần đầu và kiểm tra

1. Bấm **Create Web Service**, theo dõi tab **Logs**: phải thấy các dòng `migrate` chạy xong rồi Apache khởi động.
2. Kiểm tra:

   ```bash
   curl -s https://atlas-api.onrender.com/api/v1/health          # {"data":{"status":"ok","database":"ok"}}
   curl -s https://atlas-api.onrender.com/api/v1/regions | head -c 300
   curl -s -o /dev/null -w '%{http_code}\n' https://atlas-api.onrender.com/api/v1/admin/places   # 401
   ```

3. Xóa `RUN_SEED` trong Environment (Render tự redeploy).

### 3.4 Domain cho API

Render service → **Settings → Custom Domains → Add** `api.atlas.example.com`. Trên Cloudflare DNS thêm bản ghi `CNAME api.atlas → atlas-api.onrender.com`, để **DNS only** (mây xám) cho Render tự cấp chứng chỉ. Chờ Render báo Verified và Certificate Issued.

## 4. Cloudflare Pages: frontend

Một project Pages chứa cả hai app (giống bố cục cùng domain của bản VPS): build `frontend_client`, rồi chép build CMS (`frontend_admin/dist/admin`) vào `frontend_client/dist/admin`. Tệp `frontend_client/public/_redirects` đưa các route CMS (`/admin/places`, `/admin/articles/...`) về `/admin/`; mọi đường dẫn khác tự rơi về `index.html` của trang công khai (Pages coi site không có `404.html` là SPA).

### 4.1 Tạo project

Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git** → repo `dungtienbui/atlas`:

| Trường | Giá trị |
| --- | --- |
| Project name | `atlas` (URL thử: `atlas.pages.dev` hoặc tên tương tự) |
| Production branch | `main` |
| Framework preset | None |
| Root directory | *(để trống: gốc repo)* |
| Build command | `cd frontend_client && npm ci && npm run build && cd ../frontend_admin && npm ci && npm run build && cp -R dist/admin ../frontend_client/dist/admin` |
| Build output directory | `frontend_client/dist` |

### 4.2 Biến môi trường build (Settings → Variables and Secrets, cho Production và Preview)

Vite nhúng các biến này vào JS lúc build, nên đổi biến thì phải **Retry deployment** để build lại.

```dotenv
NODE_VERSION=22
VITE_API_BASE_URL=https://api.atlas.example.com/api/v1
VITE_PUBLIC_SITE_URL=
VITE_MAP_TILE_URL=https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=<CARTO key>
VITE_MAP_TILE_ATTRIBUTION=&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>
```

- `VITE_PUBLIC_SITE_URL` để trống: CMS và trang công khai cùng domain.
- CARTO: xin key như `docs/deploy.md` mục 5, giới hạn theo website gồm `atlas.example.com` (thêm `atlas.pages.dev` nếu muốn thử bằng URL pages.dev). Key CARTO là browser key, công khai theo thiết kế.

### 4.3 Domain cho frontend

Pages project → **Custom domains → Set up a custom domain** → `atlas.example.com`. Nếu DNS đã ở Cloudflare, Pages tự tạo bản ghi và chứng chỉ.

### 4.4 Tạo tài khoản admin (Render free không có Shell)

Chạy từ máy local, nối thẳng vào TiDB:

1. Tạo `backend/.env.production` (đã nằm trong `.gitignore`), chép các biến `APP_KEY`, `DB_*`, `MYSQL_ATTR_SSL_CA` như trên, nhưng trên macOS dùng `MYSQL_ATTR_SSL_CA=/etc/ssl/cert.pem`.
2. `cd backend && php artisan atlas:create-admin <email> --name="Admin" --env=production` (nhập mật khẩu ≥ 12 ký tự khi được hỏi).
3. Xóa `backend/.env.production` sau khi xong.

## 5. Kiểm tra sau deploy

- [ ] `https://api.atlas.example.com/api/v1/health` trả `200`, `database: ok`.
- [ ] `https://atlas.example.com/` hiện bản đồ, tile CARTO và attribution; mở trực tiếp `/places/<slug>` (F5) không lỗi 404.
- [ ] DevTools → Network: request API đi tới `api.atlas.example.com`, không lỗi CORS.
- [ ] `https://atlas.example.com/admin/` đăng nhập được; F5 ở `/admin/places/1` vẫn vào CMS.
- [ ] Sau đăng nhập, cookie `atlas-session` và `XSRF-TOKEN` có Domain `.atlas.example.com`, `Secure`.
- [ ] Render Logs không có lỗi; không có `.env` hay key nào trong Git.

## 6. Ảnh tải lên (tạm thời không dùng ảnh, quyết định ngày 16/12/2026)

`MediaController` lưu ảnh vào disk `public` (đĩa của container). Trên Render Free, đĩa này bị xóa mỗi lần service ngủ, restart hoặc redeploy, nên ảnh tải lên sẽ mất, nhưng bản ghi `media` vẫn còn trong DB và trỏ tới URL hỏng. Các hướng xử lý (cần quyết định trước khi dùng CMS thật):

1. **Cloudflare R2** (10 GB free, S3-compatible): cần thêm gói `league/flysystem-aws-s3-v3` và cho phép chọn disk của media qua biến môi trường.
2. **Render gói Starter + Persistent Disk** (trả phí): không đổi code, mount disk vào `storage/app/public`.
3. Tạm chấp nhận: chỉ dùng thử, không tải ảnh thật.

## 7. Xử lý sự cố thường gặp

| Triệu chứng | Nguyên nhân hay gặp |
| --- | --- |
| Deploy Render fail ở health check | Sai `DB_*` hoặc thiếu `MYSQL_ATTR_SSL_CA` → xem Logs (`Health check: database unreachable`) |
| Lỗi CORS trên trang công khai | `FRONTEND_URL` sai (thiếu `https://`, thừa `/` cuối), hoặc chưa redeploy sau khi đổi env |
| Đăng nhập CMS trả 419 | `SESSION_DOMAIN` không phải domain cha chung, hoặc đang dùng URL `pages.dev`/`onrender.com` |
| Đăng nhập OK nhưng request sau trả 401 | `SANCTUM_STATEFUL_DOMAINS` không khớp host frontend (không có `https://`) |
| Frontend gọi `localhost` hoặc sai API | Đổi biến `VITE_*` mà chưa build lại Pages |
| Lần mở đầu tiên chờ ~1 phút | Render Free đang ngủ (bình thường) |
