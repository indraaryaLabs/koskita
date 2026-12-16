-- Keep the existing counter and document format. PostgreSQL format() does not support %04d.
create or replace function public.kos_next_doc_number(
  p_property uuid, p_type text, p_period text
) returns text
language plpgsql set search_path = public as $$
declare
  v_no int;
  v_code text;
begin
  select code into v_code from properties where id = p_property;
  if v_code is null then
    raise exception 'properti tidak ditemukan';
  end if;

  insert into doc_counters (property_id, doc_type, period, last_no)
  values (p_property, p_type, p_period, 1)
  on conflict (property_id, doc_type, period)
  do update set last_no = doc_counters.last_no + 1
  returning last_no into v_no;

  return format('%s/%s/%s/%s', p_type, v_code, p_period,
    lpad(v_no::text, greatest(4, length(v_no::text)), '0'));
end;
$$;

-- Persist the receipt before saving the row. Serialize changes to the same invoice
-- before reading its verified payments in the AFTER trigger.
create function public.kos_prepare_payment()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_property uuid;
begin
  if new.status = 'verified' or (tg_op = 'UPDATE' and old.status = 'verified') then
    select property_id into strict v_property
    from invoices where id = new.invoice_id for no key update;

    if new.status = 'verified' and nullif(new.receipt_number, '') is null then
      new.receipt_number := kos_next_doc_number(v_property, 'KW', to_char(new.paid_on, 'YYYYMM'));
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.kos_prepare_payment() from public, anon, authenticated, service_role;

create trigger trg_prepare_payment
before insert or update of status on public.payments
for each row execute function public.kos_prepare_payment();

create or replace function public.kos_apply_payment()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_paid bigint;
begin
  if new.status <> 'verified' and (tg_op = 'INSERT' or old.status <> 'verified') then
    return new;
  end if;

  select coalesce(sum(amount_idr), 0) into v_paid
  from payments where invoice_id = new.invoice_id and status = 'verified';

  update invoices
  set paid_idr = v_paid,
      status = case
        when status = 'draft' then 'draft'
        when v_paid >= total_idr then 'paid'
        when v_paid > 0 then 'partially_paid'
        else 'issued'
      end
  where id = new.invoice_id;
  return new;
end;
$$;

