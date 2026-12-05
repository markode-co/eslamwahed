create extension if not exists pgcrypto;

create type public.product_status as enum ('draft','active','archived');
create type public.order_status as enum ('pending','confirmed','processing','shipped','delivered','cancelled','refunded');
create type public.payment_status as enum ('pending','proof_submitted','paid','rejected','refunded');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, phone text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','manager','inventory','support','marketing','customer')) default 'customer'
);
create table public.permissions (code text primary key, description text not null);
create table public.role_permissions (role text not null, permission_code text not null references public.permissions(code) on delete cascade, primary key(role,permission_code));
create or replace function public.has_role(allowed text[]) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.user_roles where user_id=auth.uid() and role=any(allowed));
$$;
create or replace function public.on_auth_user_created() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id,full_name) values(new.id,nullif(new.raw_user_meta_data->>'full_name','')) on conflict(id) do nothing;
  insert into public.user_roles(user_id,role) values(new.id,'customer') on conflict(user_id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.on_auth_user_created();

create table public.categories (
  id uuid primary key default gen_random_uuid(), parent_id uuid references public.categories(id) on delete set null,
  name_ar text not null, name_en text, slug text not null unique, description text, image_url text,
  position integer not null default 0, active boolean not null default true, created_at timestamptz not null default now()
);
create table public.brands (
  id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique, logo_url text, active boolean not null default true, created_at timestamptz not null default now()
);
create table public.products (
  id uuid primary key default gen_random_uuid(), category_id uuid references public.categories(id) on delete set null,
  brand_id uuid references public.brands(id) on delete set null, name_ar text not null, name_en text, slug text not null unique,
  short_description text, description_ar text, price numeric(12,2) not null check(price>=0), compare_at_price numeric(12,2) check(compare_at_price>=0),
  sku text unique, barcode text, stock integer not null default 0 check(stock>=0), low_stock_threshold integer not null default 5,
  image_url text, images jsonb not null default '[]'::jsonb, specs jsonb not null default '{}'::jsonb,
  origin_country text, warranty_months integer, status public.product_status not null default 'draft',
  is_featured boolean not null default false, is_new boolean not null default false, is_best_seller boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index products_active_created on public.products(created_at desc) where status='active';
create index products_category on public.products(category_id) where status='active';
create index products_search on public.products using gin(to_tsvector('simple', coalesce(name_ar,'') || ' ' || coalesce(name_en,'') || ' ' || coalesce(sku,'')));
create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id), delta integer not null check(delta<>0), reason text not null,
  reference_id uuid, created_by uuid references auth.users(id), created_at timestamptz not null default now()
);
create table public.product_costs (
  product_id uuid primary key references public.products(id) on delete cascade,
  cost_price numeric(12,2) not null check(cost_price>=0), updated_at timestamptz not null default now()
);
create table public.product_variants (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
  name text not null, attributes jsonb not null default '{}'::jsonb, sku text unique, price numeric(12,2) check(price>=0), stock integer not null default 0 check(stock>=0), active boolean not null default true, position integer not null default 0
);
create table public.product_compatibility (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
  compatible_brand text, compatible_model text, notes text
);

