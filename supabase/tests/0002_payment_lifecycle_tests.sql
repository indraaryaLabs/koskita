begin;
select plan(1);

do $test$
declare
  v_org uuid;
  v_property uuid;
  v_room uuid;
  v_tenant uuid;
  v_lease uuid;
  v_invoice uuid;
  v_payment uuid;
  v_second_payment uuid;
  v_token text := 'test-' || gen_random_uuid();
  v_path text;
begin
  insert into organizations (name) values ('Test siklus pembayaran') returning id into v_org;
  insert into properties (org_id, name, code) values (v_org, 'Kos Uji', 'TFLOW') returning id into v_property;
  insert into rooms (property_id, name) values (v_property, '101') returning id into v_room;
  insert into tenants (org_id, name, portal_token) values (v_org, 'Penghuni Uji', v_token) returning id into v_tenant;
  insert into leases (room_id, tenant_id, start_date, rent_idr)
  values (v_room, v_tenant, date '2026-12-01', 1000000) returning id into v_lease;

  perform generate_invoices(date '2026-11-24');
  perform generate_invoices(date '2026-11-24');
  select id into strict v_invoice from invoices
  where lease_id = v_lease and number = 'INV/TFLOW/202612/0001'
    and period_start = date '2026-12-01' and period_end = date '2026-12-31';

  perform generate_invoices(date '2026-12-25');
  if (select count(*) from invoices where lease_id = v_lease) <> 2 then
    raise exception 'Renewal was not generated once at the configured lead time';
  end if;

  -- Digits above the four-digit minimum are preserved rather than truncated.
  insert into doc_counters (property_id, doc_type, period, last_no)
  values (v_property, 'INV', '202712', 9999);
  if kos_next_doc_number(v_property, 'INV', '202712') <> 'INV/TFLOW/202712/10000' then
    raise exception 'Counter incorrectly truncated at four digits';
  end if;

  v_path := format('%s/proofs/%s/test-proof.png', v_org, v_tenant);
  v_payment := portal_insert_payment(v_token, v_invoice, 250000, 'transfer', date '2026-12-01', v_path);
  begin
    perform portal_insert_payment(v_token, v_invoice, 250000, 'transfer', date '2026-12-01', v_path);
    raise exception 'Unexpected second pending proof';
  exception when raise_exception then
    if sqlerrm <> 'TAGIHAN_TIDAK_SESUAI' then raise; end if;
  end;

  update payments set status = 'verified' where id = v_payment;
  if not exists (select 1 from payments where id = v_payment and receipt_number = 'KW/TFLOW/202612/0001') then
    raise exception 'Receipt number was not persisted';
  end if;
  if not exists (select 1 from invoices where id = v_invoice and status = 'partially_paid' and paid_idr = 250000) then
    raise exception 'Partial payment did not update the invoice';
  end if;

  begin
    perform portal_insert_payment(v_token, v_invoice, 751000, 'transfer', date '2026-12-01', v_path);
    raise exception 'Unexpected overpayment through the portal';
  exception when raise_exception then
    if sqlerrm <> 'NOMINAL_TIDAK_VALID' then raise; end if;
  end;

  insert into payments (invoice_id, amount_idr, paid_on, method, status)
  values (v_invoice, 750000, date '2026-12-01', 'tunai', 'verified')
  returning id into v_second_payment;
  if not exists (select 1 from invoices where id = v_invoice and status = 'paid' and paid_idr = 1000000) then
    raise exception 'Full payment did not settle the invoice';
  end if;

  update payments set status = 'pending' where id = v_second_payment;
  if not exists (select 1 from invoices where id = v_invoice and status = 'partially_paid' and paid_idr = 250000) then
    raise exception 'Undoing verification did not restore the outstanding balance';
  end if;
  update payments set status = 'verified' where id = v_second_payment;
  if not exists (select 1 from payments where id = v_second_payment and receipt_number = 'KW/TFLOW/202612/0002') then
    raise exception 'Reverification did not preserve the receipt number';
  end if;
end
$test$;

select pass('Invoice number, portal submission, receipt, and verification lifecycle');
select * from finish();
rollback;