-- Validate the attachment's scope and allow one pending submission per invoice
-- from the portal. Existing manual payment and owner review flows still apply.
create or replace function public.portal_insert_payment(
  p_token text, p_invoice uuid, p_amount bigint, p_method text, p_paid_on date, p_proof_path text
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_tenant tenants;
  v_remaining bigint;
  v_attachment text;
  v_id uuid;
begin
  select * into v_tenant from tenants
  where portal_token = p_token and archived_at is null;
  if not found then raise exception 'TAUTAN_TIDAK_VALID'; end if;

  v_attachment := format('%s/proofs/%s/', v_tenant.org_id, v_tenant.id);
  if p_proof_path is null or split_part(p_proof_path, '/', 4) !~ '^[A-Za-z0-9-]+\.(jpg|png|webp|pdf)$'
     or p_proof_path <> v_attachment || split_part(p_proof_path, '/', 4) then
    raise exception 'BUKTI_TIDAK_VALID';
  end if;

  if p_method is null or p_method not in ('transfer', 'tunai', 'qris') then
    raise exception 'METODE_TIDAK_VALID';
  end if;

  select i.total_idr - i.paid_idr into v_remaining
  from invoices i join leases l on l.id = i.lease_id
  where i.id = p_invoice and l.tenant_id = v_tenant.id
    and i.status in ('issued', 'partially_paid')
  for no key update of i;

  if not found or v_remaining <= 0 or exists (
    select 1 from payments where invoice_id = p_invoice and status = 'pending'
  ) then
    raise exception 'TAGIHAN_TIDAK_SESUAI';
  end if;
  if p_amount is null or p_amount <= 0 or p_amount > v_remaining then
    raise exception 'NOMINAL_TIDAK_VALID';
  end if;

  insert into payments (invoice_id, amount_idr, paid_on, method, proof_path, status)
  values (p_invoice, p_amount, p_paid_on, p_method, p_proof_path, 'pending')
  returning id into v_id;
  return v_id;
end;
$$;

-- Build a complete first billing period and allow creation before the due date.
-- Existing invoices are recognized by due date as well as period start.
create or replace function generate_invoices(p_date date default current_date)
returns int
language plpgsql security definer set search_path = public as $$
declare
  v_created int := 0;
  v_lease record;
  v_billing jsonb;
  v_mode text;
  v_fixed_day int;
  v_issue_days int;
  v_prorata boolean;
  v_period_months int;
  v_rent bigint;
  v_base_day int;
  v_period_start date;
  v_period_end date;
  v_due date;
  v_prorated bigint;
  v_days int;
  v_days_in_period int;
  v_invoice uuid;
  v_number text;
  v_charge record;
  v_window int;
  v_fixed_first_due date;
begin
  for v_lease in
    select l.*, r.property_id
    from leases l
    join rooms r on r.id = l.room_id
    where l.status = 'active'
      and (l.end_date is null or l.end_date >= p_date)
    order by l.id
    for no key update of l
  loop
    select coalesce(billing_settings, '{}'::jsonb) into v_billing
    from properties where id = v_lease.property_id;

    v_mode := coalesce(v_billing->>'billing_mode', 'anniversary');
    v_fixed_day := coalesce((v_billing->>'billing_day_fixed')::int, extract(day from v_lease.start_date)::int);
    if v_fixed_day > 28 then v_fixed_day := 28; end if; -- hindari klem tak terduga
    v_issue_days := coalesce((v_billing->>'issue_days')::int, 7);
    v_prorata := coalesce((v_billing->>'prorata_fixed_first')::boolean, true);
    v_period_months := v_lease.period_months;
    v_rent := v_lease.rent_idr;
    v_base_day := extract(day from v_lease.start_date)::int;
    v_window := v_period_months * 32 + v_issue_days; -- hanya periode relevan (bulan berjalan + terbit)

    -- ---------------------------------------------------------------
    -- MODE ANNIVERSARY (termasuk periode 3/6/12 bulan)
    -- ---------------------------------------------------------------
    if not (v_mode = 'fixed' and v_period_months = 1)
       or v_base_day = v_fixed_day then
      for v_n in 0..480 loop
        v_due := kos_add_months(v_lease.start_date, v_base_day, v_n * v_period_months);
        v_period_start := v_due;
        v_period_end := kos_add_months(v_lease.start_date, v_base_day, (v_n + 1) * v_period_months) - 1;
        v_prorated := v_rent;

        exit when v_due > p_date + v_issue_days
                  or (v_lease.end_date is not null and v_period_start > v_lease.end_date);
        continue when v_due < p_date - v_window
                       or exists (select 1 from invoices
                                  where lease_id = v_lease.id
                                    and (period_start = v_period_start or due_date = v_due));

        v_number := kos_next_doc_number(v_lease.property_id, 'INV', to_char(v_due, 'YYYYMM'));
        insert into invoices (property_id, lease_id, number, period_start, period_end, due_date, status)
        values (v_lease.property_id, v_lease.id, v_number, v_period_start, v_period_end, v_due, 'draft')
        on conflict (lease_id, period_start) do nothing
        returning id into v_invoice;
        if v_invoice is not null then
          v_created := v_created + 1;
          insert into invoice_items (invoice_id, kind, description, qty, unit_price_idr, amount_idr)
          values (v_invoice, 'rent', 'Sewa kamar', 1, v_prorated, v_prorated);

          for v_charge in select name, amount_idr from lease_charges where lease_id = v_lease.id loop
            insert into invoice_items (invoice_id, kind, description, qty, unit_price_idr, amount_idr)
            values (v_invoice, 'fixed', v_charge.name, 1, v_charge.amount_idr, v_charge.amount_idr);
          end loop;

          if v_lease.electricity_mode = 'per_kwh' then
            insert into invoice_items (invoice_id, kind, description, qty, unit_price_idr, amount_idr)
            values (v_invoice, 'electricity', 'Listrik per kWh — menunggu angka meteran', 0, v_lease.electricity_rate_idr, 0);
          end if;

          perform kos_refresh_invoice(v_invoice);
        end if;
      end loop;
    else
    -- ---------------------------------------------------------------
    -- MODE TANGGAL TETAP (per bulan) + prorata harian opsional
    -- ---------------------------------------------------------------
      v_fixed_first_due := (date_trunc('month', v_lease.start_date))::date
        + ((v_fixed_day - 1) || ' days')::interval;
      if v_fixed_first_due < v_lease.start_date then
        v_fixed_first_due := kos_add_months(v_fixed_first_due, v_fixed_day, 1);
      end if;

      for v_n in 0..120 loop
        if v_n = 0 then
          v_due := v_fixed_first_due;
          v_period_start := v_lease.start_date;
          v_period_end := v_due - 1;

          v_days := v_due - v_lease.start_date;
          v_days_in_period := extract(day from (date_trunc('month', v_due) + interval '1 month - 1 day'))::int;
          if v_prorata and v_period_start < v_due and v_days > 0 and v_days < v_days_in_period then
            v_prorated := round(v_rent::numeric * v_days / v_days_in_period)::bigint;
            if v_prorated <= 0 then v_prorated := v_rent; end if;
          else
            v_prorated := v_rent; v_days := 0; v_days_in_period := 0;
          end if;
        else
          v_due := kos_add_months(v_due, v_fixed_day, 1);
          v_period_start := v_due - interval '1 month';
          v_period_end := v_due - 1;
          v_prorated := v_rent; v_days := 0; v_days_in_period := 0;
        end if;

        exit when v_due > p_date + v_issue_days
                  or (v_lease.end_date is not null and v_period_start > v_lease.end_date);
        continue when v_period_start < p_date - v_window
                       or exists (select 1 from invoices
                                  where lease_id = v_lease.id and period_start = v_period_start);

        v_number := kos_next_doc_number(v_lease.property_id, 'INV', to_char(v_due, 'YYYYMM'));
        insert into invoices (property_id, lease_id, number, period_start, period_end, due_date, status)
        values (v_lease.property_id, v_lease.id, v_number, v_period_start, v_period_end, v_due, 'draft')
        on conflict (lease_id, period_start) do nothing
        returning id into v_invoice;
        if v_invoice is not null then
          v_created := v_created + 1;
          insert into invoice_items (invoice_id, kind, description, qty, unit_price_idr, amount_idr)
          values (v_invoice, 'rent',
                  case when v_days > 0 then 'Sewa kamar (prorata ' || v_days || ' hari)'
                       else 'Sewa kamar' end,
                  1, v_prorated, v_prorated);

          for v_charge in select name, amount_idr from lease_charges where lease_id = v_lease.id loop
            insert into invoice_items (invoice_id, kind, description, qty, unit_price_idr, amount_idr)
            values (v_invoice, 'fixed', v_charge.name, 1, v_charge.amount_idr, v_charge.amount_idr);
          end loop;

          if v_lease.electricity_mode = 'per_kwh' then
            insert into invoice_items (invoice_id, kind, description, qty, unit_price_idr, amount_idr)
            values (v_invoice, 'electricity', 'Listrik per kWh — menunggu angka meteran', 0, v_lease.electricity_rate_idr, 0);
          end if;

          perform kos_refresh_invoice(v_invoice);
        end if;

        if v_lease.end_date is not null and v_period_end >= v_lease.end_date then exit; end if;
      end loop;
    end if;
  end loop;

  return v_created;
end;
$$;