create table public.customer_addresses (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  label text, recipient_name text not null, phone text not null, governorate text not null, city text, address text not null,
  is_default boolean not null default false, created_at timestamptz not null default now()
);
create table public.carts (
  id uuid primary key default gen_random_uuid(), user_id uuid unique references auth.users(id) on delete cascade,
  guest_token text unique, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), check(user_id is not null or guest_token is not null)
);
create table public.cart_items (
  id uuid primary key default gen_random_uuid(), cart_id uuid not null references public.carts(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade, variant_id uuid references public.product_variants(id) on delete set null,
  quantity integer not null check(quantity between 1 and 20), unique(cart_id,product_id,variant_id)
);
create table public.wishlists (
  id uuid primary key default gen_random_uuid(), user_id uuid not null unique references auth.users(id) on delete cascade, created_at timestamptz not null default now()
);
create table public.wishlist_items (
  wishlist_id uuid not null references public.wishlists(id) on delete cascade, product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(), primary key(wishlist_id,product_id)
);
create table public.shipping_zones (
  id uuid primary key default gen_random_uuid(), name text not null, governorates text[] not null default '{}', fee numeric(12,2) not null check(fee>=0), active boolean not null default true
);
create table public.shipping_methods (
  id uuid primary key default gen_random_uuid(), zone_id uuid references public.shipping_zones(id) on delete cascade,
  name text not null, description text, fee numeric(12,2) not null check(fee>=0), estimated_days text, active boolean not null default true
);
create table public.payment_methods (
  id uuid primary key default gen_random_uuid(), code text not null unique, name_ar text not null, instructions text,
  active boolean not null default false, position integer not null default 0
);
create table public.orders (
  id uuid primary key default gen_random_uuid(), order_number bigint generated always as identity unique,
  user_id uuid references auth.users(id) on delete set null, customer_name text not null, customer_phone text not null,
  address text not null, governorate text not null, notes text, subtotal numeric(12,2) not null check(subtotal>=0),
  shipping_fee numeric(12,2) not null default 0 check(shipping_fee>=0), total numeric(12,2) not null check(total>=0),
  status public.order_status not null default 'pending', payment_method text not null check(payment_method in ('cod','bank_transfer')),
  payment_status public.payment_status not null default 'pending', idempotency_key text not null unique,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index orders_user_recent on public.orders(user_id,created_at desc);
create table public.order_items (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null, product_name text not null, sku text,
  quantity integer not null check(quantity>0), unit_price numeric(12,2) not null check(unit_price>=0), line_total numeric(12,2) generated always as (quantity*unit_price) stored
);
create table public.order_status_history (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
  old_status public.order_status, new_status public.order_status not null, changed_by uuid references auth.users(id), note text, created_at timestamptz not null default now()
);
create table public.payment_proofs (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
  storage_path text not null, status text not null default 'pending' check(status in ('pending','approved','rejected')),
  reviewed_by uuid references auth.users(id), created_at timestamptz not null default now()
);
create table public.payment_transactions (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null, provider_reference text, amount numeric(12,2) not null check(amount>=0), status text not null default 'pending',
  raw_response jsonb, created_at timestamptz not null default now()
);
create table public.coupons (
  id uuid primary key default gen_random_uuid(), code text not null unique, discount_type text not null check(discount_type in ('percent','fixed')),
  discount_value numeric(12,2) not null check(discount_value>0), min_order numeric(12,2) not null default 0,
  max_discount numeric(12,2), usage_limit integer, used_count integer not null default 0, starts_at timestamptz, ends_at timestamptz, active boolean not null default true
);
create table public.coupon_usages (id uuid primary key default gen_random_uuid(), coupon_id uuid not null references public.coupons(id), order_id uuid not null references public.orders(id), user_id uuid references auth.users(id), created_at timestamptz not null default now());
create table public.banners (id uuid primary key default gen_random_uuid(), title text not null, subtitle text, image_desktop text, image_mobile text, href text, position integer not null default 0, starts_at timestamptz, ends_at timestamptz, active boolean not null default false);
create table public.homepage_sections (id uuid primary key default gen_random_uuid(), title text not null, section_type text not null, category_id uuid references public.categories(id), product_ids uuid[] not null default '{}', item_limit integer not null default 8, position integer not null default 0, active boolean not null default true);
create table public.product_reviews (id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade, order_id uuid references public.orders(id), rating integer not null check(rating between 1 and 5), comment text, status text not null default 'pending' check(status in ('pending','approved','rejected')), created_at timestamptz not null default now(), unique(product_id,user_id));
create table public.store_settings (key text primary key, value jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
create table public.newsletter_subscribers (id uuid primary key default gen_random_uuid(), email text not null unique, active boolean not null default true, created_at timestamptz not null default now());
create table public.admin_activity_logs (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id), action text not null, entity text, entity_id uuid, details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now());
create table public.notifications (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade, title text not null, body text not null, read_at timestamptz, created_at timestamptz not null default now());

insert into public.categories(name_ar,slug,position) values
 ('ماكينات الحلاقة','machines',1),('أدوات الحلاقة اليدوية','hand-tools',2),('مستلزمات الحلاق','barber-supplies',3),
 ('إكسسوارات الماكينات','machine-accessories',4),('العناية الشخصية','care',5),('تجهيزات الصالونات','salon',6),('العروض والباقات','deals',7)
on conflict(slug) do nothing;
insert into public.categories(name_ar,slug,parent_id,position)
select child.name,child.slug,parent.id,child.position from (values
 ('ماكينات تحديد الشعر','hair-trimmers','machines',1),('ماكينات قص الشعر','hair-clippers','machines',2),
 ('ماكينات تحديد الذقن','beard-trimmers','machines',3),('ماكينات حلاقة كهربائية','electric-shavers','machines',4),
 ('ماكينات إزالة الشعر','hair-removal','machines',5),('ماكينات لاسلكية','cordless-clippers','machines',6),
 ('مقصات الشعر','scissors','hand-tools',1),('أمشاط الحلاقة','combs','hand-tools',2),('فراشي الحلاقة','brushes','hand-tools',3),
 ('شفرات الحلاقة','razor-blades','hand-tools',4),('أدوات تحديد اللحية','beard-tools','hand-tools',5),
 ('فوط وأغطية الحلاقة','barber-linens','barber-supplies',1),('بخاخات المياه','water-sprays','barber-supplies',2),('حاملات ومنظمات الأدوات','organizers','barber-supplies',3),
 ('شواحن وبطاريات','chargers-batteries','machine-accessories',1),('رؤوس وشفرات بديلة','replacement-parts','machine-accessories',2),('زيوت تشحيم','lubricants','machine-accessories',3),
 ('كريمات وجل الحلاقة','shaving-care','care',1),('زيوت وبلسم اللحية','beard-care','care',2),('شامبو وتصفيف الشعر','hair-care','care',3),
 ('كراسي ومرايا','chairs-mirrors','salon',1),('عربات تخزين الأدوات','salon-storage','salon',2),('تعقيم وإضاءة','salon-equipment','salon',3),
 ('عروض الماكينات','machine-offers','deals',1),('باقات الحلاقين','barber-bundles','deals',2)
) as child(name,slug,parent_slug,position) join public.categories parent on parent.slug=child.parent_slug
on conflict(slug) do nothing;
insert into public.payment_methods(code,name_ar,active,position) values
 ('cod','الدفع عند الاستلام',true,1),('bank_transfer','تحويل بنكي يدوي',false,2)
on conflict(code) do nothing;
insert into public.store_settings(key,value) values
 ('store_name','"إسلام وحيد"'::jsonb),('currency','"EGP"'::jsonb),('shipping_default_egp','60'::jsonb)
on conflict(key) do nothing;

create or replace function public.place_order(p_name text,p_phone text,p_address text,p_governorate text,p_notes text,p_method text,p_items jsonb,p_key text)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_order uuid; v_subtotal numeric(12,2):=0; v_ship numeric(12,2):=6000; v_item jsonb; v_product public.products%rowtype; v_qty integer;
begin
  if length(trim(p_name)) not between 2 and 120 or length(regexp_replace(p_phone,'\D','','g')) not between 10 and 15 or length(trim(p_address)) not between 5 and 500 or length(trim(p_governorate)) not between 2 and 100 then raise exception 'بيانات العميل غير مكتملة'; end if;
  if p_method not in ('cod','bank_transfer') or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)=0 or jsonb_array_length(p_items)>30 then raise exception 'بيانات الطلب غير صالحة'; end if;
  if not exists(select 1 from public.payment_methods where code=p_method and active) then raise exception 'طريقة الدفع غير مفعلة'; end if;
  select id into v_order from public.orders where idempotency_key=p_key;
  if v_order is not null then return v_order; end if;
  for v_item in select value from jsonb_array_elements(p_items) loop
    v_qty:=(v_item->>'quantity')::integer;
    if v_qty<1 or v_qty>20 then raise exception 'كمية غير صالحة'; end if;
    select * into v_product from public.products where id=(v_item->>'product_id')::uuid and status='active' for update;
    if not found or v_product.stock<v_qty then raise exception 'منتج غير متوفر بالكمية المطلوبة'; end if;
    v_subtotal:=v_subtotal+v_product.price*v_qty;
  end loop;
  if v_subtotal<=0 then raise exception 'الطلب فارغ'; end if;
  select round(fee*100) into v_ship from public.shipping_zones where active and p_governorate=any(governorates) limit 1;
  if v_ship is null then select coalesce((value #>> '{}')::numeric,60)*100 into v_ship from public.store_settings where key='shipping_default_egp'; end if;
  v_ship:=coalesce(v_ship,6000);
  insert into public.orders(user_id,customer_name,customer_phone,address,governorate,notes,subtotal,shipping_fee,total,payment_method,idempotency_key)
    values(auth.uid(),trim(p_name),trim(p_phone),trim(p_address),trim(p_governorate),nullif(trim(p_notes),''),v_subtotal,v_ship/100,(v_subtotal+v_ship/100),p_method,p_key) returning id into v_order;
  for v_item in select value from jsonb_array_elements(p_items) loop
    v_qty:=(v_item->>'quantity')::integer;
    update public.products set stock=stock-v_qty,updated_at=now() where id=(v_item->>'product_id')::uuid returning * into v_product;
    insert into public.order_items(order_id,product_id,product_name,sku,quantity,unit_price) values(v_order,v_product.id,v_product.name_ar,v_product.sku,v_qty,v_product.price);
    insert into public.inventory_movements(product_id,delta,reason,reference_id) values(v_product.id,-v_qty,'order',v_order);
  end loop;
  insert into public.order_status_history(order_id,new_status,note) values(v_order,'pending','تم إنشاء الطلب');
  return v_order;
end $$;
revoke all on function public.place_order(text,text,text,text,text,text,jsonb,text) from public;
grant execute on function public.place_order(text,text,text,text,text,text,jsonb,text) to anon,authenticated;

create or replace function public.admin_update_order(p_order uuid,p_status public.order_status,p_payment public.payment_status default null)
returns void language plpgsql security definer set search_path=public as $$
declare v_order public.orders%rowtype; v_line record;
begin
  if not public.has_role(array['owner','admin','manager','support']) then raise exception 'غير مصرح'; end if;
  select * into v_order from public.orders where id=p_order for update;
  if not found then raise exception 'الطلب غير موجود'; end if;
  if p_status<>v_order.status and not (
    (v_order.status='pending' and p_status in ('confirmed','cancelled')) or
    (v_order.status='confirmed' and p_status in ('processing','cancelled')) or
    (v_order.status='processing' and p_status in ('shipped','cancelled')) or
    (v_order.status='shipped' and p_status='delivered') or
    (v_order.status='delivered' and p_status='refunded')
  ) then raise exception 'انتقال الحالة غير مسموح'; end if;
  if p_status='cancelled' and v_order.status<>'cancelled' then
    for v_line in select product_id,sum(quantity)::integer as quantity from public.order_items where order_id=p_order and product_id is not null group by product_id loop
      update public.products set stock=stock+v_line.quantity,updated_at=now() where id=v_line.product_id;
      insert into public.inventory_movements(product_id,delta,reason,reference_id,created_by) values(v_line.product_id,v_line.quantity,'order_cancel',p_order,auth.uid());
    end loop;
  end if;
  update public.orders set status=p_status,payment_status=coalesce(p_payment,payment_status),updated_at=now() where id=p_order;
  if v_order.status<>p_status then insert into public.order_status_history(order_id,old_status,new_status,changed_by) values(p_order,v_order.status,p_status,auth.uid()); end if;
  insert into public.admin_activity_logs(user_id,action,entity,entity_id,details) values(auth.uid(),'order.update','orders',p_order,jsonb_build_object('status',p_status,'payment_status',coalesce(p_payment,v_order.payment_status)));
end $$;
revoke all on function public.admin_update_order(uuid,public.order_status,public.payment_status) from public;
grant execute on function public.admin_update_order(uuid,public.order_status,public.payment_status) to authenticated;

create or replace function public.admin_adjust_inventory(p_product uuid,p_delta integer,p_reason text)
returns integer language plpgsql security definer set search_path=public as $$
declare v_stock integer;
begin
  if not public.has_role(array['owner','admin','manager','inventory']) then raise exception 'غير مصرح'; end if;
  if p_delta=0 or abs(p_delta)>100000 or length(trim(p_reason)) not between 3 and 120 then raise exception 'بيانات حركة المخزون غير صالحة'; end if;
  update public.products set stock=stock+p_delta,updated_at=now() where id=p_product and stock+p_delta>=0 returning stock into v_stock;
  if not found then raise exception 'المنتج غير موجود أو الكمية غير كافية'; end if;
  insert into public.inventory_movements(product_id,delta,reason,created_by) values(p_product,p_delta,trim(p_reason),auth.uid());
  insert into public.admin_activity_logs(user_id,action,entity,entity_id,details) values(auth.uid(),'inventory.adjust','products',p_product,jsonb_build_object('delta',p_delta,'reason',p_reason));
  return v_stock;
end $$;
revoke all on function public.admin_adjust_inventory(uuid,integer,text) from public;
grant execute on function public.admin_adjust_inventory(uuid,integer,text) to authenticated;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.categories enable row level security;
alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.product_costs enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_compatibility enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlists enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.shipping_zones enable row level security;
alter table public.shipping_methods enable row level security;
alter table public.payment_methods enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.payment_proofs enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.coupons enable row level security;
alter table public.coupon_usages enable row level security;
alter table public.banners enable row level security;
alter table public.homepage_sections enable row level security;
alter table public.product_reviews enable row level security;
alter table public.store_settings enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.admin_activity_logs enable row level security;
alter table public.notifications enable row level security;

create policy "own profile read" on public.profiles for select to authenticated using(id=auth.uid() or public.has_role(array['owner','admin']));
create policy "own profile update" on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy "roles private" on public.user_roles for select to authenticated using(user_id=auth.uid() or public.has_role(array['owner']));
create policy "permissions readable" on public.permissions for select to authenticated using(public.has_role(array['owner','admin']));
create policy "role permissions readable" on public.role_permissions for select to authenticated using(public.has_role(array['owner','admin']));
create policy "active categories public" on public.categories for select to anon,authenticated using(active or public.has_role(array['owner','admin','manager']));
create policy "category manage" on public.categories for all to authenticated using(public.has_role(array['owner','admin','manager'])) with check(public.has_role(array['owner','admin','manager']));
create policy "active brands public" on public.brands for select to anon,authenticated using(active or public.has_role(array['owner','admin','manager']));
create policy "brand manage" on public.brands for all to authenticated using(public.has_role(array['owner','admin','manager'])) with check(public.has_role(array['owner','admin','manager']));
create policy "active products public" on public.products for select to anon,authenticated using(status='active' or public.has_role(array['owner','admin','manager','inventory']));
create policy "products manage" on public.products for all to authenticated using(public.has_role(array['owner','admin','manager','inventory'])) with check(public.has_role(array['owner','admin','manager','inventory']));
create policy "inventory staff read" on public.inventory_movements for select to authenticated using(public.has_role(array['owner','admin','manager','inventory']));
create policy "inventory staff add" on public.inventory_movements for insert to authenticated with check(public.has_role(array['owner','admin','manager','inventory']));
create policy "costs only managers" on public.product_costs for all to authenticated using(public.has_role(array['owner','admin','manager'])) with check(public.has_role(array['owner','admin','manager']));
create policy "active variants public" on public.product_variants for select to anon,authenticated using(active and exists(select 1 from public.products p where p.id=product_id and p.status='active') or public.has_role(array['owner','admin','manager','inventory']));
create policy "variant managers" on public.product_variants for all to authenticated using(public.has_role(array['owner','admin','manager','inventory'])) with check(public.has_role(array['owner','admin','manager','inventory']));
create policy "compatibility public" on public.product_compatibility for select to anon,authenticated using(exists(select 1 from public.products p where p.id=product_id and p.status='active'));
create policy "compatibility managers" on public.product_compatibility for all to authenticated using(public.has_role(array['owner','admin','manager'])) with check(public.has_role(array['owner','admin','manager']));
create policy "own addresses" on public.customer_addresses for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "own carts" on public.carts for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "own cart items" on public.cart_items for all to authenticated using(exists(select 1 from public.carts c where c.id=cart_id and c.user_id=auth.uid())) with check(exists(select 1 from public.carts c where c.id=cart_id and c.user_id=auth.uid()));
create policy "own wishlist" on public.wishlists for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "own wishlist items" on public.wishlist_items for all to authenticated using(exists(select 1 from public.wishlists w where w.id=wishlist_id and w.user_id=auth.uid())) with check(exists(select 1 from public.wishlists w where w.id=wishlist_id and w.user_id=auth.uid()));
create policy "active shipping zones public" on public.shipping_zones for select to anon,authenticated using(active);
create policy "shipping zones admin" on public.shipping_zones for all to authenticated using(public.has_role(array['owner','admin','manager'])) with check(public.has_role(array['owner','admin','manager']));
create policy "active shipping methods public" on public.shipping_methods for select to anon,authenticated using(active);
create policy "shipping methods admin" on public.shipping_methods for all to authenticated using(public.has_role(array['owner','admin','manager'])) with check(public.has_role(array['owner','admin','manager']));
create policy "active payment methods public" on public.payment_methods for select to anon,authenticated using(active);
create policy "payment method admins" on public.payment_methods for all to authenticated using(public.has_role(array['owner','admin'])) with check(public.has_role(array['owner','admin']));
create policy "customer own orders" on public.orders for select to authenticated using(user_id=auth.uid() or public.has_role(array['owner','admin','manager','support']));
create policy "order lines visible" on public.order_items for select to authenticated using(exists(select 1 from public.orders o where o.id=order_id and (o.user_id=auth.uid() or public.has_role(array['owner','admin','manager','support']))));
create policy "status history visible" on public.order_status_history for select to authenticated using(exists(select 1 from public.orders o where o.id=order_id and (o.user_id=auth.uid() or public.has_role(array['owner','admin','manager','support']))));
create policy "payment proof owner or staff" on public.payment_proofs for select to authenticated using(exists(select 1 from public.orders o where o.id=order_id and (o.user_id=auth.uid() or public.has_role(array['owner','admin','manager']))));
create policy "staff proof review" on public.payment_proofs for all to authenticated using(public.has_role(array['owner','admin','manager'])) with check(public.has_role(array['owner','admin','manager']));
create policy "payment transaction staff" on public.payment_transactions for select to authenticated using(public.has_role(array['owner','admin','manager']));
create policy "active coupon validation" on public.coupons for select to authenticated using(active and now() between coalesce(starts_at,'-infinity') and coalesce(ends_at,'infinity'));
create policy "coupon admins" on public.coupons for all to authenticated using(public.has_role(array['owner','admin','manager'])) with check(public.has_role(array['owner','admin','manager']));
create policy "coupon usage staff" on public.coupon_usages for select to authenticated using(user_id=auth.uid() or public.has_role(array['owner','admin','manager']));
create policy "active banners public" on public.banners for select to anon,authenticated using(active and (starts_at is null or starts_at<=now()) and (ends_at is null or ends_at>=now()));
create policy "banner admins" on public.banners for all to authenticated using(public.has_role(array['owner','admin','manager'])) with check(public.has_role(array['owner','admin','manager']));
create policy "active home sections public" on public.homepage_sections for select to anon,authenticated using(active);
create policy "home section admins" on public.homepage_sections for all to authenticated using(public.has_role(array['owner','admin','manager'])) with check(public.has_role(array['owner','admin','manager']));
create policy "approved reviews public" on public.product_reviews for select to anon,authenticated using(status='approved' or user_id=auth.uid() or public.has_role(array['owner','admin','support']));
create policy "customers review own purchase" on public.product_reviews for insert to authenticated with check(user_id=auth.uid() and exists(select 1 from public.orders o join public.order_items i on i.order_id=o.id where o.id=product_reviews.order_id and o.user_id=auth.uid() and o.status='delivered' and i.product_id=product_reviews.product_id));
create policy "review moderation" on public.product_reviews for update to authenticated using(public.has_role(array['owner','admin','support'])) with check(public.has_role(array['owner','admin','support']));
create policy "public store settings" on public.store_settings for select to anon,authenticated using(key in ('store_name','currency','shipping_public'));
create policy "store settings admin" on public.store_settings for all to authenticated using(public.has_role(array['owner','admin'])) with check(public.has_role(array['owner','admin']));
create policy "newsletter subscribe" on public.newsletter_subscribers for insert to anon,authenticated with check(length(email)<=254);
create policy "newsletter admin read" on public.newsletter_subscribers for select to authenticated using(public.has_role(array['owner','admin']));
create policy "newsletter admin update" on public.newsletter_subscribers for update to authenticated using(public.has_role(array['owner','admin'])) with check(public.has_role(array['owner','admin']));
create policy "newsletter admin delete" on public.newsletter_subscribers for delete to authenticated using(public.has_role(array['owner','admin']));
create policy "logs admin read" on public.admin_activity_logs for select to authenticated using(public.has_role(array['owner','admin']));
create policy "logs staff insert own" on public.admin_activity_logs for insert to authenticated with check(user_id=auth.uid() and public.has_role(array['owner','admin','manager','support','inventory']));
create policy "notifications own" on public.notifications for select to authenticated using(user_id=auth.uid() or public.has_role(array['owner','admin']));
create policy "notifications mark own" on public.notifications for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('products','products',true,5242880,array['image/jpeg','image/png','image/webp']),
 ('categories','categories',true,5242880,array['image/jpeg','image/png','image/webp']),
 ('brands','brands',true,5242880,array['image/jpeg','image/png','image/webp']),
 ('banners','banners',true,8388608,array['image/jpeg','image/png','image/webp']),
 ('payment-proofs','payment-proofs',false,5242880,array['image/jpeg','image/png','image/webp','application/pdf']),
 ('branding','branding',true,5242880,array['image/jpeg','image/png','image/webp']),
 ('reviews','reviews',true,5242880,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
create policy "public catalog images" on storage.objects for select to anon,authenticated using(bucket_id in ('products','categories','brands','banners','branding','reviews'));
create policy "catalog managers upload" on storage.objects for insert to authenticated with check(bucket_id in ('products','categories','brands','banners','branding','reviews') and public.has_role(array['owner','admin','manager','inventory']));
create policy "catalog managers update" on storage.objects for update to authenticated using(bucket_id in ('products','categories','brands','banners','branding','reviews') and public.has_role(array['owner','admin','manager','inventory'])) with check(bucket_id in ('products','categories','brands','banners','branding','reviews') and public.has_role(array['owner','admin','manager','inventory']));
create policy "catalog managers delete" on storage.objects for delete to authenticated using(bucket_id in ('products','categories','brands','banners','branding','reviews') and public.has_role(array['owner','admin','manager','inventory']));
create policy "customers payment proof upload" on storage.objects for insert to authenticated with check(bucket_id='payment-proofs' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "staff payment proof read" on storage.objects for select to authenticated using(bucket_id='payment-proofs' and public.has_role(array['owner','admin','manager','support']));

-- First owner is assigned manually after creating their Supabase Auth account.
-- insert into public.user_roles(user_id,role) values ('AUTH-USER-UUID','owner');
