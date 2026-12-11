export const slides = [
  {
    kicker: "Khai giảng tháng 1",
    title: "IELTS Foundation",
    text: "Lộ trình 12 tuần cho band mục tiêu 5.5–6.5. Lớp tối thứ Ba và thứ Năm.",
    href: "/lich-khai-giang",
    cta: "Xem lịch khai giảng",
    tone: "from-[#0e5c57] to-[#146e63]",
  },
  {
    kicker: "Giao tiếp",
    title: "Nói tự tin trong 8 tuần",
    text: "Nhóm nhỏ, sửa lỗi ngay trên lớp, bài tập nói ngắn sau mỗi buổi.",
    href: "/chuong-trinh",
    cta: "Xem chương trình",
    tone: "from-[#3d4f3a] to-[#1f3a34]",
  },
  {
    kicker: "Viết học thuật",
    title: "Academic Writing",
    text: "Dàn ý, đoạn văn và bài luận cho học viên chuẩn bị hồ sơ du học.",
    href: "/bai-viet",
    cta: "Đọc bài mới",
    tone: "from-[#6d4d28] to-[#3f3428]",
  },
];

export const programs = [
  {
    code: "COM",
    name: "English Communication",
    summary: "Phản xạ nói, nghe hội thoại và vốn từ tình huống hằng ngày.",
    length: "8 tuần · 2 buổi/tuần",
  },
  {
    code: "IELTS",
    name: "IELTS Foundation",
    summary: "Nghe, nói, đọc, viết theo dạng đề. Có buổi chữa bài viết.",
    length: "12 tuần · 2 buổi/tuần",
  },
  {
    code: "WRT",
    name: "Academic Writing",
    summary: "Cấu trúc đoạn, lập luận và giọng văn học thuật.",
    length: "6 tuần · 1 buổi/tuần",
  },
];

export const intakes = [
  { program: "English Communication", when: "Thứ Hai, 11/01/2027 · 18:30", seats: "12 chỗ" },
  { program: "IELTS Foundation", when: "Thứ Ba, 12/01/2027 · 19:00", seats: "10 chỗ" },
  { program: "Academic Writing", when: "Thứ Bảy, 06/03/2027 · 09:00", seats: "14 chỗ" },
];

export const reasons = [
  { title: "Nhóm nhỏ", text: "Mỗi lớp đủ để giáo viên gọi tên và sửa bài trong buổi." },
  { title: "Lịch rõ trước", text: "Học viên xem buổi, phòng và giáo viên ngay trên trang của mình." },
  { title: "Chuyên cần minh bạch", text: "Điểm danh theo cửa giờ. Phụ huynh xem được, không điểm danh hộ." },
];

export const posts = [
  {
    slug: "chuan-bi-buoi-noi",
    title: "Ba việc nên làm trước buổi nói",
    date: "02/12/2026",
    excerpt: "Nghe lại bài cũ, chọn một tình huống thật, và viết năm câu mình muốn nói được.",
    body: [
      "Buổi nói dễ trôi qua nếu học viên chỉ đến lớp rồi chờ được gọi. Ba việc dưới đây đủ cho 20 phút tối hôm trước.",
      "Nghe lại đoạn đã học, không cần chép transcript. Dừng ở câu nào chưa nhại được và đọc to câu đó ba lần.",
      "Chọn một việc thật trong tuần: gọi điện, xin nghỉ, hoặc kể một chuyến đi. Viết năm câu tiếng Anh mình sẽ dùng. Trên lớp, giáo viên sửa năm câu đó trước khi mở bài mới.",
    ],
  },
  {
    slug: "cua-gio-diem-danh",
    title: "Cửa giờ điểm danh tại lớp",
    date: "08/12/2026",
    excerpt: "Có mặt, đi trễ và vắng được tính theo giờ của máy chủ, không theo đồng hồ điện thoại.",
    body: [
      "Điểm danh mở trước giờ học 15 phút và giữ trạng thái có mặt đến hết phút thứ 30. Từ sau phút 30 đến hết phút 45 là đi trễ.",
      "Sau phút 45, hệ thống không nhận có mặt nữa. Học viên cần giáo viên hoặc admin ghi nhận giúp, kèm lý do.",
      "Đúng mạng của phòng mới điểm danh được. Tên Wi-Fi trùng trên điện thoại cá nhân không được tính, vì máy trong phòng mới ký được bằng chứng mạng.",
    ],
  },
  {
    slug: "phu-huynh-xem-chuyen-can",
    title: "Phụ huynh theo dõi chuyên cần",
    date: "10/12/2026",
    excerpt: "Tài khoản phụ huynh chỉ xem lịch và tỷ lệ của con đã được liên kết.",
    body: [
      "Mỗi phụ huynh được admin gắn với đúng học viên của mình. Trang chuyên cần không có nút điểm danh.",
      "Tỷ lệ tính trên các buổi đã kết thúc, trừ buổi hủy và buổi đã dời. Có mặt và đi trễ đều được tính là tham gia.",
      "Muốn sửa một buổi đã ghi sai, phụ huynh nhắn giáo viên. Sửa trên sổ phải có lý do và được lưu nhật ký.",
    ],
  },
];

export function findPost(slug: string) {
  return posts.find((post) => post.slug === slug) ?? null;
}
