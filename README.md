# AUREVIA Academy

Một website trên Vercel. Học viên và phụ huynh dùng trang gốc. Giáo viên và admin dùng đường dẫn `/gv`.

| Cổng | URL |
| --- | --- |
| Trang chủ, học viên, phụ huynh | `/` |
| Đăng nhập học viên / phụ huynh | `/dang-nhap` |
| Điểm danh | `/diem-danh` |
| Lịch sử điểm danh | `/lich-su-diem-danh` |
| Chuyên cần của con | `/chuyen-can` |
| Cổng giáo viên / admin | `/gv` |
| Đăng nhập giáo viên / admin | `/gv/dang-nhap` |

Bản Hobby của Vercel dùng cho dự án cá nhân, không dùng cho vận hành thương mại. Trung tâm chạy thật nên chuyển Pro khi đưa vào sử dụng. Phần dưới đây là cách chạy demo trên hạng miễn phí.

## Việc free cần có

- Tài khoản [Vercel Hobby](https://vercel.com)
- Database [Neon](https://neon.tech) hạng miễn phí (Postgres)
- Node.js 20 trở lên trên máy để chạy lệnh setup
- GitHub (hoặc Git host khác) để Vercel kéo source

Không cần Redis, không cần dịch vụ đăng nhập trả phí. File bài tập và học phí chưa nằm trong giai đoạn này.

## 1. Tạo database Neon

1. Tạo project Neon, region gần Việt Nam nếu có (ví dụ Singapore).
2. Copy chuỗi kết nối **pooled** (`-pooler` trong host), bật SSL.
3. Dán vào `DATABASE_URL`.

## 2. Biến môi trường

```bash
copy .env.example .env.local
```

Trên PowerShell: `Copy-Item .env.example .env.local`

Sửa `.env.local`:

- `DATABASE_URL`: chuỗi Neon
- `AUTH_SECRET`: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- `ROOM_SECRET_KEY`: đúng 64 ký tự hex, lệnh giống trên
- `CRON_SECRET`: một chuỗi dài khác
- `ALLOW_SIMULATED_AGENT=true` khi chưa có máy trong phòng học

`ROOM_SECRET_KEY` mã hóa bí mật từng phòng. Đổi khóa này làm bí mật phòng cũ không giải được. Không commit `.env.local`.

## 3. Tạo bảng và tài khoản

```bash
npm install
npm run db:setup
npm run dev
```

Mở `http://localhost:3000`. Danh sách đăng nhập nằm trong `tai-khoan/Readme.md`.

`npm run db:setup` lần sau không ghi đè tài khoản đã có. Buổi học phải dài ít nhất 60 phút, giờ Việt Nam.

## 4. Đưa lên Vercel

1. Đẩy repo lên GitHub.
2. Vercel → Add New → Project → chọn repo. Framework là Next.js. Một project là đủ.
3. Khai báo các biến ở mục 2 trong Environment Variables của project. `ALLOW_SIMULATED_AGENT=true` nếu vẫn demo.
4. Deploy.
5. Trên máy local, trỏ `DATABASE_URL` trong `.env.local` tới **cùng** database Neon của production rồi chạy `npm run db:setup` một lần. Vercel không tự tạo bảng.
6. Mở `https://<tên>.vercel.app/api/health`. Kỳ vọng `{"ok":true}`.

Cron trong `vercel.json` gọi `/api/cron/finalize` một lần mỗi ngày (bản Hobby không cho cron mỗi phút). Trang điểm danh, sổ, lịch sử và chuyên cần cũng tự chốt các buổi đã tan khi có người mở, nên sổ không chờ đến nửa đêm. Muốn đúng “mỗi phút” như đặc tả khi không ai mở web, dùng [cron-job.org](https://cron-job.org) (free) gọi `GET https://<tên>.vercel.app/api/cron/finalize` với header `Authorization: Bearer <CRON_SECRET>`.

## 5. Wi-Fi phòng học

Trình duyệt không đọc được tên Wi-Fi. Máy trong phòng chạy `agent/room-agent.mjs`, ký mã 60 giây. API chỉ nhận mã khi IP học viên trùng IP ra ngoài của phòng.

Demo trên Vercel: phòng mẫu trỏ `/api/dev/room-proof`. Chỉ bật khi `ALLOW_SIMULATED_AGENT=true`, và chỉ ký cho phòng nào đang để URL đó. Tắt cờ này khi phòng thật đã có agent riêng.

Máy trong phòng:

```bash
ROOM_ID=<uuid phòng>
ROOM_SECRET=<bí mật hiện một lần lúc tạo phòng>
ALLOWED_ORIGIN=https://<tên>.vercel.app
node agent/room-agent.mjs
```

Trang học viên là HTTPS. Gọi thẳng `http://192.168...` sẽ bị trình duyệt chặn. Cho agent một URL HTTPS bằng Cloudflare Tunnel (free), rồi dán URL `https://.../aurevia/proof` vào phòng trong `/gv/phong`. Agent vẫn lấy IP ra ngoài của mạng phòng, nên người ở nhà không điểm danh được dù có mở URL agent.

## Kiểm tra nhanh

```bash
npm test
npm run typecheck
```

Tiến độ epic nằm trong `docs/TIEN-DO.md`.
