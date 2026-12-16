import Link from "next/link";
import { ChevronDown, DoorOpen, Hammer, Plus } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { StatusBadge } from "@/components/ui";
import { toggleMaintenanceAction } from "@/app/actions";
import { PortalLinkActions } from "@/components/remind-button";
import { formatRupiah, ROOM_STATUS_LABEL } from "@/lib/constants";
import type { RoomOverview } from "@/lib/data";

const tones = { terisi: "paid", kosong: "vacant", dipesan: "due", perbaikan: "late" } as const;

export function RoomCard({ room, preview = false }: { room: RoomOverview; preview?: boolean }) {
  return (
    <details className="card room-tile">
      <summary>
        <div className="room-tile-top">
          <span className="metric-icon"><DoorOpen size={19} aria-hidden /></span>
          <StatusBadge label={ROOM_STATUS_LABEL[room.status]} tone={tones[room.status]} />
        </div>
        <div className="room-tile-main">
          <div><h3>Kamar {room.name}</h3><p>{room.tenant_name || room.room_type || "Belum ada penghuni"}</p></div>
          <ChevronDown size={18} aria-hidden />
        </div>
        <div className="room-tile-price">{formatRupiah(room.price_idr)} <span>/ bulan</span></div>
      </summary>
      <div className="room-tile-details">
        {room.invoice_status && <p>Tagihan terakhir · {room.invoice_status.label}</p>}
        {room.facilities.length > 0 && <p>{room.facilities.join(" · ")}</p>}
        {!preview && room.tenant_token && <PortalLinkActions token={room.tenant_token} phone={room.tenant_phone} />}
        {!preview && room.status === "kosong" && <Link href={`/penghuni?kamar=${encodeURIComponent(room.id)}#tambah-penghuni`} className="btn btn-primary"><Plus size={16} aria-hidden /> Isi penghuni</Link>}
        {!preview && <ActionForm action={toggleMaintenanceAction}>
          <input type="hidden" name="id" value={room.id} />
          <input type="hidden" name="to" value={(!room.under_maintenance).toString()} />
          <SubmitButton className="btn btn-ghost"><Hammer size={16} aria-hidden /> {room.under_maintenance ? "Selesai perbaikan" : "Tandai perbaikan"}</SubmitButton>
        </ActionForm>}
      </div>
    </details>
  );
}
