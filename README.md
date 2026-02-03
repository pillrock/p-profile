# G-Manager Pro v2.0 🚀

Công cụ quản lý tài khoản Gmail và Proxy số lượng lớn, phục vụ săn hàng và nuôi tài khoản chuyên nghiệp.

## Tính năng mới

- 📦 **Nhập hàng loạt**: Thêm hàng nghìn tài khoản và proxy chỉ bằng một lần dán.
- 🔗 **Proxy linh hoạt**: Cho phép chọn Proxy (HTTP/SOCKS) cho từng lần mở trình duyệt.
- 📂 **Profile độc lập**: Mỗi tài khoản lưu trữ Cookie/Cache riêng biệt.
- 🛡️ **Anti-detect**: Tự động giả lập Fingerprint trình duyệt để tránh bị quét.

## Hướng dẫn nhập dữ liệu

### 1. Nhập tài khoản Email

Định dạng: `Email|Mật khẩu|Email khôi phục|Ghi chú`
Ví dụ: `nguyenvana@gmail.com|pass123|backup@gmail.com|Acc dùng săn Shopee`

### 2. Nhập Proxy

Định dạng: `Host:Port` hoặc `Host:Port:User:Pass`
Ví dụ: `192.168.1.1:8080` hoặc `45.1.2.3:1234:admin:secret`

## Cách sử dụng

1. Chọn tab **Tài khoản** -> **Thêm tài khoản hàng loạt** -> Dán danh sách theo định dạng.
2. Chọn tab **Quản lý Proxy** -> **Thêm Proxy hàng loạt** -> Dán danh sách proxy.
3. Quay lại tab **Tài khoản**, nhấn nút **Play** (màu xanh lá) -> Chọn Proxy muốn dùng -> **Bắt đầu chạy**.

---

_Lưu ý: Nếu gặp lỗi thư viện SQLite, hãy chạy lệnh `npm rebuild` hoặc sử dụng tool Rebuild trong mã nguồn._
