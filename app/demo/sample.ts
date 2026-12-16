import type { RoomOverview } from "@/lib/data";

const names = ["Alyssa Putri", "Rafi Mahendra", "Nadia Maharani", "Bagas Pratama", "Sari Amalia", "Dimas Putra", "Laras Ningsih", "Fikri Rahman", "Kayla Ramadhani", "Andi Saputra", "Sofia Rizky", "Bima Putra"];
export const demoDate = "2026-12-16";
export const demoRooms: RoomOverview[] = Array.from({ length: 16 }, (_, index) => {
  const floor = index < 8 ? 1 : 2;
  const name = String(floor * 100 + (index % 8) + 1);
  const status = index < 12 ? "terisi" : index < 14 ? "kosong" : index === 14 ? "dipesan" : "perbaikan";
  return {
    id: name, name, floor, room_type: "Kamar standar", price_idr: floor === 1 ? 1_200_000 : 1_500_000,
    facilities: ["Wi-Fi", "Kamar mandi dalam"], status, tenant_name: names[index] ?? null,
    under_maintenance: status === "perbaikan", tenant_token: null, invoice_status: null,
  };
});
export const demoInvoices = [
  { invoice_id: "1", tenant_name: names[0], room_name: "101", due_date: "2026-12-12", total_idr: 1_250_000, paid_idr: 0 },
  { invoice_id: "2", tenant_name: names[1], room_name: "102", due_date: "2026-12-16", total_idr: 1_200_000, paid_idr: 0 },
  { invoice_id: "3", tenant_name: names[2], room_name: "103", due_date: "2026-12-17", total_idr: 1_200_000, paid_idr: 500_000 },
  { invoice_id: "4", tenant_name: names[8], room_name: "201", due_date: "2026-12-19", total_idr: 1_500_000, paid_idr: 0 },
];


export const demoProofs = [
  { id: "b1", tenant: names[0], room: "101", amount: 1_250_000, invoiceId: "1" },
  { id: "b2", tenant: names[2], room: "103", amount: 700_000, invoiceId: "3" },
];
