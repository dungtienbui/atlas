# Atlas CMS — hướng dẫn thao tác

CMS là app riêng trong `frontend_admin/`, chạy ở `/admin` (local: `http://localhost:5174/admin/`; production: `https://<domain>/admin/`). Quy tắc nội dung theo **Atlas — Content Model Specification 1.0** (Notion).

## 1. Chuẩn bị

1. Chạy backend và `frontend_admin` theo README (chạy thêm `frontend_client` nếu muốn bấm "Xem trên trang").
2. Tạo tài khoản quản trị: `php artisan atlas:create-admin admin@example.com --name="Admin"` (nhập mật khẩu ≥ 12 ký tự).
3. Tạo liên kết lưu ảnh: `php artisan storage:link` (ảnh tải lên nằm ở `storage/app/public/media`). PHP mặc định chỉ nhận tệp ≤ 2 MB: để tải được ảnh tới 5 MB khi chạy local, đặt `upload_max_filesize = 6M` và `post_max_size = 8M` trong `php.ini` (xem đường dẫn bằng `php --ini`), rồi chạy lại `php artisan serve`.
4. Mở `/admin`, đăng nhập. Phiên đăng nhập dùng cookie Sanctum; `SANCTUM_STATEFUL_DOMAINS` phải có host của CMS (local: `localhost:5174`).

## 2. Thứ tự nhập nội dung

1. **Ảnh** (`/admin/media`): tải ảnh JPEG/PNG/WebP ≤ 5 MB. Điền mô tả, **credit** và **license** (bắt buộc để dùng trong nội dung đã xuất bản). License chấp nhận: tự chụp, Public domain/CC0, CC BY, CC BY-SA; CC BY-NC tạm dùng. Không dùng CC BY-ND, ảnh báo, ảnh Google, ảnh không rõ nguồn. Backend kiểm tra loại tệp theo nội dung thật, không theo đuôi tệp.
2. **Nguồn** (`/admin/sources`): thêm sách, website (bắt buộc URL), bài báo… Mỗi nguồn có mã `[@id]` dùng để trích dẫn.
3. **Địa điểm** (`/admin/places`): tên, slug (tự sinh không dấu), khu vực, tọa độ, mô tả ngắn, ảnh bìa, danh mục. Luôn tạo ở trạng thái **Bản nháp**.
4. **Bài viết** (`/admin/articles`, hoặc "Bài viết của địa điểm"): chọn địa điểm và loại bài.
   - **Tổng quan**: tối đa 1 bài cho mỗi địa điểm; slug `{place-slug}-tong-quan`.
   - **Chuyên sâu**: slug `{place-slug}-{chu-de}`.
   - Nội dung là Markdown, bắt đầu bằng mẫu của loại bài. Heading từ `##`, không dùng HTML.
   - Trích dẫn: `[@id]` hoặc `[@id, tr. 45]`, chỉ dùng nguồn đã tick ở mục "Nguồn".
   - Ảnh trong bài: gắn ảnh ở mục "Ảnh trong bài" với vai trò **inline**, rồi chèn `![mô tả](media:id)` vào nội dung. Ảnh **gallery** hiển thị cuối bài theo "Thứ tự".
   - Nút **Xem trước** hiển thị bài như trang công khai, kể cả thay đổi chưa lưu.

## 3. Xuất bản

- Khung "Điều kiện xuất bản" liệt kê những gì còn thiếu. Nút **Xuất bản** chỉ bật khi đủ điều kiện và đã lưu thay đổi.
- Điều kiện bài viết: có tóm tắt, nội dung, ít nhất 1 nguồn; ảnh bìa và mọi ảnh gắn vào bài có credit + license; mọi `media:id` là ảnh inline của bài; mọi `[@id]` thuộc nguồn của bài.
- Điều kiện địa điểm: có khu vực, tọa độ hợp lệ, mô tả ngắn; ảnh bìa (nếu có) có credit + license.
- Bài chỉ hiển thị công khai (trang, tìm kiếm, AI) khi **cả bài và địa điểm** đều đã xuất bản. Có thể xuất bản bài trước khi xuất bản địa điểm.
- Sửa bài hoặc địa điểm đang xuất bản có hiệu lực ngay, và vẫn phải đủ điều kiện xuất bản. Muốn sửa lớn thì **Gỡ xuất bản** trước.
- Tránh đổi slug sau khi xuất bản (chưa có chuyển hướng).

## 4. Xóa

- Xóa bài viết là xóa mềm; liên kết với nguồn, danh mục, ảnh được gỡ. Xóa bài tổng quan cho phép tạo bài tổng quan mới; slug cũ vẫn bị giữ.
- Không xóa được địa điểm còn bài viết, nguồn còn được bài viết dùng, ảnh còn là ảnh bìa hoặc được gắn vào bài (lỗi 409).
