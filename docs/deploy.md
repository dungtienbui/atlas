# Atlas — hướng dẫn deploy production

Work Item 00022. Áp dụng Architecture Specification v1.0 (mục 9: HTTPS, CORS chỉ cho origin cần thiết, secret trong biến môi trường; mục 12.1: CARTO Voyager cho môi trường deploy).

Các tệp dùng trong hướng dẫn nằm ở thư mục `deploy/`:

| Tệp | Vai trò |
| --- | --- |
| `deploy/nginx/atlas.conf` | Site Nginx: trang công khai, CMS, API, media trên cùng một domain |
| `deploy/env/backend.env.production.example` | Mẫu `.env` backend cho production |
| `deploy/env/frontend.env.production.example` | Mẫu biến build cho cả hai app frontend (API, tile CARTO) |
| `deploy/scripts/deploy.sh` | Deploy một nhánh/tag vào thư mục release mới rồi chuyển sang |
| `deploy/scripts/rollback.sh` | Quay về release trước |
| `deploy/scripts/backup-mysql.sh` | Backup MySQL + ảnh tải lên, giữ 14 ngày |
| `deploy/scripts/restore-mysql.sh` | Khôi phục một bản backup (vào DB thật hoặc DB thử) |
| `deploy/cron/atlas.cron` | Lịch backup hằng ngày |

## 1. Kiến trúc triển khai (đề xuất, chọn ngày 15/12/2026)

**Một VPS Ubuntu 24.04** chạy Nginx + PHP 8.3-FPM + MySQL 8, hai app frontend và API **cùng một domain**:

```
https://atlas.example.vn/            → frontend_client/dist (trang công khai, fallback index.html)
https://atlas.example.vn/admin/      → frontend_admin/dist/admin (CMS, fallback /admin/index.html)
https://atlas.example.vn/api/v1/...  → Laravel
https://atlas.example.vn/sanctum/... → Laravel (cookie CSRF cho CMS)
https://atlas.example.vn/storage/... → ảnh tải lên
```

Lý do:

- Cùng origin nên cookie Sanctum của CMS không cần cấu hình cross-site, CORS chỉ có một origin, không cần `SESSION_DOMAIN` đặc biệt (Architecture Spec mục 9).
- Một máy, chi phí thấp, dễ backup; phù hợp modular monolith một developer.

Phương án thay thế: frontend trên static hosting (Cloudflare Pages, Netlify; hướng dẫn chi tiết cho Render + Cloudflare Pages + TiDB: `docs/deploy-render-cloudflare.md`) + API ở subdomain `api.` (cần `SESSION_DOMAIN=.example.vn`, `SANCTUM_STATEFUL_DOMAINS` = domain frontend, CORS có credentials); hoặc PaaS managed (Laravel Cloud, Railway) đắt hơn và MySQL managed tính phí riêng. Chỉ cân nhắc khi lưu lượng tăng.

### Chi phí dự kiến/tháng (ước tính, kiểm tra lại giá khi mua)

| Hạng mục | Gợi ý | Chi phí |
| --- | --- | --- |
| VPS | 2 vCPU, 2–4 GB RAM, ~50 GB SSD, region Singapore (gần Việt Nam): DigitalOcean, Vultr, Hetzner… | khoảng 6–24 USD |
| Domain | `.com` hoặc `.vn` | khoảng 1–3 USD/tháng (tính theo năm) |
| HTTPS | Let's Encrypt (certbot) | 0 |
| Tile bản đồ | CARTO Voyager, ≤ 1 triệu request/tháng | 0 |
| Backup off-site (tùy chọn) | Object storage (S3/R2/B2) qua rclone | 0–1 USD |

Tổng ước tính: **khoảng 7–28 USD/tháng**. Ghi số thực tế vào trang dự án Atlas trên Notion sau khi mua.

## 2. Chuẩn bị máy chủ (một lần)

