import { requireDashboardRole } from '@/lib/auth/dashboard';
import { dashboardSections } from '@/lib/auth/roles';
import { egp } from '@/lib/utils';
import { OrderStatusForm } from './status-form';

export default async function AdminOrders(){
  const {db}=await requireDashboardRole(dashboardSections.orders);
  const {data:orders}=await db.from('orders')
    .select('id,order_number,customer_name,customer_phone,governorate,total,status,payment_status,payment_method,created_at,payment_proofs(storage_path,status,created_at)')
    .order('created_at',{ascending:false}).limit(100);

  const paymentLabels:Record<string,string>={cod:'الدفع عند الاستلام',instapay:'إنستا باي',vodafone_cash:'فودافون كاش',bank_transfer:'تحويل بنكي'};

  const rows=await Promise.all((orders??[]).map(async o=>{
    const proofs=Array.isArray(o.payment_proofs)?o.payment_proofs:[];
    const proof=proofs[0];
    let proofUrl='';
    if(proof?.storage_path){
      const {data}=await db.storage.from('payment-proofs').createSignedUrl(proof.storage_path,3600);
      proofUrl=data?.signedUrl??'';
    }
    return {...o,proofUrl,proofStatus:proof?.status??null};
  }));

  return <main className="mx-auto max-w-7xl px-5 py-10">
    <h1 className="text-3xl font-bold">الطلبات</h1>
    <p className="mt-2 text-sm text-[#68746d]">أحدث الطلبات المسجلة وإثباتات الدفع</p>
    <div className="mt-8 grid gap-3">
      {rows.map(o=><article key={o.id} className="grid gap-3 rounded-xl bg-white p-5 sm:grid-cols-[.35fr_1.1fr_.65fr_.55fr_1.1fr]">
        <b>#{o.order_number}</b>
        <div><span className="block">{o.customer_name} · {o.customer_phone}</span><small className="text-[#68746d]">{o.governorate}</small></div>
        <div><span className="block">{egp(o.total)}</span><small className="text-[#68746d]">{paymentLabels[o.payment_method]??o.payment_method}</small></div>
        <div className="text-sm">
          {o.proofUrl
            ?<a href={o.proofUrl} target="_blank" rel="noreferrer" className="font-bold text-[#174c3c] underline">عرض الإيصال</a>
            :<span className="text-[#68746d]">{o.payment_method==='cod'?'لا يلزم إيصال':'لا يوجد إيصال'}</span>}
          {o.proofStatus&&<small className="mt-1 block text-[#68746d]">حالة الإيصال: {o.proofStatus==='approved'?'مقبول':o.proofStatus==='rejected'?'مرفوض':'قيد المراجعة'}</small>}
        </div>
        <OrderStatusForm id={o.id} status={o.status} payment={o.payment_status}/>
      </article>)}
      {!rows.length&&<p className="rounded-xl bg-white p-8 text-center text-sm text-[#68746d]">لا توجد طلبات حاليًا.</p>}
    </div>
  </main>
}
