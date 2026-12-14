# Dining-Vote — Chốt Kèo Giáng Sinh

Web app tĩnh 4 bước để cả nhóm bình chọn quán lẩu / nướng cho bữa tiệc Giáng Sinh quanh khu Bách – Kinh – Xây, Bạch Mai, Vincom Bà Triệu và Times City. HTML + Tailwind (CDN) + JavaScript thuần + Mapbox GL JS v3, không cần bundler.

## Chạy local

```bash
node local-server.js
```

Mở http://localhost:3000.

- Phải mở qua `http://` (không mở thẳng file `index.html` bằng `file://`) vì app dùng ES modules.
- `local-server.js` không cần cài thêm gì (chỉ cần Node.js). Server phục vụ file tĩnh và giả lập API `GET/POST /api/votes` trong bộ nhớ, đã có sẵn 5 vote mẫu. Tắt server là dữ liệu mất.
- Mặc định `USE_LOCAL_MOCK: true` trong `js/config.js` nên app gọi thẳng server local.

## Thêm Mapbox token

1. Tạo tài khoản Mapbox và lấy **public token** (bắt đầu bằng `pk.`).
2. Dán vào `js/config.js`:

```js
MAPBOX_TOKEN: "pk.xxxxxxxx"
```

Nếu chưa có token (hoặc bản đồ không tải được), Bước 3 tự chuyển sang **dạng danh sách** để vẫn chọn quán bình thường.

## Dữ liệu mẫu

Điểm đánh giá, số lượt đánh giá, giá và địa chỉ trong `js/data.js` chỉ là **dữ liệu mẫu**. Hãy kiểm tra lại trên Google Maps trước khi chia sẻ cho cả nhóm. Tên quán (`name`) là chuỗi được gửi lên backend và hiển thị ở bảng xếp hạng, nên nếu đổi tên thì các vote cũ sẽ không khớp.

## Deploy lên GitHub Pages

1. Trong `js/config.js`:
   - đặt `USE_LOCAL_MOCK: false`
   - dán URL Web App của Google Apps Script vào `APPS_SCRIPT_URL`
   - dán Mapbox public token vào `MAPBOX_TOKEN`
2. Commit và push lên GitHub.
3. Vào **Settings → Pages**, chọn branch `main`, thư mục `/ (root)`, rồi Save.
4. Trên trang tài khoản Mapbox, giới hạn token theo URL (ví dụ `https://<user>.github.io/*`) để người khác không dùng ké token của bạn.

Lưu ý: app gửi POST không kèm header `Content-Type` để trình duyệt bỏ qua bước preflight (Google Apps Script không xử lý `OPTIONS`).

## Cấu trúc thư mục

```
index.html          Giao diện 4 bước + kết quả trực tiếp
css/style.css       Theme Giáng Sinh, viền kẹo, pin bản đồ, tuyết
js/config.js        Công tắc USE_LOCAL_MOCK, URL API, Mapbox token
js/data.js          Danh sách quán và cụm Vincom (dữ liệu mẫu)
js/map.js           Bản đồ Mapbox 2.5D, pin, thẻ chi tiết, danh sách
js/app.js           Chuyển bước, deviceId, gọi API, kết quả, tuyết
local-server.js     Server local + API giả lập (không cần cài gói)
```