```bash
# Gói hệ thống
sudo apt update && sudo apt install -y nginx mysql-server git unzip certbot python3-certbot-nginx \
  php8.3-fpm php8.3-cli php8.3-mysql php8.3-mbstring php8.3-xml php8.3-curl php8.3-bcmath php8.3-intl
# Composer 2 (https://getcomposer.org/download/) và Node.js ≥ 22.12 (https://nodejs.org/)

# Máy 2 GB RAM: thêm swap để `npm run build` không thiếu bộ nhớ
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

# Tường lửa: chỉ SSH, HTTP, HTTPS
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw enable

# Người dùng deploy và thư mục
sudo adduser --disabled-password atlas
sudo usermod -aG www-data atlas
sudo mkdir -p /var/www/atlas/{releases,shared,bin} /var/backups/atlas
sudo chown -R atlas:www-data /var/www/atlas /var/backups/atlas
```

Cho phép user `atlas` reload PHP-FPM không cần mật khẩu (`sudo visudo -f /etc/sudoers.d/atlas`):

```
atlas ALL=(root) NOPASSWD: /usr/bin/systemctl reload php8.3-fpm
```

### MySQL

```sql
-- sudo mysql
CREATE DATABASE atlas CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'atlas'@'localhost' IDENTIFIED BY '<mật khẩu mạnh>';
GRANT ALL PRIVILEGES ON atlas.* TO 'atlas'@'localhost';
GRANT PROCESS ON *.* TO 'atlas'@'localhost';  -- cho mysqldump
```

MySQL chỉ nghe `127.0.0.1` (mặc định của Ubuntu); không mở cổng 3306 ra ngoài.

Tệp `~/.my.cnf` của user `atlas` (quyền `600`) để script backup đọc mật khẩu, không ghi mật khẩu vào script:

```ini
[client]
user=atlas
password=<mật khẩu mạnh>
```

### Biến môi trường

```bash
sudo -iu atlas
cd /var/www/atlas
git clone --depth 1 https://github.com/dungtienbui/atlas.git /tmp/atlas-src
cp /tmp/atlas-src/deploy/env/backend.env.production.example shared/backend.env
cp /tmp/atlas-src/deploy/env/frontend.env.production.example shared/frontend.env
cp /tmp/atlas-src/deploy/scripts/*.sh bin/
chmod 600 shared/backend.env
```

Sửa `shared/backend.env`:

- `APP_URL`, `FRONTEND_URL`: `https://<domain>`; `SANCTUM_STATEFUL_DOMAINS`: `<domain>` (không có `https://`).
- `DB_PASSWORD`: mật khẩu MySQL ở trên.
- `APP_KEY`: tạo bằng `php -r 'echo "base64:".base64_encode(random_bytes(32)).PHP_EOL;'`.
- Giữ `APP_DEBUG=false`, `SESSION_SECURE_COOKIE=true`.

Sửa `shared/frontend.env`: thay `YOUR_CARTO_API_KEY` bằng key CARTO (mục 5). `deploy.sh` dùng chung tệp này cho `frontend_client` và `frontend_admin`; để trống `VITE_PUBLIC_SITE_URL` vì CMS và trang công khai cùng domain. Hai tệp này chỉ nằm trên máy chủ, không commit.

## 3. Nginx và HTTPS

1. Trỏ bản ghi DNS `A` (và `AAAA` nếu có IPv6) của domain về IP của VPS.
2. Cài site:

   ```bash
   sudo cp /tmp/atlas-src/deploy/nginx/atlas.conf /etc/nginx/sites-available/atlas
   sudo sed -i 's/atlas.example.vn/<domain>/' /etc/nginx/sites-available/atlas
   sudo ln -s /etc/nginx/sites-available/atlas /etc/nginx/sites-enabled/atlas
   sudo rm -f /etc/nginx/sites-enabled/default
   sudo nginx -t && sudo systemctl reload nginx
   ```

3. Lấy chứng chỉ Let's Encrypt; certbot tự thêm khối HTTPS, chuyển hướng HTTP → HTTPS và hẹn giờ gia hạn:

   ```bash
   sudo certbot --nginx -d <domain> --redirect
   sudo certbot renew --dry-run
   ```

## 4. Deploy

Lần đầu và mỗi lần phát hành (chạy bằng user `atlas`):

```bash
/var/www/atlas/bin/deploy.sh main      # hoặc một tag, ví dụ v1.0.0
```

Script làm theo thứ tự: clone ref vào `releases/<thời gian>` → nối `shared/backend.env` và `shared/storage` → `composer install --no-dev` → build `frontend_client` và `frontend_admin` với `shared/frontend.env` → **backup MySQL** → `php artisan migrate --force` → cache config/route/view → chuyển symlink `current` (nguyên tử) → reload PHP-FPM → giữ 5 release gần nhất.

