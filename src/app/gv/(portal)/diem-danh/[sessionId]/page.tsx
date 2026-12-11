import { notFound } from "next/navigation";
import { RosterEditor } from "@/components/roster-editor";
import { Alert, PageHeader, Stat } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getRoster } from "@/lib/attendance";
import { getDb } from "@/lib/db/client";
import { ServiceError } from "@/lib/errors";

export const metadata = { title: "Sổ điểm danh" };

export default async function RosterPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const user = await requireUser(["TEACHER", "ADMIN"]);
  const { sessionId } = await params;
  try {
    const roster = await getRoster(getDb(), user, sessionId);
    return (
      <>
        <PageHeader title={`${roster.session.classCode} · ${roster.session.subject}`} lede={`${roster.session.when} · ${roster.session.roomName} · ${roster.session.teacherName} · ${roster.session.label}`} />
        {roster.session.locked && user.role === "TEACHER" ? <Alert>{`Buổi học đã khóa sổ điểm danh. Chỉ Admin được điều chỉnh.`}</Alert> : null}
        {roster.session.inactive ? <Alert>Buổi đã hủy hoặc đã dời lịch. Không chốt vắng cho buổi này.</Alert> : null}
        <div className="my-4 grid grid-cols-2 gap-3 md:grid-cols-5">
          <Stat label="Tổng" value={roster.counts.total} />
          <Stat label="Có mặt" value={roster.counts.present} />
          <Stat label="Đi trễ" value={roster.counts.late} />
          <Stat label="Vắng" value={roster.counts.absent} />
          <Stat label="Chờ" value={roster.counts.pending} />
        </div>
        {roster.rows.length === 0 ? <p className="text-sm text-muted">Lớp chưa có học viên ghi danh.</p> : (
          <RosterEditor sessionId={roster.session.id} canEdit={roster.canEdit} durationMinutes={roster.session.durationMinutes} rows={roster.rows} />
        )}
      </>
    );
  } catch (error) {
    if (error instanceof ServiceError && error.http === 404) notFound();
    if (error instanceof ServiceError && error.http === 403) return <Alert kind="error">{error.message}</Alert>;
    throw error;
  }
}
