# Tiến độ AUREVIA Academy

Một app Next.js. Cổng học viên là `/`. Cổng giáo viên và admin là `/gv`. Database Neon Postgres. Múi giờ nghiệp vụ `Asia/Ho_Chi_Minh`.

BA ghi EPIC-04 đến EPIC-08 chưa triển khai trong giai đoạn này. Các mục đó để sau.

## Đã xong

1. Khung một website, hai cổng theo URL, header/footer, slider trang chủ, chương trình, lịch khai giảng, bài viết, liên hệ.
2. Đăng nhập bốn vai, đổi mật khẩu, chặn sai cổng.
3. EN-01: phòng, tên Wi-Fi hiển thị, URL agent, bí mật chỉ hiện một lần, không ngừng phòng khi còn buổi đã lên lịch hoặc đang diễn ra.
4. Room Agent trong `agent/room-agent.mjs` và agent giả lập `/api/dev/room-proof` cho demo.
5. US-01.1: điểm danh theo một trục giờ, mã lỗi ổn định, một dòng cho mỗi buổi và học viên.
6. Job `finalize_session`: tự chạy khi mở các trang điểm danh, cộng cron Vercel một lần mỗi ngày.
7. US-01.2: sổ buổi, sửa tay có lý do và nhật ký, khóa sổ sau 24 giờ với giáo viên, admin vẫn sửa.
8. US-01.3: phụ huynh xem chuyên cần của con đã liên kết, không có nút điểm danh.
9. EPIC-02: lớp, ghi danh, giáo viên, lịch dạy, lịch học, tìm buổi, chống trùng giáo viên và trùng phòng, buổi tối thiểu 60 phút.
10. EPIC-03: thông báo trong app khi tạo, đổi, hủy hoặc dời buổi; học viên/giáo viên nhận; admin xem lịch sử.
11. Test cửa giờ `TS_ATT_01`, `TS_ATT_02` và khóa sổ trên hàm thuần, không cần database.

## Chưa làm

12. EPIC-04 báo cáo quản trị.
13. EPIC-05 học phí và thanh toán.
14. EPIC-06 giáo trình.
15. EPIC-07 điểm thi.
16. EPIC-08 cơ cấu phòng ban.
17. Nhận diện khuôn mặt, GPS, QR, SMS, Zalo. Các mục này nằm ngoài EPIC-01.
18. Test tích hợp trên Postgres thật cho nonce dùng lại và hai request điểm danh song song. Unique trên database đã được khai báo; chưa có bài test tự chạy với Neon trong repo.