Thư mục `shared/storage` phải ghi được bởi PHP-FPM (`www-data`):

```bash
sudo chown -R atlas:www-data /var/www/atlas/shared/storage
sudo chmod -R ug+rwX /var/www/atlas/shared/storage
sudo find /var/www/atlas/shared/storage -type d -exec chmod g+s {} +
```

Lần đầu, sau deploy:

```bash
cd /var/www/atlas/current/backend
php artisan db:seed --force                 # Region + Category (HcmcContentSeeder, HanoiContentSeeder không chạy ở production)
php artisan atlas:create-admin <email> --name="Admin"
```

Kiểm tra:

```bash
curl -s https://<domain>/api/v1/health      # {"data":{"status":"ok","database":"ok"}}
curl -s -o /dev/null -w '%{http_code}\n' https://<domain>/api/v1/admin/places   # 401
tail -n 50 /var/www/atlas/shared/storage/logs/laravel-*.log
```

## 5. Tile bản đồ CARTO

1. Xin API key tại [carto.com/basemaps/apikey](https://carto.com/basemaps/apikey/) (miễn phí, không cần tài khoản CARTO).
2. Trong dashboard, giới hạn key theo website: thêm đúng host production (`example.vn` và `www.example.vn` là hai host khác nhau). Dùng một key riêng có `localhost` nếu muốn thử ở máy local.
3. Đặt key vào `shared/frontend.env` (`VITE_MAP_TILE_URL=...png?key=<key>`), rồi deploy lại để build.
4. Nginx gửi `Referrer-Policy: strict-origin-when-cross-origin`; không đổi sang `no-referrer`/`same-origin` vì key giới hạn theo website cần header `Referer`.
5. Theo dõi số request hằng tháng trong dashboard CARTO; vượt 1 triệu/tháng thì đánh giá lại (Architecture Spec mục 12.1).

## 6. Backup và khôi phục

Cài lịch backup hằng ngày (02:30 giờ máy chủ):

```bash
sudo cp /tmp/atlas-src/deploy/cron/atlas.cron /etc/cron.d/atlas
sudo touch /var/log/atlas-backup.log && sudo chown atlas /var/log/atlas-backup.log
```

`backup-mysql.sh` tạo `/var/backups/atlas/atlas-db-<thời gian>.sql.gz` (mysqldump `--single-transaction`) và `atlas-media-<thời gian>.tar.gz` (ảnh tải lên), xóa bản cũ hơn 14 ngày. Để có bản sao ngoài máy chủ, đặt `OFFSITE_CMD` trong cron, ví dụ `OFFSITE_CMD="rclone copy /var/backups/atlas r2:atlas-backups"`.

**Khôi phục thử (làm ít nhất một lần sau deploy đầu tiên, rồi mỗi quý):**

```bash
/var/www/atlas/bin/backup-mysql.sh
f=$(ls -1 /var/backups/atlas/atlas-db-*.sql.gz | tail -1)
# cần quyền trên DB thử: GRANT ALL ON atlas_restore_test.* TO 'atlas'@'localhost';
FORCE=1 /var/www/atlas/bin/restore-mysql.sh "$f" atlas_restore_test
# so số dòng in ra với DB thật, rồi xóa DB thử
mysql -e 'DROP DATABASE atlas_restore_test'
```

Khôi phục DB thật (sự cố): `restore-mysql.sh <file> atlas` (script hỏi gõ lại tên DB để xác nhận). Ảnh: `tar -xzf atlas-media-<thời gian>.tar.gz -C /var/www/atlas/shared/storage/app/public`.

## 7. Rollback

```bash
/var/www/atlas/bin/rollback.sh
```

Chuyển `current` về release trước, cache lại config/route, reload PHP-FPM, đổi tên release lỗi thành `<tên>.failed`. Rollback **chỉ quay lại code**; nếu release lỗi đã chạy migration, khôi phục bản backup MySQL mà `deploy.sh` tạo ngay trước migration (tệp `atlas-db-*` mới nhất trước lúc deploy).

## 8. Checklist phát hành

- [ ] DNS trỏ đúng IP; `https://<domain>` có chứng chỉ hợp lệ, HTTP tự chuyển sang HTTPS.
- [ ] `APP_ENV=production`, `APP_DEBUG=false`; trang lỗi không lộ stack trace.
- [ ] `FRONTEND_URL` và `SANCTUM_STATEFUL_DOMAINS` đúng domain; đăng nhập `/admin` thành công.
- [ ] `/api/v1/health` trả `200`, `database: ok`.
- [ ] Bản đồ dùng tile CARTO, attribution "© OpenStreetMap contributors © CARTO" hiển thị.
- [ ] Tải ảnh trong CMS và mở được qua `/storage/...`.
- [ ] Cron backup đã chạy (xem `/var/log/atlas-backup.log`), đã khôi phục thử vào `atlas_restore_test`.
- [ ] Đã chạy thử `rollback.sh` một lần (có thể deploy cùng commit hai lần rồi rollback).
- [ ] Chỉ mở cổng 22, 80, 443; không có `.env` hay key trong Git.

## 9. Dùng TiDB Cloud Starter thay MySQL cục bộ (tùy chọn)

TiDB Cloud Starter (bản free, tương thích MySQL) chỉ thay **database**. Backend PHP, Nginx, ảnh tải lên (`shared/storage`) và hai frontend vẫn chạy trên máy chủ như các mục trên; bỏ qua phần cài và tạo DB ở mục "MySQL".

Khác biệt cần biết:

- **Search:** TiDB không có FULLTEXT của InnoDB. Migration tự bỏ hai index FULLTEXT khi gặp TiDB, và `GET /api/v1/search` tạm thời **chỉ tìm theo tên địa điểm** (mọi từ phải có trong tên, không phân biệt dấu); `type=article` trả danh sách rỗng. Trên MySQL search vẫn dùng FULLTEXT như cũ.
- **TLS bắt buộc** với public endpoint (TLS 1.2/1.3, chứng chỉ Let's Encrypt).
- **ID tự tăng không liên tục** (có thể nhảy cả nghìn số); ứng dụng không phụ thuộc điều này.
- **Migration sau này:** TiDB hạn chế một số `ALTER TABLE` (ví dụ không thêm được cột STORED generated vào bảng có sẵn). Chạy thử migration mới trên TiDB trước khi phát hành.

### Tạo cluster và kết nối

1. Trên TiDB Cloud, tạo cluster Starter (chọn region AWS gần Việt Nam nhất, ví dụ Singapore), tạo database `atlas` với collation `utf8mb4_0900_ai_ci`:

   ```sql
   CREATE DATABASE atlas CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
   ```

2. Trong hộp thoại **Connect** của cluster, lấy host, port (4000), user (có tiền tố, dạng `<prefix>.root`) và đặt mật khẩu. Nếu cluster giới hạn IP truy cập, thêm IP máy chủ.
3. Trong `shared/backend.env` (xem khối mẫu TiDB trong `backend.env.production.example`):

   ```dotenv
   DB_HOST=<host từ Connect>
   DB_PORT=4000
   DB_DATABASE=atlas
   DB_USERNAME=<prefix>.root
   DB_PASSWORD=<mật khẩu>
   DB_COLLATION=utf8mb4_0900_ai_ci
   MYSQL_ATTR_SSL_CA=/etc/ssl/certs/ca-certificates.crt
   ```

4. Deploy như mục 4, rồi kiểm tra `curl -s https://<domain>/api/v1/health` trả `database: ok`.

### Backup

Starter tự backup hằng ngày (xem thời gian giữ trong console; Starter không có backup thủ công). `deploy.sh` vẫn gọi `backup-mysql.sh` trước migration; để script dùng TiDB, `~/.my.cnf` cần thêm host, port và TLS:

```ini
[client]
host=<host từ Connect>
port=4000
user=<prefix>.root
password=<mật khẩu>
ssl-ca=/etc/ssl/certs/ca-certificates.crt
ssl-mode=VERIFY_IDENTITY
```

Chưa kiểm chứng `mysqldump` (với `--routines --triggers`) trên TiDB Starter: chạy `backup-mysql.sh` một lần bằng tay và khôi phục thử vào DB phụ trước khi dựa vào nó. Công cụ dump TiDB khuyến nghị là Dumpling.
