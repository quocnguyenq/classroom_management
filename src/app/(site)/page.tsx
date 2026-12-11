import Link from "next/link";
import { ChoiceCard } from "@/components/ui";
import { intakes, posts, programs } from "@/content/site";
import { getSession } from "@/lib/auth";
import { listOpenSessions } from "@/lib/attendance";
import { getDb } from "@/lib/db/client";
import { formatHm } from "@/lib/time";

export default async function HomePage() {
  const user = await getSession();
  let open: { id: string; subject: string; classCode: string; startAt: string }[] = [];
  if (user?.role === "STUDENT" && process.env.DATABASE_URL) {
    try {
      const result = await listOpenSessions(getDb(), user.id);
      open = result.sessions;
    } catch {
      open = [];
    }
  }
  const choices =
    user?.role === "STUDENT"
      ? [
          { href: "/diem-danh", title: "Điểm danh", text: "Buổi đang mở trong lớp của bạn" },
          { href: "/lich-hoc", title: "Lịch học", text: "Xem tuần này và các tuần tới" },
          { href: "/lich-su-diem-danh", title: "Chuyên cần", text: "Có mặt, đi trễ và vắng" },
        ]
      : user?.role === "PARENT"
        ? [
            { href: "/lich-hoc", title: "Lịch học của con", text: "Buổi, phòng và giáo viên" },
            { href: "/chuyen-can", title: "Chuyên cần", text: "Theo dõi, không điểm danh hộ" },
            { href: "/thong-bao", title: "Thông báo", text: "Lịch thay đổi và buổi đã hủy" },
          ]
        : user?.role === "TEACHER" || user?.role === "ADMIN"
          ? [
              { href: "/gv", title: "Cổng giáo viên", text: "Lịch dạy và sổ điểm danh" },
              { href: "/gv/lich-day", title: "Lịch dạy", text: "Các buổi trong tuần" },
              { href: "/gv/diem-danh", title: "Điểm danh", text: "Mở sổ theo buổi" },
            ]
          : [
              { href: "/dang-nhap", title: "Học viên", text: "Lịch học và điểm danh tại lớp" },
              { href: "/dang-nhap", title: "Phụ huynh", text: "Xem lịch và chuyên cần của con" },
              { href: "/gv/dang-nhap", title: "Giáo viên", text: "Lịch dạy và sổ điểm danh" },
            ];

  return (
    <div>
      <section className="rise -mx-4 grid items-center gap-10 bg-[#142c4c] px-4 py-10 text-white md:grid-cols-2 md:py-14">
        <div>
          <h1 className="max-w-xl text-4xl font-bold leading-tight tracking-tight text-[#f8b115] md:text-5xl">
            Học đúng lịch, điểm danh đúng giờ.
          </h1>
          <p className="mt-5 max-w-md text-base leading-7 text-white/80">
            AUREVIA giữ lịch từng lớp, ghi nhận có mặt khi học viên ở đúng mạng phòng, và để phụ huynh xem chuyên cần mà không điểm danh thay.
          </p>
          {open.length > 0 ? (
            <div className="mt-6">
              <p className="text-sm font-bold text-[#f8b115]">Buổi đang mở</p>
              <ul className="mt-2 space-y-1 text-sm text-white/80">
                {open.map((session) => (
                  <li key={session.id}>{session.classCode} · {session.subject} · {formatHm(new Date(session.startAt))}</li>
                ))}
              </ul>
              <Link href="/diem-danh" className="mt-4 inline-flex rounded-lg bg-[#f8b115] px-4 py-2 text-base font-bold text-[#142c4c] transition hover:-translate-y-0.5">Điểm danh</Link>
            </div>
          ) : null}
        </div>
        <div className="space-y-3">
          {choices.map((choice, index) => (
            <div key={choice.title} className="rise" style={{ animationDelay: `${index * 80}ms` }}>
              <ChoiceCard href={choice.href} title={choice.title} text={choice.text} />
            </div>
          ))}
          {!user ? (
            <p className="pt-2 text-sm text-white/75">
              Đã có tài khoản? <Link href="/dang-nhap" className="font-bold text-[#f8b115]">Đăng nhập</Link>
            </p>
          ) : null}
        </div>
      </section>

      <section className="rise -mx-4 grid gap-6 bg-[#043663] px-4 py-8 text-white sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["18", "lớp đang chạy"],
          ["14", "môn học"],
          ["6", "phòng có Wi-Fi riêng"],
          ["90 phút", "mỗi buổi trên lịch"],
        ].map(([value, label]) => (
          <div key={label}>
            <p className="text-2xl font-bold tracking-tight text-[#f8b115]">{value}</p>
            <p className="text-sm text-white/75">{label}</p>
          </div>
        ))}
      </section>

      <section className="py-10">
        <h2 className="text-2xl font-bold tracking-tight">Chương trình</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {programs.map((program) => (
            <Link key={program.code} href="/chuong-trinh" className="card-lift rounded-lg border border-line bg-white p-4 shadow-[1px_5px_12px_rgba(20,44,76,0.08)] hover:border-[#f8b115]">
              <h3 className="text-lg font-bold">{program.name}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{program.summary}</p>
              <p className="mt-3 text-sm font-bold text-teal">{program.length}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold tracking-tight">Lịch khai giảng</h2>
        <ul className="mt-4 divide-y divide-line rounded border border-line">
          {intakes.map((item) => (
            <li key={item.program}>
              <Link href="/lich-khai-giang" className="flex flex-col gap-1 px-4 py-3 text-sm hover:bg-[#f7f8fa] md:flex-row md:items-center md:justify-between">
                <span className="font-bold">{item.program}</span>
                <span className="text-muted">{item.when} · {item.seats}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="py-10">
        <h2 className="text-2xl font-bold tracking-tight">Bài viết</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {posts.map((post) => (
            <Link key={post.slug} href={`/bai-viet/${post.slug}`} className="card-lift rounded-lg border border-line bg-white p-4 shadow-[1px_5px_12px_rgba(20,44,76,0.08)] hover:border-[#f8b115]">
              <p className="text-sm text-muted">{post.date}</p>
              <h3 className="mt-1 text-lg font-bold">{post.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{post.excerpt}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
