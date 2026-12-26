# ÔN TẬP CUỐI HỌC KỲ 1 — VẬT LÍ 11

Ứng dụng thi trực tuyến chạy độc lập trên nền HTML (tương thích hoàn toàn với **điện thoại thông minh** và **máy tính PC**).

## Tính năng chính
- **Đăng nhập bằng Số điện thoại Việt Nam (10 số)** kèm Họ tên & Lớp.
- **Mỗi số điện thoại chỉ được làm bài đúng 1 lần duy nhất** (khóa cục bộ trên thiết bị + kiểm tra chéo trên Google Drive/Sheets của giáo viên).
- **Thí sinh không có quyền chỉnh sửa:** toàn bộ cấu hình đề thi, thời gian, quy chế chống chuyển tab, mã PIN và link thu bài được khóa cứng trong mã nguồn; đáp án bị khóa vĩnh viễn sau khi nộp bài.
- **Tự động lưu kết quả vào Google Drive của giáo viên:** lưu đồng thời bảng điểm tổng hợp (Google Sheets) và file bài làm chi tiết (`.html` gồm cả phần tự luận) vào thư mục `KetQua_Thi_VatLi_THPT` trên Google Drive.
- **Tối ưu điện thoại & PC:** thanh điều hướng ngón cái, vuốt trái/phải chuyển câu, bảng câu hỏi dạng ngăn kéo trượt, chống tự động zoom iOS, không khóa nhầm khi bật bàn phím ảo điện thoại.

## Link làm bài trực tuyến (GitHub Pages)
`https://duythuongltqb.github.io/On-tap-HK1-Vat-li-11/`

## File chạy độc lập
Tải về file `on_tap_hk1_vat_li_11.html` (hoặc `index.html`) để mở trực tiếp trên trình duyệt điện thoại hoặc máy tính.

## Hướng dẫn kết nối Google Drive của bạn (làm 1 lần duy nhất — dùng chung cho mọi đề)
1. Mở [script.google.com](https://script.google.com/) → bấm **Dự án mới**.
2. Dán toàn bộ nội dung file `google_apps_script_drive.gs` vào và bấm **Lưu**.
3. Chọn **Triển khai (Deploy) → Triển khai mới → Ứng dụng web (Web app)**:
   - Thực thi dưới tư cách: **Tôi (Me)**
   - Người có quyền truy cập: **Bất kỳ ai (Anyone)**
4. Cấp quyền Google Drive & Sheets rồi sao chép URL dạng `https://script.google.com/macros/s/.../exec`.
5. Mở `index.html` (và `on_tap_hk1_vat_li_11.html`), dán URL vào dòng `driveWebhookUrl: ""` rồi lưu / cập nhật GitHub.

*(Mã PIN Giáo viên mặc định: `1962` — truy cập qua nút `🔒 Giáo viên` ở chân trang.)*

---
*Tác giả: Duy Thuong - THPT Le Thuy*
