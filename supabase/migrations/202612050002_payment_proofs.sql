alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check
  check (payment_method in ('cod','bank_transfer','instapay','vodafone_cash'));

insert into public.payment_methods(code,name_ar,instructions,active,position) values
  ('instapay','إنستا باي','حوّل المبلغ إلى حساب الإنستا باي المفعّل بالمتجر، ثم ارفع صورة واضحة لإيصال التحويل.',true,2),
  ('vodafone_cash','فودافون كاش','حوّل المبلغ إلى رقم فودافون كاش المفعّل بالمتجر، ثم ارفع صورة واضحة لإيصال التحويل.',true,3),
  ('bank_transfer','تحويل بنكي يدوي','حوّل المبلغ إلى بيانات الحساب البنكي المفعّل بالمتجر، ثم ارفع صورة إثبات التحويل.',false,4)
on conflict(code) do update set
  name_ar=excluded.name_ar,
  instructions=excluded.instructions,
  position=excluded.position;

create or replace function public.place_order(p_name text,p_phone text,p_address text,p_governorate text,p_notes text,p_method text,p_items jsonb,p_key text)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_order uuid; v_subtotal numeric(12,2):=0; v_ship numeric(12,2):=6000; v_item jsonb; v_product public.products%rowtype; v_qty integer;
begin
  if length(trim(p_name)) not between 2 and 120 or length(regexp_replace(p_phone,'\D','','g')) not between 10 and 15 or length(trim(p_address)) not between 5 and 500 or length(trim(p_governorate)) not between 2 and 100 then raise exception 'بيانات العميل غير مكتملة'; end if;
  if p_method not in ('cod','bank_transfer','instapay','vodafone_cash') or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)=0 or jsonb_array_length(p_items)>30 then raise exception 'بيانات الطلب غير صالحة'; end if;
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

create or replace function public.admin_update_order(p_order uuid,p_status public.order_status,p_payment public.payment_status default null)
returns void language plpgsql security definer set search_path=public as $$
declare v_order public.orders%rowtype; v_line record;
begin
  if not public.has_role(array['owner','admin','manager','support']) then raise exception 'غير مصرح'; end if;
  select * into v_order from public.orders where id=p_order;
  if not found then raise exception 'الطلب غير موجود'; end if;
  if p_status='cancelled' and v_order.status<> 'cancelled' then
    for v_line in select * from public.order_items where order_id=p_order loop
      if v_line.product_id is not null then
        update public.products set stock=stock+v_line.quantity,updated_at=now() where id=v_line.product_id;
        insert into public.inventory_movements(product_id,delta,reason,reference_id,created_by) values(v_line.product_id,v_line.quantity,'order_cancel',p_order,auth.uid());
      end if;
    end loop;
  end if;
  update public.orders set status=p_status,payment_status=coalesce(p_payment,payment_status),updated_at=now() where id=p_order;
  if p_payment='paid' then
    update public.payment_proofs set status='approved',reviewed_by=auth.uid() where order_id=p_order;
  elsif p_payment='rejected' then
    update public.payment_proofs set status='rejected',reviewed_by=auth.uid() where order_id=p_order;
  end if;
  if v_order.status<>p_status then insert into public.order_status_history(order_id,old_status,new_status,changed_by) values(p_order,v_order.status,p_status,auth.uid()); end if;
  insert into public.admin_activity_logs(user_id,action,entity,entity_id,details) values(auth.uid(),'order.update','orders',p_order,jsonb_build_object('status',p_status,'payment_status',coalesce(p_payment,v_order.payment_status)));
end $$;
