import { Plus } from "lucide-react";
import { OwnerShell } from "@/components/owner-shell";
import { EmptyState } from "@/components/ui";
import { RoomBrowser } from "@/components/room-browser";
import { getOwnerContext, sb } from "@/lib/supabase";
import { listProperties, listRoomOverview } from "@/lib/data";
import { todayISO } from "@/lib/constants";
import { AddRoomsForm } from "./add-rooms-form";
import { RoomCard } from "./room-card";

export const dynamic = "force-dynamic";

export default async function KamarPage() {
  const ctx = await getOwnerContext();
  const client = await sb();
  if (!ctx?.org || !client) return <OwnerShell title="Kamar">{null}</OwnerShell>;

  const [rooms, properties] = await Promise.all([
    listRoomOverview(client, todayISO(), ctx.org.orgId),
    listProperties(client, ctx.org.orgId),
  ]);
  const canAdd = ctx.org.role === "owner" && properties.length > 0;
  return (
    <OwnerShell title="Kamar" description="Pantau hunian dan ketersediaan kamar per lantai.">
      {canAdd && <details className="card room-add" open={rooms.length === 0}>
        <summary><Plus size={19} aria-hidden /> Tambah kamar</summary>
        <AddRoomsForm properties={properties.map(({ id, name }) => ({ id, name }))} />
      </details>}
      {rooms.length === 0 ? <EmptyState title="Belum ada kamar" description={canAdd ? "Anda bisa menambahkan beberapa kamar sekaligus dengan memasukkan rentang nomor, misalnya 101–105." : "Daftar akan tampil setelah pemilik menambahkan kamar."} /> : (
        <RoomBrowser entries={rooms.map(({ id, name, floor, status, tenant_name, ...room }) => ({
          id, name, floor, status, tenant_name, card: <RoomCard room={{ id, name, floor, status, tenant_name, ...room }} />,
        }))} />
      )}
    </OwnerShell>
  );
}
