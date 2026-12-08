-- Henry's Art: checkout, payments and order tracking.
-- All order maths and stock changes happen here, inside transactions with row locks,
-- so prices can't be tampered with and a one-of-a-kind piece can't be sold twice.
-- These functions are callable only by server code (service role).

-- Orders whose delivery fee is not yet set for the customer's state.
alter table public.orders add column if not exists delivery_fee_confirmed boolean not null default true;
alter table public.orders add column if not exists needs_attention boolean not null default false;
create index if not exists orders_attention_idx on public.orders (created_at desc) where needs_attention;

-- ---------------------------------------------------------------------------
-- Delivery zones: structure only. Inactive with no fee until Henry sets prices
-- in the admin dashboard; until then checkout says delivery is confirmed separately.
-- ---------------------------------------------------------------------------
insert into public.delivery_zones (name, states, fee_kobo, sort_order, is_active)
select * from (values
  ('Anambra', array['Anambra'], 0::bigint, 1, false),
  ('South-East', array['Abia', 'Ebonyi', 'Enugu', 'Imo'], 0::bigint, 2, false),
  ('Rest of Nigeria', array['Adamawa', 'Akwa Ibom', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta', 'Edo', 'Ekiti',
    'FCT (Abuja)', 'Gombe', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun',
    'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara'], 0::bigint, 3, false)
) as z(name, states, fee_kobo, sort_order, is_active)
where not exists (select 1 from public.delivery_zones);

-- ---------------------------------------------------------------------------
-- Expire unpaid orders and release their reserved artworks (30-minute hold).
-- ---------------------------------------------------------------------------
create or replace function public.release_expired_reservations()
returns int language plpgsql security definer set search_path = '' as $$
declare
  n int;
begin
  with expired as (
    update public.orders set status = 'cancelled'
    where status = 'pending_payment' and created_at < now() - interval '30 minutes'
    returning id
  ), hist as (
    insert into public.order_status_history (order_id, status, note)
    select id, 'cancelled', 'Payment was not completed within 30 minutes' from expired
  )
  update public.payments set status = 'abandoned'
  where status = 'initialized' and order_id in (select id from expired);

  update public.artworks set availability = 'available', reserved_until = null
  where availability = 'reserved' and reserved_until is not null and reserved_until < now();
  get diagnostics n = row_count;
  return n;
end $$;

