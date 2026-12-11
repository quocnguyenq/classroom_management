import { RoomManager } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { listRooms } from "@/lib/rooms";

export const metadata = { title: "Phòng và Wi-Fi" };

export default async function RoomsPage() {
  await requireUser(["ADMIN"]);
  const rooms = await listRooms(getDb());
  return (
    <>
      <PageHeader title="Phòng và Wi-Fi" lede="Tên Wi-Fi chỉ để hướng dẫn học viên. Bí mật HMAC không hiện lại sau khi lưu." />
      <RoomManager rooms={rooms} />
    </>
  );
}
