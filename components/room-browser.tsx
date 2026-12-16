"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import type { RoomOverview } from "@/lib/data";
import { ROOM_STATUS_LABEL } from "@/lib/constants";

type RoomEntry = Pick<RoomOverview, "id" | "name" | "floor" | "status" | "tenant_name"> & { card: React.ReactNode };

export function RoomBrowser({ entries }: { entries: RoomEntry[] }) {
  const [status, setStatus] = useState<RoomOverview["status"] | "all">("all");
  const [query, setQuery] = useState("");
  const search = query.trim().toLocaleLowerCase("id-ID");
  const results = entries.filter((room) =>
    (status === "all" || room.status === status) &&
    [room.name, room.tenant_name, `Lantai ${room.floor}`].some((value) => value?.toLocaleLowerCase("id-ID").includes(search)),
  );
  const floors = Array.from(new Set(results.map((room) => room.floor))).sort((a, b) => a - b);

  return (
    <>
      <div className="room-toolbar">
        <div className="filter-pills" aria-label="Filter status kamar">
          {(["all", "terisi", "kosong", "dipesan", "perbaikan"] as const).map((value) => (
            <button key={value} type="button" aria-pressed={value === status} onClick={() => setStatus(value)}>
              {value === "all" ? "Semua" : ROOM_STATUS_LABEL[value]} <span>{value === "all" ? entries.length : entries.filter((room) => room.status === value).length}</span>
            </button>
          ))}
        </div>
        <label className="room-search"><Search size={18} aria-hidden /><span className="sr-only">Cari kamar atau nama penghuni</span><input className="input" type="search" placeholder="Cari kamar atau penghuni" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      </div>
      <p className="sr-only" aria-live="polite">{results.length} kamar ditampilkan</p>
      {floors.map((floor) => (
        <section className="room-floor" key={`${status}-${floor}`} aria-labelledby={`floor-${floor}`}>
          <h2 id={`floor-${floor}`}>Lantai {floor}</h2>
          <div className="rooms-grid">{results.filter((room) => room.floor === floor).map((room) => <div key={room.id}>{room.card}</div>)}</div>
        </section>
      ))}
      {!results.length && <div className="card p-6 text-sm text-ink-muted">Tidak ada kamar yang cocok. Ubah kata kunci atau filter status.</div>}
    </>
  );
}