-- ---------------------------------------------------------------------------
-- Create an order from cart lines. Prices come only from the database.
-- Raises an exception whose message starts with a code the app maps to friendly text.
-- ---------------------------------------------------------------------------
create or replace function public.create_order(p jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_items jsonb := p -> 'items';
  v_item jsonb;
  v_art public.artworks%rowtype;
  v_qty int;
  v_subtotal bigint := 0;
  v_delivery bigint := 0;
  v_confirmed boolean := true;
  v_zone public.delivery_zones%rowtype;
  v_fulfilment public.fulfilment_method := coalesce(p ->> 'fulfilment', 'delivery')::public.fulfilment_method;
  v_state text := p #>> '{address,state}';
  v_order public.orders%rowtype;
  v_lines jsonb := '[]'::jsonb;
  v_originals uuid[] := '{}';
begin
  perform public.release_expired_reservations();

  -- A customer retrying checkout replaces their own earlier unpaid order, releasing its holds.
  with prev as (
    update public.orders set status = 'cancelled'
    where status = 'pending_payment' and lower(email) = lower(trim(p ->> 'email'))
    returning id
  ), hist as (
    insert into public.order_status_history (order_id, status, note)
    select id, 'cancelled', 'Replaced by a new checkout' from prev
  ), pays as (
    update public.payments set status = 'abandoned'
    where status = 'initialized' and order_id in (select id from prev)
  )
  update public.artworks a set availability = 'available', reserved_until = null
  where a.availability = 'reserved'
    and a.id in (select i.artwork_id from public.order_items i where i.order_id in (select id from prev));

  if v_items is null or jsonb_typeof(v_items) <> 'array' or jsonb_array_length(v_items) = 0 then
    raise exception 'CART_EMPTY';
  end if;
  if jsonb_array_length(v_items) > 20 then
    raise exception 'CART_TOO_LARGE';
  end if;

  for v_item in select * from jsonb_array_elements(v_items) loop
    v_qty := coalesce((v_item ->> 'qty')::int, 0);
    if v_qty < 1 or v_qty > 10 then
      raise exception 'BAD_QUANTITY';
    end if;
    select * into v_art from public.artworks
      where slug = v_item ->> 'slug' and is_published
      for update;
    if not found or v_art.availability <> 'available' then
      raise exception 'UNAVAILABLE:%', coalesce(v_art.title, v_item ->> 'slug');
    end if;
    if v_art.kind = 'original' and v_qty <> 1 then
      raise exception 'BAD_QUANTITY';
    end if;
    if v_art.kind = 'print' and v_art.stock < v_qty then
      raise exception 'UNAVAILABLE:%', v_art.title;
    end if;
    if v_art.id = any(v_originals) then
      raise exception 'BAD_QUANTITY';
    end if;
    v_subtotal := v_subtotal + v_art.price_kobo * v_qty;
    v_lines := v_lines || jsonb_build_object('artwork_id', v_art.id, 'title', v_art.title, 'kind', v_art.kind, 'unit_price_kobo', v_art.price_kobo, 'quantity', v_qty);
    if v_art.kind = 'original' then
      v_originals := v_originals || v_art.id;
    end if;
  end loop;

  if v_fulfilment = 'pickup' then
    if not coalesce((select pickup_enabled from public.site_settings limit 1), false) then
      raise exception 'PICKUP_UNAVAILABLE';
    end if;
  else
    if coalesce(v_state, '') = '' or coalesce(p #>> '{address,line1}', '') = '' or coalesce(p #>> '{address,city}', '') = '' then
      raise exception 'ADDRESS_REQUIRED';
    end if;
    select * into v_zone from public.delivery_zones
      where is_active and v_state = any(states)
      order by sort_order limit 1;
    if found then
      v_delivery := v_zone.fee_kobo;
    else
      v_confirmed := false; -- the studio confirms and collects delivery separately
    end if;
  end if;

  insert into public.orders (user_id, email, phone, full_name, fulfilment, delivery_address, delivery_zone_id,
                             subtotal_kobo, delivery_kobo, total_kobo, customer_note, delivery_fee_confirmed)
  values (
    nullif(p ->> 'user_id', '')::uuid,
    lower(trim(p ->> 'email')),
    trim(p ->> 'phone'),
    trim(p ->> 'full_name'),
    v_fulfilment,
    case when v_fulfilment = 'delivery' then p -> 'address' end,
    case when v_fulfilment = 'delivery' and v_confirmed then v_zone.id end,
    v_subtotal, v_delivery, v_subtotal + v_delivery,
    nullif(trim(p ->> 'note'), ''),
    v_confirmed
  )
  returning * into v_order;

  insert into public.order_items (order_id, artwork_id, title, kind, unit_price_kobo, quantity)
  select v_order.id, (l ->> 'artwork_id')::uuid, l ->> 'title', (l ->> 'kind')::public.artwork_kind,
         (l ->> 'unit_price_kobo')::bigint, (l ->> 'quantity')::int
  from jsonb_array_elements(v_lines) l;

  insert into public.order_status_history (order_id, status, note)
  values (v_order.id, 'pending_payment', 'Order placed');

  update public.artworks set availability = 'reserved', reserved_until = now() + interval '30 minutes'
  where id = any(v_originals);

  return jsonb_build_object(
    'order_id', v_order.id,
    'order_number', v_order.order_number,
    'subtotal_kobo', v_subtotal,
    'delivery_kobo', v_delivery,
    'total_kobo', v_order.total_kobo,
    'delivery_fee_confirmed', v_confirmed
  );
end $$;

-- ---------------------------------------------------------------------------
-- Record a verified successful payment. Idempotent: safe to call from both the
-- redirect callback and the webhook, any number of times.
-- ---------------------------------------------------------------------------
create or replace function public.confirm_payment(
  p_reference text, p_amount_kobo bigint, p_currency text, p_channel text, p_paid_at timestamptz, p_response jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_pay public.payments%rowtype;
  v_order public.orders%rowtype;
  v_item public.order_items%rowtype;
  v_conflict boolean := false;
  v_updated int;
begin
  select * into v_pay from public.payments where reference = p_reference for update;
  if not found then
    return jsonb_build_object('status', 'unknown');
  end if;
  select * into v_order from public.orders where id = v_pay.order_id for update;

  if v_pay.status = 'success' then
    return jsonb_build_object('status', 'already', 'order_number', v_order.order_number, 'email', v_order.email);
  end if;

  if p_amount_kobo <> v_pay.amount_kobo or p_amount_kobo <> v_order.total_kobo or upper(coalesce(p_currency, '')) <> 'NGN' then
    update public.payments set status = 'failed', gateway_response = p_response where id = v_pay.id;
    update public.orders set needs_attention = true,
      admin_note = concat_ws(E'\n', admin_note, format('Payment %s amount mismatch: received %s %s, expected %s NGN kobo', p_reference, p_amount_kobo, p_currency, v_order.total_kobo))
    where id = v_order.id;
    return jsonb_build_object('status', 'mismatch', 'order_number', v_order.order_number);
  end if;

  update public.payments
    set status = 'success', channel = p_channel, paid_at = coalesce(p_paid_at, now()), gateway_response = p_response
  where id = v_pay.id;

  for v_item in select * from public.order_items where order_id = v_order.id loop
    if v_item.artwork_id is null then
      v_conflict := true;
      continue;
    end if;
    if v_item.kind = 'original' then
      -- Sold to this order unless someone else already bought it after our hold expired.
      update public.artworks set availability = 'sold', stock = 0, reserved_until = null
      where id = v_item.artwork_id and availability <> 'sold';
    else
      update public.artworks
        set stock = stock - v_item.quantity,
            availability = case when stock - v_item.quantity = 0 then 'sold'::public.artwork_availability else availability end
      where id = v_item.artwork_id and stock >= v_item.quantity;
    end if;
    get diagnostics v_updated = row_count;
    if v_updated = 0 then
      v_conflict := true;
    end if;
  end loop;

  update public.orders set
    status = 'paid',
    paid_at = coalesce(p_paid_at, now()),
    needs_attention = v_conflict or needs_attention,
    admin_note = case when v_conflict
      then concat_ws(E'\n', admin_note, 'Paid, but one or more pieces were no longer in stock. Contact the customer to resolve or refund.')
      else admin_note end
  where id = v_order.id;

  insert into public.order_status_history (order_id, status, note)
  values (v_order.id, 'paid', format('Payment confirmed (%s)', coalesce(p_channel, 'paystack')));

  if v_order.user_id is not null then
    insert into public.notifications (user_id, title, body, link)
    values (v_order.user_id, format('Payment received for order %s', v_order.order_number),
            'Thank you. The studio will prepare your order and keep you updated.',
            format('/account/orders/%s', v_order.order_number));
  end if;

  return jsonb_build_object('status', 'paid', 'order_number', v_order.order_number, 'email', v_order.email, 'conflict', v_conflict);
end $$;

-- Record a failed or abandoned attempt (the reservation stays until it expires,
-- so the customer can try again).
create or replace function public.fail_payment(p_reference text, p_status public.payment_status, p_response jsonb)
returns void language sql security definer set search_path = '' as $$
  update public.payments set status = p_status, gateway_response = p_response
  where reference = p_reference and status = 'initialized';
$$;

-- ---------------------------------------------------------------------------
-- Public order tracking by order number + email (both required).
-- ---------------------------------------------------------------------------
create or replace function public.track_order(p_number text, p_email text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'order_number', o.order_number,
    'status', o.status,
    'created_at', o.created_at,
    'fulfilment', o.fulfilment,
    'total_kobo', o.total_kobo,
    'delivery_fee_confirmed', o.delivery_fee_confirmed,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('title', i.title, 'quantity', i.quantity) order by i.created_at), '[]') from public.order_items i where i.order_id = o.id),
    'history', (select coalesce(jsonb_agg(jsonb_build_object('status', h.status, 'note', h.note, 'at', h.created_at) order by h.created_at), '[]') from public.order_status_history h where h.order_id = o.id)
  )
  from public.orders o
  where o.order_number = upper(trim(p_number)) and lower(o.email) = lower(trim(p_email));
$$;

-- Only server code may call these.
revoke execute on function public.release_expired_reservations() from public, anon, authenticated;
revoke execute on function public.create_order(jsonb) from public, anon, authenticated;
revoke execute on function public.confirm_payment(text, bigint, text, text, timestamptz, jsonb) from public, anon, authenticated;
revoke execute on function public.fail_payment(text, public.payment_status, jsonb) from public, anon, authenticated;
revoke execute on function public.track_order(text, text) from public, anon, authenticated;
grant execute on function public.release_expired_reservations() to service_role;
grant execute on function public.create_order(jsonb) to service_role;
grant execute on function public.confirm_payment(text, bigint, text, text, timestamptz, jsonb) to service_role;
grant execute on function public.fail_payment(text, public.payment_status, jsonb) to service_role;
grant execute on function public.track_order(text, text) to service_role;
