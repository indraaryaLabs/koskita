import { WorkspaceShell } from "@/components/owner-shell";
import { RoomBrowser } from "@/components/room-browser";
import { RoomCard } from "@/app/kamar/room-card";
import { demoRooms } from "../sample";

export default function DemoKamar() {
  return (
    <WorkspaceShell demo workspace="Kos Taman Sore" title="Kamar" description="Cari nomor kamar atau nama penghuni. Pilih kamar untuk melihat rinciannya.">
      <RoomBrowser entries={demoRooms.map(({ id, name, floor, status, tenant_name, ...room }) => ({
        id, name, floor, status, tenant_name, card: <RoomCard preview room={{ id, name, floor, status, tenant_name, ...room }} />,
      }))} />
    </WorkspaceShell>
  );
}
