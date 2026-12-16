"use client";

import { Plus } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { addRoomsAction } from "@/app/actions";

export function AddRoomsForm({ properties }: { properties: { id: string; name: string }[] }) {
  return (
    <ActionForm action={addRoomsAction} successMessage="Kamar ditambahkan." resetOnSuccess className="flex flex-wrap items-end gap-3" >
      {properties.length === 1 ? <input type="hidden" name="property_id" value={properties[0].id} /> : <div className="min-w-0 basis-48 grow">
        <label htmlFor="room-property" className="label">Properti</label>
        <select id="room-property" name="property_id" className="input" required>
          {properties.map((property) => <option value={property.id} key={property.id}>{property.name}</option>)}
        </select>
      </div>}
      <div className="min-w-0 basis-48 grow">
        <label htmlFor="room-names" className="label">Nomor kamar</label>
        <input id="room-names" name="names" className="input" required placeholder="101-110" />
      </div>
      <div className="w-24">
        <label htmlFor="room-floor" className="label">Lantai</label>
        <input id="room-floor" name="floor" className="input" type="number" min={0} max={100} defaultValue={1} required />
      </div>
      <div className="min-w-0 basis-36 grow">
        <label htmlFor="room-price" className="label">Harga per bulan</label>
        <input id="room-price" name="price_idr" inputMode="numeric" required className="input" placeholder="900000" />
      </div>
      <SubmitButton className="btn btn-primary">
        <Plus size={18} aria-hidden /> Tambah kamar
      </SubmitButton>
      <span className="sr-only" role="status" aria-live="polite" />
    </ActionForm>
  );
}
